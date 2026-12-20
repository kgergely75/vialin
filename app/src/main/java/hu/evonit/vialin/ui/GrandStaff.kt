package hu.evonit.vialin.ui

import androidx.compose.foundation.Canvas
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.rotate
import hu.evonit.vialin.model.Clef
import hu.evonit.vialin.model.Pitch

val Paper = Color(0xFFFBF8F0)
val Ink = Color(0xFF141414)

/** A brush-stroke control point in staff spaces: position and stroke width. */
private class P(val x: Float, val y: Float, val w: Float)

// Origin: the G line (second line from the bottom).
private val TREBLE_STROKE = listOf(
    P(1.15f, 0.15f, 0.07f), P(0.9f, -0.3f, 0.12f), P(1.3f, -0.8f, 0.16f), P(2.0f, -0.3f, 0.2f),
    P(1.75f, 0.8f, 0.24f), P(1.0f, 1.05f, 0.24f), P(0.15f, 0.3f, 0.32f), P(0.45f, -0.95f, 0.28f),
    P(1.05f, -1.95f, 0.22f), P(1.55f, -2.95f, 0.16f), P(1.65f, -4.05f, 0.12f), P(1.3f, -4.6f, 0.1f),
    P(0.95f, -4.05f, 0.12f), P(1.05f, -2.5f, 0.13f), P(1.25f, 0f, 0.13f), P(1.4f, 2.0f, 0.13f),
    P(1.0f, 2.6f, 0.12f), P(0.55f, 2.3f, 0.1f),
)
private val TREBLE_DOTS = listOf(P(0.78f, 2.2f, 0.3f))

// Origin: the F line (second line from the top).
private val BASS_STROKE = listOf(
    P(0.35f, 0.05f, 0.1f), P(0.25f, -0.5f, 0.14f), P(0.8f, -1.0f, 0.18f), P(1.6f, -0.85f, 0.26f),
    P(2.0f, -0.1f, 0.34f), P(1.8f, 0.9f, 0.3f), P(1.1f, 1.9f, 0.18f), P(0.25f, 2.6f, 0.06f),
)
private val BASS_DOTS = listOf(P(0.4f, 0f, 0.32f), P(2.5f, -0.5f, 0.14f), P(2.5f, 0.5f, 0.14f))

// Origin: top of the brace; the brace is 13 staff spaces tall and points left at its middle.
private val BRACE_UPPER = listOf(
    P(0f, 0f, 0.04f), P(-0.45f, 1.2f, 0.16f), P(-0.5f, 3.5f, 0.24f), P(-0.6f, 5.6f, 0.18f), P(-1.0f, 6.5f, 0.03f),
)
private val BRACE_LOWER = BRACE_UPPER.map { P(it.x, 13f - it.y, it.w) }

/** Spaces between staff lines that fit vertically: ledger room, treble, gap, bass, ledger room. */
private const val HEIGHT_IN_SPACES = 19f
private const val CLEF_AREA = 3.5f

/** The Grand staff with at most one [pitch] drawn on it as a whole note. */
@Composable
fun GrandStaff(pitch: Pitch?, modifier: Modifier = Modifier) {
    Canvas(modifier) {
        drawRect(Paper)
        val s = size.height / HEIGHT_IN_SPACES
        val left = s * 2f
        val right = size.width - s
        val trebleTop = s * 3f
        val bassTop = trebleTop + 9 * s

        for (top in listOf(trebleTop, bassTop)) {
            for (i in 0..4) {
                val y = top + i * s
                drawLine(Ink, Offset(left, y), Offset(right, y), strokeWidth = s * 0.08f)
            }
        }
        drawLine(Ink, Offset(left, trebleTop), Offset(left, bassTop + 4 * s), strokeWidth = s * 0.12f)
        brush(BRACE_UPPER, left - s * 0.3f, trebleTop - s * 0.5f, s * (14f / 13f))
        brush(BRACE_LOWER, left - s * 0.3f, trebleTop - s * 0.5f, s * (14f / 13f))

        val clefX = left + s * 0.4f
        brush(TREBLE_STROKE, clefX, trebleTop + 3 * s, s)
        TREBLE_DOTS.forEach { drawCircle(Ink, it.w * s, Offset(clefX + it.x * s, trebleTop + 3 * s + it.y * s)) }
        brush(BASS_STROKE, clefX, bassTop + s, s)
        BASS_DOTS.forEach { drawCircle(Ink, it.w * s, Offset(clefX + it.x * s, bassTop + s + it.y * s)) }

        if (pitch != null) {
            val bottomLine = (if (pitch.clef == Clef.TREBLE) trebleTop else bassTop) + 4 * s
            val x = (left + s * CLEF_AREA + right) / 2
            fun yOf(position: Int) = bottomLine - position * s / 2
            pitch.ledgerLines.forEach {
                drawLine(Ink, Offset(x - s * 1.3f, yOf(it)), Offset(x + s * 1.3f, yOf(it)), strokeWidth = s * 0.1f)
            }
            wholeNote(Offset(x, yOf(pitch.staffPosition)), s)
        }
    }
}

private fun DrawScope.wholeNote(center: Offset, s: Float) {
    drawOval(Ink, center - Offset(s * 0.78f, s * 0.52f), Size(s * 1.56f, s * 1.04f))
    rotate(-35f, center) {
        drawOval(Paper, center - Offset(s * 0.36f, s * 0.24f), Size(s * 0.72f, s * 0.48f))
    }
}

/** Draws a tapered stroke through [points] (Catmull-Rom smoothed), scaled by [unit] from ([ox], [oy]). */
private fun DrawScope.brush(points: List<P>, ox: Float, oy: Float, unit: Float) {
    val padded = listOf(points.first()) + points + listOf(points.last())
    var prev: Triple<Float, Float, Float>? = null
    for (i in 1 until padded.size - 2) {
        val (p0, p1, p2, p3) = padded.subList(i - 1, i + 3)
        for (k in 0..SEGMENT_SAMPLES) {
            val t = k.toFloat() / SEGMENT_SAMPLES
            val cur = Triple(
                catmull(p0.x, p1.x, p2.x, p3.x, t),
                catmull(p0.y, p1.y, p2.y, p3.y, t),
                catmull(p0.w, p1.w, p2.w, p3.w, t),
            )
            prev?.let {
                drawLine(
                    Ink,
                    Offset(ox + it.first * unit, oy + it.second * unit),
                    Offset(ox + cur.first * unit, oy + cur.second * unit),
                    strokeWidth = (it.third + cur.third) / 2 * unit,
                    cap = StrokeCap.Round,
                )
            }
            prev = cur
        }
    }
}

private const val SEGMENT_SAMPLES = 16

private fun catmull(p0: Float, p1: Float, p2: Float, p3: Float, t: Float): Float {
    val t2 = t * t
    val t3 = t2 * t
    return 0.5f * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
}
