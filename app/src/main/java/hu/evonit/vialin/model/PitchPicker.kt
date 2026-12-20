package hu.evonit.vialin.model

import kotlin.random.Random

/** Picks the next Prompt's Pitch, never repeating the previous Pitch or its Note name. */
class PitchPicker(clefMode: ClefMode, private val random: Random = Random.Default) {

    private val pool = clefMode.clefs.flatMap { it.pitches() }

    fun next(previous: Pitch?): Pitch =
        pool.filter { previous == null || (it != previous && it.noteName != previous.noteName) }
            .random(random)
}
