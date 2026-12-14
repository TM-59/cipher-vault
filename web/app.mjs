// Copyright 2026 TM-59
// The screen of the static browser version: tap digits, try the code, read the feedback.
import { CODE_LENGTH, createRound, DIGITS, randomCode } from './rules.mjs'

const $ = (id) => document.getElementById(id)
let round = createRound(randomCode())
let entry = []

for (let d = 0; d < DIGITS; d++) {
  const b = document.createElement('button')
  b.type = 'button'
  b.textContent = String(d)
  b.dataset.digit = String(d)
  b.addEventListener('click', () => {
    if (round.state() === 'active' && entry.length < CODE_LENGTH) entry.push(d)
    render()
  })
  $('pad').append(b)
}
$('back').addEventListener('click', () => {
  entry.pop()
  render()
})
$('submit').addEventListener('click', () => {
  if (entry.length !== CODE_LENGTH || round.state() !== 'active') return
  round.guess(entry)
  entry = []
  render()
})
$('again').addEventListener('click', () => {
  round = createRound(randomCode())
  entry = []
  render()
})

// Keyboard: digits 0-5, Backspace deletes, Enter tries the code (or starts a new round at the end).
document.addEventListener('keydown', (e) => {
  const d = Number(e.key)
  if (e.key.length === 1 && Number.isInteger(d) && d < DIGITS) $('pad').children[d].click()
  else if (e.key === 'Backspace') $('back').click()
  else if (e.key === 'Enter') (round.state() === 'active' ? $('submit') : $('again')).click()
  else return
  e.preventDefault()
})

function render() {
  const state = round.state()
  $('slots').innerHTML = ''
  for (let i = 0; i < CODE_LENGTH; i++) {
    const s = document.createElement('div')
    s.className = `slot${i === entry.length && state === 'active' ? ' next' : ''}`
    s.textContent = i < entry.length ? String(entry[i]) : ''
    $('slots').append(s)
  }
  const answer = round.reveal()
  $('status').className = state
  $('status').textContent =
    state === 'won'
      ? `Opened in ${round.history().length} ${round.history().length === 1 ? 'guess' : 'guesses'}!`
      : state === 'exhausted'
        ? `Locked out. The code was ${answer.join('')}.`
        : `${round.turnsLeft()} ${round.turnsLeft() === 1 ? 'guess' : 'guesses'} left`
  for (const b of $('pad').children) b.disabled = state !== 'active' || entry.length >= CODE_LENGTH
  $('back').disabled = state !== 'active' || entry.length === 0
  $('submit').disabled = state !== 'active' || entry.length !== CODE_LENGTH
  $('again').hidden = state === 'active'
  $('history').innerHTML = ''
  for (const h of round.history().reverse()) {
    const li = document.createElement('li')
    li.innerHTML = `<span>#${h.turn}</span><b>${h.guess.join('')}</b><span class="pegs">${h.exact} in place · ${h.partial} elsewhere</span>`
    $('history').append(li)
  }
}

// Hook for the automated touch check (a headless browser taps the screen): the first goal is one
// scored guess; hint() is the centre of the next button to tap (CSS px). It never exposes the code.
const centre = (el) => {
  const r = el.getBoundingClientRect()
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
}
window.__tmGate = {
  goal: () => round.history().length >= 1,
  hint: () => {
    if (round.state() !== 'active') return centre($('again'))
    if (entry.length === CODE_LENGTH) return centre($('submit'))
    return centre($('pad').children[entry.length % DIGITS])
  },
}
render()
