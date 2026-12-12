// run.js — seeded RNG, the branching 15-row descent map, run state,
// mystery events, and shop stock. Pure logic: no DOM anywhere in here.

import { starterDeck, RELICS, rollRewardCards } from "./cards.js";
import { encounterFor } from "./foes.js";

// mulberry32: tiny deterministic RNG so ?seed= runs and autopilot tests
// replay exactly, and screenshots can stage the same fight every time.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  const rng = () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  rng.int = (lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
  rng.pick = (arr) => arr[Math.floor(rng() * arr.length)];
  rng.shuffle = (arr) => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };
  return rng;
}

export const ROWS = 15;
export const NODE_META = {
  fight: { icon: "sword", label: "Fight" },
  elite: { icon: "skull", label: "Elite" },
  shop: { icon: "coin", label: "Shop" },
  campfire: { icon: "campfire", label: "Campfire" },
  event: { icon: "mystery", label: "Mystery" },
  treasure: { icon: "chest", label: "Treasure" },
  boss: { icon: "crown", label: "The Ashen Warden" },
};

// Rows 1..14 branch; row 15 is the Warden alone. Guarantees keep every run
// fair: a campfire on row 14, treasure mid-descent, no elites before row 5,
// and never two shops/campfires forced back to back on every path.
export function generateMap(rng) {
  const rows = [];
  for (let r = 1; r <= ROWS; r++) {
    if (r === ROWS) {
      rows.push([{ id: `r${r}n0`, row: r, col: 2, type: "boss", next: [] }]);
      continue;
    }
    const width = r === 1 ? 3 : rng.int(3, 5);
    const cols = rng.shuffle([0, 1, 2, 3, 4].slice()).slice(0, width).sort((x, y) => x - y);
    const row = cols.map((col, i) => ({
      id: `r${r}n${i}`, row: r, col, type: rollNodeType(rng, r), next: [],
    }));
    rows.push(row);
  }
  // Guarantee the beats a good run needs.
  forceType(rows, 8, "treasure", rng);
  forceType(rows, 14, "campfire", rng);
  forceType(rows, 7, "campfire", rng);
  if (!rows.flat().some((n) => n.type === "shop")) forceType(rows, 6, "shop", rng);
  if (!rows.flat().some((n) => n.type === "elite")) forceType(rows, 10, "elite", rng);
  // Wire edges: each node reaches the 1-2 nearest nodes in the next row,
  // and every node in the next row keeps at least one incoming edge.
  for (let r = 0; r < rows.length - 1; r++) {
    const here = rows[r];
    const below = rows[r + 1];
    for (const node of here) {
      const sorted = [...below].sort(
        (a, b) => Math.abs(a.col - node.col) - Math.abs(b.col - node.col),
      );
      node.next = [sorted[0].id];
      if (sorted[1] && rng() < 0.55 && Math.abs(sorted[1].col - node.col) <= 2) {
        node.next.push(sorted[1].id);
      }
    }
    for (const target of below) {
      if (!here.some((n) => n.next.includes(target.id))) {
        const nearest = [...here].sort(
          (a, b) => Math.abs(a.col - target.col) - Math.abs(b.col - target.col),
        )[0];
        nearest.next.push(target.id);
      }
    }
  }
  return rows;
}

function rollNodeType(rng, row) {
  if (row <= 2) return "fight";
  const roll = rng();
  if (row >= 5 && roll < 0.13) return "elite";
  if (roll < 0.24) return "event";
  if (roll < 0.33) return "shop";
  if (roll < 0.43) return "campfire";
  return "fight";
}

function forceType(rows, row, type, rng) {
  const nodes = rows[row - 1];
  if (nodes.some((n) => n.type === type)) return;
  nodes[Math.floor(rng() * nodes.length)].type = type;
}

export function newRun(seed) {
  const rng = makeRng(seed);
  return {
    seed,
    rng,
    screen: "title",
    map: generateMap(rng),
    atNode: null, // node id the keeper stands on; null = above row 1
    visited: [],
    hp: 82,
    maxHp: 82,
    gold: 99,
    deck: starterDeck(),
    relics: [],
    reviveUsed: false,
    stats: { fights: 0, elites: 0, cardsPlayed: 0, embersBanked: 0, goldEarned: 0, turns: 0 },
    combat: null,
    reward: null,
    shop: null,
    event: null,
    message: "",
  };
}

export function nodeById(run, id) {
  for (const row of run.map) for (const n of row) if (n.id === id) return n;
  return null;
}

export function reachableNodes(run) {
  if (!run.atNode) return run.map[0];
  const here = nodeById(run, run.atNode);
  return here.next.map((id) => nodeById(run, id)).filter(Boolean);
}

export function hasRelic(run, id) {
  return run.relics.includes(id);
}

export function gainRelic(run, id) {
  if (hasRelic(run, id)) return false;
  run.relics.push(id);
  if (id === "coalheart") {
    run.maxHp += 10;
    run.hp = Math.min(run.maxHp, run.hp + 10);
  }
  return true;
}

export function rollRelic(run) {
  const pool = RELICS.filter((r) => !hasRelic(run, r.id));
  if (!pool.length) return null;
  return pool[Math.floor(run.rng() * pool.length)].id;
}

// Shop stock: 4 cards, 1 relic, 1 removal slot. Prices bend with rarity
// and the Merchant's Mark; removal gets pricier each time it is used.
export function makeShop(run) {
  const discount = hasRelic(run, "merchantmark") ? 0.75 : 1;
  const price = (base) => Math.round(base * discount);
  const cards = rollRewardCards(run.rng, 4, 0.04).map((id) => ({
    id, sold: false, price: price(45 + run.rng.int(0, 35)),
  }));
  const relicId = rollRelic(run);
  return {
    cards,
    relic: relicId ? { id: relicId, sold: false, price: price(150) } : null,
    removalPrice: price(75),
    removalUsed: false,
  };
}

// Four mystery events. Each choice is data; ui.js applies the effect key
// through applyEventChoice so the autopilot can reason about them too.
export const EVENTS = [
  { id: "shrine", title: "Shrine of the First Keeper",
    body: "A stone keeper kneels in the ash, lantern raised. The flame inside is real, and it is watching you back.",
    choices: [
      { label: "Offer 12 HP to the flame", hint: "Gain a random relic", effect: "shrineRelic" },
      { label: "Warm your hands", hint: "Heal 18 HP", effect: "heal18" },
      { label: "Walk on", hint: "Nothing happens", effect: "none" },
    ] },
  { id: "cart", title: "The Overturned Cart",
    body: "A merchant's cart lies split open, goods spilling into the ash. Something small is still moving under the canvas.",
    choices: [
      { label: "Search the wreckage", hint: "Gain 70 gold, lose 6 HP", effect: "cartGold" },
      { label: "Take the sealed card case", hint: "Add a random rare card", effect: "cartCard" },
      { label: "Leave it to the ash", hint: "Nothing happens", effect: "none" },
    ] },
  { id: "well", title: "The Ember Well",
    body: "A well of banked coals breathes slowly below. Old keepers say whatever you throw in comes back changed.",
    choices: [
      { label: "Throw in a card", hint: "Remove a card from your deck", effect: "wellRemove" },
      { label: "Drink the warm ash-water", hint: "Heal 12, gain 40 gold", effect: "wellDrink" },
      { label: "Bank your light and rest", hint: "Upgrade a random card", effect: "wellUpgrade" },
    ] },
  { id: "choir", title: "The Ash Choir",
    body: "Voices rise from a crack in the stair, harmonizing on a note that makes your lantern flame lean toward them.",
    choices: [
      { label: "Sing back", hint: "Gain a relic, lose 8 Max HP", effect: "choirRelic" },
      { label: "Cover your ears and hurry", hint: "Gain 50 gold", effect: "choirGold" },
      { label: "Listen until it fades", hint: "Heal 10 HP", effect: "heal10" },
    ] },
];

export function encounterKindFor(node) {
  if (node.type === "boss") return "boss";
  if (node.type === "elite") return "elite";
  return "fight";
}

export function foesForNode(run, node) {
  return encounterFor(run.rng, node.row, encounterKindFor(node));
}
