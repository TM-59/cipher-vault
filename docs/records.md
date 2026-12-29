# Records Page (`web/records.mjs`)

## Shelves and Catalog (10 items)

| Shelf | Count | Entries |
|---|---:|---|
| Codebreaking (`wins`) | 4 | First Breach, Sharp Deduction (<= 5 guesses), Lightning Crack (<= 3 guesses), Clutch Unlock (guess #8) |
| Clue Findings (`clues`) | 3 | Elimination (0 exact, 0 elsewhere), Right Four (4 matched digits before final order), One Digit Away (3 exact) |
| Code Patterns (`patterns`) | 3 | Four Distinct (all digits unique), Double Trouble (repeated digit), Vault Veteran (3 cumulative wins) |

## Storage and Completion Rules

- Storage key: `localStorage['cipher-vault.collection.v1']` (independent from `cipher-vault-lang`).
- Percentage: `0%` when empty, `100%` when all 10 items are unlocked, and `Math.min(99, Math.floor(got * 100 / total))` while any item remains locked.
- Resilience: Unknown IDs and cumulative win count are preserved across saves; malformed JSON falls back cleanly to an empty record.

## Locked Redaction and Rendering

- `buildRecordsView` places only `"???"` and a non-spoiler hint on locked cards; real titles and descriptions are omitted from locked view models.
- All icons and lock symbols are drawn with geometric inline SVG (no emoji).
- The overlay opens from the header Records button and closes with the Close button or `Escape`.

## Verification

```bash
make web
node --test web/rules.test.mjs web/i18n.test.mjs web/records.test.mjs
```
