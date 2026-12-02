"""
lysa — FastAPI Backend
Endpoints: /generate, /health, /feedback
Loads the trained lysa checkpoint and serves inference via Apple MLX.

Usage:
    uvicorn api.main:app --host 0.0.0.0 --port 8001 --reload

Requirements:
    pip install fastapi uvicorn mlx tokenizers pydantic python-jose[cryptography] passlib[bcrypt]
"""

import os
import sys
import time
import json
import logging
from pathlib import Path
from datetime import datetime, timedelta
from typing import Optional

import mlx.core as mx
import mlx.nn as nn
from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from pydantic import BaseModel, Field
from tokenizers import ByteLevelBPETokenizer
from passlib.context import CryptContext
from jose import JWTError, jwt

# ── Paths ────────────────────────────────────────────────────────────────────
ROOT_DIR       = Path(__file__).parent.parent
CHECKPOINT_DIR = ROOT_DIR / "checkpoints"
TOKENIZER_DIR  = ROOT_DIR / "tokenizer"
LATEST_FILE    = CHECKPOINT_DIR / "latest.json"

# ── Auth config ──────────────────────────────────────────────────────────────
SECRET_KEY     = os.environ.get("LYSA_SECRET_KEY", "change-me-in-production-32chars-min")
ALGORITHM      = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24   # 24 hours

# ── Generation defaults ───────────────────────────────────────────────────────
DEFAULT_MAX_TOKENS  = 256
DEFAULT_TEMPERATURE = 0.7
DEFAULT_TOP_P       = 0.9

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("lysa.api")

# ── App ──────────────────────────────────────────────────────────────────────
app = FastAPI(
    title="lysa API",
    description="Security-aware Python code generation LLM — CHRIST University Capstone",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],           # tighten in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Auth helpers ──────────────────────────────────────────────────────────────
pwd_context    = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme  = OAuth2PasswordBearer(tokenUrl="/auth/token", auto_error=False)

# In-memory user store (replace with PostgreSQL in production)
USERS_DB: dict[str, dict] = {}

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(minutes=15))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

def get_current_user(token: str = Depends(oauth2_scheme)) -> Optional[dict]:
    if not token:
        return None
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username = payload.get("sub")
        return USERS_DB.get(username)
    except JWTError:
        return None

# ── Model state (loaded lazily on first request) ──────────────────────────────
_model      = None
_tokenizer  = None
_config     = None

def load_model_and_tokenizer():
    global _model, _tokenizer, _config

    if _model is not None:
        return _model, _tokenizer, _config

    logger.info("Loading tokenizer...")
    sys.path.append(str(ROOT_DIR))
    from model.model import build_model, LysaConfig

    vocab_path  = str(TOKENIZER_DIR / "vocab.json")
    merges_path = str(TOKENIZER_DIR / "merges.txt")
    _tokenizer  = ByteLevelBPETokenizer(vocab_path, merges_path)
    _tokenizer.add_special_tokens(["<|endoftext|>", "<|pad|>"])

    logger.info("Loading model weights...")
    _model, _config = build_model("v2")

    if LATEST_FILE.exists():
        with open(LATEST_FILE) as f:
            meta = json.load(f)
        weights = mx.load(meta["path"])
        _model.load_weights(list(weights.items()))
        logger.info(f"Loaded checkpoint from step {meta['step']}")
    else:
        logger.warning("No checkpoint found — using random weights (for dev/testing)")

    return _model, _tokenizer, _config


# ── Pydantic schemas ──────────────────────────────────────────────────────────
class GenerateRequest(BaseModel):
    prompt:      str   = Field(..., description="The Python coding prompt")
    max_tokens:  int   = Field(DEFAULT_MAX_TOKENS, ge=1, le=1024)
    temperature: float = Field(DEFAULT_TEMPERATURE, ge=0.0, le=2.0)
    top_p:       float = Field(DEFAULT_TOP_P, ge=0.0, le=1.0)

class GenerateResponse(BaseModel):
    generated_code: str
    security_note:  Optional[str]
    tokens_used:    int
    latency_ms:     float
    model_version:  str = "v2"

class FeedbackRequest(BaseModel):
    prompt:    str
    output:    str
    rating:    int   = Field(..., ge=1, le=5, description="1 (bad) to 5 (great)")
    comment:   Optional[str] = None

class RegisterRequest(BaseModel):
    username: str
    password: str
    email:    Optional[str] = None

class Token(BaseModel):
    access_token: str
    token_type:   str = "bearer"

# ── Inference helpers ─────────────────────────────────────────────────────────
def top_p_sampling(logits: mx.array, p: float = 0.9) -> int:
    """Nucleus (top-p) sampling."""
    probs      = mx.softmax(logits.flatten(), axis=-1)
    sorted_idx = mx.argsort(probs)[::-1]
    sorted_p   = probs[sorted_idx]
    cumsum     = mx.cumsum(sorted_p, axis=0)
    cutoff     = (cumsum - sorted_p) >= p
    sorted_p   = mx.where(cutoff, 0.0, sorted_p)
    sorted_p   = sorted_p / sorted_p.sum()
    # Sample
    r   = float(mx.random.uniform())
    cum = 0.0
    for i, prob in enumerate(sorted_p.tolist()):
        cum += prob
        if cum >= r:
            return int(sorted_idx[i].item())
    return int(sorted_idx[-1].item())

SECURITY_PATTERNS = {
    "sql":        "⚠️ SQL present — use parameterised queries; never format user input directly into SQL strings.",
    "eval":       "⚠️ eval()/exec() used — validate and sandbox all inputs; arbitrary code execution risk.",
    "subprocess": "⚠️ subprocess call detected — sanitise shell arguments; consider shlex.quote().",
    "open(":      "⚠️ File I/O detected — validate paths to prevent directory traversal (use Path.resolve()).",
    "pickle":     "⚠️ pickle used — never deserialise untrusted data; prefer json or msgpack.",
    "request":    "⚠️ HTTP request present — validate URLs and enforce allowlists to prevent SSRF.",
    "hash":       "⚠️ Hashing detected — use bcrypt/argon2 for passwords, never MD5/SHA-1.",
    "password":   "⚠️ Password handling — use bcrypt/argon2; never store plaintext.",
    "jwt":        "⚠️ JWT present — verify signature and expiry; use strong secrets (≥256 bits).",
}

def extract_security_note(code: str) -> Optional[str]:
    lower = code.lower()
    for keyword, note in SECURITY_PATTERNS.items():
        if keyword in lower:
            return note
    return None

def generate_code(prompt: str, max_tokens: int, temperature: float, top_p: float) -> tuple[str, int]:
    model, tokenizer, _ = load_model_and_tokenizer()

    ids  = tokenizer.encode(prompt).ids
    x    = mx.array([ids], dtype=mx.int32)
    generated = []

    eos_id = tokenizer.token_to_id("<|endoftext|>") or 0

    for _ in range(max_tokens):
        logits, _ = model(x)
        next_logits = logits[0, -1, :] / max(temperature, 1e-8)
        next_id = top_p_sampling(next_logits, top_p)
        generated.append(next_id)
        if next_id == eos_id:
            break
        x = mx.concatenate([x, mx.array([[next_id]])], axis=1)

    output_text = tokenizer.decode(generated)
    return output_text, len(generated)


# ── Routes ────────────────────────────────────────────────────────────────────

@app.on_event("startup")
async def startup_event():
    logger.info("lysa API starting — model loads on first /generate request")


@app.get("/health")
async def health():
    return {
        "status":    "ok",
        "model":     "lysa-v2",
        "timestamp": datetime.utcnow().isoformat(),
        "loaded":    _model is not None,
    }


@app.post("/auth/register")
async def register(req: RegisterRequest):
    if req.username in USERS_DB:
        raise HTTPException(status_code=400, detail="Username already registered")
    USERS_DB[req.username] = {
        "username":        req.username,
        "email":           req.email,
        "hashed_password": hash_password(req.password),
        "created_at":      datetime.utcnow().isoformat(),
    }
    return {"message": "User registered successfully"}


@app.post("/auth/token", response_model=Token)
async def login(form_data: OAuth2PasswordRequestForm = Depends()):
    user = USERS_DB.get(form_data.username)
    if not user or not verify_password(form_data.password, user["hashed_password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    token = create_access_token(
        data={"sub": form_data.username},
        expires_delta=timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    return {"access_token": token, "token_type": "bearer"}


@app.post("/generate", response_model=GenerateResponse)
async def generate(
    req:          GenerateRequest,
    current_user: Optional[dict] = Depends(get_current_user)
):
    if not req.prompt.strip():
        raise HTTPException(status_code=422, detail="Prompt cannot be empty")

    t0 = time.time()
    try:
        code, n_tokens = generate_code(
            req.prompt, req.max_tokens, req.temperature, req.top_p
        )
    except Exception as e:
        logger.error(f"Generation error: {e}")
        raise HTTPException(status_code=500, detail=f"Generation failed: {str(e)}")

    latency = (time.time() - t0) * 1000
    note    = extract_security_note(code)

    logger.info(
        f"Generated {n_tokens} tokens in {latency:.0f}ms "
        f"{'(authenticated)' if current_user else '(anonymous)'}"
    )

    return GenerateResponse(
        generated_code = code,
        security_note  = note,
        tokens_used    = n_tokens,
        latency_ms     = round(latency, 1),
    )


@app.post("/feedback")
async def feedback(
    req:          FeedbackRequest,
    current_user: Optional[dict] = Depends(get_current_user)
):
    entry = {
        "timestamp":  datetime.utcnow().isoformat(),
        "user":       current_user["username"] if current_user else "anonymous",
        "prompt":     req.prompt,
        "output":     req.output,
        "rating":     req.rating,
        "comment":    req.comment,
    }
    # Append to JSONL feedback log
    feedback_path = ROOT_DIR / "data" / "feedback.jsonl"
    feedback_path.parent.mkdir(parents=True, exist_ok=True)
    with open(feedback_path, "a") as f:
        f.write(json.dumps(entry) + "\n")

    logger.info(f"Feedback logged — rating {req.rating}/5")
    return {"message": "Feedback recorded — thank you!"}


@app.get("/")
async def root():
    return {
        "name":        "lysa",
        "description": "Security-aware Python code generation LLM",
        "version":     "v2",
        "docs":        "/docs",
        "endpoints":   ["/generate", "/health", "/feedback", "/auth/register", "/auth/token"],
    }
