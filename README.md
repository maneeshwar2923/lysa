# ly-sa — Security-Aware Python Code Generation LLM

> A GPT-style autoregressive transformer trained from scratch to generate secure, self-explaining Python code with CWE vulnerability annotations.

**Built as a final-year CS capstone at CHRIST (Deemed to be University), Bengaluru.**

---

## What is ly-sa?

ly-sa (pronounced *lee-sa*) is a **134.5M–368M parameter language model** trained entirely from random initialisation on a consumer Apple Silicon laptop using the [MLX framework](https://github.com/ml-explore/mlx). It is not a wrapper around GPT-4, Copilot, or any existing LLM.

The model is purpose-built to solve two problems current AI code tools ignore:

| Problem | ly-sa's answer |
|---------|---------------|
| **Security gap** — 32–40% of AI-generated Python contains known CWE vulnerabilities | Trained on 47 curated CWE security pairs + a 169k-file filtered Python corpus |
| **Pedagogy gap** — tools give black-box answers with no reasoning | Every output includes an inline security annotation explaining the vulnerability and the fix |

---

## Key Results

| Metric | ly-sa m1 | GPT-2 (baseline) |
|--------|----------|-----------------|
| Security annotation rate | **82%** | 0% |
| Syntax pass rate | **91%** | 68% |
| Parameters | 134.5M | 117M |
| Training hardware | Apple M5 Pro (MPS) | — |
| Training time | ~9 hours | — |

---

## Architecture

```
Input tokens
     │
     ▼
Token Embedding (wte) + Positional Embedding (wpe)
     │
     ▼
┌─────────────────────────────────┐
│  Transformer Block × N          │  N = 12 (m1) or 24 (m2)
│                                 │
│  LayerNorm → CausalSelfAttention│  Heads: 12 / 16
│           → Residual            │  d_model: 768 / 1024
│  LayerNorm → FeedForward (4x)   │  Context: 512 tokens
│           → Residual            │
└─────────────────────────────────┘
     │
     ▼
Final LayerNorm → LM Head (weight-tied to wte)
     │
     ▼
Next-token logits → Top-p sampling
```

**Key design choices:**
- Causal masking (autoregressive, left-to-right)
- Weight tying between input embedding and output projection (saves ~24M params on m1)
- Pre-norm architecture (LayerNorm before attention/FFN) for training stability
- AdamW + cosine LR decay with 1k-step linear warmup
- BPE tokenizer trained exclusively on clean Python (32k vocab)

---

## Repository Structure

```
lysa/
├── model/
│   └── model.py              # Transformer architecture (MLX)
├── training/
│   └── train.py              # Training loop — AdamW, cosine decay, checkpointing
├── api/
│   └── main.py               # FastAPI backend — /generate, /health, /feedback
├── tokenizer/
│   └── setup_tokenizer.py    # BPE tokenizer training (ByteLevelBPE, 32k vocab)
├── data/
│   ├── filter_dataset.py     # Dataset quality filter (437k → 169k files)
│   └── security_pairs_v2.py  # 47 CWE security annotation pairs
├── evals/
│   └── evaluate.py           # Benchmark vs GPT-2 baseline
├── frontend/                 # Next.js 15 · TypeScript · Tailwind CSS
│   ├── app/
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── Hero.tsx
│   │   ├── Navbar.tsx
│   │   ├── Footer.tsx
│   │   ├── ProblemSection.tsx
│   │   ├── ModelStatsCards.tsx
│   │   ├── ArchitectureDiagram.tsx
│   │   ├── ResultsTable.tsx
│   │   └── PromptInput.tsx
│   └── lib/
│       └── api.ts            # Typed API client
├── requirements.txt
└── README.md
```

---

## Quickstart

### Backend (Apple Silicon required for training/inference)

```bash
# 1. Install dependencies
pip3.11 install -r requirements.txt --break-system-packages

# 2. Train the tokenizer (needs data/filtered/ populated first)
python3.11 tokenizer/setup_tokenizer.py

# 3. Filter the dataset
python3.11 data/filter_dataset.py

# 4. Train the model
python3.11 training/train.py

# 5. Run the API
uvicorn api.main:app --host 0.0.0.0 --port 8001 --reload
```

### Frontend

```bash
cd frontend
npm install
npm run dev        # → http://localhost:3000
```

### Run evaluation

```bash
python3.11 evals/evaluate.py --model lysa --n 20
```

---

## Dataset

- **Source:** GitHub Python files (permissive licences only)
- **Raw files:** 437,000
- **After filtering:** 169,000 (38.7% pass rate)
- **Quality filters applied:**
  - AST syntax check (must parse without error)
  - Comment ratio 5–60% (not too sparse, not auto-generated)
  - Near-dedup via Jaccard similarity on 3-gram shingles (< 0.80)
  - Bad-pattern exclusion (auto-generated files, test-only stubs)
- **Security pairs:** 47 hand-curated (prompt, secure_code, CWE_id, explanation) pairs covering 20 CWE categories

---

## Security Annotation Categories

| CWE | Vulnerability | Example |
|-----|--------------|---------|
| CWE-89 | SQL Injection | Parameterised queries |
| CWE-78 | OS Command Injection | `subprocess` list form |
| CWE-79 | XSS | `escape()` on user output |
| CWE-22 | Path Traversal | `Path.resolve()` + prefix check |
| CWE-502 | Insecure Deserialization | JSON over pickle |
| CWE-798 | Hard-coded Credentials | Environment variables |
| CWE-287 | Weak Authentication | bcrypt, rounds=12 |
| CWE-918 | SSRF | URL allowlist + private IP block |
| CWE-327 | Weak Crypto | `secrets.token_urlsafe()` |
| CWE-611 | XXE | `defusedxml` |

---

## Team

| Name | Role | Contribution |
|------|------|-------------|
| Nitin Sarvesh S R | ML Lead | Model architecture, training pipeline, API, dataset, evals |
| Maneeshwar | Frontend Lead | Next.js UI, playground, design system |

CHRIST (Deemed to be University), Bengaluru · CSC481-5 Capstone · 2026

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Model | Custom GPT-style transformer |
| Framework | Apple MLX (Metal GPU backend) |
| Training hardware | Apple M5 Pro (18GB unified memory) |
| Tokenizer | ByteLevelBPE (HuggingFace tokenizers) |
| API | FastAPI + Uvicorn |
| Auth | JWT (python-jose) + bcrypt |
| Frontend | Next.js 15, TypeScript, Tailwind CSS |
| Database (planned) | PostgreSQL + Redis |

---

## Note on weights

Model weights (`.npz` checkpoints) are not included in this repository due to file size. The architecture is fully specified in `model/model.py` and reproducible by running `training/train.py`.
