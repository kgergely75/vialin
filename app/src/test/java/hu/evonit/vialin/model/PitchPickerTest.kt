package hu.evonit.vialin.model

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.random.Random

class PitchPickerTest {

    @Test
    fun neverRepeatsPitchOrNoteName() {
        val picker = PitchPicker(ClefMode.BOTH, Random(42))
        var previous = picker.next(null)
        repeat(5_000) {
            val next = picker.next(previous)
            assertNotEquals(previous, next)
            assertNotEquals(previous.noteName, next.noteName)
            previous = next
        }
    }

    @Test
    fun staysWithinTheChosenClef() {
        val picker = PitchPicker(ClefMode.BASS_ONLY, Random(7))
        var previous: Pitch? = null
        repeat(1_000) {
            val next = picker.next(previous)
            assertEquals(Clef.BASS, next.clef)
            previous = next
        }
    }

    @Test
    fun bothModeUsesBothClefsAndEveryNoteName() {
        val picker = PitchPicker(ClefMode.BOTH, Random(1))
        val seen = mutableListOf<Pitch>()
        var previous: Pitch? = null
        repeat(2_000) { previous = picker.next(previous).also { seen += it } }
        assertEquals(setOf(Clef.TREBLE, Clef.BASS), seen.map { it.clef }.toSet())
        assertTrue(seen.map { it.noteName }.containsAll(NoteName.entries))
    }
}
