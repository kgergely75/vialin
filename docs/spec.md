# Vialin — specification

Terms follow [GLOSSARY.md](../GLOSSARY.md). Why this is a PWA and not a native app: [ADR 0001](adr/0001-pwa-replaces-android-app.md).

## Platform
- Progressive Web App: TypeScript + Vite, no UI framework, `vite-plugin-pwa`. Served from GitHub Pages at `https://kgergely75.github.io/vialin/`.
- Installable, fullscreen, landscape requested in the manifest; on phones held in portrait a "rotate your phone" overlay covers the app.
- Works fully offline after the first visit.
- Follows the system light/dark theme. UI language follows the device: Hungarian on Hungarian devices, English otherwise. Answer buttons are always C D E F G A H.
- Keyboard: C–H answer, Space/Enter starts (or plays again once the results unlock), Esc goes Home.
- Screen kept awake during a Game (Wake Lock); short vibration on a wrong answer where supported (not iOS).

## Screen layout (Game)
- Thin top bar: time left (counting down) and current Score.
- Centre: the Grand staff (treble above bass, joined by a brace), black ink on a paper-white panel in both themes. Clefs drawn as vector paths.
- Left edge, vertical column: **C D E F**. Right edge, vertical column: **G A H**. Buttons answer on first touch.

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
- No pause button. If the app leaves the foreground, the Game is abandoned (nothing saved) and the Player returns Home.
- No streaks.

## Sound
- After every answer the Prompt's Pitch is played (on a wrong answer, that is the correct Pitch); never when a Prompt appears.
- A piano-like tone synthesised in the app at the Pitch's real octave (A4 = 440 Hz); a new tone cuts off the previous one.
- Sound on/off toggle on Home, on by default, remembered on the device.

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

## Competition
Why Scores are trusted from the device: [ADR 0002](adr/0002-scores-computed-on-device.md).

- Player: unique nickname (3–16 chars, letters incl. Hungarian accents, digits, space, `_`, `-`; case-insensitive unique; bad-word filtered; changeable) with an anonymous device login. A Player can delete themselves and all their Games in-app. No other personal data.
- Transfer code (`XXXX-XXXX-XXXX`, from an alphabet without look-alikes) continues the same Player on another device. It is stored hashed and works once; asking for a new one cancels the old. A device that already has a Player with Games must delete it before using a code.
- When a Group's owner leaves or is deleted, the longest-standing member becomes owner; an empty Group is deleted.
- Every finished Game is saved (Player, Clef mode, Score, correct/answered, average and fastest Response time, time played). Games finished offline are queued and sent when online. Server-side sanity checks: Score ≤ correct × 1000, plausible answer count, at most ~30 Games per hour.
- Leaderboards per Clef mode: all-time and this week (resets Monday 00:00 Europe/Budapest), for everyone or for one Group. Top 20 plus the Player's own row; ties go to whoever reached the Score first.
- Groups: any Player creates one and gets a 6-character Join code; Players can be in several Groups and leave any time; the owner renames, removes members, regenerates the code, deletes the Group; max 100 members.
- UI: nickname screen on first launch; Home gets a Leaderboard button and the nickname corner (Settings: nickname, transfer code, Groups, delete Player); the results screen shows the weekly Place, e.g. "3rd (↑2)".
- Backend: Supabase (EU, Ireland) with anonymous auth. Tables are closed (RLS, no policies); all access goes through validated security-definer functions. Schema as migrations in `supabase/migrations/`, applied with `npx supabase db push --linked`.

## Persistence on the device
- The Sound setting, this device's Best score per Clef mode (Home shows the higher of this and the Player's Best score on the server), and the queue of Games not yet sent.

## Testing / done
- Vitest unit tests: notation (Pitch → Note name, ranges, ledger lines, frequencies), scoring, Rank, no-repeat Pitch picker.
- Done = tests pass, and the installed app runs in landscape on a real phone.
