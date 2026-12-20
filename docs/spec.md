# Vialin — v1 specification

Terms follow [GLOSSARY.md](../GLOSSARY.md).

## Platform
- Native Android, Kotlin + Jetpack Compose, Material 3 (follows system light/dark).
- Package `hu.evonit.vialin`, minSdk 26, landscape only.
- UI language follows the phone: Hungarian on Hungarian phones, English otherwise. Answer buttons are always C D E F G A H.

## Screen layout (Game)
- Thin top bar: time left (counting down) and current Score.
- Centre: the Grand staff (treble above bass, joined by a brace), black ink on a paper-white panel in both themes. Clefs drawn as vector paths.
- Left edge, vertical column: **C D E F**. Right edge, vertical column: **G A H**.

## Notation rules
- Answers are the seven natural Note names C D E F G A H (H = English B natural). No accidentals.
- Octave is ignored: only the Note name is judged.
- Pitch range: each staff plus up to 2 Ledger lines above and below.
  - Treble: A3 … C6. Bass: C2 … E4 (lowest/highest Pitch sits on the second Ledger line).
- Clef mode: treble only / bass only / both (default). In "both", the clef is random per Prompt.

## Game flow
- Home: Clef mode picker, Best score for the selected mode, Sound toggle, Start.
- Start → 3-2-1 countdown → first Prompt, clock starts. Game lasts a fixed 60 s.
- Next Pitch is random within range; never the same Pitch, nor the same Note name, as the previous Prompt.
- Correct: button flashes green, "+points" shown briefly, next Prompt within ~150 ms.
- Wrong: −300 Points ("−300" shown in red), short vibration, correct button highlighted ~0.7 s, then next Prompt. The clock keeps running.
- Clock reaches 0: the unanswered Prompt is dropped.
- No pause button. If the app leaves the foreground, the Game is abandoned (nothing saved) and the player returns Home.
- No streaks.

## Sound
- After every answer the Prompt's Pitch is played (on a wrong answer, that is the correct Pitch); never when a Prompt appears.
- A piano-like tone synthesised in the app at the Pitch's real octave (A4 = 440 Hz); a new tone cuts off the previous one.
- Sound on/off toggle on Home, on by default, remembered on the device. Uses media volume.

## Scoring
- Points for a correct answer = `max(100, 1000 − 100 × responseSeconds)`, rounded to an integer.
- A wrong answer costs 300 Points, so random guessing scores below zero on average.
- Score = sum of Points in a Game, never below 0.
- Rank by Score: ★ Skilful ≥ 5 000, ★★ Master ≥ 12 000, ★★★ Virtuoso ≥ 20 000; below that Beginner.

## Results screen (reward)
- Night-purple gradient background in both themes.
- Stars pop in one by one after the Score counts up from 0 (~1.2 s); Rank title fades in after.
- Stat cards: accuracy (% and correct / answered), average Response time of correct answers, fastest correct answer.
- New Best score: "New best!" badge, confetti burst, and a C–E–G–C arpeggio (if Sound is on).
- Buttons: Home, Play again, centred at the bottom (clear of where the answer columns were). They stay hidden and untappable for 2.5 s so stray taps from the Game can't skip the results; a new Game only starts from Play again.


## Persistence
- Best score per Clef mode, stored locally. No accounts, no online features.

## Testing / done
- Unit tests: scoring formula, Pitch → Note name per clef, no-repeat Pitch picker.
- Done = builds and runs in landscape on an emulator.
