import type { ClefMode } from './model/notation'
import type { Rank } from './model/rank'

const en = {
  clef: { TREBLE_ONLY: 'Treble', BASS_ONLY: 'Bass', BOTH: 'Both' } satisfies Record<ClefMode, string>,
  rank: { BEGINNER: 'Beginner', SKILFUL: 'Skilful', MASTER: 'Master', VIRTUOSO: 'Virtuoso' } satisfies Record<Rank, string>,
  bestScore: (n: string) => `Best score: ${n}`,
  sound: 'Sound',
  start: 'Start',
  seconds: 's',
  timeLeft: (s: number) => `⏱ ${s} s`,
  score: (n: string) => `Score ${n}`,
  newBest: 'New best!',
  accuracy: 'Accuracy',
  averageTime: 'Average time',
  fastest: 'Fastest',
  correctOfAnswered: (c: number, a: number) => `${c} / ${a} correct`,
  perCorrectAnswer: 'per correct answer',
  clefModePlayed: (clef: string) => `${clef} clef`,
  home: 'Home',
  playAgain: 'Play again',
  rotate: 'Turn your phone sideways',
  keyboardHint: 'Keys: C–H answer · Space starts · Esc goes home',
}

type Strings = typeof en

const hu: Strings = {
  clef: { TREBLE_ONLY: 'Violinkulcs', BASS_ONLY: 'Basszuskulcs', BOTH: 'Mindkettő' },
  rank: { BEGINNER: 'Kezdő', SKILFUL: 'Ügyes', MASTER: 'Mester', VIRTUOSO: 'Virtuóz' },
  bestScore: (n) => `Legjobb pontszám: ${n}`,
  sound: 'Hang',
  start: 'Indítás',
  seconds: 'mp',
  timeLeft: (s) => `⏱ ${s} mp`,
  score: (n) => `Pontszám: ${n}`,
  newBest: 'Új rekord!',
  accuracy: 'Pontosság',
  averageTime: 'Átlagos idő',
  fastest: 'Leggyorsabb',
  correctOfAnswered: (c, a) => `${c} / ${a} helyes`,
  perCorrectAnswer: 'helyes válaszonként',
  clefModePlayed: (clef) => clef,
  home: 'Főmenü',
  playAgain: 'Új játék',
  rotate: 'Fordítsd el a telefont',
  keyboardHint: 'Billentyűk: C–H válasz · Szóköz indít · Esc főmenü',
}

/** Hungarian on Hungarian devices, English everywhere else. */
export const locale = navigator.language.toLowerCase().startsWith('hu') ? 'hu' : 'en'
export const t: Strings = locale === 'hu' ? hu : en

const integer = new Intl.NumberFormat(locale)
const percent = new Intl.NumberFormat(locale, { style: 'percent' })
const twoDecimals = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const formatInt = (n: number) => integer.format(n)
export const formatPercent = (fraction: number) => percent.format(fraction)
export const formatSeconds = (millis: number | null) =>
  millis === null ? '–' : `${twoDecimals.format(millis / 1000)} ${t.seconds}`

document.documentElement.lang = locale
