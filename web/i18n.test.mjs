// Copyright 2026 TM-59
// node --test web/i18n.test.mjs : the numbers and button names on the how-to-play page are the ones of the game.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { HELP, ICONS, WORDS } from './i18n.mjs'
import { CODE_LENGTH, DIGITS, MAX_GUESSES, score } from './rules.mjs'

const app = readFileSync(new URL('./app.mjs', import.meta.url), 'utf8')
const all = (lang) => JSON.stringify(HELP[lang])
const says = (what, en, ja) => {
  assert.ok(all('en').includes(en), `en: ${what}: ${en}`)
  assert.ok(all('ja').includes(ja), `ja: ${what}: ${ja}`)
}

test('both languages have the same words and the same rows, and one picture per step', () => {
  assert.deepEqual(Object.keys(WORDS.ja), Object.keys(WORDS.en))
  for (const id of Object.keys(HELP.en)) assert.equal(HELP.ja[id].length, HELP.en[id].length, id)
  assert.equal(ICONS.length, HELP.en.loop.length)
  assert.doesNotMatch(all('en'), /[぀-ヿ一-鿿]/)
})

test('code length, digits and guesses', () => {
  assert.equal(CODE_LENGTH, 4)
  says('length', 'four-digit code', `${CODE_LENGTH} 桁の番号`)
  says('digits', `from 0 to ${DIGITS - 1}`, `0〜${DIGITS - 1} の数字`)
  says('guesses', `You have ${MAX_GUESSES} guesses`, `試せるのは ${MAX_GUESSES} 回`)
  says('the end', `After ${MAX_GUESSES} wrong guesses`, `${MAX_GUESSES} 回とも外す`)
})

test('the example and the reading of the first line are what the game gives', () => {
  const f = score([0, 0, 1, 2], [0, 2, 0, 3])
  says('example', `the code is 0012 and you try 0203, you see ${f.exact} in place and ${f.partial} elsewhere`, `位置も合う ${f.exact}・数字だけ ${f.partial}`)
  // 0011: the sum of the two numbers is how many of the code's digits the guess covers; 0 and 0 means none
  for (let n = 0; n < DIGITS ** CODE_LENGTH; n++) {
    const secret = [...n.toString(DIGITS).padStart(CODE_LENGTH, '0')].map(Number)
    const g = score(secret, [0, 0, 1, 1])
    const used = Math.min(2, secret.filter((d) => d === 0).length) + Math.min(2, secret.filter((d) => d === 1).length)
    assert.equal(g.exact + g.partial, used)
    assert.equal(used === 0, !secret.includes(0) && !secret.includes(1))
  }
})

test('the keys of the page are the keys of the game, and the buttons have the names on the screen', () => {
  for (const key of ['Backspace', 'Enter']) {
    assert.ok(app.includes(`e.key === '${key}'`), key)
    assert.ok(all('en').includes(key) && all('ja').includes(key), key)
  }
  for (const id of ['back', 'submit', 'again']) says(id, `\\"${WORDS.en[id]}\\"`, `「${WORDS.ja[id]}」`)
  says('language', `\\"${WORDS.en.help}\\"`, `「${WORDS.ja.other}」`)
})
