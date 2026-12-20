/** The seven natural note names, in the German/Hungarian convention (H = English B natural). */
export const NOTE_NAMES = ['C', 'D', 'E', 'F', 'G', 'A', 'H'] as const
export type NoteName = (typeof NOTE_NAMES)[number]

const SEMITONES_ABOVE_C: Record<NoteName, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, H: 11 }

export type Clef = 'treble' | 'bass'

export const TOP_LINE = 8
export const MAX_LEDGER_LINES = 2

/** Diatonic steps from C0, so C4 = 28 and each octave adds 7. */
export function step(name: NoteName, octave: number): number {
  return octave * 7 + NOTE_NAMES.indexOf(name)
}

/** The step of each clef's bottom staff line. */
export const BOTTOM_LINE: Record<Clef, number> = {
  treble: step('E', 4),
  bass: step('G', 2),
}

/** A specific note position on a specific clef. */
export interface Pitch {
  readonly clef: Clef
  readonly step: number
}

export function pitchOf(clef: Clef, name: NoteName, octave: number): Pitch {
  return { clef, step: step(name, octave) }
}

export function noteName(p: Pitch): NoteName {
  return NOTE_NAMES[((p.step % 7) + 7) % 7]
}

export function octave(p: Pitch): number {
  return Math.floor(p.step / 7)
}

/** 0 is the bottom staff line, TOP_LINE the top one; even positions are lines, odd are spaces. */
export function staffPosition(p: Pitch): number {
  return p.step - BOTTOM_LINE[p.clef]
}

/** Staff positions of the ledger lines this Pitch needs, nearest to the staff first. */
export function ledgerLines(p: Pitch): number[] {
  const pos = staffPosition(p)
  const lines: number[] = []
  if (pos <= -2) for (let l = -2; l >= pos; l -= 2) lines.push(l)
  if (pos >= TOP_LINE + 2) for (let l = TOP_LINE + 2; l <= pos; l += 2) lines.push(l)
  return lines
}

/** Equal-tempered frequency in Hz, tuned to A4 = 440 Hz. */
export function frequency(p: Pitch): number {
  const midi = 12 * (octave(p) + 1) + SEMITONES_ABOVE_C[noteName(p)]
  return 440 * 2 ** ((midi - 69) / 12)
}

export function samePitch(a: Pitch, b: Pitch): boolean {
  return a.clef === b.clef && a.step === b.step
}

/** Every Pitch a clef can show: the staff plus MAX_LEDGER_LINES ledger lines either side. */
export function clefPitches(clef: Clef): Pitch[] {
  const reach = MAX_LEDGER_LINES * 2
  const pitches: Pitch[] = []
  for (let pos = -reach; pos <= TOP_LINE + reach; pos++) pitches.push({ clef, step: BOTTOM_LINE[clef] + pos })
  return pitches
}

export type ClefMode = 'TREBLE_ONLY' | 'BASS_ONLY' | 'BOTH'
export const CLEF_MODES: readonly ClefMode[] = ['TREBLE_ONLY', 'BASS_ONLY', 'BOTH']

export const CLEFS_OF: Record<ClefMode, readonly Clef[]> = {
  TREBLE_ONLY: ['treble'],
  BASS_ONLY: ['bass'],
  BOTH: ['treble', 'bass'],
}
