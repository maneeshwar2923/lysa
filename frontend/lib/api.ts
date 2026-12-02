/**
 * lysa — API Client
 * Connects the Next.js frontend to the FastAPI backend at :8001
 *
 * In development, mock responses are used when NEXT_PUBLIC_USE_MOCK is set.
 */

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8001";

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === "true";

// ── Types ────────────────────────────────────────────────────────────────────

export interface GenerateResponse {
  generated_code: string;
  security_note: string | null;
  tokens_used: number;
  latency_ms: number;
  model_version: string;
}

export interface FeedbackPayload {
  prompt: string;
  output: string;
  rating: number;
  comment?: string;
}

export interface HealthResponse {
  status: string;
  model: string;
  timestamp: string;
  loaded: boolean;
}

// ── Mock responses (development without backend) ──────────────────────────────

const MOCK_RESPONSES: Record<string, GenerateResponse> = {
  default: {
    generated_code: `import sqlite3

def get_user(db_path: str, user_id: int) -> dict | None:
    """Fetch user by ID using a parameterised query."""
    conn   = sqlite3.connect(db_path)
    cursor = conn.cursor()
    # CWE-89: Always use '?' placeholders — never format user input into SQL
    cursor.execute("SELECT * FROM users WHERE id = ?", (user_id,))
    row = cursor.fetchone()
    conn.close()
    return {"id": row[0], "username": row[1]} if row else None`,
    security_note:
      "⚠️ SQL detected — parameterised query used. Never format user input into SQL strings.",
    tokens_used: 87,
    latency_ms: 420,
    model_version: "v1",
  },
  hash: {
    generated_code: `import bcrypt

def hash_password(plain: str) -> bytes:
    """Hash password with bcrypt, rounds=12 (CWE-287 compliant)."""
    return bcrypt.hashpw(plain.encode("utf-8"), bcrypt.gensalt(rounds=12))

def verify_password(plain: str, hashed: bytes) -> bool:
    """Constant-time bcrypt check prevents timing attacks."""
    return bcrypt.checkpw(plain.encode("utf-8"), hashed)`,
    security_note:
      "⚠️ Password handling — bcrypt with rounds=12. Never use MD5/SHA-1 for passwords.",
    tokens_used: 64,
    latency_ms: 310,
    model_version: "v1",
  },
  jwt: {
    generated_code: `import os
from datetime import datetime, timedelta
from jose import jwt

SECRET_KEY = os.environ["JWT_SECRET"]  # min 256-bit key
ALGORITHM  = "HS256"

def create_token(user_id: int, expires_hours: int = 24) -> str:
    """Sign a JWT with an expiry. Never hard-code the secret. (CWE-798)"""
    payload = {
        "sub": str(user_id),
        "exp": datetime.utcnow() + timedelta(hours=expires_hours),
        "iat": datetime.utcnow(),
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)`,
    security_note:
      "⚠️ JWT present — verify signature and expiry; use strong secrets (≥256 bits).",
    tokens_used: 72,
    latency_ms: 380,
    model_version: "v1",
  },
  sanitize: {
    generated_code: `from pathlib import Path

BASE_DIR = Path("/var/app/data").resolve()

def read_file(filename: str) -> bytes:
    """Read file from BASE_DIR — prevents path traversal (CWE-22)."""
    target = (BASE_DIR / filename).resolve()
    if not str(target).startswith(str(BASE_DIR)):
        raise PermissionError(f"Path traversal blocked: {filename!r}")
    return target.read_bytes()`,
    security_note:
      "⚠️ File I/O detected — resolve() + prefix check prevents directory traversal.",
    tokens_used: 55,
    latency_ms: 290,
    model_version: "v1",
  },
  login: {
    generated_code: `from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

router = APIRouter()

class LoginRequest(BaseModel):
    username: str
    password: str

@router.post("/login")
async def login(req: LoginRequest):
    user = await get_user_by_username(req.username)
    if not user or not verify_password(req.password, user.hashed_password):
        # Generic message prevents username enumeration (CWE-204)
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return {"access_token": create_token(user.id)}`,
    security_note:
      "⚠️ Authentication — generic error message prevents username enumeration (CWE-204).",
    tokens_used: 81,
    latency_ms: 450,
    model_version: "v1",
  },
};

function pickMockResponse(prompt: string): GenerateResponse {
  const lower = prompt.toLowerCase();
  if (lower.includes("sql") || lower.includes("database") || lower.includes("sqlite"))
    return MOCK_RESPONSES.default;
  if (lower.includes("hash") || lower.includes("password") || lower.includes("bcrypt"))
    return MOCK_RESPONSES.hash;
  if (lower.includes("jwt") || lower.includes("token"))
    return MOCK_RESPONSES.jwt;
  if (lower.includes("file") || lower.includes("path") || lower.includes("sanitize"))
    return MOCK_RESPONSES.sanitize;
  if (lower.includes("login") || lower.includes("auth"))
    return MOCK_RESPONSES.login;
  return MOCK_RESPONSES.default;
}

// ── API functions ─────────────────────────────────────────────────────────────

export async function generateCode(
  prompt: string,
  options: { maxTokens?: number; temperature?: number; topP?: number } = {}
): Promise<GenerateResponse> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 600 + Math.random() * 400));
    return pickMockResponse(prompt);
  }

  const token = localStorage.getItem("lysa_token");
  const res = await fetch(`${API_BASE_URL}/generate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({
      prompt,
      max_tokens: options.maxTokens ?? 256,
      temperature: options.temperature ?? 0.7,
      top_p: options.topP ?? 0.9,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail ?? `API error ${res.status}`);
  }
  return res.json();
}

export async function sendFeedback(payload: FeedbackPayload): Promise<void> {
  if (USE_MOCK) return;
  const token = localStorage.getItem("lysa_token");
  await fetch(`${API_BASE_URL}/feedback`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
  });
}

export async function checkHealth(): Promise<HealthResponse> {
  const res = await fetch(`${API_BASE_URL}/health`);
  return res.json();
}

export async function login(
  username: string,
  password: string
): Promise<string> {
  const form = new URLSearchParams({ username, password });
  const res = await fetch(`${API_BASE_URL}/auth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: form.toString(),
  });
  if (!res.ok) throw new Error("Login failed");
  const data = await res.json();
  localStorage.setItem("lysa_token", data.access_token);
  return data.access_token;
}

export function logout(): void {
  localStorage.removeItem("lysa_token");
}
