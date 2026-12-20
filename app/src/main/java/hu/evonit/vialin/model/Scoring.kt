package hu.evonit.vialin.model

import kotlin.math.max
import kotlin.math.roundToInt

object Scoring {
    const val MAX_POINTS = 1000
    const val MIN_POINTS = 100
    const val POINTS_LOST_PER_SECOND = 100

    /** What a wrong answer costs, so that guessing at random scores below zero on average. */
    const val WRONG_ANSWER_PENALTY = 300

    /** Points for a correct answer given after [responseMillis]. */
    fun points(responseMillis: Long): Int =
        max(MIN_POINTS, (MAX_POINTS - POINTS_LOST_PER_SECOND * responseMillis / 1000.0).roundToInt())

    /** The Score after adding [points] to [score]; a Score never drops below zero. */
    fun add(score: Int, points: Int): Int = max(0, score + points)
}
