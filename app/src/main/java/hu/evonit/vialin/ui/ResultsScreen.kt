package hu.evonit.vialin.ui

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.scale
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.Shadow
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import hu.evonit.vialin.R
import hu.evonit.vialin.game.GameResult
import hu.evonit.vialin.model.Rank
import kotlinx.coroutines.delay
import java.text.NumberFormat
import java.util.Locale
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin
import kotlin.random.Random

private const val COUNT_UP_MILLIS = 1_200
private const val STAR_STEP_MILLIS = 250L
private const val BUTTONS_LOCKED_MILLIS = 2_500L
private val Lilac = Color(0xFFCDB4FF)
private val Pink = Color(0xFFFF8FB1)
private val Amber = Color(0xFFFFB347)

@Composable
fun ResultsScreen(result: GameResult, newBest: Boolean, onPlayAgain: () -> Unit, onHome: () -> Unit) {
    val rank = Rank.of(result.score)
    val revealAt = COUNT_UP_MILLIS + rank.stars * STAR_STEP_MILLIS + 150

    Box(Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(Night, Color(0xFF3B2470), Plum)))) {
        Column(Modifier.fillMaxSize().padding(horizontal = 32.dp, vertical = 16.dp)) {
            Summary(result, newBest, rank, revealAt, Modifier.weight(1f))
            ResultButtons(onPlayAgain, onHome, Modifier.align(Alignment.CenterHorizontally))
        }
        if (newBest) Confetti(Modifier.fillMaxSize())
    }
}

@Composable
private fun Summary(result: GameResult, newBest: Boolean, rank: Rank, revealAt: Long, modifier: Modifier) {
    Row(modifier, verticalAlignment = Alignment.CenterVertically) {
        Column(
            Modifier.weight(1f).fillMaxHeight(),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(6.dp, Alignment.CenterVertically),
        ) {
            Stars(rank.stars)
            FadeIn(afterMillis = revealAt) {
                Text(rank.title(), color = Gold, style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.SemiBold)
            }
            CountUpScore(result.score)
            Text(
                stringResource(R.string.clef_mode_played, result.clefMode.label()),
                color = Color.White.copy(alpha = 0.7f),
                style = MaterialTheme.typography.titleSmall,
            )
            if (newBest) {
                FadeIn(afterMillis = revealAt) { NewBestBadge() }
            }
        }
        Column(Modifier.width(300.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            val seconds = stringResource(R.string.seconds)
            StatCard(
                "🎯",
                stringResource(R.string.accuracy),
                if (result.answered > 0) NumberFormat.getPercentInstance().format(result.correct.toDouble() / result.answered) else "–",
                stringResource(R.string.correct_of_answered, result.correct, result.answered),
            )
            StatCard("⏱", stringResource(R.string.average_time), formatSeconds(result.averageResponseMillis, seconds), stringResource(R.string.per_correct_answer))
            StatCard("⚡", stringResource(R.string.fastest), formatSeconds(result.fastestResponseMillis, seconds), null)
        }
    }
}

/**
 * Centred, away from where the answer columns were, and locked for a moment so that
 * taps still landing from the Game can't skip the results.
 */
@Composable
private fun ResultButtons(onPlayAgain: () -> Unit, onHome: () -> Unit, modifier: Modifier) {
    val shown = remember { Animatable(0f) }
    LaunchedEffect(Unit) {
        delay(BUTTONS_LOCKED_MILLIS)
        shown.animateTo(1f, tween(300))
    }
    val unlocked = shown.value > 0f
    Row(
        modifier.width(420.dp).padding(top = 12.dp).alpha(shown.value),
        horizontalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        OutlinedButton(
            onClick = onHome,
            enabled = unlocked,
            modifier = Modifier.weight(1f),
            border = BorderStroke(1.dp, Color.White.copy(alpha = 0.6f)),
            colors = ButtonDefaults.outlinedButtonColors(contentColor = Color.White),
        ) { Text(stringResource(R.string.home)) }
        Button(
            onClick = onPlayAgain,
            enabled = unlocked,
            modifier = Modifier.weight(1f),
            colors = ButtonDefaults.buttonColors(containerColor = Gold, contentColor = Night),
        ) { Text(stringResource(R.string.play_again), fontWeight = FontWeight.Bold) }
    }
}

private fun formatSeconds(millis: Long?, unit: String) =
    millis?.let { String.format(Locale.getDefault(), "%.2f %s", it / 1000.0, unit) } ?: "–"

@Composable
private fun CountUpScore(score: Int) {
    val shown = remember { Animatable(0f) }
    LaunchedEffect(score) { shown.animateTo(score.toFloat(), tween(COUNT_UP_MILLIS, easing = FastOutSlowInEasing)) }
    Text(
        NumberFormat.getIntegerInstance().format(shown.value.toInt()),
        style = TextStyle(
            color = Gold,
            fontSize = 72.sp,
            fontWeight = FontWeight.Bold,
            shadow = Shadow(Gold.copy(alpha = 0.7f), Offset.Zero, blurRadius = 32f),
        ),
    )
}

@Composable
private fun Stars(earned: Int) {
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        repeat(Rank.MAX_STARS) { i ->
            val isEarned = i < earned
            val scale = remember { Animatable(if (isEarned) 0f else 1f) }
            if (isEarned) {
                LaunchedEffect(Unit) {
                    delay(COUNT_UP_MILLIS + i * STAR_STEP_MILLIS)
                    scale.animateTo(1f, spring(dampingRatio = 0.4f, stiffness = 300f))
                }
            }
            Star(
                fill = if (isEarned) Gold else Color.White.copy(alpha = 0.15f),
                modifier = Modifier.size(if (i == 1) 60.dp else 48.dp).scale(scale.value),
            )
        }
    }
}

@Composable
private fun Star(fill: Color, modifier: Modifier) {
    Canvas(modifier) {
        val c = center
        val outer = size.minDimension / 2
        val path = Path()
        for (k in 0 until 10) {
            val r = if (k % 2 == 0) outer else outer * 0.45f
            val a = -PI / 2 + k * PI / 5
            val p = Offset(c.x + r * cos(a).toFloat(), c.y + r * sin(a).toFloat())
            if (k == 0) path.moveTo(p.x, p.y) else path.lineTo(p.x, p.y)
        }
        path.close()
        drawPath(path, fill)
    }
}

@Composable
private fun FadeIn(afterMillis: Long, content: @Composable () -> Unit) {
    val alpha = remember { Animatable(0f) }
    LaunchedEffect(Unit) {
        delay(afterMillis)
        alpha.animateTo(1f, tween(400))
    }
    Box(Modifier.alpha(alpha.value)) { content() }
}

@Composable
private fun NewBestBadge() {
    Text(
        "🏆 " + stringResource(R.string.new_best),
        color = Night,
        fontWeight = FontWeight.Bold,
        style = MaterialTheme.typography.titleMedium,
        modifier = Modifier
            .background(Brush.horizontalGradient(listOf(Gold, Amber)), RoundedCornerShape(50))
            .padding(horizontal = 16.dp, vertical = 6.dp),
    )
}

@Composable
private fun StatCard(icon: String, label: String, value: String, detail: String?) {
    Row(
        Modifier
            .fillMaxWidth()
            .background(Color.White.copy(alpha = 0.08f), RoundedCornerShape(16.dp))
            .padding(horizontal = 16.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        Text(icon, fontSize = 26.sp)
        Column(Modifier.weight(1f)) {
            Text(label, color = Color.White.copy(alpha = 0.7f), style = MaterialTheme.typography.labelLarge)
            if (detail != null) {
                Text(detail, color = Color.White.copy(alpha = 0.5f), style = MaterialTheme.typography.bodySmall)
            }
        }
        Text(value, color = Color.White, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
    }
}

private class ConfettiPiece(
    val x: Float, val vx: Float, val vy: Float, val spin: Float, val size: Float, val color: Color,
)

/** A one-off burst from the score, falling under gravity and fading out. */
@Composable
private fun Confetti(modifier: Modifier) {
    val colors = listOf(Gold, Lilac, Pink, Color.White, Amber)
    val pieces = remember {
        List(140) {
            ConfettiPiece(
                x = Random.nextFloat() * 0.1f - 0.05f,
                vx = Random.nextFloat() * 0.6f - 0.3f,
                vy = -(0.5f + Random.nextFloat() * 0.7f),
                spin = Random.nextFloat() * 2f - 1f,
                size = 6f + Random.nextFloat() * 10f,
                color = colors.random(),
            )
        }
    }
    val progress = remember { Animatable(0f) }
    LaunchedEffect(Unit) {
        delay(COUNT_UP_MILLIS.toLong())
        progress.animateTo(1f, tween(CONFETTI_MILLIS, easing = LinearEasing))
    }
    Canvas(modifier) {
        val p = progress.value
        if (p == 0f || p == 1f) return@Canvas
        val t = p * CONFETTI_MILLIS / 1000f
        val alpha = 1f - p * p * p
        for (piece in pieces) {
            val x = size.width * (BURST_X + piece.x + piece.vx * t)
            val y = size.height * (BURST_Y + piece.vy * t + GRAVITY * t * t)
            rotate(piece.spin * t * 540f, Offset(x, y)) {
                drawRect(
                    piece.color.copy(alpha = alpha),
                    Offset(x - piece.size / 2, y - piece.size / 4),
                    Size(piece.size, piece.size / 2),
                )
            }
        }
    }
}

private const val CONFETTI_MILLIS = 3_000
private const val BURST_X = 0.33f
private const val BURST_Y = 0.5f
private const val GRAVITY = 0.6f
