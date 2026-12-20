package hu.evonit.vialin.model

/** The title and stars a Game's Score earns. */
enum class Rank(val stars: Int, val minScore: Int) {
    BEGINNER(0, 0),
    SKILFUL(1, 5_000),
    MASTER(2, 12_000),
    VIRTUOSO(3, 20_000);

    companion object {
        const val MAX_STARS = 3

        fun of(score: Int): Rank = entries.last { score >= it.minScore }
    }
}
