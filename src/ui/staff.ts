import { ledgerLines, type Pitch, staffPosition } from '../model/notation'

export const PAPER = '#FBF8F0'
export const INK = '#141414'

/** A brush-stroke control point in staff spaces: [x, y, stroke width]. */
type P = readonly [number, number, number]

// Origin: the G line (second line from the bottom).
const TREBLE_STROKE: P[] = [
  [1.15, 0.15, 0.07], [0.9, -0.3, 0.12], [1.3, -0.8, 0.16], [2.0, -0.3, 0.2],
  [1.75, 0.8, 0.24], [1.0, 1.05, 0.24], [0.15, 0.3, 0.32], [0.45, -0.95, 0.28],
  [1.05, -1.95, 0.22], [1.55, -2.95, 0.16], [1.65, -4.05, 0.12], [1.3, -4.6, 0.1],
  [0.95, -4.05, 0.12], [1.05, -2.5, 0.13], [1.25, 0, 0.13], [1.4, 2.0, 0.13],
  [1.0, 2.6, 0.12], [0.55, 2.3, 0.1],
]
const TREBLE_DOTS: P[] = [[0.78, 2.2, 0.3]]

// Origin: the F line (second line from the top).
const BASS_STROKE: P[] = [
  [0.35, 0.05, 0.1], [0.25, -0.5, 0.14], [0.8, -1.0, 0.18], [1.6, -0.85, 0.26],
  [2.0, -0.1, 0.34], [1.8, 0.9, 0.3], [1.1, 1.9, 0.18], [0.25, 2.6, 0.06],
]
const BASS_DOTS: P[] = [[0.4, 0, 0.32], [2.5, -0.5, 0.14], [2.5, 0.5, 0.14]]

// Origin: top of the brace; the brace is 13 staff spaces tall and points left at its middle.
const BRACE_UPPER: P[] = [[0, 0, 0.04], [-0.45, 1.2, 0.16], [-0.5, 3.5, 0.24], [-0.6, 5.6, 0.18], [-1.0, 6.5, 0.03]]
const BRACE_LOWER: P[] = BRACE_UPPER.map(([x, y, w]) => [x, 13 - y, w])

/** Spaces between staff lines that fit vertically: ledger room, treble, gap, bass, ledger room. */
const HEIGHT_IN_SPACES = 19
const CLEF_AREA = 3.5
const SEGMENT_SAMPLES = 16

/** Draws the Grand staff with at most one `pitch` on it as a whole note, filling the canvas's CSS size. */
export function drawGrandStaff(canvas: HTMLCanvasElement, pitch: Pitch | null): void {
  const dpr = window.devicePixelRatio || 1
  const width = canvas.clientWidth
  const height = canvas.clientHeight
  if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
  }
  const g = canvas.getContext('2d')!
  g.setTransform(dpr, 0, 0, dpr, 0, 0)
  g.fillStyle = PAPER
  g.fillRect(0, 0, width, height)

  const s = height / HEIGHT_IN_SPACES
  const left = s * 2
  const right = width - s
  const trebleTop = s * 3
  const bassTop = trebleTop + 9 * s

  g.strokeStyle = INK
  g.fillStyle = INK
  g.lineCap = 'butt'
  for (const top of [trebleTop, bassTop]) {
    for (let i = 0; i <= 4; i++) line(g, left, top + i * s, right, top + i * s, s * 0.08)
  }
  line(g, left, trebleTop, left, bassTop + 4 * s, s * 0.12)
  brush(g, BRACE_UPPER, left - s * 0.3, trebleTop - s * 0.5, s * (14 / 13))
  brush(g, BRACE_LOWER, left - s * 0.3, trebleTop - s * 0.5, s * (14 / 13))

  const clefX = left + s * 0.4
  brush(g, TREBLE_STROKE, clefX, trebleTop + 3 * s, s)
  dots(g, TREBLE_DOTS, clefX, trebleTop + 3 * s, s)
  brush(g, BASS_STROKE, clefX, bassTop + s, s)
  dots(g, BASS_DOTS, clefX, bassTop + s, s)

  if (pitch) {
    const bottomLine = (pitch.clef === 'treble' ? trebleTop : bassTop) + 4 * s
    const x = (left + s * CLEF_AREA + right) / 2
    const yOf = (position: number) => bottomLine - (position * s) / 2
    g.lineCap = 'butt'
    for (const l of ledgerLines(pitch)) line(g, x - s * 1.3, yOf(l), x + s * 1.3, yOf(l), s * 0.1)
    wholeNote(g, x, yOf(staffPosition(pitch)), s)
  }
}

function line(g: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, width: number): void {
  g.lineWidth = width
  g.beginPath()
  g.moveTo(x1, y1)
  g.lineTo(x2, y2)
  g.stroke()
}

function dots(g: CanvasRenderingContext2D, points: P[], ox: number, oy: number, unit: number): void {
  for (const [x, y, r] of points) {
    g.beginPath()
    g.arc(ox + x * unit, oy + y * unit, r * unit, 0, Math.PI * 2)
    g.fill()
  }
}

function wholeNote(g: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  g.fillStyle = INK
  g.beginPath()
  g.ellipse(x, y, s * 0.78, s * 0.52, 0, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = PAPER
  g.beginPath()
  g.ellipse(x, y, s * 0.36, s * 0.24, (-35 * Math.PI) / 180, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = INK
}

/** Draws a tapered stroke through `points` (Catmull-Rom smoothed), scaled by `unit` from (ox, oy). */
function brush(g: CanvasRenderingContext2D, points: P[], ox: number, oy: number, unit: number): void {
  const padded = [points[0], ...points, points.at(-1)!]
  g.lineCap = 'round'
  let prev: P | null = null
  for (let i = 1; i < padded.length - 2; i++) {
    const [p0, p1, p2, p3] = padded.slice(i - 1, i + 3)
    for (let k = 0; k <= SEGMENT_SAMPLES; k++) {
      const t = k / SEGMENT_SAMPLES
      const cur: P = [catmull(p0[0], p1[0], p2[0], p3[0], t), catmull(p0[1], p1[1], p2[1], p3[1], t), catmull(p0[2], p1[2], p2[2], p3[2], t)]
      if (prev) line(g, ox + prev[0] * unit, oy + prev[1] * unit, ox + cur[0] * unit, oy + cur[1] * unit, ((prev[2] + cur[2]) / 2) * unit)
      prev = cur
    }
  }
}

function catmull(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t
  const t3 = t2 * t
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
}
