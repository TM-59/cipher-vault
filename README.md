# Cipher Vault

A codebreaking puzzle built with Python and FastAPI, one small milestone at a time.
M3 adds application use cases and file-backed SQLite persistence to the pure M2 domain.

The rules: find a four-digit code in eight guesses. Digits 0-5 may repeat;
feedback reports exact matches and digit-only matches. See [the domain design](docs/domain.md)
and [verification scope](docs/requirements.md).

**Theory handbook**: [docs/theory/](docs/theory/README.md) — 8 statements (the language, the code value,
scoring, the possible feedbacks, why eight guesses are enough, the round, one guess step by step, the
dependency rule), each with its rule, assumptions, derivation, code, tests and a figure. `make theory-figs`
regenerates the figures and the measured values; `make theory-check` checks the coverage table.

## Play in the browser (no server)

`make web` checks the JavaScript rules (`web/rules.mjs`) against the Python domain
(`web/vectors.json`, written by `PYTHONPATH=src uv run --locked python scripts/web_vectors.py`)
with `node --test`, then copies the page to `dist/`. Open `dist/index.html` through any static
file server. Tap (or type) four digits, try the code, read how many are in place and elsewhere.
"Help" at the top opens the how-to-play page, and the button next to it switches between English and Japanese
(`web/i18n.mjs`; `web/i18n.test.mjs` compares the page with the rules).
The owner plays it on a private site behind an owner-only gate, which runs `make web` to build it.
The FastAPI/SQLite server version below stays as it is.

![The browser version on an iPhone-sized screen](docs/images/web-portrait.png)

## Run the scaffold

Install Python 3.14 and [uv](https://docs.astral.sh/uv/), then:

```sh
make sync
make check
make serve
```

`GET http://localhost:8000/health` returns `{"status":"ok"}`. The server is local;
gameplay use cases are currently exposed through Python, not HTTP endpoints. SQLite
uses `test-results/cipher-vault.sqlite3` by default; set `CIPHER_VAULT_DB_PATH` to
choose another local database file. M4 adds the browser game.
The rules can be tried from Python without FastAPI:

```sh
PYTHONPATH=src python3 -c "
from cipher_vault.domain import Code, Round
game = Round('demo', Code.parse('0012'))
print(game.guess(Code.parse('0203')).feedback)  # one exact, two digit-only
print(game.guess(Code.parse('0012')).state)
"
```

`make test` runs unit and SQLite integration checks. Local JUnit and summary files
stay under ignored `test-results/`. Pull requests run lint, typing, architecture,
unit and integration checks.
