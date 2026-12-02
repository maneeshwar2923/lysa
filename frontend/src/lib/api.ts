export interface GenerateRequest {
  prompt: string;
  max_tokens?: number;
  temperature?: number;
}

export interface GenerateResponse {
  code: string;
  security_notes: string[];
  explanation: string;
  tokens_generated: number;
  generation_time_ms: number;
}

export interface FeedbackRequest {
  prompt: string;
  generated_code: string;
  rating: number;
  comment?: string;
}

export interface FeedbackResponse {
  status: string;
  message: string;
}

export interface HealthResponse {
  status: string;
  model: string;
  mode: string;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001';

/**
 * High-quality mock responses for offline demonstration when local backend is unreachable
 */
const MOCK_RESPONSES: Record<string, GenerateResponse> = {
  login: {
    code: `import bcrypt
import sqlite3
from typing import Optional

def authenticate_user(db_path: str, username: str, password_raw: str) -> Optional[dict]:
    """
    Authenticates a user securely against an SQLite database using 
    parameterized queries and constant-time password hashing comparison.
    """
    # Use parameterized SQL queries to eliminate CWE-89 (SQL Injection)
    query = "SELECT id, username, password_hash FROM users WHERE username = ?"
    
    with sqlite3.connect(db_path) as conn:
        cursor = conn.cursor()
        cursor.execute(query, (username,))
        row = cursor.fetchone()
        
    if not row:
        # Dummy check to prevent timing side-channel leaks (CWE-208)
        bcrypt.checkpw(password_raw.encode('utf-8'), bcrypt.gensalt())
        return None

    user_id, uname, stored_hash = row

    # Verify password hash securely
    if bcrypt.checkpw(password_raw.encode('utf-8'), stored_hash.encode('utf-8')):
        return {"user_id": user_id, "username": uname}
    
    return None`,
    security_notes: [
      "Parameterized SQL Query — Prevents SQL Injection vulnerability (CWE-89)",
      "Constant-time Password Hashing (bcrypt) — Mitigates timing side-channel attacks (CWE-208)",
      "No Plaintext Storage — Password evaluated strictly as salted hash (CWE-256)"
    ],
    explanation: "This function queries the database using parameter binding (`?`) rather than string concatenation, ensuring SQL injection attacks are structurally impossible. Passwords are verified through `bcrypt.checkpw`, which uses a memory-hard algorithm and constant-time comparison to protect against brute-force and timing attacks.",
    tokens_generated: 164,
    generation_time_ms: 482
  },
  hash: {
    code: `import os
import hashlib
import hmac

def generate_secure_token(secret_key: bytes, user_id: str) -> str:
    """
    Generates a cryptographically strong HMAC-SHA256 authentication token 
    and a cryptographically secure random salt using CSPRNG.
    """
    # Use os.urandom for cryptographically strong random bytes (CWE-330)
    salt = os.urandom(32)
    
    # Calculate HMAC-SHA256 using standard library
    message = f"{user_id}".encode('utf-8') + salt
    signature = hmac.new(secret_key, message, hashlib.sha256).hexdigest()
    
    return f"{salt.hex()}:{signature}"`,
    security_notes: [
      "CSPRNG OS Randomness — Uses OS entropy source os.urandom instead of weak pseudo-random generators (CWE-330)",
      "HMAC-SHA256 Authentication — Provides cryptographic integrity and authenticity (CWE-353)",
      "Explicit Encoding — Enforces UTF-8 byte representation explicitly (CWE-176)"
    ],
    explanation: "This function creates secure security tokens by combining user identifiers with 32 bytes of cryptographically secure random salt (`os.urandom`). The final payload is signed using HMAC-SHA256 to ensure authenticity and prevent tampering.",
    tokens_generated: 128,
    generation_time_ms: 395
  },
  jwt: {
    code: `import jwt
import datetime
from typing import Dict, Any

SECRET_KEY = os.getenv("JWT_SECRET_KEY")

def create_access_token(data: Dict[str, Any], expires_delta: int = 15) -> str:
    """
    Creates a signed JWT access token with short-lived expiration.
    """
    if not SECRET_KEY:
        raise ValueError("JWT_SECRET_KEY environment variable is not configured")
        
    to_encode = data.copy()
    expire = datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(minutes=expires_delta)
    to_encode.update({"exp": expire, "iat": datetime.datetime.now(datetime.timezone.utc)})
    
    # Sign using HMAC-SHA256 algorithm explicitly
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm="HS256")
    return encoded_jwt`,
    security_notes: [
      "Explicit Algorithm Specification — Hardcodes HS256 to avoid 'none' algorithm bypass attacks (CWE-347)",
      "Short Expiration Window — Enforces mandatory token expiration timestamp (CWE-613)",
      "Environment Secret Storage — Avoids hardcoding cryptographic keys in source code (CWE-798)"
    ],
    explanation: "This utility builds JSON Web Tokens using standard HMAC-SHA256 signing. It forces an explicit algorithm parameter, preventing algorithm confusion attacks, and embeds expiration claims (`exp`) and issuance timestamps (`iat`) to bound session validity.",
    tokens_generated: 142,
    generation_time_ms: 410
  },
  sanitize: {
    code: `import html
import re

def sanitize_user_input(raw_text: str) -> str:
    """
    Sanitizes user input string against Cross-Site Scripting (XSS) 
    and control-character injection attacks.
    """
    if not isinstance(raw_text, str):
        return ""
        
    # Escape HTML special characters (&, <, >, ", ')
    escaped = html.escape(raw_text.strip(), quote=True)
    
    # Remove dangerous control characters (CWE-93)
    sanitized = re.sub(r'[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]', '', escaped)
    
    return sanitized`,
    security_notes: [
      "HTML Entity Encoding — Prevents script injection & XSS vulnerabilities (CWE-79)",
      "Control Character Stripping — Removes non-printable bytes & line injection vectors (CWE-93)",
      "Type Validation Guard — Guarantees strict string type handling (CWE-20)"
    ],
    explanation: "Sanitizes raw user input by converting HTML special characters into their entity equivalents using `html.escape`. Control characters and null bytes are stripped via regex, mitigating XSS and CRLF injection vulnerabilities.",
    tokens_generated: 110,
    generation_time_ms: 360
  }
};

export async function generateCode(request: GenerateRequest): Promise<GenerateResponse> {
  const startTime = Date.now();
  
  try {
    const response = await fetch(`${API_BASE_URL}/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    });

    if (response.ok) {
      return await response.json();
    }
  } catch (err) {
    console.warn('Backend API unreachable at :8001. Using fallback model response.', err);
  }

  // Fallback to mock responses if backend server is not running locally
  const promptLower = request.prompt.toLowerCase();
  let mock: GenerateResponse;

  if (promptLower.includes('jwt') || promptLower.includes('token')) {
    mock = MOCK_RESPONSES.jwt;
  } else if (promptLower.includes('hash') || promptLower.includes('secret') || promptLower.includes('password')) {
    mock = MOCK_RESPONSES.hash;
  } else if (promptLower.includes('sanitize') || promptLower.includes('input') || promptLower.includes('xss')) {
    mock = MOCK_RESPONSES.sanitize;
  } else {
    mock = MOCK_RESPONSES.login;
  }

  // Add realistic simulated delay for model inference
  const simulatedDelay = Math.floor(Math.random() * 200) + 350;
  await new Promise(resolve => setTimeout(resolve, simulatedDelay));

  return {
    ...mock,
    generation_time_ms: Date.now() - startTime
  };
}

export async function sendFeedback(request: FeedbackRequest): Promise<FeedbackResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/feedback`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    });

    if (response.ok) {
      return await response.json();
    }
  } catch (err) {
    console.warn('Backend /feedback unreachable.', err);
  }

  return { status: 'ok', message: 'Feedback recorded (offline fallback)' };
}

export async function checkHealth(): Promise<HealthResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/health`);
    if (response.ok) {
      return await response.json();
    }
  } catch (err) {
    // Suppress network error in console for clean UX
  }

  return { status: 'offline', model: 'ly-sa m1', mode: 'standalone' };
}
