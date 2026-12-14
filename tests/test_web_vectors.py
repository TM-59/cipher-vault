# Copyright 2026 TM-59
"""web/vectors.json, which the browser rules are checked against, still matches the domain."""

import importlib.util
from pathlib import Path
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from types import ModuleType

ROOT = Path(__file__).resolve().parent.parent
SCRIPT = ROOT / "scripts" / "web_vectors.py"
SECRET_COUNT = 8
PAIRS = 1296


def load_script() -> ModuleType:
    """Load scripts/web_vectors.py as a module (scripts/ is not a package)."""
    spec = importlib.util.spec_from_file_location("web_vectors", SCRIPT)
    assert spec is not None
    assert spec.loader is not None
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def test_saved_vectors_match_the_python_scoring() -> None:
    """Regenerating the vectors gives the saved file byte for byte."""
    module = load_script()
    assert (ROOT / "web" / "vectors.json").read_text(encoding="utf-8") == module.render()


def test_vectors_cover_every_guess_for_each_secret() -> None:
    """Eight secrets, each with one exact/digit-only pair for all 1296 guesses."""
    module = load_script()
    table = module.vectors()
    assert len(table) == SECRET_COUNT
    assert all(len(pairs) == 2 * PAIRS for pairs in table.values())
