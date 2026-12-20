import { describe, expect, it } from 'vitest'
import { BOTTOM_LINE, clefPitches, frequency, ledgerLines, noteName, octave, pitchOf, staffPosition, step } from './notation'

const linesOf = (clef: 'treble' | 'bass') =>
  [0, 2, 4, 6, 8].map((pos) => noteName({ clef, step: BOTTOM_LINE[clef] + pos }))

describe('notation', () => {
  it('treble staff lines read E G H D F', () => {
    expect(linesOf('treble')).toEqual(['E', 'G', 'H', 'D', 'F'])
  })

  it('bass staff lines read G H D F A', () => {
    expect(linesOf('bass')).toEqual(['G', 'H', 'D', 'F', 'A'])
  })

  it('middle C sits on the first ledger line of both staves', () => {
    const trebleC = pitchOf('treble', 'C', 4)
    const bassC = pitchOf('bass', 'C', 4)
    expect(staffPosition(trebleC)).toBe(-2)
    expect(ledgerLines(trebleC)).toEqual([-2])
    expect(staffPosition(bassC)).toBe(10)
    expect(ledgerLines(bassC)).toEqual([10])
  })

  it('ranges end on the second ledger line', () => {
    const treble = clefPitches('treble')
    expect(treble[0]).toEqual(pitchOf('treble', 'A', 3))
    expect(treble.at(-1)).toEqual(pitchOf('treble', 'C', 6))
    const bass = clefPitches('bass')
    expect(bass[0]).toEqual(pitchOf('bass', 'C', 2))
    expect(bass.at(-1)).toEqual(pitchOf('bass', 'E', 4))
    expect(ledgerLines(bass[0])).toEqual([-2, -4])
    expect(ledgerLines(bass.at(-1)!)).toEqual([10, 12])
  })

  it('frequencies are equal-tempered', () => {
    expect(frequency(pitchOf('treble', 'A', 4))).toBeCloseTo(440, 9)
    expect(frequency(pitchOf('treble', 'C', 4))).toBeCloseTo(261.626, 3)
    expect(frequency(pitchOf('treble', 'H', 4))).toBeCloseTo(493.883, 3)
    expect(frequency(pitchOf('bass', 'C', 2))).toBeCloseTo(65.406, 3)
  })

  it('H is the note above A', () => {
    expect(noteName({ clef: 'treble', step: step('A', 4) + 1 })).toBe('H')
    const above = { clef: 'treble' as const, step: step('H', 4) + 1 }
    expect(noteName(above)).toBe('C')
    expect(octave(above)).toBe(5)
  })
})
