import { describe, expect, it } from 'vitest'
import { NOTE_NAMES, noteName, type Pitch, samePitch } from './notation'
import { PitchPicker } from './pitchPicker'

/** Small deterministic generator (mulberry32) so the tests are repeatable. */
function seeded(seed: number): () => number {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

describe('PitchPicker', () => {
  it('never repeats the Pitch or the Note name', () => {
    const picker = new PitchPicker('BOTH', seeded(42))
    let previous = picker.next(null)
    for (let i = 0; i < 5_000; i++) {
      const next = picker.next(previous)
      expect(samePitch(previous, next)).toBe(false)
      expect(noteName(next)).not.toBe(noteName(previous))
      previous = next
    }
  })

  it('stays within the chosen clef', () => {
    const picker = new PitchPicker('BASS_ONLY', seeded(7))
    let previous: Pitch | null = null
    for (let i = 0; i < 1_000; i++) {
      previous = picker.next(previous)
      expect(previous.clef).toBe('bass')
    }
  })

  it('both mode uses both clefs and every Note name', () => {
    const picker = new PitchPicker('BOTH', seeded(1))
    const seen: Pitch[] = []
    let previous: Pitch | null = null
    for (let i = 0; i < 2_000; i++) {
      previous = picker.next(previous)
      seen.push(previous)
    }
    expect(new Set(seen.map((p) => p.clef))).toEqual(new Set(['treble', 'bass']))
    expect(new Set(seen.map(noteName))).toEqual(new Set(NOTE_NAMES))
  })
})
