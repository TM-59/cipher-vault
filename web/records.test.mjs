// Copyright 2026 TM-59
// node --test web/records.test.mjs : verifies records catalog, percentage rules, non-leakage, reachability, and storage.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { RECORDS_TEXT } from './i18n.mjs'
import {
  ALL_IDS,
  buildRecordsView,
  buttonLabel,
  emptyRecords,
  encodeRecords,
  observeGuess,
  parseRecords,
  percentOf,
  unlockId,
} from './records.mjs'
import { createRound } from './rules.mjs'

test('catalog IDs are unique and every item has EN and JA text', () => {
  assert.equal(new Set(ALL_IDS).size, ALL_IDS.length)
  assert.equal(ALL_IDS.length, 10)
  for (const lang of ['en', 'ja']) {
    for (const id of ALL_IDS) {
      const item = RECORDS_TEXT[lang].items[id]
      assert.ok(item && item.name && item.desc && item.hint, `${lang}: ${id}`)
    }
  }
})

test('percent is 0% fresh, at most 99% with one left, and 100% when complete', () => {
  const rec = emptyRecords()
  assert.equal(percentOf(rec), 0)
  assert.equal(buttonLabel(rec, 'en'), 'Records 0%')
  assert.equal(buttonLabel(rec, 'ja'), `${RECORDS_TEXT.ja.title} 0%`)
  for (const id of ALL_IDS.slice(0, -1)) unlockId(rec, id)
  assert.ok(percentOf(rec) > 0 && percentOf(rec) <= 99)
  unlockId(rec, ALL_IDS[ALL_IDS.length - 1])
  assert.equal(percentOf(rec), 100)
})

test('locked view never leaks real titles or descriptions in EN or JA', () => {
  const rec = emptyRecords()
  for (const lang of ['en', 'ja']) {
    const view = buildRecordsView(rec, lang)
    assert.equal(view.pct, 0)
    const serialized = JSON.stringify(view)
    for (const id of ALL_IDS) {
      const { name, desc } = RECORDS_TEXT[lang].items[id]
      assert.ok(!serialized.includes(name), `${lang}: leaked name for ${id}: ${name}`)
      assert.ok(!serialized.includes(desc), `${lang}: leaked desc for ${id}: ${desc}`)
    }
  }
})

test('real rounds can reach 100% of the records catalog', () => {
  const rec = emptyRecords()

  // Round 1: unique digits [0, 1, 2, 3], hit clean_miss, all_four, three_exact, fast5, fast3, unique
  const r1 = createRound([0, 1, 2, 3])
  observeGuess(rec, r1.guess([4, 4, 5, 5]), r1.reveal()) // clean_miss
  observeGuess(rec, r1.guess([3, 2, 1, 0]), r1.reveal()) // all_four
  observeGuess(rec, r1.guess([0, 1, 2, 3]), r1.reveal()) // win in 3, unique

  // Round 2: repeated digits [0, 0, 1, 2], hit three_exact and repeat
  const r2 = createRound([0, 0, 1, 2])
  observeGuess(rec, r2.guess([0, 0, 1, 3]), r2.reveal()) // three_exact
  observeGuess(rec, r2.guess([0, 0, 1, 2]), r2.reveal()) // win in 2, repeat

  // Round 3: win on guess #8, reaches 3 wins total
  const r3 = createRound([5, 5, 4, 4])
  for (let i = 0; i < 7; i += 1) {
    observeGuess(rec, r3.guess([0, 0, 0, 0]), r3.reveal())
  }
  observeGuess(rec, r3.guess([5, 5, 4, 4]), r3.reveal())

  assert.equal(percentOf(rec), 100, `missing: ${ALL_IDS.filter((id) => !rec.unlocked.includes(id))}`)
})

test('unknown IDs are preserved and malformed JSON is handled safely', () => {
  const rec = parseRecords('{"v":1,"unlocked":["future.vault"],"seen":[],"wins":2}')
  assert.equal(percentOf(rec), 0)
  unlockId(rec, 'win.first')
  const round = parseRecords(encodeRecords(rec))
  assert.ok(round.unlocked.includes('future.vault'))
  assert.ok(round.unlocked.includes('win.first'))
  assert.equal(round.wins, 2)

  const broken = parseRecords('{bad json')
  assert.equal(percentOf(broken), 0)
})
