# The PWA replaces the native Android app

Vialin started as a native Kotlin/Compose Android app (kept at git tag `android-final`). We replaced it with a single Progressive Web App because the main goal became competition between Players through shared Leaderboards, and one web app reaches every player: iPhones, desktops, and Android phones where sideloading is blocked (e.g. children's phones under Family Link). Maintaining two apps with identical rules was not worth it.

## Consequences

- Landscape can only be requested, not forced: installed PWAs on Android honour the manifest, iOS does not, so portrait shows a "rotate your phone" overlay.
- No vibration on iOS (no Vibration API there); wrong answers still get the visual highlight.
- Best scores from the Android app were not migrated; every Player starts fresh.
