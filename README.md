# starforge-duels

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/JollyQL/starforge-duels/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/JollyQL/starforge-duels/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Starforge Duels — Cards of the Ashen Court** is an original three-lane card game.
Duel Mira the Novice, Corvin the Adept and Seraphine, Ashen Queen across a
forge-lit table: spend ember to play creatures into three blessed lanes, cast
spells, then end your turn and watch your board strike on its own.

- **Four suits, 21 cards:** Flame (Spark, Pierce), Tide (draw, Ward), Thorn
  (Guard, Bloom, Venom) and Star (Frenzy finishers), each with its own frame,
  sigil art and readable cost / attack / health
- **Seven keywords:** Guard intercepts, Pierce spills to the hero, Ward negates
  a hit, Venom fells what it wounds, Frenzy strikes twice, Spark burns on
  arrival, Bloom mends its hero
- **Three blessed lanes:** Ember Lane +1 attack, Tide Lane refreshes Ward,
  Grove Lane blooms — placement is a decision, not a formality
- **A real opponent:** the court AI scores trades, lane fit, Guard coverage and
  spell timing, and plays more of its hand each duel
- **Complete arc:** title screen with difficulty, live HUD (both heroes, ember,
  decks, hands, round, score, forecast, battle log), victory and defeat screens
  with stars and stats, retry and next-duel flow
- Mouse or keyboard (1–8 select, Q/W/E lanes, Space ends the turn, H help,
  M mute); synthesized WebAudio, no audio files
- Static files only: no build step, no network requests

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Hand in the entry (copies `game/` and `screenshots/` to `/output`, writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=9yq1s8k2&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
