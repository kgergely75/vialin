import { frequency, type NoteName, type Pitch, pitchOf } from '../model/notation'

const DURATION_SECONDS = 1.4
const ATTACK_SECONDS = 0.005
const FANFARE_GAP_SECONDS = 0.13

// Piano-like timbre: relative loudness of each harmonic; higher ones also fade faster.
const HARMONICS = [1.0, 0.6, 0.3, 0.18, 0.1, 0.05]

/** Plays a synthesised piano-like tone for a Pitch. A new tone cuts off the previous one. */
export class TonePlayer {
  private ctx: AudioContext | null = null
  private readonly rendered = new Map<number, AudioBuffer>()
  private playing: AudioBufferSourceNode[] = []

  /** Browsers only allow audio after a user gesture; call this from one (e.g. the Start tap). */
  unlock(): void {
    this.ctx ??= new AudioContext()
    if (this.ctx.state === 'suspended') void this.ctx.resume()
  }

  play(pitch: Pitch): void {
    this.start([{ buffer: this.buffer(pitch), at: 0, gain: 1 }])
  }

  /** A rising C–E–G–C arpeggio for a new Best score. */
  playFanfare(): void {
    const notes: [NoteName, number][] = [['C', 5], ['E', 5], ['G', 5], ['C', 6]]
    this.start(
      notes.map(([name, octave], i) => ({
        buffer: this.buffer(pitchOf('treble', name, octave)),
        at: i * FANFARE_GAP_SECONDS,
        gain: 0.5,
      })),
    )
  }

  stop(): void {
    for (const source of this.playing) {
      try {
        source.stop()
      } catch {
        // Already finished.
      }
    }
    this.playing = []
  }

  private start(parts: { buffer: AudioBuffer | null; at: number; gain: number }[]): void {
    const ctx = this.ctx
    if (!ctx) return
    this.stop()
    const now = ctx.currentTime
    for (const part of parts) {
      if (!part.buffer) continue
      const source = ctx.createBufferSource()
      source.buffer = part.buffer
      const gain = ctx.createGain()
      gain.gain.value = part.gain
      source.connect(gain).connect(ctx.destination)
      source.start(now + part.at)
      this.playing.push(source)
    }
  }

  private buffer(pitch: Pitch): AudioBuffer | null {
    const ctx = this.ctx
    if (!ctx) return null
    let buffer = this.rendered.get(pitch.step)
    if (!buffer) {
      buffer = render(ctx, frequency(pitch))
      this.rendered.set(pitch.step, buffer)
    }
    return buffer
  }
}

function render(ctx: AudioContext, freq: number): AudioBuffer {
  const rate = ctx.sampleRate
  const samples = Math.floor(rate * DURATION_SECONDS)
  const buffer = ctx.createBuffer(1, samples, rate)
  const data = buffer.getChannelData(0)
  let peak = 0
  for (let i = 0; i < samples; i++) {
    const time = i / rate
    let v = 0
    for (let h = 0; h < HARMONICS.length; h++) {
      const f = freq * (h + 1)
      if (f > rate / 2) break
      v += HARMONICS[h] * Math.exp(-time * (2.5 + 1.5 * h)) * Math.sin(2 * Math.PI * f * time)
    }
    const attack = Math.min(1, time / ATTACK_SECONDS)
    const tail = Math.min(1, (samples - i) / (rate * 0.05))
    data[i] = v * attack * tail
    peak = Math.max(peak, Math.abs(data[i]))
  }
  const gain = 0.8 / peak
  for (let i = 0; i < samples; i++) data[i] *= gain
  return buffer
}
