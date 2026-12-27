# Cipher Vault contribution rules

- Python 3.14, uv, FastAPI and Pydantic. No dependency major-version caps.
- M1 establishes terminology, package boundaries and verification only.
- Domain rules use the Python standard library; they never import web or storage code.
- Application coordinates domain objects and ports; infrastructure implements ports.
- Presentation translates HTTP data; composition wires adapters from the package root.
- Run `make check` locally. Keep generated results, SQLite databases and credentials untracked.
- Use one issue and one small pull request per purpose. Do not add generated author signatures.
- CI runs lint, typing, architecture and unit checks on pull requests only.
- No containers, external artwork or external model services. The only deployment is the static browser
  version (`web/`, `make web` → `dist/`), which the owner's private site builds and serves behind an
  owner-only gate (M4 #4, 2026-12-14); this repository has no deploy script of its own.
- `web/rules.mjs` mirrors the domain rules in JavaScript. Change a rule in both places in the same pull
  request and regenerate `web/vectors.json` (`scripts/web_vectors.py`); `tests/test_web_vectors.py` and
  `node --test web/rules.test.mjs` fail on any drift.
- The words of the browser version live in `web/i18n.mjs` (English and Japanese); `web/i18n.test.mjs` compares the
  how-to-play text with the rules. `web/help.js` is a shared file: do not edit the copy.
- Keep `docs/theory` in step with the code: a new rule gets a page section, a figure and a table
  row in the same pull request; `make theory-figs` and `make theory-check` must pass, and the
  README's statement count (8) must match the table.
- Style: `make fmt` rewrites, `make check-style` = `make lint` (Ruff format check + every Ruff rule) and
  `make typecheck` (mypy strict). No ignore files, excludes or inline suppressions; fix the code. The only
  rules left out are the pairs Ruff marks incompatible (D203/D213, COM812) and S101 in tests (pytest asserts).
- Story playback controls (#15): there are no screens or story scenes. A pull request that adds a timed
  story scene adds skip, 2x fast-forward, 0.5x slow, pause and resume in the same pull request.

## Branches

- Work branch → pull request into `dev` (development and checks) → production only through a pull request from `dev` into `main` (merge commit). `main` is protected: pull request required, no force push, no deletion. Do not push to `main` directly.
