// foes.js — 9 regular foes, 2 elites, and the Ashen Warden.
// Each foe is a move table; combat.js rolls a telegraphed intent from it so
// the player always sees the hit coming and can plan around it.
// Move kinds: hit (dmg x times), block, buff (Might), debuff (status on you),
// burnSelf handled via status, summon (boss), charge (next hit is huge),
// toll (steal Embers/gold or bite), enrage is a boss phase, not a move.

export const FOES = [
  { id: "ashrat", name: "Ash Rat", hp: [24, 30], tier: 1, hue: 28, shape: "rat",
    blurb: "It nests in warm cinders and bites ankles first.",
    moves: [
      { kind: "hit", dmg: 6, w: 3, label: "Gnaw" },
      { kind: "hit", dmg: 3, times: 2, w: 2, label: "Double Nip" },
      { kind: "block", amt: 6, w: 1, label: "Burrow" },
    ] },
  { id: "cinderimp", name: "Cinder Imp", hp: [26, 33], tier: 1, hue: 12, shape: "imp",
    blurb: "A giggling spark with a grudge against lanterns.",
    moves: [
      { kind: "hit", dmg: 7, w: 3, label: "Spark Jab" },
      { kind: "debuff", status: "dimmed", amt: 1, w: 2, label: "Smoke in Eyes" },
      { kind: "buff", amt: 1, w: 1, label: "Stoke Self" },
    ] },
  { id: "sootwraith", name: "Soot Wraith", hp: [32, 40], tier: 1, hue: 260, shape: "wraith",
    blurb: "The shape smoke makes when it remembers a face.",
    moves: [
      { kind: "hit", dmg: 9, w: 3, label: "Cold Grasp" },
      { kind: "debuff", status: "exposed", amt: 1, w: 2, label: "Unveil" },
      { kind: "hit", dmg: 5, times: 2, w: 1, label: "Twin Claws" },
    ] },
  { id: "lanternthief", name: "Lantern Thief", hp: [30, 37], tier: 1, hue: 45, shape: "thief",
    blurb: "It does not want your gold. It wants your light.",
    moves: [
      { kind: "toll", amt: 2, w: 2, label: "Snuff Embers" },
      { kind: "hit", dmg: 8, w: 3, label: "Hook Swipe" },
      { kind: "block", amt: 8, w: 1, label: "Slip Away" },
    ] },
  { id: "coalgolem", name: "Coal Golem", hp: [40, 48], tier: 2, hue: 20, shape: "golem",
    blurb: "Slow, patient, and hot enough to crack stone.",
    moves: [
      { kind: "hit", dmg: 10, w: 3, label: "Slam" },
      { kind: "block", amt: 12, w: 2, label: "Harden" },
      { kind: "buff", amt: 2, w: 1, label: "Feed the Core" },
    ] },
  { id: "smokeserpent", name: "Smoke Serpent", hp: [40, 48], tier: 2, hue: 160, shape: "serpent",
    blurb: "You hear it only when it decides you should.",
    moves: [
      { kind: "hit", dmg: 4, times: 3, w: 2, label: "Triple Strike" },
      { kind: "hit", dmg: 10, w: 3, label: "Coil Crush" },
      { kind: "debuff", status: "dimmed", amt: 2, w: 1, label: "Choking Veil" },
    ] },
  { id: "furnaceknight", name: "Furnace Knight", hp: [44, 52], tier: 2, hue: 4, shape: "knight",
    blurb: "His oath burned away. The armor kept marching.",
    moves: [
      { kind: "hit", dmg: 11, w: 3, label: "Brand Blade" },
      { kind: "block", amt: 10, w: 2, label: "Shield Wall" },
      { kind: "hit", dmg: 7, times: 2, w: 2, label: "Cross Cut" },
    ] },
  { id: "emberwitch", name: "Ember Witch", hp: [36, 44], tier: 3, hue: 320, shape: "witch",
    blurb: "She reads fortunes in other people's ashes.",
    moves: [
      { kind: "debuff", status: "exposed", amt: 2, w: 2, label: "Mark of Ash" },
      { kind: "hit", dmg: 10, w: 3, label: "Hex Bolt" },
      { kind: "buff", amt: 2, w: 1, label: "Drink Embers" },
    ] },
  { id: "hollowbell", name: "Hollow Bell", hp: [48, 56], tier: 3, hue: 200, shape: "bell",
    blurb: "It tolls for whoever is still listening.",
    moves: [
      { kind: "hit", dmg: 9, w: 2, label: "Toll" },
      { kind: "charge", dmg: 20, w: 2, label: "Gather the Peal" },
      { kind: "block", amt: 14, w: 1, label: "Iron Silence" },
    ] },
];

export const ELITES = [
  { id: "pyrerevenant", name: "Pyre Revenant", hp: [78, 88], tier: 4, hue: 0, shape: "revenant", elite: true,
    blurb: "It died on a pyre and refused to stay lit down.",
    moves: [
      { kind: "hit", dmg: 13, w: 3, label: "Pyre Blade" },
      { kind: "hit", dmg: 5, times: 3, w: 2, label: "Flame Lash" },
      { kind: "buff", amt: 2, w: 1, label: "Rekindle" },
      { kind: "debuff", status: "dimmed", amt: 1, w: 1, label: "Ashen Gaze" },
    ] },
  { id: "ashencolossus", name: "Ashen Colossus", hp: [98, 110], tier: 4, hue: 35, shape: "colossus", elite: true,
    blurb: "A statue of the first keeper, still guarding the stair.",
    moves: [
      { kind: "hit", dmg: 15, w: 3, label: "Monument Fist" },
      { kind: "block", amt: 16, w: 2, label: "Stone Skin" },
      { kind: "charge", dmg: 26, w: 1, label: "Raise Both Arms" },
    ] },
];

export const BOSS = {
  id: "ashenwarden", name: "The Ashen Warden", hp: [152, 152], tier: 5, hue: 275, shape: "warden", boss: true,
  blurb: "Keeper of the last stair. He collects every light that descends.",
  moves: [
    { kind: "hit", dmg: 13, w: 3, label: "Warden's Brand" },
    { kind: "summon", w: 2, label: "Call the Ashen" },
    { kind: "toll", amt: 4, w: 2, label: "Toll of Embers" },
    { kind: "debuff", status: "exposed", amt: 2, w: 1, label: "Sentence" },
    { kind: "charge", dmg: 26, w: 2, label: "Raise the Great Brand" },
  ],
};

export const FOE_BY_ID = Object.fromEntries(
  [...FOES, ...ELITES, BOSS].map((f) => [f.id, f]),
);

// Encounter table by depth: rows 1-4 gentle, 5-9 mixed, 10-14 hard.
export function encounterFor(rng, row, kind) {
  if (kind === "boss") return [BOSS.id];
  if (kind === "elite") return [ELITES[Math.floor(rng() * ELITES.length)].id];
  const tierCap = row <= 4 ? 1 : row <= 9 ? 2 : 3;
  const pool = FOES.filter((f) => f.tier <= tierCap && f.tier >= tierCap - 1);
  const pick = () => pool[Math.floor(rng() * pool.length)].id;
  const count = row <= 3 ? 1 : rng() < (row >= 10 ? 0.26 : 0.34) ? 2 : 1;
  const group = [pick()];
  if (count === 2) group.push(pick());
  // Two tier-3 foes together is a wall, not a fight: soften the second.
  if (group.length === 2 && row >= 10 && rng() < 0.6) {
    const soft = FOES.filter((f) => f.tier === 2);
    group[1] = soft[Math.floor(rng() * soft.length)].id;
  }
  return group;
}

// Human-readable intent, with the damage preview already adjusted for
// Might / Dimmed on the foe and Exposed on the player (done in combat.js).
export function intentText(intent) {
  if (!intent) return "";
  const m = intent.move;
  switch (m.kind) {
    case "hit": return m.times > 1 ? `${intent.preview}×${m.times}` : `${intent.preview}`;
    case "charge": return "CHARGING";
    case "block": return `Block ${m.amt}`;
    case "buff": return `+${m.amt} Might`;
    case "debuff": return m.status === "dimmed" ? "Dims you" : "Exposes you";
    case "toll": return `Steals ${m.amt} Embers`;
    case "summon": return "Summons aid";
    default: return m.label;
  }
}
export function intentIcon(intent) {
  if (!intent) return "";
  const m = intent.move;
  if (m.kind === "hit") return "sword";
  if (m.kind === "charge") return "charge";
  if (m.kind === "block") return "shield";
  if (m.kind === "buff") return "fist";
  if (m.kind === "debuff") return "eye";
  if (m.kind === "toll") return "flame";
  if (m.kind === "summon") return "summon";
  return "sword";
}
