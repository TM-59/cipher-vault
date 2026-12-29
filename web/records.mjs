// Copyright 2026 TM-59
// Records catalog, independent storage, and DOM overlay for the static browser version.
// Locked entries expose only "???" and a hint; real titles and descriptions are never placed in locked view models.
import { RECORDS_TEXT, WORDS } from './i18n.mjs'
import { CODE_LENGTH, MAX_GUESSES } from './rules.mjs'

export const RECORDS_KEY = 'cipher-vault.collection.v1'
export const RECORDS_VERSION = 1

export const SHELVES = [
  { id: 'wins', items: ['win.first', 'win.fast5', 'win.fast3', 'win.last_chance'] },
  { id: 'clues', items: ['clue.clean_miss', 'clue.all_four', 'clue.three_exact'] },
  { id: 'patterns', items: ['pat.unique', 'pat.repeat', 'pat.three_wins'] },
]

export const ALL_IDS = SHELVES.flatMap((s) => s.items)

export function calcPercent(got, total) {
  if (total <= 0 || got <= 0) return 0
  if (got >= total) return 100
  return Math.min(99, Math.floor((got * 100) / total))
}

export function emptyRecords() {
  return { v: RECORDS_VERSION, unlocked: [], seen: [], wins: 0 }
}

export function parseRecords(raw) {
  if (typeof raw !== 'string' || !raw) return emptyRecords()
  try {
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return emptyRecords()
    const clean = (arr) => {
      if (!Array.isArray(arr)) return []
      const out = []
      for (const x of arr) {
        if (typeof x === 'string' && x && !out.includes(x)) out.push(x)
      }
      return out
    }
    const wins = Number.isInteger(parsed.wins) && parsed.wins >= 0 ? parsed.wins : 0
    return { v: RECORDS_VERSION, unlocked: clean(parsed.unlocked), seen: clean(parsed.seen), wins }
  } catch {
    return emptyRecords()
  }
}

export function encodeRecords(rec) {
  return JSON.stringify({ v: RECORDS_VERSION, unlocked: rec.unlocked, seen: rec.seen, wins: rec.wins })
}

export function unlockId(rec, id) {
  if (!id || rec.unlocked.includes(id)) return false
  rec.unlocked.push(id)
  return true
}

export function countsOf(rec) {
  let got = 0
  for (const id of ALL_IDS) {
    if (rec.unlocked.includes(id)) got += 1
  }
  return { got, total: ALL_IDS.length }
}

export function percentOf(rec) {
  const { got, total } = countsOf(rec)
  return calcPercent(got, total)
}

export function hasNew(rec) {
  return ALL_IDS.some((id) => rec.unlocked.includes(id) && !rec.seen.includes(id))
}

export function markViewed(rec) {
  let changed = false
  for (const id of rec.unlocked) {
    if (!rec.seen.includes(id)) {
      rec.seen.push(id)
      changed = true
    }
  }
  return changed
}

/** Observes one scored guess (and revealed answer on victory) without ever exposing an active secret. */
export function observeGuess(rec, scored, revealed) {
  if (!scored) return false
  let changed = false
  if (scored.exact === 0 && scored.partial === 0) changed = unlockId(rec, 'clue.clean_miss') || changed
  if (scored.exact + scored.partial === CODE_LENGTH && scored.exact < CODE_LENGTH) {
    changed = unlockId(rec, 'clue.all_four') || changed
  }
  if (scored.exact === CODE_LENGTH - 1) changed = unlockId(rec, 'clue.three_exact') || changed

  if (scored.state === 'won') {
    rec.wins += 1
    changed = true
    unlockId(rec, 'win.first')
    if (scored.turn <= 5) unlockId(rec, 'win.fast5')
    if (scored.turn <= 3) unlockId(rec, 'win.fast3')
    if (scored.turn === MAX_GUESSES) unlockId(rec, 'win.last_chance')
    if (Array.isArray(revealed) && revealed.length === CODE_LENGTH) {
      if (new Set(revealed).size === CODE_LENGTH) unlockId(rec, 'pat.unique')
      else unlockId(rec, 'pat.repeat')
    }
    if (rec.wins >= 3) unlockId(rec, 'pat.three_wins')
  }
  return changed
}

export function buttonLabel(rec, lang) {
  const w = WORDS[lang] ?? WORDS.en
  return `${w.records} ${percentOf(rec)}%`
}

/** Builds a redacted view model for the overlay. Locked entries never include real names or descriptions. */
export function buildRecordsView(rec, lang) {
  const code = lang in RECORDS_TEXT ? lang : 'en'
  const text = RECORDS_TEXT[code]
  const { got, total } = countsOf(rec)
  const pct = calcPercent(got, total)
  const shelves = SHELVES.map((sh) => {
    let shGot = 0
    const items = sh.items.map((id) => {
      const unlocked = rec.unlocked.includes(id)
      const isNew = unlocked && !rec.seen.includes(id)
      const meta = text.items[id]
      if (unlocked) {
        shGot += 1
        return {
          id,
          shelf: sh.id,
          unlocked: true,
          isNew,
          title: meta.name,
          text: meta.desc,
          aria: `${meta.name}: ${meta.desc}`,
        }
      }
      return {
        id,
        shelf: sh.id,
        unlocked: false,
        isNew: false,
        title: '???',
        text: meta.hint,
        aria: text.lockedAria(meta.hint),
      }
    })
    return {
      id: sh.id,
      title: text.shelves[sh.id],
      got: shGot,
      total: sh.items.length,
      pct: calcPercent(shGot, sh.items.length),
      items,
    }
  })
  return {
    lang: code,
    title: text.title,
    close: text.close,
    newLabel: text.newLabel,
    got,
    total,
    pct,
    shelves,
  }
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function iconSvg(shelf, unlocked) {
  const fg = unlocked ? '#eef2f7' : '#10141b'
  const acc = unlocked ? '#f2b134' : '#10141b'
  const ok = unlocked ? '#5cc98a' : '#10141b'
  let body = ''
  if (shelf === 'wins') {
    body =
      `<rect x="10" y="18" width="20" height="14" rx="3" fill="${acc}"/>` +
      `<path d="M14 18v-4a6 6 0 0 1 11-3" fill="none" stroke="${fg}" stroke-width="2.6" stroke-linecap="round"/>`
  } else if (shelf === 'clues') {
    body =
      `<circle cx="14" cy="15" r="4.5" fill="${ok}"/><circle cx="26" cy="15" r="4.5" fill="${acc}"/>` +
      `<circle cx="14" cy="26" r="4.5" fill="${acc}"/><circle cx="26" cy="26" r="4.5" fill="none" stroke="${fg}" stroke-width="2.2"/>`
  } else {
    body =
      `<rect x="7" y="14" width="6" height="12" rx="1.5" fill="${fg}"/>` +
      `<rect x="15" y="14" width="6" height="12" rx="1.5" fill="${acc}"/>` +
      `<rect x="23" y="14" width="6" height="12" rx="1.5" fill="${ok}"/>` +
      `<rect x="31" y="14" width="4" height="12" rx="1.5" fill="${fg}"/>`
  }
  const lock = unlocked
    ? ''
    : '<rect x="26" y="25" width="10" height="9" rx="2" fill="#10141b" stroke="#dce4f4" stroke-width="1.5"/>' +
      '<path d="M28.5 25v-2.5a2.5 2.5 0 0 1 5 0V25" fill="none" stroke="#dce4f4" stroke-width="1.5"/>'
  return `<svg class="cvrec-svg" viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">${body}${lock}</svg>`
}

export function loadStoredRecords() {
  try {
    return parseRecords(localStorage.getItem(RECORDS_KEY))
  } catch {
    return emptyRecords()
  }
}

export function saveStoredRecords(rec) {
  try {
    localStorage.setItem(RECORDS_KEY, encodeRecords(rec))
  } catch {
    // Storage may be unavailable; keep playing.
  }
}

/** Mounts the modal overlay and returns open / close / isOpen controls. */
export function mountRecords({ getRecords, getLang, onViewed }) {
  let overlay = null
  let openFlag = false

  function ensureOverlay() {
    if (overlay) return overlay
    const st = document.createElement('style')
    st.id = 'cvrec-style'
    st.textContent =
      '#cv-records{position:fixed;inset:0;z-index:9000;background:rgba(16,20,27,.97);color:#eef2f7;overflow:auto;' +
      'font:16px/1.5 system-ui,-apple-system,sans-serif;padding:16px;box-sizing:border-box;touch-action:pan-y}' +
      '#cv-records[hidden]{display:none}' +
      '.cvrec-inner{max-width:860px;margin:0 auto;padding-bottom:28px}' +
      '.cvrec-bar{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px}' +
      '.cvrec-h{margin:0;font-size:22px;color:#f2b134}' +
      '.cvrec-close{font:inherit;font-size:16px;font-weight:700;min-height:48px;min-width:96px;padding:8px 18px;' +
      'border-radius:10px;border:2px solid #f2b134;background:#f2b134;color:#1a1200;cursor:pointer}' +
      '.cvrec-summary{border:1px solid #2f3a4a;border-radius:12px;padding:12px 14px;background:#1a212c;margin-bottom:16px}' +
      '.cvrec-summary-row{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:8px}' +
      '.cvrec-pct{font-size:26px;font-weight:700;color:#f2b134}' +
      '.cvrec-count{font-size:16px;color:#a9b4c4}' +
      '.cvrec-meter{height:10px;border-radius:999px;background:#2a3444;overflow:hidden}' +
      '.cvrec-fill{display:block;height:100%;background:#f2b134}' +
      '.cvrec-shelf{margin-top:20px}' +
      '.cvrec-shelf-head{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:6px}' +
      '.cvrec-shelf-head h3{margin:0;font-size:18px;color:#eef2f7}' +
      '.cvrec-shelf-stat{font-size:15px;color:#a9b4c4}' +
      '.cvrec-grid{list-style:none;margin:12px 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px}' +
      '.cvrec-card{display:flex;align-items:flex-start;gap:12px;border:1px solid #2f3a4a;border-radius:12px;padding:12px;background:#1a212c}' +
      '.cvrec-card.locked{border-style:dashed;border-color:#445268;background:#141922}' +
      '.cvrec-icon{flex:0 0 48px;width:48px;height:48px;border-radius:12px;display:grid;place-items:center;' +
      'background:#263042;border:1px solid #f2b134}' +
      '.cvrec-icon.locked{background:#7e8a9c;border:2px solid #b6c2d4}' +
      '.cvrec-svg{display:block;width:40px;height:40px}' +
      '.cvrec-body{min-width:0;flex:1}' +
      '.cvrec-title-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px}' +
      '.cvrec-title{font-size:16px;font-weight:700;color:#eef2f7}' +
      '.cvrec-new{font-size:14px;font-weight:700;background:#5cc98a;color:#10141b;border-radius:6px;padding:0 6px}' +
      '.cvrec-text{margin:4px 0 0;font-size:14px;color:#c3cde0}'
    document.head.appendChild(st)

    overlay = document.createElement('div')
    overlay.id = 'cv-records'
    overlay.setAttribute('role', 'dialog')
    overlay.setAttribute('aria-modal', 'true')
    overlay.hidden = true
    overlay.addEventListener('click', (e) => {
      if (e.target && e.target.closest && e.target.closest('.cvrec-close')) close()
    })
    document.body.appendChild(overlay)
    window.addEventListener('keydown', (e) => {
      if (openFlag && e.key === 'Escape') {
        e.preventDefault()
        close()
      }
    })
    return overlay
  }

  function renderView(view) {
    let html =
      `<div class="cvrec-inner">` +
      `<div class="cvrec-bar"><h2 class="cvrec-h">${esc(view.title)}</h2>` +
      `<button type="button" class="cvrec-close">${esc(view.close)}</button></div>` +
      `<div class="cvrec-summary"><div class="cvrec-summary-row">` +
      `<span class="cvrec-pct">${view.pct}%</span>` +
      `<span class="cvrec-count">${view.got} / ${view.total}</span></div>` +
      `<div class="cvrec-meter" role="progressbar" aria-valuenow="${view.pct}" aria-valuemin="0" aria-valuemax="100">` +
      `<span class="cvrec-fill" style="width:${view.pct}%"></span></div></div>`
    for (const sh of view.shelves) {
      html +=
        `<section class="cvrec-shelf" data-shelf="${esc(sh.id)}">` +
        `<div class="cvrec-shelf-head"><h3>${esc(sh.title)}</h3>` +
        `<span class="cvrec-shelf-stat">${sh.got} / ${sh.total} · ${sh.pct}%</span></div>` +
        `<div class="cvrec-meter" aria-hidden="true"><span class="cvrec-fill" style="width:${sh.pct}%"></span></div>` +
        `<ul class="cvrec-grid">`
      for (const card of sh.items) {
        const lk = card.unlocked ? '' : ' locked'
        html +=
          `<li class="cvrec-card${lk}" data-record-id="${esc(card.id)}" aria-label="${esc(card.aria)}">` +
          `<div class="cvrec-icon${lk}">${iconSvg(card.shelf, card.unlocked)}</div>` +
          `<div class="cvrec-body"><div class="cvrec-title-row"><span class="cvrec-title">${esc(card.title)}</span>` +
          (card.isNew ? `<span class="cvrec-new">${esc(view.newLabel)}</span>` : '') +
          `</div><p class="cvrec-text">${esc(card.text)}</p></div></li>`
      }
      html += `</ul></section>`
    }
    html += `</div>`
    return html
  }

  function open() {
    const rec = getRecords()
    const view = buildRecordsView(rec, getLang())
    const el = ensureOverlay()
    el.lang = view.lang
    el.setAttribute('aria-label', view.title)
    el.innerHTML = renderView(view)
    el.hidden = false
    openFlag = true
    if (markViewed(rec) && onViewed) onViewed()
  }

  function close() {
    if (!openFlag) return
    if (overlay) overlay.hidden = true
    openFlag = false
  }

  return { open, close, isOpen: () => openFlag }
}
