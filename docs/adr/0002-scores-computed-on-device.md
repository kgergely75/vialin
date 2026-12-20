# Scores are computed on the device and only sanity-checked by the server

A Game runs entirely in the browser, and the finished result is sent to Supabase, which applies light plausibility checks (Score ≤ correct × 1000, at most 250 answers, at most 30 Games per hour per Player) before it counts on a Leaderboard. A determined player could still submit a fake Score. We accepted that because Vialin is a learning game played among people who know each other (classes, families), and the cheat-proof alternative — the server choosing every Pitch and timing every answer — would need a live connection for the whole Game, ruling out offline play and adding latency to every tap.

## Consequences

- Leaderboard integrity relies on the sanity checks plus social trust; if abuse appears, Group owners can remove members, and stricter checks can be added server-side without changing the client.
- Players are identified by an anonymous device login plus a nickname, with no personal data; a Player's identity is a separate row from the login so a transfer code can move it to another device.
