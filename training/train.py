"""
lysa — Training Loop
Apple MLX implementation for Apple Silicon (M-series, Metal GPU backend)

Usage:
    python3.11 train.py

Resumes from latest checkpoint automatically.
Saves checkpoint every SAVE_EVERY steps to ../checkpoints/
"""

import os
import sys
import json
import glob
import time
import math
import random
import numpy as np
import mlx.core as mx
import mlx.nn as nn
import mlx.optimizers as optim
from pathlib import Path
from tokenizers import ByteLevelBPETokenizer

# Add parent directory to path
sys.path.append(str(Path(__file__).parent.parent))
from model.model import LysaModel, LysaConfig, build_model

# ── Hyperparameters ──────────────────────────────────────────────────────────
MODEL_VERSION   = "v2"          # "v1" = 134M params, "v2" = 368M params
DATA_DIR        = os.path.expanduser("~/lysa/data/filtered")
TOKENIZER_DIR   = os.path.expanduser("~/lysa/tokenizer")
CHECKPOINT_DIR  = os.path.expanduser("~/lysa/checkpoints")
LATEST_FILE     = os.path.join(CHECKPOINT_DIR, "latest.json")

CONTEXT_LEN     = 512           # tokens per training example
BATCH_SIZE      = 8             # sequences per gradient step
MAX_STEPS       = 100_000       # total training steps
SAVE_EVERY      = 1_000         # save checkpoint every N steps
EVAL_EVERY      = 500           # compute validation loss every N steps
VAL_SPLIT       = 0.05          # 5% of data held out for validation
LOG_EVERY       = 100           # print loss every N steps

# AdamW optimizer settings
LR_MAX          = 3e-4          # peak learning rate
LR_MIN          = 3e-5          # final learning rate (cosine decay floor)
WARMUP_STEPS    = 1_000         # linear warmup from 0 → LR_MAX
WEIGHT_DECAY    = 0.1
GRAD_CLIP       = 1.0           # gradient clipping norm

os.makedirs(CHECKPOINT_DIR, exist_ok=True)


def cosine_lr(step: int) -> float:
    """
    Cosine learning rate schedule with linear warmup.
    - Steps 0 → WARMUP_STEPS: linear ramp from 0 to LR_MAX
    - Steps WARMUP_STEPS → MAX_STEPS: cosine decay from LR_MAX to LR_MIN
    """
    if step < WARMUP_STEPS:
        return LR_MAX * step / WARMUP_STEPS
    progress = (step - WARMUP_STEPS) / (MAX_STEPS - WARMUP_STEPS)
    return LR_MIN + 0.5 * (LR_MAX - LR_MIN) * (1 + math.cos(math.pi * progress))


def load_tokenizer() -> ByteLevelBPETokenizer:
    vocab  = os.path.join(TOKENIZER_DIR, "vocab.json")
    merges = os.path.join(TOKENIZER_DIR, "merges.txt")
    tokenizer = ByteLevelBPETokenizer(vocab, merges)
    tokenizer.add_special_tokens(["<|endoftext|>", "<|pad|>"])
    return tokenizer


def tokenize_dataset(tokenizer: ByteLevelBPETokenizer) -> tuple[np.ndarray, np.ndarray]:
    """
    Load all .py files from DATA_DIR, tokenize, concatenate into one flat
    array of token IDs, then split into train / validation sets.
    """
    files = sorted(glob.glob(os.path.join(DATA_DIR, "*.py")))
    if not files:
        raise FileNotFoundError(f"No .py files found in {DATA_DIR}")

    print(f"Loading and tokenizing dataset...")
    all_ids = []
    eos_id  = tokenizer.token_to_id("<|endoftext|>")

    for i, path in enumerate(files):
        if i % 10_000 == 0:
            print(f"  Tokenized {i}/{len(files)} files "
                  f"({len(all_ids):,} tokens so far)")
        try:
            with open(path, "r", encoding="utf-8", errors="ignore") as f:
                text = f.read()
            ids = tokenizer.encode(text).ids
            all_ids.extend(ids)
            all_ids.append(eos_id)   # file separator
        except Exception:
            continue

    data = np.array(all_ids, dtype=np.uint16)
    total = len(data)
    split = int(total * (1 - VAL_SPLIT))

    print(f"Total tokens in dataset: {total:,}")
    print(f"Train tokens: {split:,} | Val tokens: {total - split:,}")
    return data[:split], data[split:]


def get_batch(
    data: np.ndarray,
    batch_size: int,
    context_len: int
) -> tuple[mx.array, mx.array]:
    """Sample a random batch of (input, target) pairs."""
    max_start = len(data) - context_len - 1
    starts = [random.randint(0, max_start) for _ in range(batch_size)]
    x = np.stack([data[s : s + context_len]     for s in starts])
    y = np.stack([data[s + 1 : s + context_len + 1] for s in starts])
    return mx.array(x.astype(np.int32)), mx.array(y.astype(np.int32))


def save_checkpoint(model: LysaModel, optimizer, step: int, loss: float):
    path = os.path.join(CHECKPOINT_DIR, f"lysa_step_{step:06d}.npz")
    mx.savez(path, **dict(model.parameters()))
    with open(LATEST_FILE, "w") as f:
        json.dump({"step": step, "loss": loss, "path": path}, f)
    print(f"  Checkpoint saved → {path}")


def load_latest_checkpoint(model: LysaModel) -> int:
    """Resume from latest checkpoint if it exists. Returns starting step."""
    if not os.path.exists(LATEST_FILE):
        return 0
    with open(LATEST_FILE) as f:
        meta = json.load(f)
    path = meta["path"]
    if not os.path.exists(path):
        return 0
    weights = mx.load(path)
    model.load_weights(list(weights.items()))
    print(f"Resumed from step {meta['step']} (loss {meta['loss']:.4f})")
    return meta["step"]


def compute_val_loss(
    model: LysaModel,
    val_data: np.ndarray,
    n_batches: int = 10
) -> float:
    """Estimate validation loss over n_batches random batches."""
    losses = []
    for _ in range(n_batches):
        x, y = get_batch(val_data, BATCH_SIZE, CONTEXT_LEN)
        _, loss = model(x, y)
        losses.append(loss.item())
    return float(np.mean(losses))


def train():
    print("Loading tokenizer...")
    tokenizer = load_tokenizer()

    print("Loading and tokenizing dataset...")
    train_data, val_data = tokenize_dataset(tokenizer)

    print(f"Initializing lysa {MODEL_VERSION} model...")
    model, config = build_model(MODEL_VERSION)
    params = sum(v.size for v in model.parameters().values())
    print(f"Parameters: {params:,} ({params/1e6:.1f}M)")

    start_step = load_latest_checkpoint(model)

    optimizer = optim.AdamW(
        learning_rate=cosine_lr(start_step),
        weight_decay=WEIGHT_DECAY,
        betas=[0.9, 0.95],
        eps=1e-8
    )

    # Compile loss+grad function for MLX (runs on Metal GPU)
    def loss_fn(model, x, y):
        _, loss = model(x, y)
        return loss

    loss_and_grad = nn.value_and_grad(model, loss_fn)

    print(f"\nStarting training from step {start_step}...")
    print(f"Total steps: {MAX_STEPS:,} | Batch size: {BATCH_SIZE} | "
          f"Context: {CONTEXT_LEN}")
    print(f"Checkpoints every {SAVE_EVERY} steps | "
          f"Eval every {EVAL_EVERY} steps\n")

    t0 = time.time()
    for step in range(start_step, MAX_STEPS):

        # Update learning rate
        lr = cosine_lr(step)
        optimizer.learning_rate = lr

        # Forward + backward pass
        x, y = get_batch(train_data, BATCH_SIZE, CONTEXT_LEN)
        loss, grads = loss_and_grad(model, x, y)

        # Gradient clipping
        grads = optim.clip_grad_norm(grads, GRAD_CLIP)

        # Weight update
        optimizer.update(model, grads)
        mx.eval(model.parameters(), optimizer.state)

        # Logging
        if step % LOG_EVERY == 0:
            dt = time.time() - t0
            steps_done = step - start_step + 1
            steps_per_sec = steps_done / dt if dt > 0 else 0
            eta_hours = (MAX_STEPS - step) / steps_per_sec / 3600 \
                        if steps_per_sec > 0 else 0
            print(f"step {step:6d} | loss {loss.item():.4f} | "
                  f"lr {lr:.2e} | "
                  f"{steps_per_sec:.1f} steps/s | "
                  f"ETA {eta_hours:.0f}h {(eta_hours % 1)*60:.0f}m")
            t0 = time.time()

        # Validation
        if step % EVAL_EVERY == 0 and step > 0:
            val_loss = compute_val_loss(model, val_data)
            print(f"  >>> Val loss: {val_loss:.4f} <<<")

        # Checkpoint
        if step % SAVE_EVERY == 0 and step > 0:
            save_checkpoint(model, optimizer, step, loss.item())

    print("\nTraining complete.")
    save_checkpoint(model, optimizer, MAX_STEPS, loss.item())


if __name__ == "__main__":
    train()
