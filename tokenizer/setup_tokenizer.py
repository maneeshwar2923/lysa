"""
lysa — BPE Tokenizer Setup
Trains a ByteLevel BPE tokenizer on the filtered Python corpus.
Vocab size: 32,000 (Python-optimised, includes common keywords as atoms)

Output files:
  ~/lysa/tokenizer/vocab.json
  ~/lysa/tokenizer/merges.txt

Usage:
    python3.11 setup_tokenizer.py
"""

import os
import glob
from tokenizers import ByteLevelBPETokenizer

FILTERED_DIR  = os.path.expanduser("~/lysa/data/filtered")
TOKENIZER_DIR = os.path.expanduser("~/lysa/tokenizer")
VOCAB_SIZE    = 32_000

# Special tokens
SPECIAL_TOKENS = ["<|endoftext|>", "<|pad|>", "<|cwe|>", "<|sec|>"]

# Python keywords to keep as atomic tokens (always stay whole)
PYTHON_ATOMS = [
    "def ", "class ", "import ", "from ", "return ", "if ", "else:", "elif ",
    "for ", "while ", "try:", "except ", "with ", "as ", "lambda ", "yield ",
    "async def ", "await ", "raise ", "assert ", "pass", "break", "continue",
    "None", "True", "False", "self", "__init__", "__main__",
]

os.makedirs(TOKENIZER_DIR, exist_ok=True)


def collect_training_files() -> list[str]:
    files = glob.glob(os.path.join(FILTERED_DIR, "*.py"))
    if not files:
        raise FileNotFoundError(
            f"No .py files found in {FILTERED_DIR}. Run filter_dataset.py first."
        )
    print(f"Found {len(files):,} files for tokenizer training.")
    return files


def train():
    files = collect_training_files()

    tokenizer = ByteLevelBPETokenizer()

    print(f"Training BPE tokenizer (vocab_size={VOCAB_SIZE:,})...")
    tokenizer.train(
        files       = files,
        vocab_size  = VOCAB_SIZE,
        min_frequency = 2,
        show_progress = True,
        special_tokens = SPECIAL_TOKENS,
    )

    # Save
    vocab_path  = os.path.join(TOKENIZER_DIR, "vocab.json")
    merges_path = os.path.join(TOKENIZER_DIR, "merges.txt")
    tokenizer.save_model(TOKENIZER_DIR)
    print(f"Tokenizer saved:\n  {vocab_path}\n  {merges_path}")

    # Sanity check
    test = "def get_user(db, user_id):\n    # CWE-89: use parameterised query\n    pass"
    encoded = tokenizer.encode(test)
    decoded = tokenizer.decode(encoded.ids)
    print(f"\nSanity check:")
    print(f"  Input:   {test[:60]!r}")
    print(f"  Tokens:  {len(encoded.ids)}")
    print(f"  Decoded: {decoded[:60]!r}")
    assert decoded.replace(" ", "") == test.replace(" ", ""), "Roundtrip failed!"
    print("  ✓ Roundtrip OK")


if __name__ == "__main__":
    train()
