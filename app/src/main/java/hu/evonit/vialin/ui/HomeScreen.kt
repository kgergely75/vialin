package hu.evonit.vialin.ui

import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import hu.evonit.vialin.R
import hu.evonit.vialin.model.ClefMode

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HomeScreen(
    clefMode: ClefMode,
    best: Map<ClefMode, Int>,
    soundOn: Boolean,
    onClefMode: (ClefMode) -> Unit,
    onSoundOn: (Boolean) -> Unit,
    onStart: () -> Unit,
) {
    Row(
        Modifier.fillMaxSize(),
        horizontalArrangement = Arrangement.Center,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Image(
            painterResource(R.mipmap.ic_launcher_art),
            contentDescription = null,
            // Zoomed so the artwork's soft corners fall outside the circle.
            modifier = Modifier.size(180.dp).clip(CircleShape).graphicsLayer(scaleX = 1.2f, scaleY = 1.2f),
        )
        Spacer(Modifier.width(48.dp))
        Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(16.dp)) {
            Text("Vialin", style = MaterialTheme.typography.displayMedium, color = MaterialTheme.colorScheme.primary)
            SingleChoiceSegmentedButtonRow {
                ClefMode.entries.forEachIndexed { i, mode ->
                    SegmentedButton(
                        selected = mode == clefMode,
                        onClick = { onClefMode(mode) },
                        shape = SegmentedButtonDefaults.itemShape(i, ClefMode.entries.size),
                    ) { Text(mode.label()) }
                }
            }
            Text(stringResource(R.string.best_score, best[clefMode] ?: 0), style = MaterialTheme.typography.titleMedium)
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                Text(stringResource(R.string.sound), style = MaterialTheme.typography.titleMedium)
                Switch(checked = soundOn, onCheckedChange = onSoundOn)
            }
            Button(onClick = onStart, modifier = Modifier.width(200.dp)) {
                Text(stringResource(R.string.start), style = MaterialTheme.typography.titleLarge)
            }
        }
    }
}
