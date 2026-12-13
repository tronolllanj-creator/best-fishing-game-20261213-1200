# TIDEBELL HARBOR

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/tronolllanj-creator/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/tronolllanj-creator/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**TIDEBELL HARBOR** is an original 2D canvas fishing game. You are the harbor bell-keeper of Tidebell, out on the dawn tide before the market bell rings at dusk. Cast into three depth zones, hook what bites on the bell chime, and reel it in without snapping the line or letting it shake free. Every catch is counted, weighed, logged and sold; spend coins on upgrades, finish harbor quests, and ride the weather through a full day that ends on the day's-worth ledger.

It is a small, self-contained build: plain ES modules, no build step, no library, no network. Static files live under `game/`.

## What it plays like

- **Dawn harbor bell-keeper.** The keeper in a yellow sou'wester fishes from a little boat that bobs on the harbor water, a lighthouse-and-bell on the horizon behind her.
- **Aim and charge a cast.** Sweep the rod across three zones — SHALLOWS, KELP BED, BELL TRENCH — and charge power before the bobber plops in.
- **Hook on the bell chime.** When the bobber dips, a bell chimes and a big `!` flashes; press in that short window or the fish is scared off.
- **Reel-tension minigame.** Hold to reel and near the fish under a tension meter with green / yellow / red zones. The fish surges in bursts, shaking and splashing and spiking the tension; release to let slack build, but hold it too long and the fish shakes free, max the meter and the line snaps.
- **12 original species.** From the common Harbor Sprat up to the legendary **Old Bellmother** of the trench, each with its own colours, size, rarity, surging and coin value.
- **Counted catch log and codex.** The parchment-and-brass HUD on the right always shows CAUGHT n, total kg, coins, the tension meter and the last six catches, plus the full-day catch list.
- **Harbor shop upgrades.** Four rows — longer rod, stronger line, shinier lure, brighter lantern — bought with earned coins.
- **Quests.** The current harbor quest has a kind, a target and a coin reward.
- **Weather and day cycle.** Calm, breeze and squall each change the reel and the bite odds. The sky shifts dawn → day → dusk over a 240-second day; when the dusk bell rings, the **day ledger** shows the day's worth.

## Controls

| Action | Keys | Mouse / touch |
| --- | --- | --- |
| Aim the rod | `Left` / `Right` or `A` / `D` | move pointer (sets angle) |
| Charge cast | hold `Space` | hold primary button |
| Cast | release `Space` | release primary button (after charging) |
| Hook on the `!` | `Space` / click during the window | click during the window |
| Reel | hold `Space` | hold primary button |
| Ease tension | release `Space` | release primary button |
| Buy shop upgrade | `1` `2` `3` `4` | click a shop row (when not reeling) |
| Confirm / next day (ledger) | `Enter` | click |
| Pause / resume | `P` or `Esc` | — |
| Restart day | `R` | — |
| Mute | `M` | — |

## Scoring

- **Weight** — each fish is weighed in kg; the run totals it.
- **Coins** — a fish sells at its rarity base value scaled by weight; rarer, bigger fish pay far more, and squalls and dusk raise the odds of deeper, rarer bites.
- **Upgrades** — a better lure casts deeper and up-shifts the species table; a brighter lantern adds a dusk bonus; a longer rod and stronger line widen the reel's safe band.
- **Quests** — complete a harbor quest for a bonus coin payout.
- At dusk the ledger tallies **catches, total weight, coins earned, best fish, species found and quest result** — that is the day's worth.

## Run

Static files — no server, no build step required.

- **Open directly:** open `game/index.html` (or the bundle that loads `game/src/main.js`) in a modern browser. A local static server is the most reliable option:

  ```bash
  python3 -m http.server 8000
  # then open http://localhost:8000/game/index.html
  ```

- **Screenshot staging (deterministic):** append a query param to load a canned shot — `?shot=start|play|rush|end` — each stages a real game state (title, mid-day reel, dusk squall with the Old Bellmother on the line, and the day ledger). A seeded run uses `?seed=N`.

Everything runs on a fixed `1/60` step; the renderer scales the fixed 1280×720 scene to the window so it stays crisp and legible.
