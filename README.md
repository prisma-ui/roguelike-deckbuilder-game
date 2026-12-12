# Emberdeck — The Ashen Descent

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/prisma-ui/roguelike-deckbuilder-game/rank.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/prisma-ui/roguelike-deckbuilder-game/reward.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)

An entry for the make.fun [Make the best roguelike deckbuilder game](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600) bounty.

You are the Lantern-Keeper, descending 15 rows of ash to face The Ashen Warden.
The hook is the **Ember bank**: unspent Energy becomes Embers at end of turn,
fueling Backdraft, Ember Ward, and Emberfall — so every turn is spend-now vs
bank-for-later, and ending a turn early is a plan, not a waste.

- Branching 15-row map: fights, elites, shops, campfires, mystery events,
  treasure, and the Warden (summons, Ember toll, charged heavy hit, enrage).
- Turn-based combat with hand/draw/discard/exhaust, a 3-Energy orb, Ember
  bank pips, Block, Burn / Dimmed / Exposed / Might, and powers.
- 24 cards with campfire upgrades, 9 foes + 2 elites with telegraphed intent
  badges (damage preview accounts for buffs and debuffs), 1-of-3 card rewards,
  10 relics, shop card removal, HP persistence, and a revive relic.
- Mouse + keyboard (1–9, Space, Esc), card fan and hover, damage numbers,
  screen shake, synthesized WebAudio, and drifting ember particles.
- Inline SVG art, zero network, zero assets: static files only.

## Play

```sh
node serve.ts            # serves game/ on http://localhost:8080
```

Or open `game/index.html` through any static file server. Add `?seed=123`
for a reproducible run.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, stdlib only) copies `game/` and `screenshots/` to the
output directory and writes `dossier.json` with the vendored make.fun library.
