// Copyright 2026 TM-59
// The screen of the static browser version: tap digits, try the code, read the feedback.
import { HELP, ICONS, WORDS } from './i18n.mjs'
import {
  buttonLabel,
  hasNew,
  loadStoredRecords,
  mountRecords,
  observeGuess,
  percentOf,
  saveStoredRecords,
} from './records.mjs'
import { CODE_LENGTH, createRound, DIGITS, randomCode } from './rules.mjs'

const $ = (id) => document.getElementById(id)
let round = createRound(randomCode())
let entry = []
const records = loadStoredRecords()

// The language: the last choice, else the browser's. Storage can be blocked, then the choice lasts for this visit.
const KEY = 'cipher-vault-lang'
let lang = navigator.language.startsWith('ja') ? 'ja' : 'en'
try {
  lang = localStorage.getItem(KEY) ?? lang
} catch {
  // Blocked storage: keep the browser's language
}
if (!(lang in WORDS)) lang = 'en'
const setLang = (code) => {
  lang = code
  try {
    localStorage.setItem(KEY, code)
  } catch {
    // Blocked storage: the choice still holds until the page closes
  }
  render()
}
$('lang').addEventListener('click', () => setLang(lang === 'ja' ? 'en' : 'ja'))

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
  const scored = round.guess(entry)
  if (observeGuess(records, scored, round.reveal())) saveStoredRecords(records)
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
  if (recordsModal.isOpen()) return
  const d = Number(e.key)
  if (e.key.length === 1 && Number.isInteger(d) && d < DIGITS) $('pad').children[d].click()
  else if (e.key === 'Backspace') $('back').click()
  else if (e.key === 'Enter') (round.state() === 'active' ? $('submit') : $('again')).click()
  else return
  e.preventDefault()
})

function render() {
  const w = WORDS[lang]
  document.documentElement.lang = lang
  document.documentElement.dataset.recordsPct = String(percentOf(records))
  $('records').textContent = buttonLabel(records, lang)
  $('records').classList.toggle('has-new', hasNew(records))
  $('lang').textContent = w.other
  for (const id of ['help', 'lead', 'back', 'submit', 'again']) $(id).textContent = w[id]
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
      ? w.won(round.history().length)
      : state === 'exhausted'
        ? w.lost(answer.join(''))
        : w.left(round.turnsLeft())
  for (const b of $('pad').children) b.disabled = state !== 'active' || entry.length >= CODE_LENGTH
  $('back').disabled = state !== 'active' || entry.length === 0
  $('submit').disabled = state !== 'active' || entry.length !== CODE_LENGTH
  $('again').hidden = state === 'active'
  $('history').innerHTML = ''
  for (const h of round.history().reverse()) {
    const li = document.createElement('li')
    li.innerHTML = `<span>#${h.turn}</span><b>${h.guess.join('')}</b><span class="pegs">${w.pegs(h.exact, h.partial)}</span>`
    $('history').append(li)
  }
}

const recordsModal = mountRecords({
  getRecords: () => records,
  getLang: () => lang,
  onViewed: () => {
    saveStoredRecords(records)
    render()
  },
})
$('records').addEventListener('click', () => recordsModal.open())

// The how-to-play page (help.js, a shared file copied unchanged). Nothing moves by itself in this game, so
// there is no clock to stop: help.js keeps the keys away from the page while it is open.
const help = window.TmHelp.mount({
  text: HELP,
  icons: ICONS,
  lang: () => lang,
  setLang,
  button: () => $('help'),
  pause: () => {},
  place: () => [round.history().length, round.state(), entry],
  clock: () => round.history().length,
  play: () => {},
})
$('help').addEventListener('click', help.open)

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
