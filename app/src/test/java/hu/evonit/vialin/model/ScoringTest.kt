package hu.evonit.vialin.model

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class ScoringTest {

    @Test
    fun instantAnswerEarnsMaximum() = assertEquals(1000, Scoring.points(0))

    @Test
    fun losesHundredPointsPerSecond() {
        assertEquals(850, Scoring.points(1_500))
        assertEquals(500, Scoring.points(5_000))
    }

    @Test
    fun wrongAnswerCostsPenaltyButScoreStaysNonNegative() {
        assertEquals(700, Scoring.add(1_000, -Scoring.WRONG_ANSWER_PENALTY))
        assertEquals(0, Scoring.add(200, -Scoring.WRONG_ANSWER_PENALTY))
    }

    @Test
    fun randomGuessingLosesPointsOnAverage() {
        // One right in seven guesses, even at the fastest possible answer.
        assertTrue(Scoring.points(0) - 6 * Scoring.WRONG_ANSWER_PENALTY < 0)
    }

    @Test
    fun neverDropsBelowFloor() {
        assertEquals(100, Scoring.points(9_000))
        assertEquals(100, Scoring.points(60_000))
    }
}
