package hu.evonit.vialin.audio

import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import hu.evonit.vialin.model.Clef
import hu.evonit.vialin.model.NoteName
import hu.evonit.vialin.model.Pitch
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import java.util.concurrent.ConcurrentHashMap
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.exp
import kotlin.math.min
import kotlin.math.sin

private const val SAMPLE_RATE = 44_100
private const val DURATION_SECONDS = 1.4
private const val ATTACK_SECONDS = 0.005
private const val CHUNK = 1_024
private const val FANFARE_GAP_SECONDS = 0.13

// Piano-like timbre: relative loudness of each harmonic; higher ones also fade faster.
private val HARMONICS = doubleArrayOf(1.0, 0.6, 0.3, 0.18, 0.1, 0.05)

/** Plays a synthesised piano-like tone for a Pitch. A new tone cuts off the previous one. */
@OptIn(ExperimentalCoroutinesApi::class)
class TonePlayer {

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default.limitedParallelism(1))
    private val rendered = ConcurrentHashMap<Int, ShortArray>()
    private var job: Job? = null

    private val track = AudioTrack.Builder()
        .setAudioAttributes(
            AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_GAME)
                .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                .build()
        )
        .setAudioFormat(
            AudioFormat.Builder()
                .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                .setSampleRate(SAMPLE_RATE)
                .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                .build()
        )
        .setTransferMode(AudioTrack.MODE_STREAM)
        .setBufferSizeInBytes(
            AudioTrack.getMinBufferSize(SAMPLE_RATE, AudioFormat.CHANNEL_OUT_MONO, AudioFormat.ENCODING_PCM_16BIT) * 2
        )
        .build()

    init {
        // Render every playable Pitch up front so the first answer isn't delayed.
        scope.launch { Clef.entries.flatMap { it.pitches() }.forEach { pcm(it) } }
    }

    fun play(pitch: Pitch) = play { pcm(pitch) }

    /** A rising C–E–G–C arpeggio for a new Best score. */
    fun playFanfare() = play {
        val notes = listOf(NoteName.C to 5, NoteName.E to 5, NoteName.G to 5, NoteName.C to 6)
            .map { (name, octave) -> pcm(Pitch.of(Clef.TREBLE, name, octave)) }
        val gap = (SAMPLE_RATE * FANFARE_GAP_SECONDS).toInt()
        val mixed = IntArray(gap * (notes.size - 1) + notes.last().size)
        notes.forEachIndexed { i, pcm -> pcm.forEachIndexed { j, v -> mixed[i * gap + j] += v / 2 } }
        ShortArray(mixed.size) { mixed[it].coerceIn(Short.MIN_VALUE.toInt(), Short.MAX_VALUE.toInt()).toShort() }
    }

    private fun play(source: () -> ShortArray) {
        job?.cancel()
        job = scope.launch {
            val pcm = source()
            track.pause()
            track.flush()
            track.play()
            var offset = 0
            while (offset < pcm.size && isActive) {
                val written = track.write(pcm, offset, min(CHUNK, pcm.size - offset))
                if (written <= 0) break
                offset += written
            }
            if (isActive) track.stop()
        }
    }

    fun stop() {
        job?.cancel()
        scope.launch {
            track.pause()
            track.flush()
        }
    }

    fun release() {
        scope.cancel()
        track.release()
    }

    private fun pcm(pitch: Pitch): ShortArray = rendered.getOrPut(pitch.step) { render(pitch.frequency) }

    private fun render(frequency: Double): ShortArray {
        val samples = (SAMPLE_RATE * DURATION_SECONDS).toInt()
        val raw = DoubleArray(samples)
        var peak = 0.0
        for (i in 0 until samples) {
            val t = i.toDouble() / SAMPLE_RATE
            var v = 0.0
            for (h in HARMONICS.indices) {
                val f = frequency * (h + 1)
                if (f > SAMPLE_RATE / 2) break
                v += HARMONICS[h] * exp(-t * (2.5 + 1.5 * h)) * sin(2 * PI * f * t)
            }
            val attack = min(1.0, t / ATTACK_SECONDS)
            val tail = min(1.0, (samples - i).toDouble() / (SAMPLE_RATE * 0.05))
            raw[i] = v * attack * tail
            peak = maxOf(peak, abs(raw[i]))
        }
        val gain = 0.8 * Short.MAX_VALUE / peak
        return ShortArray(samples) { (raw[it] * gain).toInt().toShort() }
    }
}
