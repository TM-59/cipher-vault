// Copyright 2026 TM-59
// node --test web/ : the browser rules agree with the Python domain (web/vectors.json).
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { createRound, isCode, MAX_GUESSES, randomCode, score } from './rules.mjs'

const vectors = JSON.parse(readFileSync(new URL('./vectors.json', import.meta.url), 'utf8'))
const digits = (text) => [...text].map(Number)
const every = []
for (let n = 0; n < 6 ** 4; n++) every.push(digits(n.toString(6).padStart(4, '0')))

test('score agrees with the Python domain for 8 secrets x 1296 guesses', () => {
  assert.equal(Object.keys(vectors).length, 8)
  let checked = 0
  for (const [secret, pairs] of Object.entries(vectors)) {
    every.forEach((guess, i) => {
      const f = score(digits(secret), guess)
      assert.equal(`${f.exact}${f.partial}`, pairs.slice(2 * i, 2 * i + 2), `${secret} vs ${guess.join('')}`)
      checked++
    })
  }
  assert.equal(checked, 8 * 1296)
})

test('codes are four digits from 0 to 5', () => {
  assert.ok(isCode([0, 0, 1, 2]))
  for (const bad of [[0, 1, 2], [0, 1, 2, 6], [0, 1, 2, -1], [0, 1, 2, 1.5], '0012', null]) assert.ok(!isCode(bad))
  const fixed = randomCode(() => [6, 7, 11, 0])
  assert.deepEqual(fixed, [0, 1, 5, 0])
  assert.ok(isCode(randomCode()))
})

test('a correct guess wins, including the eighth; eight wrong guesses exhaust', () => {
  const won = createRound([1, 2, 3, 4])
  assert.equal(won.reveal(), null)
  assert.equal(won.guess([1, 2, 3, 4]).state, 'won')
  assert.deepEqual(won.reveal(), [1, 2, 3, 4])
  assert.throws(() => won.guess([0, 0, 0, 0]), /round is won/)

  const late = createRound([1, 2, 3, 4])
  for (let i = 1; i < MAX_GUESSES; i++) assert.equal(late.guess([0, 0, 0, 0]).state, 'active')
  assert.equal(late.guess([1, 2, 3, 4]).state, 'won')

  const lost = createRound([1, 2, 3, 4])
  for (let i = 1; i <= MAX_GUESSES; i++) lost.guess([5, 5, 5, 5])
  assert.equal(lost.state(), 'exhausted')
  assert.equal(lost.turnsLeft(), 0)
  assert.throws(() => lost.guess([1, 2, 3, 4]), /round is exhausted/)
})

test('invalid guesses change nothing and history never carries the secret', () => {
  const round = createRound([0, 0, 1, 2])
  assert.throws(() => round.guess([0, 0, 1]), /a guess is a code/)
  assert.equal(round.turnsLeft(), MAX_GUESSES)
  round.guess([0, 2, 0, 3])
  const [first] = round.history()
  assert.deepEqual(Object.keys(first).sort(), ['exact', 'guess', 'partial', 'turn'])
  assert.deepEqual([first.exact, first.partial], [1, 2])
})
