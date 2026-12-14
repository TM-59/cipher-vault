# Requirements and verification

- REQ-HEALTH: GET /health returns status ok through the FastAPI/Pydantic adapter.
- REQ-CORE: domain and application use cases import with third-party packages disabled.
- REQ-LAYERS: imports point inward, adapters remain independent, core excludes web libraries.
  Verified by `lint-imports`; intentionally forbidden imports must fail.

`make test` runs pytest only. `make check` adds lint, formatting, strict typing and
architecture checks. Each command has a 60-second execution budget; checks wait
when the one-minute system load exceeds 20. Execution is serial and uses no model,
external network, credentials, notifications or deployed resources.
JUnit and a summary are written to ignored `test-results/<run>/`, with the latest
summary also at `test-results/summary.json`. Failure/timeout results are retained.

Benchmarks, browser, visual, infrastructure and trace tests are deferred until
their respective gameplay, screen or deployment contracts exist. Domain tests
arrived in M2, SQLite integration in M3 and browser smoke remains for M4.

## M2: the pure domain

Standard library only; see `tests/test_domain.py`.

- REQ-CODE: a code is four digits from 0 to 5, repeats allowed, an immutable value;
  text input must be four plain digits; feedback counts must be possible.
- REQ-SCORE: exact matches are counted first, then remaining digits without reuse.
  A hand-written table of 16 cases, and 36 secrets against all 1296 guesses checked
  against an independent count.
- REQ-ROUND: at most eight guesses; a correct guess wins, including the eighth; an
  incorrect eighth exhausts; terminal rounds and invalid input change nothing; the
  GuessScored event carries the round identity, turn, guess, feedback and state, never
  the secret.

## M3: application and SQLite

- REQ-USECASE: start, guess and read use cases depend on a repository port; identity
  and code generation can be injected. Read results are DTOs that hide the secret
  while the round is active and reveal it only after it ends.
- REQ-PERSISTENCE: rounds and ordered guess history restore after reopening the
  SQLite repository; unknown rounds are reported explicitly.
- REQ-REVISION: a guess based on an outdated revision is rejected without replacing
  or appending to the current round.
- REQ-ATOMIC: state revision and guess event persist in one transaction; failed
  event insertion rolls back the state change.

## References

- [FastAPI testing](https://fastapi.tiangolo.com/tutorial/testing/)
- [Starlette TestClient and httpx2](https://starlette.dev/testclient/)
- [Import Linter layers](https://import-linter.readthedocs.io/en/stable/contract_types/layers/)
- [uv locked environments](https://docs.astral.sh/uv/concepts/projects/sync/)

References checked 2026-11-06. Vocabulary and examples were reviewed against the
explicit game constraints. No unverified model output is included.

## M4: the static browser version (#4)

- REQ-WEB-RULES: `web/rules.mjs` scores like the Python domain for 8 secrets x 1296 guesses
  (`web/vectors.json`), and wins, exhausts and refuses like the Round aggregate (`node --test web/rules.test.mjs`).
- REQ-WEB-VECTORS: `web/vectors.json` is exactly what the Python domain writes (`tests/test_web_vectors.py`).
- REQ-WEB-SCREEN: one screen plays a round by touch or keyboard on iPhone-sized portrait and landscape
  screens (text 14 CSS px or more, tap targets 44 CSS px or more, no horizontal scroll), measured with
  an automated touch check in a headless browser; `window.__tmGate` exposes only the first goal (one
  scored guess) and the next button to tap.
- The secret is created in the browser and kept inside the round's closure (not in the DOM, storage or
  `window`); a single-player static page cannot hide it fully, and a hash would not help because there
  are only 1296 codes (see #4).
