package hu.evonit.vialin.ui

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

// Taken from the launcher icon: night purple and glowing gold.
val Night = Color(0xFF1E1B3A)
val Violet = Color(0xFF5B3A9E)
val Gold = Color(0xFFF2C46D)
val Plum = Color(0xFF5B2A6E)

val CorrectGreen = Color(0xFF2E9E5B)
val WrongRed = Color(0xFFD14343)

private val LightColors = lightColorScheme(
    primary = Violet,
    onPrimary = Color.White,
    secondary = Color(0xFFB07A1E),
    background = Color(0xFFF4F1FA),
    surface = Color(0xFFF4F1FA),
)

private val DarkColors = darkColorScheme(
    primary = Gold,
    onPrimary = Night,
    secondary = Color(0xFFCDB4FF),
    background = Night,
    surface = Night,
)

@Composable
fun VialinTheme(content: @Composable () -> Unit) {
    MaterialTheme(colorScheme = if (isSystemInDarkTheme()) DarkColors else LightColors, content = content)
}
