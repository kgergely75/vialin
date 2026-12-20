package hu.evonit.vialin.model

import org.junit.Assert.assertEquals
import org.junit.Test

class RankTest {

    @Test
    fun thresholdsAreInclusive() {
        assertEquals(Rank.BEGINNER, Rank.of(0))
        assertEquals(Rank.BEGINNER, Rank.of(4_999))
        assertEquals(Rank.SKILFUL, Rank.of(5_000))
        assertEquals(Rank.MASTER, Rank.of(12_000))
        assertEquals(Rank.VIRTUOSO, Rank.of(20_000))
        assertEquals(Rank.VIRTUOSO, Rank.of(100_000))
    }

    @Test
    fun starsMatchRank() {
        assertEquals(listOf(0, 1, 2, 3), Rank.entries.map { it.stars })
    }
}
