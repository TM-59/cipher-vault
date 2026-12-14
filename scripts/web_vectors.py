# Copyright 2026 TM-59
"""Write web/vectors.json: the Python scoring of fixed secrets against all 1296 guesses.

The static browser version (web/rules.mjs) re-implements the scoring in JavaScript.
`node --test web/` checks it against this file, and tests/test_web_vectors.py checks that
the file still matches the Python domain, so the two rule sets cannot drift apart.
"""

import itertools
import json
import sys
from pathlib import Path

from cipher_vault.domain import Code, Scoring

SECRETS = ("0000", "0012", "0123", "1122", "2345", "3311", "4440", "5555")
OUT = Path(__file__).resolve().parent.parent / "web" / "vectors.json"


def every_code() -> list[Code]:
    """All 1296 codes in order 0000, 0001, ... 5555."""
    return [Code((a, b, c, d)) for a, b, c, d in itertools.product(range(6), repeat=4)]


def vectors() -> dict[str, str]:
    """For each secret, the exact and digit-only counts of every guess, as one digit pair each."""
    guesses = every_code()
    table: dict[str, str] = {}
    for text in SECRETS:
        secret = Code.parse(text)
        scored = (Scoring.score(secret, guess) for guess in guesses)
        table[text] = "".join(f"{f.exact}{f.partial}" for f in scored)
    return table


def render() -> str:
    """Return the file content: sorted keys, one secret per line."""
    return json.dumps(vectors(), indent=0, sort_keys=True) + "\n"


if __name__ == "__main__":
    OUT.write_text(render(), encoding="utf-8")
    sys.stdout.write(f"wrote {OUT.name}: {len(SECRETS)} secrets x 1296 guesses\n")
