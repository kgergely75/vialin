package hu.evonit.vialin.ui

import androidx.compose.runtime.Composable
import androidx.compose.ui.res.stringResource
import hu.evonit.vialin.R
import hu.evonit.vialin.model.ClefMode
import hu.evonit.vialin.model.Rank

@Composable
fun Rank.title(): String = stringResource(
    when (this) {
        Rank.BEGINNER -> R.string.rank_beginner
        Rank.SKILFUL -> R.string.rank_skilful
        Rank.MASTER -> R.string.rank_master
        Rank.VIRTUOSO -> R.string.rank_virtuoso
    }
)

@Composable
fun ClefMode.label(): String = stringResource(
    when (this) {
        ClefMode.TREBLE_ONLY -> R.string.clef_treble
        ClefMode.BASS_ONLY -> R.string.clef_bass
        ClefMode.BOTH -> R.string.clef_both
    }
)
