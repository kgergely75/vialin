package hu.evonit.vialin.model

import org.junit.Assert.assertEquals
import org.junit.Test

class NotationTest {

    @Test
    fun trebleStaffLinesReadEGHDF() {
        val lines = (0..8 step 2).map { Pitch(Clef.TREBLE, Clef.TREBLE.bottomLine + it).noteName }
        assertEquals(listOf(NoteName.E, NoteName.G, NoteName.H, NoteName.D, NoteName.F), lines)
    }

    @Test
    fun bassStaffLinesReadGHDFA() {
        val lines = (0..8 step 2).map { Pitch(Clef.BASS, Clef.BASS.bottomLine + it).noteName }
        assertEquals(listOf(NoteName.G, NoteName.H, NoteName.D, NoteName.F, NoteName.A), lines)
    }

    @Test
    fun middleCSitsOnFirstLedgerLineOfBothStaves() {
        val trebleC = Pitch.of(Clef.TREBLE, NoteName.C, 4)
        val bassC = Pitch.of(Clef.BASS, NoteName.C, 4)
        assertEquals(-2, trebleC.staffPosition)
        assertEquals(listOf(-2), trebleC.ledgerLines)
        assertEquals(10, bassC.staffPosition)
        assertEquals(listOf(10), bassC.ledgerLines)
    }

    @Test
    fun rangesEndOnTheSecondLedgerLine() {
        val treble = Clef.TREBLE.pitches()
        assertEquals(Pitch.of(Clef.TREBLE, NoteName.A, 3), treble.first())
        assertEquals(Pitch.of(Clef.TREBLE, NoteName.C, 6), treble.last())
        val bass = Clef.BASS.pitches()
        assertEquals(Pitch.of(Clef.BASS, NoteName.C, 2), bass.first())
        assertEquals(Pitch.of(Clef.BASS, NoteName.E, 4), bass.last())
        assertEquals(listOf(-2, -4), bass.first().ledgerLines)
        assertEquals(listOf(10, 12), bass.last().ledgerLines)
    }

    @Test
    fun frequenciesAreEqualTempered() {
        assertEquals(440.0, Pitch.of(Clef.TREBLE, NoteName.A, 4).frequency, 1e-9)
        assertEquals(261.626, Pitch.of(Clef.TREBLE, NoteName.C, 4).frequency, 1e-3)
        assertEquals(493.883, Pitch.of(Clef.TREBLE, NoteName.H, 4).frequency, 1e-3)
        assertEquals(65.406, Pitch.of(Clef.BASS, NoteName.C, 2).frequency, 1e-3)
    }

    @Test
    fun hIsTheNoteAboveA() {
        assertEquals(NoteName.H, Pitch(Clef.TREBLE, Pitch.step(NoteName.A, 4) + 1).noteName)
        assertEquals(NoteName.C, Pitch(Clef.TREBLE, Pitch.step(NoteName.H, 4) + 1).noteName)
        assertEquals(5, Pitch(Clef.TREBLE, Pitch.step(NoteName.H, 4) + 1).octave)
    }
}
