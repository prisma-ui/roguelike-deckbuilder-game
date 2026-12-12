// cards.js — the 24-card pool, campfire upgrades, and the 10 relics.
// Every card is data plus a small effect function run by combat.js, so the
// same definitions drive the browser game and the headless balance autopilot.

export const RARITY_COLORS = {
  starter: "#9aa3ad",
  common: "#c8b48a",
  uncommon: "#7fc7a5",
  rare: "#f0b35e",
};

// Effect helpers receive (ctx, card) where ctx is built by combat.js:
// ctx.hit(foe, base), ctx.hitAll(base), ctx.block(n), ctx.burn(foe, n),
// ctx.embers(n) gain, ctx.spendEmbers(n) -> spent, ctx.draw(n),
// ctx.energy(n), ctx.heal(n), ctx.hurtSelf(n), ctx.power(id, n),
// ctx.status(foe, id, n), ctx.selfStatus(id, n). ctx.foe is the target.
export const CARDS = [
  { id: "strike", name: "Lantern Strike", cost: 1, type: "attack", rarity: "starter", icon: "sword",
    text: "Deal 7 damage.", upText: "Deal 10 damage.",
    play: (c, k) => c.hit(c.foe, k.up ? 10 : 7) },
  { id: "ward", name: "Ash Ward", cost: 1, type: "skill", rarity: "starter", icon: "shield",
    text: "Gain 6 Block.", upText: "Gain 9 Block.",
    play: (c, k) => c.block(k.up ? 9 : 6) },
  { id: "dart", name: "Ember Dart", cost: 1, type: "attack", rarity: "common", icon: "dart",
    text: "Deal 4 damage. Apply 3 Burn.", upText: "Deal 6 damage. Apply 4 Burn.",
    play: (c, k) => { c.hit(c.foe, k.up ? 6 : 4); c.burn(c.foe, k.up ? 4 : 3); } },
  { id: "backdraft", name: "Backdraft", cost: 1, type: "attack", rarity: "uncommon", icon: "flame",
    text: "Spend ALL Embers. Deal 3 damage per Ember spent.",
    upText: "Spend ALL Embers. Deal 4 damage per Ember spent.",
    play: (c, k) => { const s = c.spendEmbers(99); c.hit(c.foe, s * (k.up ? 4 : 3)); } },
  { id: "emberward", name: "Ember Ward", cost: 0, type: "skill", rarity: "common", icon: "wardflame",
    text: "Spend up to 3 Embers. Gain 4 Block per Ember spent.",
    upText: "Spend up to 4 Embers. Gain 5 Block per Ember spent.",
    play: (c, k) => { const s = c.spendEmbers(k.up ? 4 : 3); c.block(s * (k.up ? 5 : 4)); } },
  { id: "emberfall", name: "Emberfall", cost: 2, type: "attack", rarity: "rare", icon: "meteor", target: "all",
    text: "Deal 8 to ALL foes, apply 2 Burn. Spend 4 Embers if able: +8 damage.",
    upText: "Deal 11 to ALL foes, apply 3 Burn. Spend 4 Embers if able: +8 damage.",
    play: (c, k) => {
      let dmg = k.up ? 11 : 8;
      if (c.emberCount() >= 4) { c.spendEmbers(4); dmg += 8; }
      c.hitAll(dmg); c.burnAll(k.up ? 3 : 2);
    } },
  { id: "kindling", name: "Kindling", cost: 0, type: "skill", rarity: "common", icon: "twig", exhaust: true,
    text: "Gain 2 Embers. Draw 1 card. Exhaust.", upText: "Gain 3 Embers. Draw 1 card. Exhaust.",
    play: (c, k) => { c.embers(k.up ? 3 : 2); c.draw(1); } },
  { id: "stoke", name: "Stoke the Wick", cost: 1, type: "power", rarity: "uncommon", icon: "wick",
    text: "Power: at the start of your turn, gain 1 Ember.",
    upText: "Power: at the start of your turn, gain 2 Embers.",
    play: (c, k) => c.power("stoke", k.up ? 2 : 1) },
  { id: "swing", name: "Lantern Swing", cost: 1, type: "attack", rarity: "common", icon: "lantern",
    text: "Deal 8 damage. If you have 3+ Embers, deal 4 more.",
    upText: "Deal 11 damage. If you have 3+ Embers, deal 5 more.",
    play: (c, k) => c.hit(c.foe, (k.up ? 11 : 8) + (c.emberCount() >= 3 ? (k.up ? 5 : 4) : 0)) },
  { id: "ashveil", name: "Ash Veil", cost: 1, type: "skill", rarity: "common", icon: "veil",
    text: "Gain 8 Block and 1 Ember.", upText: "Gain 11 Block and 1 Ember.",
    play: (c, k) => { c.block(k.up ? 11 : 8); c.embers(1); } },
  { id: "cinderstep", name: "Cinder Step", cost: 0, type: "skill", rarity: "uncommon", icon: "boot", exhaust: true,
    text: "Draw 2 cards. Gain 1 Ember. Exhaust.", upText: "Draw 3 cards. Gain 1 Ember. Exhaust.",
    play: (c, k) => { c.draw(k.up ? 3 : 2); c.embers(1); } },
  { id: "poker", name: "Heavy Poker", cost: 2, type: "attack", rarity: "common", icon: "poker",
    text: "Deal 14 damage.", upText: "Deal 19 damage.",
    play: (c, k) => c.hit(c.foe, k.up ? 19 : 14) },
  { id: "twinflares", name: "Twin Flares", cost: 1, type: "attack", rarity: "common", icon: "twin",
    text: "Deal 4 damage twice.", upText: "Deal 6 damage twice.",
    play: (c, k) => { c.hit(c.foe, k.up ? 6 : 4); c.hit(c.foe, k.up ? 6 : 4); } },
  { id: "expose", name: "Expose the Ash", cost: 1, type: "skill", rarity: "uncommon", icon: "eye",
    text: "Deal 3 damage. Apply 2 Exposed (takes +50% damage).",
    upText: "Deal 5 damage. Apply 3 Exposed (takes +50% damage).",
    play: (c, k) => { c.hit(c.foe, k.up ? 5 : 3); c.status(c.foe, "exposed", k.up ? 3 : 2); } },
  { id: "dimwick", name: "Dim the Wick", cost: 1, type: "skill", rarity: "common", icon: "dim",
    text: "Apply 2 Dimmed (deals 25% less). Gain 4 Block.",
    upText: "Apply 3 Dimmed (deals 25% less). Gain 6 Block.",
    play: (c, k) => { c.status(c.foe, "dimmed", k.up ? 3 : 2); c.block(k.up ? 6 : 4); } },
  { id: "mightcoals", name: "Might of Coals", cost: 1, type: "power", rarity: "uncommon", icon: "fist",
    text: "Power: gain 2 Might (attacks deal +2).", upText: "Power: gain 3 Might (attacks deal +3).",
    play: (c, k) => c.selfStatus("might", k.up ? 3 : 2) },
  { id: "furnace", name: "Furnace Heart", cost: 2, type: "power", rarity: "rare", icon: "heart",
    text: "Power: banking Energy grants +2 bonus Embers.",
    upText: "Power: banking Energy grants +3 bonus Embers. Draw 1.",
    play: (c, k) => { c.power("furnace", k.up ? 3 : 2); if (k.up) c.draw(1); } },
  { id: "smoke", name: "Smoke Screen", cost: 2, type: "skill", rarity: "uncommon", icon: "smoke", target: "all",
    text: "Gain 12 Block. Apply 1 Dimmed to ALL foes.",
    upText: "Gain 16 Block. Apply 2 Dimmed to ALL foes.",
    play: (c, k) => { c.block(k.up ? 16 : 12); c.statusAll("dimmed", k.up ? 2 : 1); } },
  { id: "pyre", name: "Pyre Offering", cost: 1, type: "skill", rarity: "rare", icon: "pyre", exhaust: true,
    text: "Lose 3 HP. Gain 2 Energy. Draw 2. Exhaust.",
    upText: "Lose 3 HP. Gain 2 Energy. Draw 3. Exhaust.",
    play: (c, k) => { c.hurtSelf(3); c.energy(2); c.draw(k.up ? 3 : 2); } },
  { id: "bankedblaze", name: "Banked Blaze", cost: 2, type: "attack", rarity: "uncommon", icon: "bank",
    text: "Deal 6 damage, +2 per Ember you hold (Embers are kept).",
    upText: "Deal 9 damage, +2 per Ember you hold (Embers are kept).",
    play: (c, k) => c.hit(c.foe, (k.up ? 9 : 6) + 2 * c.emberCount()) },
  { id: "guardedglow", name: "Guarded Glow", cost: 1, type: "skill", rarity: "common", icon: "glow",
    text: "Gain 6 Block. If you have 2+ Embers, draw 1.",
    upText: "Gain 9 Block. If you have 2+ Embers, draw 1.",
    play: (c, k) => { c.block(k.up ? 9 : 6); if (c.emberCount() >= 2) c.draw(1); } },
  { id: "reprisal", name: "Ashen Reprisal", cost: 1, type: "attack", rarity: "uncommon", icon: "reprisal",
    text: "Deal 5 damage. Gain 5 Block.", upText: "Deal 8 damage. Gain 8 Block.",
    play: (c, k) => { c.hit(c.foe, k.up ? 8 : 5); c.block(k.up ? 8 : 5); } },
  { id: "wildfire", name: "Wildfire", cost: 2, type: "skill", rarity: "uncommon", icon: "wildfire", target: "all",
    text: "Apply 5 Burn to ALL foes.", upText: "Apply 7 Burn to ALL foes.",
    play: (c, k) => c.burnAll(k.up ? 7 : 5) },
  { id: "finallantern", name: "The Final Lantern", cost: 3, type: "attack", rarity: "rare", icon: "finallantern", exhaust: true,
    text: "Deal 22 damage. Spend ALL Embers: +2 damage each. Exhaust.",
    upText: "Deal 28 damage. Spend ALL Embers: +3 damage each. Exhaust.",
    play: (c, k) => { const s = c.spendEmbers(99); c.hit(c.foe, (k.up ? 28 : 22) + s * (k.up ? 3 : 2)); } },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));
export const REWARD_POOL = CARDS.filter((c) => c.rarity !== "starter");

// A deck entry is a fresh instance so upgrades never mutate the definition.
let nextUid = 1;
export function makeCard(id, up = false) {
  return { uid: nextUid++, id, up };
}
export function starterDeck() {
  const deck = [];
  for (let i = 0; i < 5; i++) deck.push(makeCard("strike"));
  for (let i = 0; i < 4; i++) deck.push(makeCard("ward"));
  deck.push(makeCard("dart"));
  deck.push(makeCard("kindling"));
  deck.push(makeCard("ashveil"));
  return deck;
}

export const RELICS = [
  { id: "coalheart", name: "Coal Heart", icon: "heart", text: "+10 Max HP and heal 10 when taken." },
  { id: "secondwick", name: "Second Wick", icon: "wick", text: "Once per run, revive at half HP instead of dying." },
  { id: "embercoil", name: "Ember Coil", icon: "coil", text: "Start every fight with 3 Embers banked." },
  { id: "ironlantern", name: "Iron Lantern", icon: "lantern", text: "Start every fight with 6 Block." },
  { id: "swiftwick", name: "Swift Wick", icon: "boot", text: "Draw 2 extra cards on turn 1 of every fight." },
  { id: "embermagnet", name: "Ember Magnet", icon: "magnet", text: "Banking Energy grants +1 bonus Ember." },
  { id: "oilvial", name: "Vial of Oil", icon: "vial", text: "Burn you apply is +1 stronger." },
  { id: "merchantmark", name: "Merchant's Mark", icon: "coin", text: "Shop prices are 25% lower." },
  { id: "campkettle", name: "Camp Kettle", icon: "kettle", text: "Campfires heal 15 more; smithing also heals 8." },
  { id: "ashencrown", name: "Ashen Crown", icon: "crown", text: "Start every fight with 1 Might." },
];
export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

// Weighted reward roll: rares are scarce early, likelier after elites.
export function rollRewardCards(rng, count, rareBoost = 0) {
  const picks = [];
  const used = new Set();
  let guard = 0;
  while (picks.length < count && guard++ < 200) {
    const roll = rng();
    const want = roll < 0.08 + rareBoost ? "rare" : roll < 0.42 + rareBoost ? "uncommon" : "common";
    const pool = REWARD_POOL.filter((c) => c.rarity === want && !used.has(c.id));
    if (!pool.length) continue;
    const card = pool[Math.floor(rng() * pool.length)];
    used.add(card.id);
    picks.push(card.id);
  }
  return picks;
}
