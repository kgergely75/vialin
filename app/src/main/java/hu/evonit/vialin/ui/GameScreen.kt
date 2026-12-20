package hu.evonit.vialin.ui

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.tween
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import hu.evonit.vialin.R
import hu.evonit.vialin.game.Award
import hu.evonit.vialin.game.Feedback
import hu.evonit.vialin.game.GAME_MILLIS
import hu.evonit.vialin.game.Screen
import hu.evonit.vialin.model.NoteName

private val LEFT_HAND = listOf(NoteName.C, NoteName.D, NoteName.E, NoteName.F)
private val RIGHT_HAND = listOf(NoteName.G, NoteName.A, NoteName.H)

/** Playing and countdown share this layout; [state] is null during the countdown. */
@Composable
fun GameScreen(state: Screen.Playing?, countdown: Int?, onAnswer: (NoteName) -> Unit) {
    Column(Modifier.fillMaxSize().padding(horizontal = 12.dp, vertical = 8.dp)) {
        TopBar(state)
        Row(Modifier.fillMaxSize().padding(top = 8.dp), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            AnswerColumn(LEFT_HAND, state?.feedback, onAnswer)
            Box(Modifier.weight(1f).fillMaxHeight().clip(RoundedCornerShape(16.dp)), contentAlignment = Alignment.Center) {
                GrandStaff(state?.prompt, Modifier.fillMaxSize())
                if (countdown != null) {
                    Text("$countdown", fontSize = 96.sp, fontWeight = FontWeight.Bold, color = Ink)
                }
            }
            AnswerColumn(RIGHT_HAND, state?.feedback, onAnswer)
        }
    }
}

@Composable
private fun TopBar(state: Screen.Playing?) {
    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
        val seconds = ((state?.timeLeftMillis ?: GAME_MILLIS) + 999) / 1000
        Text(stringResource(R.string.time_left, seconds), style = MaterialTheme.typography.titleLarge, modifier = Modifier.weight(1f))
        state?.lastAward?.let { AwardPopup(it) }
        Text(
            stringResource(R.string.score, state?.score ?: 0),
            style = MaterialTheme.typography.titleLarge,
            modifier = Modifier.padding(start = 12.dp),
        )
    }
}

@Composable
private fun AwardPopup(award: Award) {
    val alpha = remember { Animatable(0f) }
    LaunchedEffect(award.seq) {
        alpha.snapTo(1f)
        alpha.animateTo(0f, tween(durationMillis = 800))
    }
    val positive = award.points >= 0
    Text(
        if (positive) "+${award.points}" else "−${-award.points}",
        color = if (positive) CorrectGreen else WrongRed,
        style = MaterialTheme.typography.titleLarge, modifier = Modifier.alpha(alpha.value))
}

@Composable
private fun AnswerColumn(names: List<NoteName>, feedback: Feedback?, onAnswer: (NoteName) -> Unit) {
    Column(Modifier.width(112.dp).fillMaxHeight(), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        names.forEach { name ->
            val highlight = when {
                feedback is Feedback.Correct && feedback.answer == name -> CorrectGreen
                feedback is Feedback.Wrong && feedback.correct == name -> CorrectGreen
                feedback is Feedback.Wrong && feedback.answer == name -> WrongRed
                else -> null
            }
            Button(
                onClick = { onAnswer(name) },
                modifier = Modifier.weight(1f).fillMaxWidth(),
                shape = RoundedCornerShape(14.dp),
                colors = if (highlight != null) {
                    ButtonDefaults.buttonColors(containerColor = highlight, contentColor = Color.White)
                } else {
                    ButtonDefaults.buttonColors()
                },
            ) {
                Text(name.name, fontSize = 32.sp, fontWeight = FontWeight.Bold)
            }
        }
    }
}
