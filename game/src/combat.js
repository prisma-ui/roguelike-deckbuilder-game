// combat.js — the turn engine: hand/draw/discard/exhaust, Energy, the
// Ember bank, Block, Burn/Dimmed/Exposed/Might, telegraphed intents.
// Pure logic over plain objects; ui.js renders it and drains combat.fx
// for damage numbers, shake, and sound. The autopilot drives it headless.

import { CARD_BY_ID, makeCard } from "./cards.js";
import { FOE_BY_ID } from "./foes.js";
import { hasRelic } from "./run.js";

export const EMBER_CAP = 12;
const TARGETED = new Set([
  "strike", "dart", "backdraft", "swing", "poker", "twinflares",
  "expose", "dimwick", "bankedblaze", "reprisal", "finallantern",
]);
export function cardNeedsTarget(cardId) {
  return TARGETED.has(cardId);
}

let nextFoeUid = 1;
export function spawnFoe(run, defId, row) {
  const def = FOE_BY_ID[defId];
  const scale = def.boss || def.elite ? 1 : 1 + Math.max(0, row - 4) * 0.03;
  const hp = Math.round(run.rng.int(def.hp[0], def.hp[1]) * scale);
  return {
    uid: nextFoeUid++, defId, name: def.name, hp, maxHp: hp, block: 0,
    status: { burn: 0, dimmed: 0, exposed: 0, might: 0 },
    intent: null, chargedHit: 0, enraged: false, lastMove: "",
    elite: !!def.elite, boss: !!def.boss,
  };
}

export function startCombat(run, foeIds, kind, row) {
  const combat = {
    kind, row, turn: 1, over: false, won: false,
    foes: foeIds.map((id) => spawnFoe(run, id, row)),
    hand: [], drawPile: run.rng.shuffle(run.deck.map((c) => ({ ...c }))),
    discard: [], exhaustPile: [],
    energy: 3, maxEnergy: 3,
    embers: hasRelic(run, "embercoil") ? 3 : 0,
    block: hasRelic(run, "ironlantern") ? 6 : 0,
    status: { might: hasRelic(run, "ashencrown") ? 1 : 0, dimmed: 0, exposed: 0 },
    powers: { stoke: 0, furnace: 0 },
    fx: [], log: [],
  };
  for (const foe of combat.foes) rollIntent(run, combat, foe);
  drawCards(run, combat, 5 + (hasRelic(run, "swiftwick") ? 2 : 0));
  pushFx(combat, { kind: "banner", text: kind === "boss" ? "The Ashen Warden" : kind === "elite" ? "Elite!" : "Fight!" });
  return combat;
}

function pushFx(combat, fx) { combat.fx.push(fx); }
export function aliveFoes(combat) { return combat.foes.filter((f) => f.hp > 0); }

// ---- damage math, shared by intents, cards, and the autopilot ----
export function playerHitDamage(combat, foe, base) {
  let dmg = base + combat.status.might;
  if (combat.status.dimmed > 0) dmg = Math.floor(dmg * 0.75);
  if (foe.status.exposed > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}
export function foeHitDamage(run, combat, foe, base) {
  let dmg = base + foe.status.might;
  if (foe.status.dimmed > 0) dmg = Math.floor(dmg * 0.75);
  if (combat.status.exposed > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}
// Total incoming damage if the player ends the turn right now.
export function incomingDamage(run, combat) {
  let total = 0;
  for (const foe of aliveFoes(combat)) {
    if (foe.intent && foe.intent.move.kind === "hit") {
      total += foe.intent.preview * (foe.intent.move.times || 1);
    }
  }
  return total;
}

function damageFoe(run, combat, foe, raw, ignoreBlock = false) {
  if (foe.hp <= 0) return 0;
  let dmg = raw;
  if (!ignoreBlock && foe.block > 0) {
    const absorbed = Math.min(foe.block, dmg);
    foe.block -= absorbed;
    dmg -= absorbed;
    if (absorbed > 0) pushFx(combat, { kind: "blocked", foe: foe.uid, amount: absorbed });
  }
  foe.hp -= dmg;
  pushFx(combat, { kind: "damage", foe: foe.uid, amount: dmg, raw });
  if (foe.hp <= 0) {
    foe.hp = 0;
    pushFx(combat, { kind: "foeDown", foe: foe.uid, name: foe.name });
    combat.log.push(`${foe.name} crumbles to ash.`);
  } else if (foe.boss && !foe.enraged && foe.hp <= foe.maxHp / 2) {
    foe.enraged = true;
    foe.status.might += 2;
    pushFx(combat, { kind: "banner", text: "The Warden ENRAGES!" });
    combat.log.push("The Ashen Warden enrages: +2 Might!");
    refreshIntentPreview(run, combat, foe);
  }
  return dmg;
}

export function hurtPlayer(run, combat, raw) {
  let dmg = raw;
  if (combat.block > 0) {
    const absorbed = Math.min(combat.block, dmg);
    combat.block -= absorbed;
    dmg -= absorbed;
    if (absorbed > 0) pushFx(combat, { kind: "playerBlocked", amount: absorbed });
  }
  run.hp -= dmg;
  pushFx(combat, { kind: "playerDamage", amount: dmg, raw });
  if (run.hp <= 0) {
    if (hasRelic(run, "secondwick") && !run.reviveUsed) {
      run.reviveUsed = true;
      run.hp = Math.floor(run.maxHp / 2);
      pushFx(combat, { kind: "banner", text: "The Second Wick catches!" });
      combat.log.push("The Second Wick revives you at half HP!");
    } else {
      run.hp = 0;
      combat.over = true;
      combat.won = false;
    }
  }
  return dmg;
}

export function drawCards(run, combat, n) {
  for (let i = 0; i < n; i++) {
    if (combat.hand.length >= 10) return;
    if (!combat.drawPile.length) {
      if (!combat.discard.length) return;
      combat.drawPile = run.rng.shuffle(combat.discard);
      combat.discard = [];
      pushFx(combat, { kind: "reshuffle" });
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

function makeContext(run, combat, target) {
  return {
    foe: target,
    emberCount: () => combat.embers,
    hit: (foe, base) => { if (foe) damageFoe(run, combat, foe, playerHitDamage(combat, foe, base)); },
    hitAll: (base) => { for (const f of aliveFoes(combat)) damageFoe(run, combat, f, playerHitDamage(combat, f, base)); },
    block: (n) => { combat.block += n; pushFx(combat, { kind: "block", amount: n }); },
    burn: (foe, n) => {
      if (!foe || foe.hp <= 0) return;
      const amt = n + (hasRelic(run, "oilvial") ? 1 : 0);
      foe.status.burn += amt;
      pushFx(combat, { kind: "status", foe: foe.uid, status: "burn", amount: amt });
    },
    burnAll: (n) => { for (const f of aliveFoes(combat)) makeContext(run, combat, f).burn(f, n); },
    status: (foe, id, n) => {
      if (!foe || foe.hp <= 0) return;
      foe.status[id] += n;
      pushFx(combat, { kind: "status", foe: foe.uid, status: id, amount: n });
      refreshIntentPreview(run, combat, foe);
    },
    statusAll: (id, n) => { for (const f of aliveFoes(combat)) makeContext(run, combat, f).status(f, id, n); },
    selfStatus: (id, n) => { combat.status[id] += n; pushFx(combat, { kind: "selfStatus", status: id, amount: n }); },
    embers: (n) => {
      combat.embers = Math.min(EMBER_CAP, combat.embers + n);
      pushFx(combat, { kind: "embers", amount: n });
    },
    spendEmbers: (n) => {
      const spent = Math.min(combat.embers, n);
      combat.embers -= spent;
      if (spent > 0) pushFx(combat, { kind: "spendEmbers", amount: spent });
      return spent;
    },
    draw: (n) => drawCards(run, combat, n),
    energy: (n) => { combat.energy += n; },
    heal: (n) => { run.hp = Math.min(run.maxHp, run.hp + n); },
    hurtSelf: (n) => hurtPlayer(run, combat, n),
    power: (id, n) => { combat.powers[id] += n; pushFx(combat, { kind: "power", power: id, amount: n }); },
  };
}

// Returns an error string, or null after a successful play.
export function playCard(run, combat, handIndex, targetUid) {
  if (combat.over) return "The fight is over.";
  const card = combat.hand[handIndex];
  if (!card) return "No such card.";
  const def = CARD_BY_ID[card.id];
  if (def.cost > combat.energy) return "Not enough Energy — bank it as Embers instead?";
  let target = aliveFoes(combat).find((f) => f.uid === targetUid) || null;
  if (cardNeedsTarget(card.id) && !target) {
    const alive = aliveFoes(combat);
    if (alive.length === 1) target = alive[0];
    else return "Choose a target.";
  }
  combat.hand.splice(handIndex, 1);
  combat.energy -= def.cost;
  run.stats.cardsPlayed++;
  pushFx(combat, { kind: "cardPlayed", cardId: card.id, name: def.name, foe: target ? target.uid : null });
  def.play(makeContext(run, combat, target), card);
  if (def.type === "power") {
    // Powers stay lit for the fight; they leave the deck cycle.
  } else if (def.exhaust) {
    combat.exhaustPile.push(card);
  } else {
    combat.discard.push(card);
  }
  checkWin(run, combat);
  return null;
}

function checkWin(run, combat) {
  if (!combat.over && aliveFoes(combat).length === 0) {
    combat.over = true;
    combat.won = true;
    pushFx(combat, { kind: "banner", text: "Victory!" });
  }
}

export function rollIntent(run, combat, foe) {
  const def = FOE_BY_ID[foe.defId];
  if (foe.chargedHit > 0) {
    foe.intent = { move: { kind: "hit", dmg: foe.chargedHit, label: "Unleashed!" }, preview: 0 };
    foe.chargedHit = 0;
    refreshIntentPreview(run, combat, foe);
    return;
  }
  const minions = aliveFoes(combat).length - 1;
  let pool = def.moves.filter((m) => {
    if (m.kind === "summon" && minions >= 2) return false;
    if (m.label === foe.lastMove && def.moves.length > 2 && run.rng() < 0.7) return false;
    return true;
  });
  if (!pool.length) pool = def.moves;
  const totalW = pool.reduce((s, m) => s + m.w + (foe.enraged && m.kind === "hit" ? 2 : 0), 0);
  let roll = run.rng() * totalW;
  let move = pool[0];
  for (const m of pool) {
    roll -= m.w + (foe.enraged && m.kind === "hit" ? 2 : 0);
    if (roll <= 0) { move = m; break; }
  }
  foe.lastMove = move.label;
  foe.intent = { move, preview: 0 };
  refreshIntentPreview(run, combat, foe);
}

export function refreshIntentPreview(run, combat, foe) {
  if (foe.intent && foe.intent.move.kind === "hit") {
    foe.intent.preview = foeHitDamage(run, combat, foe, foe.intent.move.dmg);
  }
}
export function refreshAllPreviews(run, combat) {
  for (const foe of combat.foes) refreshIntentPreview(run, combat, foe);
}

// The heart of the game: unspent Energy banks into Embers, then Burn ticks,
// then every foe acts on its telegraphed intent, then a fresh turn begins.
export function endTurn(run, combat) {
  if (combat.over) return;
  const banked = combat.energy;
  let bonus = 0;
  if (banked > 0) {
    if (hasRelic(run, "embermagnet")) bonus += 1;
    bonus += combat.powers.furnace;
  }
  const gained = Math.min(EMBER_CAP - combat.embers, banked + bonus);
  combat.embers += Math.max(0, gained);
  run.stats.embersBanked += Math.max(0, gained);
  if (gained > 0) pushFx(combat, { kind: "banked", amount: gained });
  combat.energy = 0;
  combat.discard.push(...combat.hand);
  combat.hand = [];
  // Player debuffs tick down after they have shaped this turn.
  if (combat.status.dimmed > 0) combat.status.dimmed--;
  // Burn bites before foes act — a burning foe can die on its own intent.
  for (const foe of aliveFoes(combat)) {
    if (foe.status.burn > 0) {
      pushFx(combat, { kind: "burnTick", foe: foe.uid, amount: foe.status.burn });
      damageFoe(run, combat, foe, foe.status.burn, true);
      foe.status.burn = Math.max(0, foe.status.burn - 1);
    }
  }
  checkWin(run, combat);
  if (combat.over) return;
  for (const foe of [...aliveFoes(combat)]) {
    if (combat.over) return;
    foe.block = 0;
    actFoe(run, combat, foe);
    if (foe.status.dimmed > 0) foe.status.dimmed--;
    if (foe.status.exposed > 0) foe.status.exposed--;
    if (foe.hp > 0) rollIntent(run, combat, foe);
  }
  if (combat.status.exposed > 0) combat.status.exposed--;
  if (combat.over) return;
  combat.turn++;
  run.stats.turns++;
  combat.block = 0;
  combat.energy = combat.maxEnergy;
  if (combat.powers.stoke > 0) {
    combat.embers = Math.min(EMBER_CAP, combat.embers + combat.powers.stoke);
    pushFx(combat, { kind: "embers", amount: combat.powers.stoke });
  }
  drawCards(run, combat, 5);
  refreshAllPreviews(run, combat);
}

function actFoe(run, combat, foe) {
  const move = foe.intent ? foe.intent.move : { kind: "hit", dmg: 5, label: "Strike" };
  pushFx(combat, { kind: "foeAct", foe: foe.uid, label: move.label, moveKind: move.kind });
  switch (move.kind) {
    case "hit": {
      const times = move.times || 1;
      for (let i = 0; i < times && !combat.over; i++) {
        hurtPlayer(run, combat, foeHitDamage(run, combat, foe, move.dmg));
      }
      break;
    }
    case "charge":
      foe.chargedHit = move.dmg;
      combat.log.push(`${foe.name} is charging a huge hit — Block or Dim it!`);
      break;
    case "block":
      foe.block += move.amt;
      pushFx(combat, { kind: "foeBlock", foe: foe.uid, amount: move.amt });
      break;
    case "buff":
      foe.status.might += move.amt;
      pushFx(combat, { kind: "status", foe: foe.uid, status: "might", amount: move.amt });
      break;
    case "debuff":
      combat.status[move.status] += move.amt;
      pushFx(combat, { kind: "selfStatus", status: move.status, amount: move.amt });
      refreshAllPreviews(run, combat);
      break;
    case "toll": {
      const stolen = Math.min(combat.embers, move.amt);
      combat.embers -= stolen;
      pushFx(combat, { kind: "toll", foe: foe.uid, amount: stolen });
      if (stolen < move.amt) hurtPlayer(run, combat, (move.amt - stolen) * 3);
      combat.log.push(`${foe.name} tolls ${stolen} Embers from your bank.`);
      break;
    }
    case "summon": {
      const minionId = run.rng() < 0.5 ? "ashrat" : "cinderimp";
      const minion = spawnFoe(run, minionId, combat.row);
      minion.hp = Math.round(minion.hp * 0.65);
      minion.maxHp = minion.hp;
      rollIntent(run, combat, minion);
      combat.foes.push(minion);
      pushFx(combat, { kind: "summon", foe: minion.uid, name: minion.name });
      break;
    }
    default:
      hurtPlayer(run, combat, 5);
  }
}

// Gold for a won fight, scaled by depth and kind.
export function fightGold(run, combat) {
  const base = combat.kind === "boss" ? 0 : combat.kind === "elite" ? run.rng.int(55, 80) : run.rng.int(14, 26);
  return base + combat.row;
}

export { makeCard };
