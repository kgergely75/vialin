import { CLEFS_OF, type ClefMode, clefPitches, noteName, type Pitch, samePitch } from './notation'

/** Picks the next Prompt's Pitch, never repeating the previous Pitch or its Note name. */
export class PitchPicker {
  private readonly pool: Pitch[]

  constructor(
    clefMode: ClefMode,
    private readonly random: () => number = Math.random,
  ) {
    this.pool = CLEFS_OF[clefMode].flatMap(clefPitches)
  }

  next(previous: Pitch | null): Pitch {
    const candidates = this.pool.filter(
      (p) => previous === null || (!samePitch(p, previous) && noteName(p) !== noteName(previous)),
    )
    return candidates[Math.floor(this.random() * candidates.length)]
  }
}
