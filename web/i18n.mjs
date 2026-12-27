// Copyright 2026 TM-59
// The words of the browser version in English and Japanese. web/i18n.test.mjs compares the numbers with web/rules.mjs.

export const WORDS = {
  en: {
    help: 'Help',
    other: '日本語',
    lead: 'Find the four-digit code (digits 0–5, repeats allowed) in eight guesses. After each guess you see how many digits are in the right place, and how many are right but elsewhere.',
    back: 'Delete',
    submit: 'Try the code',
    again: 'New round',
    left: (n) => `${n} ${n === 1 ? 'guess' : 'guesses'} left`,
    won: (n) => `Opened in ${n} ${n === 1 ? 'guess' : 'guesses'}!`,
    lost: (code) => `Locked out. The code was ${code}.`,
    pegs: (exact, partial) => `${exact} in place · ${partial} elsewhere`,
  },
  ja: {
    help: '遊び方',
    other: 'English',
    lead: '4 桁の番号(0〜5、同じ数字もあり)を 8 回以内に当てる。試すたびに、数字も位置も合う数と、数字だけ合う数が出る。',
    back: '1 つ消す',
    submit: 'この番号を試す',
    again: 'もう一度遊ぶ',
    left: (n) => `あと ${n} 回`,
    won: (n) => `${n} 回で開いた!`,
    lost: (code) => `開かなかった。番号は ${code}。`,
    pegs: (exact, partial) => `位置も合う ${exact} · 数字だけ ${partial}`,
  },
}

/** The text of the how-to-play page (web/help.js draws it). */
export const HELP = {
  en: {
    goal: ['Open the vault: work out its four-digit code.', 'You have 8 guesses. Each guess gives you a clue.'],
    first: [
      'Tap 0, 0, 1, 1 and press "Try the code".',
      'Look at the new line. Add its two numbers: that is how many of these digits the code uses.',
      'Try 2, 2, 3, 3 next and compare the two lines.',
    ],
    loop: [
      'Enter four digits from 0 to 5',
      'Read the clue: right place, or right digit elsewhere',
      'Keep what fits and drop what does not',
      'All four in place opens the vault',
    ],
    controls: [
      ['Enter a digit', 'Keys 0 to 5', 'Tap 0 to 5'],
      ['Delete the last digit', 'Backspace', '"Delete"'],
      ['Try the code', 'Enter', '"Try the code"'],
      ['Play again at the end', 'Enter', '"New round"'],
      ['Change the language', 'Button to the right of "Help"', 'Button to the right of "Help"'],
    ],
    lose: [
      'After 8 wrong guesses the vault locks and shows the code. "New round" picks a new one.',
      'A line with 0 and 0 is good news: none of its digits are in the code.',
      'Change one or two digits at a time. Then you can tell which digit changed the clue.',
      'Before you press, check your guess against every line above. It should fit all of them.',
    ],
    unique: [
      ['In place', 'The right digit in the right position.'],
      ['Elsewhere', 'The digit is in the code, but in another position.'],
      ['An example', 'If the code is 0012 and you try 0203, you see 1 in place and 2 elsewhere.'],
      ['Repeats', 'The same digit can appear more than once. Each one in the code is counted only once.'],
    ],
  },
  ja: {
    goal: ['金庫を開ける 4 桁の番号を当てる。', '試せるのは 8 回。1 回ごとに手がかりが出る。'],
    first: [
      '0・0・1・1 と押し、「この番号を試す」を押す。',
      '下に出た行を見る。2 つの数を足すと、番号に使われている 0 と 1 の数が分かる。',
      '次に 2・2・3・3 を試し、2 つの行を比べる。',
    ],
    loop: ['0〜5 の数字を 4 つ入れる', '手がかりを読む。位置も合う数と、数字だけ合う数', '合いそうな数字を残し、違う数字を外す', '4 つとも位置が合えば開く'],
    controls: [
      ['数字を入れる', '0〜5 のキー', '0〜5 を押す'],
      ['最後の 1 つを消す', 'Backspace', '「1 つ消す」'],
      ['番号を試す', 'Enter', '「この番号を試す」'],
      ['終わった後にもう一度', 'Enter', '「もう一度遊ぶ」'],
      ['言語を替える', '上の「English」', '上の「English」'],
    ],
    lose: [
      '8 回とも外すと開かず、番号が出る。「もう一度遊ぶ」で新しい番号になる。',
      '0 と 0 の行は良い知らせ。その数字は番号に 1 つも無い。',
      '一度に変えるのは 1 つか 2 つにする。どの数字で手がかりが変わったか分かる。',
      '試す前に、上の行の全部と食い違わないかを確かめる。',
    ],
    unique: [
      ['位置も合う', '数字も、何桁目かも合っている。'],
      ['数字だけ', '番号の中にあるが、別の桁にある。'],
      ['例', '番号が 0012 の時に 0203 を試すと、位置も合う 1・数字だけ 2 と出る。'],
      ['同じ数字', '番号に同じ数字が 2 つ以上ある事もある。番号の 1 つは 1 回だけ数える。'],
    ],
  },
}

const CARD = '#2f3a4a'
const INK = '#eef2f7'
const GOLD = '#f2b134'
const OK = '#5cc98a'
const box = (i, y, digit, edge = '#a9b4c4') =>
  `<rect x="${3 + i * 15}" y="${y}" width="13" height="15" rx="3" fill="${CARD}" stroke="${edge}" stroke-width="1.5"/>` +
  (digit === '' ? '' : `<text x="${9.5 + i * 15}" y="${y + 12.5}" font-size="14" font-weight="700" text-anchor="middle" fill="${INK}">${digit}</text>`)
const row = (y, text, edges = []) => [...text].map((d, i) => box(i, y, d === ' ' ? '' : d, edges[i])).join('')

/** One picture per step of the round. */
export const ICONS = [
  `${row(12, '02  ', ['#a9b4c4', '#a9b4c4', GOLD])}`,
  `${row(4, '0203', [OK, GOLD, GOLD])}<circle cx="18" cy="31" r="4" fill="${OK}"/><circle cx="32" cy="31" r="4" fill="${GOLD}"/><circle cx="44" cy="31" r="4" fill="${GOLD}"/>`,
  `${row(3, '0203', [OK, GOLD, GOLD])}${row(22, '0012', [OK])}`,
  `${row(3, '0012', [OK, OK, OK, OK])}<path d="M24 28v-3a8 8 0 0 1 15-3" fill="none" stroke="${GOLD}" stroke-width="3"/><rect x="21" y="27" width="22" height="12" rx="3" fill="${GOLD}"/>`,
]
