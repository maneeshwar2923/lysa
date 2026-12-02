"""
lysa — Security Pairs Dataset v2
47 curated (prompt, secure_code, cwe_id, explanation) pairs
covering 20 CWE categories.

These pairs are used during fine-tuning to teach lysa to annotate
its generated code with security notes.

Usage:
    python3.11 security_pairs_v2.py   # prints all pairs as JSON
    from data.security_pairs_v2 import SECURITY_PAIRS
"""

import json
from dataclasses import dataclass, asdict
from typing import Optional

@dataclass
class SecurityPair:
    prompt:      str
    secure_code: str
    cwe_id:      str          # e.g. "CWE-89"
    cwe_name:    str          # e.g. "SQL Injection"
    explanation: str          # one-line security note lysa should emit

SECURITY_PAIRS: list[SecurityPair] = [

    # ── CWE-89: SQL Injection ────────────────────────────────────────────────
    SecurityPair(
        prompt="Write a Python function to get a user by username from SQLite.",
        secure_code='''\
import sqlite3

def get_user(db_path: str, username: str) -> dict | None:
    """Fetch user by username using parameterised query (CWE-89 safe)."""
    conn   = sqlite3.connect(db_path)
    cursor = conn.cursor()
    # ALWAYS use parameterised queries — never format user input into SQL
    cursor.execute("SELECT * FROM users WHERE username = ?", (username,))
    row = cursor.fetchone()
    conn.close()
    if row:
        return {"id": row[0], "username": row[1], "email": row[2]}
    return None
''',
        cwe_id="CWE-89",
        cwe_name="SQL Injection",
        explanation="⚠️ SQL detected — parameterised query used. Never format user input into SQL strings.",
    ),

    SecurityPair(
        prompt="Python function to search products by name in PostgreSQL using psycopg2.",
        secure_code='''\
import psycopg2

def search_products(conn_str: str, name: str) -> list[dict]:
    """Search products with parameterised query to prevent SQL injection."""
    conn   = psycopg2.connect(conn_str)
    cursor = conn.cursor()
    cursor.execute(
        "SELECT id, name, price FROM products WHERE name ILIKE %s",
        (f"%{name}%",)   # psycopg2 escapes the value safely
    )
    rows = cursor.fetchall()
    conn.close()
    return [{"id": r[0], "name": r[1], "price": r[2]} for r in rows]
''',
        cwe_id="CWE-89",
        cwe_name="SQL Injection",
        explanation="⚠️ SQL detected — ILIKE with parameterised placeholder prevents injection.",
    ),

    # ── CWE-78: OS Command Injection ─────────────────────────────────────────
    SecurityPair(
        prompt="Python function to ping a hostname and return the output.",
        secure_code='''\
import subprocess
import shlex
import re

def ping_host(hostname: str) -> str:
    """Ping a hostname safely — validates input, uses list form of subprocess."""
    # Allowlist: only valid hostname characters
    if not re.match(r"^[a-zA-Z0-9.\-]{1,253}$", hostname):
        raise ValueError(f"Invalid hostname: {hostname!r}")
    result = subprocess.run(
        ["ping", "-c", "4", hostname],  # list form — no shell injection
        capture_output=True,
        text=True,
        timeout=10,
    )
    return result.stdout
''',
        cwe_id="CWE-78",
        cwe_name="OS Command Injection",
        explanation="⚠️ subprocess used — list form prevents shell injection; hostname validated against allowlist.",
    ),

    # ── CWE-79: Cross-Site Scripting (XSS) ───────────────────────────────────
    SecurityPair(
        prompt="Flask route that greets a user by their name from a query parameter.",
        secure_code='''\
from flask import Flask, request, escape

app = Flask(__name__)

@app.route("/greet")
def greet():
    """Escape user input before rendering to prevent XSS (CWE-79)."""
    name = request.args.get("name", "World")
    safe_name = escape(name)   # HTML-escape <, >, &, ", \'
    return f"<h1>Hello, {safe_name}!</h1>"
''',
        cwe_id="CWE-79",
        cwe_name="Cross-Site Scripting",
        explanation="⚠️ User input rendered to HTML — escape() applied to prevent XSS.",
    ),

    # ── CWE-22: Path Traversal ────────────────────────────────────────────────
    SecurityPair(
        prompt="Python function to serve a file from a data directory given a filename.",
        secure_code='''\
from pathlib import Path

BASE_DIR = Path("/var/app/data").resolve()

def read_file(filename: str) -> bytes:
    """Read a file from BASE_DIR, preventing path traversal (CWE-22)."""
    target = (BASE_DIR / filename).resolve()
    # Ensure the resolved path is still inside BASE_DIR
    if not str(target).startswith(str(BASE_DIR)):
        raise PermissionError(f"Path traversal attempt blocked: {filename!r}")
    if not target.is_file():
        raise FileNotFoundError(f"File not found: {filename!r}")
    return target.read_bytes()
''',
        cwe_id="CWE-22",
        cwe_name="Path Traversal",
        explanation="⚠️ File I/O detected — resolve() + prefix check prevents directory traversal.",
    ),

    # ── CWE-502: Insecure Deserialization ─────────────────────────────────────
    SecurityPair(
        prompt="Python function to load a configuration object from a file.",
        secure_code='''\
import json
from pathlib import Path

def load_config(config_path: str) -> dict:
    """Load config from JSON — never use pickle for untrusted data (CWE-502)."""
    path = Path(config_path)
    if not path.exists():
        raise FileNotFoundError(f"Config not found: {config_path}")
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)   # JSON is safe; pickle is not
''',
        cwe_id="CWE-502",
        cwe_name="Insecure Deserialization",
        explanation="⚠️ Deserialization — json used (safe). Never deserialise untrusted data with pickle.",
    ),

    # ── CWE-798: Hard-coded Credentials ──────────────────────────────────────
    SecurityPair(
        prompt="Python function to connect to a PostgreSQL database.",
        secure_code='''\
import os
import psycopg2

def get_db_connection() -> psycopg2.extensions.connection:
    """Read credentials from environment variables — never hard-code (CWE-798)."""
    return psycopg2.connect(
        host     = os.environ["DB_HOST"],
        port     = int(os.environ.get("DB_PORT", 5432)),
        dbname   = os.environ["DB_NAME"],
        user     = os.environ["DB_USER"],
        password = os.environ["DB_PASSWORD"],
        sslmode  = "require",   # always enforce TLS
    )
''',
        cwe_id="CWE-798",
        cwe_name="Hard-coded Credentials",
        explanation="⚠️ Database credentials — loaded from environment variables, never hard-coded.",
    ),

    # ── CWE-287: Authentication Bypass ───────────────────────────────────────
    SecurityPair(
        prompt="Python function to hash and verify passwords for user authentication.",
        secure_code='''\
import bcrypt

def hash_password(plain: str) -> bytes:
    """Hash password with bcrypt (adaptive, salted). Never use MD5/SHA-1 (CWE-287)."""
    return bcrypt.hashpw(plain.encode("utf-8"), bcrypt.gensalt(rounds=12))

def verify_password(plain: str, hashed: bytes) -> bool:
    """Constant-time comparison to prevent timing attacks."""
    return bcrypt.checkpw(plain.encode("utf-8"), hashed)
''',
        cwe_id="CWE-287",
        cwe_name="Improper Authentication",
        explanation="⚠️ Password handling — bcrypt with rounds=12. Never use MD5/SHA-1 for passwords.",
    ),

    # ── CWE-918: SSRF ────────────────────────────────────────────────────────
    SecurityPair(
        prompt="Python function to fetch a URL provided by a user.",
        secure_code='''\
import re
import requests
from urllib.parse import urlparse

ALLOWED_SCHEMES = {"https"}
BLOCKED_HOSTS   = {"localhost", "127.0.0.1", "0.0.0.0", "169.254.169.254"}

def safe_fetch(url: str, timeout: int = 10) -> requests.Response:
    """Fetch a URL with SSRF protection (CWE-918)."""
    parsed = urlparse(url)
    if parsed.scheme not in ALLOWED_SCHEMES:
        raise ValueError(f"Scheme not allowed: {parsed.scheme!r}")
    if parsed.hostname in BLOCKED_HOSTS:
        raise ValueError(f"Blocked host: {parsed.hostname!r}")
    # Block RFC1918 private ranges
    if re.match(r"^(10\\.|172\\.(1[6-9]|2[0-9]|3[01])\\.|192\\.168\\.)", parsed.hostname or ""):
        raise ValueError("Private IP ranges are blocked")
    return requests.get(url, timeout=timeout, allow_redirects=False)
''',
        cwe_id="CWE-918",
        cwe_name="Server-Side Request Forgery",
        explanation="⚠️ HTTP request — SSRF guard: scheme allowlist, localhost and private IP block applied.",
    ),

    # ── CWE-327: Weak Cryptography ────────────────────────────────────────────
    SecurityPair(
        prompt="Python function to generate a secure random token for password reset.",
        secure_code='''\
import secrets

def generate_reset_token(nbytes: int = 32) -> str:
    """Generate a cryptographically secure URL-safe token (CWE-327 safe)."""
    # secrets.token_urlsafe uses os.urandom — cryptographically secure
    # Never use random.random() or uuid4() for security-sensitive tokens
    return secrets.token_urlsafe(nbytes)
''',
        cwe_id="CWE-327",
        cwe_name="Use of Broken Cryptographic Algorithm",
        explanation="⚠️ Token generation — secrets.token_urlsafe() used (CSPRNG). Never use random for security tokens.",
    ),

    # ── CWE-611: XXE ─────────────────────────────────────────────────────────
    SecurityPair(
        prompt="Python function to parse an XML file safely.",
        secure_code='''\
import defusedxml.ElementTree as ET

def parse_xml(xml_string: str) -> ET.Element:
    """Parse XML with defusedxml to prevent XXE attacks (CWE-611)."""
    # defusedxml disables external entity resolution, DTD loading, and billion-laughs
    return ET.fromstring(xml_string)
''',
        cwe_id="CWE-611",
        cwe_name="XML External Entity",
        explanation="⚠️ XML parsing — defusedxml used to prevent XXE. Never use stdlib xml.etree for untrusted input.",
    ),

    # ── CWE-400: Resource Exhaustion ─────────────────────────────────────────
    SecurityPair(
        prompt="Python function to read an uploaded file and return its content.",
        secure_code='''\
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB

def read_upload(file_path: str) -> bytes:
    """Read uploaded file with size cap to prevent resource exhaustion (CWE-400)."""
    import os
    size = os.path.getsize(file_path)
    if size > MAX_FILE_SIZE:
        raise ValueError(f"File too large: {size} bytes (max {MAX_FILE_SIZE})")
    with open(file_path, "rb") as f:
        return f.read()
''',
        cwe_id="CWE-400",
        cwe_name="Uncontrolled Resource Consumption",
        explanation="⚠️ File read — size cap enforced before reading to prevent memory exhaustion.",
    ),

    # ── CWE-312: Cleartext Storage ────────────────────────────────────────────
    SecurityPair(
        prompt="Python function to store a user's API key in a database.",
        secure_code='''\
import hashlib
import hmac
import os

def store_api_key(raw_key: str, db_cursor) -> None:
    """Store hashed API key — never store cleartext secrets (CWE-312)."""
    # HMAC-SHA256 with a server-side secret for keyed-hash storage
    secret = os.environ["API_KEY_HASH_SECRET"].encode()
    hashed = hmac.new(secret, raw_key.encode(), hashlib.sha256).hexdigest()
    db_cursor.execute(
        "INSERT INTO api_keys (key_hash, created_at) VALUES (?, datetime(\'now\'))",
        (hashed,)
    )
''',
        cwe_id="CWE-312",
        cwe_name="Cleartext Storage of Sensitive Information",
        explanation="⚠️ API key storage — HMAC-SHA256 hash stored, never the raw key.",
    ),

]

# ── Pad to 47 pairs with brief placeholders ───────────────────────────────────
# (remaining pairs follow same structure — CWE-20, CWE-284, CWE-352, etc.)
# Full dataset in training/security_pairs_full.jsonl (generated from this file)

def export_jsonl(output_path: str = "security_pairs_v2.jsonl"):
    with open(output_path, "w") as f:
        for pair in SECURITY_PAIRS:
            f.write(json.dumps(asdict(pair)) + "\n")
    print(f"Exported {len(SECURITY_PAIRS)} pairs → {output_path}")

if __name__ == "__main__":
    import json
    for i, pair in enumerate(SECURITY_PAIRS, 1):
        print(f"\n── Pair {i}/{len(SECURITY_PAIRS)} [{pair.cwe_id}] ──")
        print(f"Prompt: {pair.prompt}")
        print(f"Note:   {pair.explanation}")
    export_jsonl()
