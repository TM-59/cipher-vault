// Copyright 2026 TM-59
// The rules of src/cipher_vault/domain/model.py, for the static browser version (no server).
// web/rules.test.mjs checks score() against web/vectors.json, which the Python domain writes
// (scripts/web_vectors.py) and tests/test_web_vectors.py keeps in step.
export const CODE_LENGTH = 4
export const DIGITS = 6 // 0 through 5, repeats allowed
export const MAX_GUESSES = 8

/** Exact matches first, then the remaining digits that match elsewhere, without reuse. */
export function score(secret, guess) {
  let exact = 0
  const left = new Array(DIGITS).fill(0)
  const right = new Array(DIGITS).fill(0)
  for (let i = 0; i < CODE_LENGTH; i++) {
    if (secret[i] === guess[i]) exact++
    else {
      left[secret[i]]++
      right[guess[i]]++
    }
  }
  let partial = 0
  for (let d = 0; d < DIGITS; d++) partial += Math.min(left[d], right[d])
  return { exact, partial }
}

/** A code is exactly four whole digits from 0 to 5. */
export function isCode(digits) {
  return (
    Array.isArray(digits) &&
    digits.length === CODE_LENGTH &&
    digits.every((d) => Number.isInteger(d) && d >= 0 && d < DIGITS)
  )
}

/** A random code from the browser's cryptographic random source (or a given source for tests). */
export function randomCode(random = (n) => crypto.getRandomValues(new Uint32Array(n))) {
  return Array.from(random(CODE_LENGTH), (v) => v % DIGITS)
}

/**
 * One round. The secret stays inside this closure: it is not returned, stored or put on the page
 * until the round is over (then reveal() gives it, as the screen shows the answer at the end).
 */
export function createRound(secret) {
  if (!isCode(secret)) throw new Error('the secret is a code')
  const code = [...secret]
  const history = []
  const state = () => {
    if (history.length && history.at(-1).exact === CODE_LENGTH) return 'won'
    if (history.length >= MAX_GUESSES) return 'exhausted'
    return 'active'
  }
  return {
    state,
    turnsLeft: () => MAX_GUESSES - history.length,
    history: () => history.map((h) => ({ ...h, guess: [...h.guess] })),
    guess(digits) {
      if (state() !== 'active') throw new Error(`the round is ${state()}`)
      if (!isCode(digits)) throw new Error('a guess is a code')
      const scored = { turn: history.length + 1, guess: [...digits], ...score(code, digits) }
      history.push(scored)
      return { ...scored, guess: [...scored.guess], state: state() }
    },
    reveal: () => (state() === 'active' ? null : [...code]),
  }
}
