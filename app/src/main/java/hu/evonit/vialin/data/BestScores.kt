package hu.evonit.vialin.data

import android.content.Context
import hu.evonit.vialin.model.ClefMode

/** Best score per Clef mode, kept on the device. */
class BestScores(context: Context) {

    private val prefs = context.getSharedPreferences("best_scores", Context.MODE_PRIVATE)

    fun all(): Map<ClefMode, Int> = ClefMode.entries.associateWith { prefs.getInt(it.name, 0) }

    fun save(mode: ClefMode, score: Int) = prefs.edit().putInt(mode.name, score).apply()
}

/** Whether answers play the Pitch; on unless the player turned it off. */
class SoundSetting(context: Context) {

    private val prefs = context.getSharedPreferences("settings", Context.MODE_PRIVATE)

    fun isOn(): Boolean = prefs.getBoolean("sound_on", true)

    fun set(on: Boolean) = prefs.edit().putBoolean("sound_on", on).apply()
}
