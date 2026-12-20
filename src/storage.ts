import { CLEF_MODES, type ClefMode } from './model/notation'

// Browser storage can be unavailable (private mode, blocked site data), so every access is guarded.
function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Not persisted; the app still works for this session.
  }
}

/** Best score per Clef mode, kept on this device. */
export const bestScores = {
  all(): Record<ClefMode, number> {
    return Object.fromEntries(CLEF_MODES.map((m) => [m, Number(read(`vialin.best.${m}`) ?? 0)])) as Record<
      ClefMode,
      number
    >
  },
  save(mode: ClefMode, score: number): void {
    write(`vialin.best.${mode}`, String(score))
  },
}

/** Whether answers play the Pitch; on unless the Player turned it off. */
export const soundSetting = {
  isOn(): boolean {
    return read('vialin.sound') !== 'off'
  },
  set(on: boolean): void {
    write('vialin.sound', on ? 'on' : 'off')
  },
}
