"""
lysa — Security-Aware Python Code Generation LLM
Model Architecture: GPT-style Transformer (368M parameters)

Built from scratch in Apple MLX for Apple Silicon (M-series chips).
No pre-trained weights. Random initialization → trained on 167M tokens of curated Python.

Architecture:
  - 24 transformer layers (v2) / 12 layers (v1)
  - 16 attention heads (v2) / 12 heads (v1)
  - 1024 embedding dimensions (v2) / 768 (v1)
  - 512 token context window
  - 32,000 BPE vocabulary (custom Python tokenizer)
  - Weight tying: embedding ↔ output projection
"""

import math
import mlx.core as mx
import mlx.nn as nn
from dataclasses import dataclass
from typing import Optional


@dataclass
class LysaConfig:
    """Model hyperparameters. v1=134M params, v2=368M params."""
    vocab_size: int = 32000
    n_positions: int = 512        # context window (max sequence length)
    n_embd: int = 1024            # embedding dimension (v1: 768, v2: 1024)
    n_layer: int = 24             # transformer blocks (v1: 12, v2: 24)
    n_head: int = 16              # attention heads (v1: 12, v2: 16)
    dropout: float = 0.1
    bias: bool = True


class CausalSelfAttention(nn.Module):
    """
    Multi-head causal self-attention with causal masking.
    'Causal' means each token can only attend to itself and previous tokens —
    never future tokens. This is what makes the model autoregressive (generates
    one token at a time, left to right).
    """

    def __init__(self, config: LysaConfig):
        super().__init__()
        assert config.n_embd % config.n_head == 0, \
            "Embedding dim must be divisible by number of heads"

        self.n_head = config.n_head
        self.n_embd = config.n_embd
        self.head_dim = config.n_embd // config.n_head

        # Q, K, V projections fused into one linear layer for efficiency
        self.c_attn = nn.Linear(config.n_embd, 3 * config.n_embd, bias=config.bias)
        # Output projection
        self.c_proj = nn.Linear(config.n_embd, config.n_embd, bias=config.bias)

        self.attn_dropout = nn.Dropout(config.dropout)
        self.resid_dropout = nn.Dropout(config.dropout)

    def __call__(self, x: mx.array) -> mx.array:
        B, T, C = x.shape  # batch, sequence length, embedding dim

        # Compute Q, K, V in one matrix multiply, then split
        qkv = self.c_attn(x)
        q, k, v = mx.split(qkv, 3, axis=-1)

        # Reshape into multi-head format: (B, n_head, T, head_dim)
        q = q.reshape(B, T, self.n_head, self.head_dim).transpose(0, 2, 1, 3)
        k = k.reshape(B, T, self.n_head, self.head_dim).transpose(0, 2, 1, 3)
        v = v.reshape(B, T, self.n_head, self.head_dim).transpose(0, 2, 1, 3)

        # Scaled dot-product attention
        scale = 1.0 / math.sqrt(self.head_dim)
        attn = (q @ k.transpose(0, 1, 3, 2)) * scale  # (B, n_head, T, T)

        # Causal mask: prevent attending to future tokens
        mask = mx.tril(mx.ones((T, T))).reshape(1, 1, T, T)
        attn = mx.where(mask == 0, mx.full(attn.shape, float('-inf')), attn)

        attn = mx.softmax(attn, axis=-1)
        attn = self.attn_dropout(attn)

        # Weighted sum of values
        out = (attn @ v).transpose(0, 2, 1, 3).reshape(B, T, C)
        out = self.resid_dropout(self.c_proj(out))
        return out


class FeedForward(nn.Module):
    """
    Position-wise feed-forward network.
    Two linear layers with GELU activation in between.
    Hidden dimension is 4x the embedding dimension — standard transformer ratio.
    """

    def __init__(self, config: LysaConfig):
        super().__init__()
        self.c_fc   = nn.Linear(config.n_embd, 4 * config.n_embd, bias=config.bias)
        self.gelu   = nn.GELU()
        self.c_proj = nn.Linear(4 * config.n_embd, config.n_embd, bias=config.bias)
        self.dropout = nn.Dropout(config.dropout)

    def __call__(self, x: mx.array) -> mx.array:
        return self.dropout(self.c_proj(self.gelu(self.c_fc(x))))


class TransformerBlock(nn.Module):
    """
    One transformer block: LayerNorm → Attention → residual +
                           LayerNorm → FeedForward → residual
    Pre-norm formulation (norm before sublayer, not after) for training stability.
    """

    def __init__(self, config: LysaConfig):
        super().__init__()
        self.ln_1 = nn.LayerNorm(config.n_embd, bias=config.bias)
        self.attn = CausalSelfAttention(config)
        self.ln_2 = nn.LayerNorm(config.n_embd, bias=config.bias)
        self.mlp  = FeedForward(config)

    def __call__(self, x: mx.array) -> mx.array:
        x = x + self.attn(self.ln_1(x))   # attention with residual connection
        x = x + self.mlp(self.ln_2(x))    # feed-forward with residual connection
        return x


class LysaModel(nn.Module):
    """
    Full autoregressive transformer language model.

    Input:  token IDs of shape (batch_size, sequence_length)
    Output: logits of shape (batch_size, sequence_length, vocab_size)

    Weight tying: the token embedding matrix is shared with the output
    projection layer. This saves ~25M parameters with negligible quality loss.
    """

    def __init__(self, config: LysaConfig):
        super().__init__()
        self.config = config

        self.wte = nn.Embedding(config.vocab_size, config.n_embd)   # token embeddings
        self.wpe = nn.Embedding(config.n_positions, config.n_embd)  # position embeddings
        self.drop = nn.Dropout(config.dropout)
        self.blocks = [TransformerBlock(config) for _ in range(config.n_layer)]
        self.ln_f = nn.LayerNorm(config.n_embd, bias=config.bias)   # final layer norm
        # lm_head shares weights with wte (weight tying)
        self.lm_head = nn.Linear(config.n_embd, config.vocab_size, bias=False)

    def __call__(
        self,
        input_ids: mx.array,
        targets: Optional[mx.array] = None
    ):
        B, T = input_ids.shape
        assert T <= self.config.n_positions, \
            f"Sequence length {T} exceeds context window {self.config.n_positions}"

        # Token + positional embeddings
        positions = mx.arange(T)
        x = self.drop(self.wte(input_ids) + self.wpe(positions))

        # Pass through all transformer blocks
        for block in self.blocks:
            x = block(x)

        x = self.ln_f(x)

        if targets is not None:
            # Training: compute cross-entropy loss over all positions
            logits = self.lm_head(x)
            B, T, V = logits.shape
            loss = nn.losses.cross_entropy(
                logits.reshape(B * T, V),
                targets.reshape(B * T)
            ).mean()
            return logits, loss

        # Inference: return logits for last token only (more efficient)
        logits = self.lm_head(x[:, -1:, :])
        return logits, None

    def count_parameters(self) -> int:
        """Count total trainable parameters."""
        total = sum(p.size for p in self.parameters().values()
                    if hasattr(p, 'size'))
        return total


def build_model(version: str = "v2") -> tuple[LysaModel, LysaConfig]:
    """
    Build lysa model.
    version='v1': 134.5M params (12 layers, 12 heads, 768 dim)
    version='v2': 368M params  (24 layers, 16 heads, 1024 dim)
    """
    if version == "v1":
        config = LysaConfig(n_layer=12, n_head=12, n_embd=768)
    else:
        config = LysaConfig(n_layer=24, n_head=16, n_embd=1024)

    model = LysaModel(config)
    return model, config


if __name__ == "__main__":
    model, config = build_model("v2")
    params = sum(v.size for v in model.parameters().values())
    print(f"lysa {config.n_layer}L/{config.n_head}H/{config.n_embd}D")
    print(f"Parameters: {params:,} ({params/1e6:.1f}M)")
    print(f"Context window: {config.n_positions} tokens")
    print(f"Vocabulary: {config.vocab_size:,} tokens (BPE)")
