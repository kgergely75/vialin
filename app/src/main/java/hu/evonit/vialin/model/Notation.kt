package hu.evonit.vialin.model

import kotlin.math.pow

/** The seven natural note names, in the German/Hungarian convention (H = English B natural). */
enum class NoteName(val semitonesAboveC: Int) { C(0), D(2), E(4), F(5), G(7), A(9), H(11) }

enum class Clef(val bottomLine: Int) {
    TREBLE(Pitch.step(NoteName.E, 4)),
    BASS(Pitch.step(NoteName.G, 2));

    /** Every Pitch this clef can show: the staff plus [Pitch.MAX_LEDGER_LINES] ledger lines either side. */
    fun pitches(): List<Pitch> {
        val reach = Pitch.MAX_LEDGER_LINES * 2
        return (-reach..Pitch.TOP_LINE + reach).map { Pitch(this, bottomLine + it) }
    }
}

/**
 * A specific note position on a specific clef.
 * [step] counts diatonic steps from C0, so C4 = 28 and each octave adds 7.
 */
data class Pitch(val clef: Clef, val step: Int) {

    val noteName: NoteName get() = NoteName.entries[step.mod(7)]

    val octave: Int get() = step.floorDiv(7)

    /** 0 is the bottom staff line, [TOP_LINE] the top one; even positions are lines, odd are spaces. */
    val staffPosition: Int get() = step - clef.bottomLine

    /** Staff positions of the ledger lines this Pitch needs, nearest to the staff first. */
    val ledgerLines: List<Int>
        get() = when {
            staffPosition <= -2 -> (-2 downTo staffPosition step 2).toList()
            staffPosition >= TOP_LINE + 2 -> (TOP_LINE + 2..staffPosition step 2).toList()
            else -> emptyList()
        }

    /** Equal-tempered frequency in Hz, tuned to A4 = 440 Hz. */
    val frequency: Double
        get() {
            val midi = 12 * (octave + 1) + noteName.semitonesAboveC
            return 440.0 * 2.0.pow((midi - 69) / 12.0)
        }

    override fun toString() = "$clef $noteName$octave"

    companion object {
        const val TOP_LINE = 8
        const val MAX_LEDGER_LINES = 2

        fun step(name: NoteName, octave: Int) = octave * 7 + name.ordinal

        fun of(clef: Clef, name: NoteName, octave: Int) = Pitch(clef, step(name, octave))
    }
}

enum class ClefMode(val clefs: List<Clef>) {
    TREBLE_ONLY(listOf(Clef.TREBLE)),
    BASS_ONLY(listOf(Clef.BASS)),
    BOTH(listOf(Clef.TREBLE, Clef.BASS)),
}
