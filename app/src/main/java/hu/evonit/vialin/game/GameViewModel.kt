package hu.evonit.vialin.game

import android.app.Application
import android.os.SystemClock
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import hu.evonit.vialin.audio.TonePlayer
import hu.evonit.vialin.data.BestScores
import hu.evonit.vialin.data.SoundSetting
import hu.evonit.vialin.model.ClefMode
import hu.evonit.vialin.model.NoteName
import hu.evonit.vialin.model.Pitch
import hu.evonit.vialin.model.PitchPicker
import hu.evonit.vialin.model.Scoring
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

const val GAME_MILLIS = 60_000L
private const val COUNTDOWN_FROM = 3
private const val CORRECT_PAUSE_MILLIS = 150L
private const val WRONG_PAUSE_MILLIS = 700L
private const val TICK_MILLIS = 50L

sealed interface Screen {
    data object Home : Screen
    data class Countdown(val secondsLeft: Int) : Screen
    data class Playing(
        val prompt: Pitch,
        val timeLeftMillis: Long,
        val score: Int,
        val feedback: Feedback?,
        val lastAward: Award?,
    ) : Screen
    data class Results(val result: GameResult, val newBest: Boolean) : Screen
}

sealed interface Feedback {
    data class Correct(val answer: NoteName) : Feedback
    data class Wrong(val answer: NoteName, val correct: NoteName) : Feedback
}

/** Points just earned (negative for a wrong answer); [seq] lets the UI restart its fade even when the points repeat. */
data class Award(val points: Int, val seq: Int)

data class GameResult(
    val clefMode: ClefMode,
    val score: Int,
    val correct: Int,
    val answered: Int,
    val averageResponseMillis: Long?,
    val fastestResponseMillis: Long?,
)

class GameViewModel(app: Application) : AndroidViewModel(app) {

    private val bestScores = BestScores(app)
    private val soundSetting = SoundSetting(app)
    private val tonePlayer = TonePlayer()

    private val _soundOn = MutableStateFlow(soundSetting.isOn())
    val soundOn: StateFlow<Boolean> = _soundOn.asStateFlow()

    private val _clefMode = MutableStateFlow(ClefMode.BOTH)
    val clefMode: StateFlow<ClefMode> = _clefMode.asStateFlow()

    private val _best = MutableStateFlow(bestScores.all())
    val best: StateFlow<Map<ClefMode, Int>> = _best.asStateFlow()

    private val _screen = MutableStateFlow<Screen>(Screen.Home)
    val screen: StateFlow<Screen> = _screen.asStateFlow()

    private val _wrongAnswers = MutableSharedFlow<Unit>(extraBufferCapacity = 1)
    val wrongAnswers: SharedFlow<Unit> = _wrongAnswers.asSharedFlow()

    private var gameJob: Job? = null
    private var feedbackJob: Job? = null

    private lateinit var picker: PitchPicker
    private lateinit var prompt: Pitch
    private var promptShownAt = 0L
    private var endsAt = 0L
    private var score = 0
    private var correct = 0
    private var answered = 0
    private var correctResponseMillis = 0L
    private var fastestResponseMillis: Long? = null
    private var feedback: Feedback? = null
    private var lastAward: Award? = null

    fun selectClefMode(mode: ClefMode) {
        _clefMode.value = mode
    }

    fun setSoundOn(on: Boolean) {
        soundSetting.set(on)
        _soundOn.value = on
    }

    fun start() {
        cancelGame()
        gameJob = viewModelScope.launch {
            for (n in COUNTDOWN_FROM downTo 1) {
                _screen.value = Screen.Countdown(n)
                delay(1_000)
            }
            play()
        }
    }

    fun answer(name: NoteName) {
        if (_screen.value !is Screen.Playing || feedback != null) return
        val now = SystemClock.elapsedRealtime()
        if (now >= endsAt) return
        answered++
        if (name == prompt.noteName) {
            val points = Scoring.points(now - promptShownAt)
            score = Scoring.add(score, points)
            correct++
            correctResponseMillis += now - promptShownAt
            fastestResponseMillis = minOf(fastestResponseMillis ?: Long.MAX_VALUE, now - promptShownAt)
            lastAward = Award(points, (lastAward?.seq ?: 0) + 1)
            feedback = Feedback.Correct(name)
        } else {
            score = Scoring.add(score, -Scoring.WRONG_ANSWER_PENALTY)
            lastAward = Award(-Scoring.WRONG_ANSWER_PENALTY, (lastAward?.seq ?: 0) + 1)
            feedback = Feedback.Wrong(name, prompt.noteName)
            _wrongAnswers.tryEmit(Unit)
        }
        if (_soundOn.value) tonePlayer.play(prompt)
        publish()
        val pause = if (feedback is Feedback.Correct) CORRECT_PAUSE_MILLIS else WRONG_PAUSE_MILLIS
        feedbackJob = viewModelScope.launch {
            delay(pause)
            nextPrompt()
        }
    }

    fun goHome() {
        cancelGame()
        _screen.value = Screen.Home
    }

    /** The app left the foreground: a running Game is abandoned without saving. */
    fun abandonIfRunning() {
        val s = _screen.value
        if (s is Screen.Countdown || s is Screen.Playing) goHome()
    }

    private suspend fun play() {
        picker = PitchPicker(_clefMode.value)
        score = 0
        correct = 0
        answered = 0
        correctResponseMillis = 0
        fastestResponseMillis = null
        lastAward = null
        endsAt = SystemClock.elapsedRealtime() + GAME_MILLIS
        prompt = picker.next(null)
        showPrompt()
        while (SystemClock.elapsedRealtime() < endsAt) {
            publish()
            delay(TICK_MILLIS)
        }
        finish()
    }

    private fun nextPrompt() {
        prompt = picker.next(prompt)
        showPrompt()
    }

    private fun showPrompt() {
        feedback = null
        promptShownAt = SystemClock.elapsedRealtime()
        publish()
    }

    private fun publish() {
        val left = (endsAt - SystemClock.elapsedRealtime()).coerceAtLeast(0)
        _screen.value = Screen.Playing(prompt, left, score, feedback, lastAward)
    }

    private fun finish() {
        feedbackJob?.cancel()
        val mode = _clefMode.value
        val result = GameResult(
            clefMode = mode,
            score = score,
            correct = correct,
            answered = answered,
            averageResponseMillis = if (correct > 0) correctResponseMillis / correct else null,
            fastestResponseMillis = fastestResponseMillis,
        )
        val newBest = score > (_best.value[mode] ?: 0)
        if (newBest) {
            bestScores.save(mode, score)
            _best.value = bestScores.all()
            if (_soundOn.value) tonePlayer.playFanfare()
        }
        _screen.value = Screen.Results(result, newBest)
    }

    private fun cancelGame() {
        feedbackJob?.cancel()
        gameJob?.cancel()
        feedback = null
        tonePlayer.stop()
    }

    override fun onCleared() {
        tonePlayer.release()
    }
}
