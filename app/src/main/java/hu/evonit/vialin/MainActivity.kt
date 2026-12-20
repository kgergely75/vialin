package hu.evonit.vialin

import android.content.Context
import android.os.Build
import android.os.Bundle
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.viewModels
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LifecycleEventEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import hu.evonit.vialin.game.GameViewModel
import hu.evonit.vialin.game.Screen
import hu.evonit.vialin.ui.GameScreen
import hu.evonit.vialin.ui.HomeScreen
import hu.evonit.vialin.ui.ResultsScreen
import hu.evonit.vialin.ui.VialinTheme

class MainActivity : ComponentActivity() {

    private val game: GameViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        WindowCompat.getInsetsController(window, window.decorView).apply {
            systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            hide(WindowInsetsCompat.Type.systemBars())
        }
        setContent {
            VialinTheme {
                Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
                    VialinApp(game, ::buzz)
                }
            }
        }
    }

    private fun buzz() {
        val vibrator = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            (getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager).defaultVibrator
        } else {
            @Suppress("DEPRECATION")
            getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
        }
        vibrator.vibrate(VibrationEffect.createOneShot(60, VibrationEffect.DEFAULT_AMPLITUDE))
    }
}

@Composable
private fun VialinApp(game: GameViewModel, buzz: () -> Unit) {
    val screen by game.screen.collectAsStateWithLifecycle()
    val clefMode by game.clefMode.collectAsStateWithLifecycle()
    val best by game.best.collectAsStateWithLifecycle()
    val soundOn by game.soundOn.collectAsStateWithLifecycle()

    LifecycleEventEffect(Lifecycle.Event.ON_STOP) { game.abandonIfRunning() }
    LaunchedEffect(Unit) { game.wrongAnswers.collect { buzz() } }
    BackHandler(enabled = screen !is Screen.Home) { game.goHome() }

    when (val s = screen) {
        Screen.Home -> HomeScreen(clefMode, best, soundOn, game::selectClefMode, game::setSoundOn, game::start)
        is Screen.Countdown -> GameScreen(state = null, countdown = s.secondsLeft, onAnswer = {})
        is Screen.Playing -> GameScreen(state = s, countdown = null, onAnswer = game::answer)
        is Screen.Results -> ResultsScreen(s.result, s.newBest, game::start, game::goHome)
    }
}
