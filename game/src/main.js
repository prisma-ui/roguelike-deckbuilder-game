// main.js — boot, input, screen flow, fx playback (damage numbers, shake,
// banners), ember particles, and deterministic ?shot= staging so the four
// dossier screenshots are real renders of staged mid-run states.

import { CARD_BY_ID, makeCard, rollRewardCards, RELIC_BY_ID } from "./cards.js";
import {
  newRun, nodeById, reachableNodes, makeShop, EVENTS, foesForNode,
  gainRelic, rollRelic, hasRelic,
} from "./run.js";
import {
  startCombat, playCard, endTurn, cardNeedsTarget, aliveFoes, fightGold,
} from "./combat.js";
import * as ui from "./ui.js";
import { sfx, startDrone, toggleMute, isMuted } from "./audio.js";

const app = document.getElementById("app");
const toastEl = document.getElementById("toast");
const params = new URLSearchParams(location.search);
let seed = Number(params.get("seed")) || Math.floor(Math.random() * 1e9);
let run = newRun(seed);
let selected = null; // hand index awaiting a target
let overlay = null; // "deck" | "help" | {pick:"remove", then} | "smith"
let toastTimer = 0;

function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2400);
}

function render() {
  let body = "";
  const inRun = run.screen !== "title";
  if (run.screen === "title") body = ui.titleScreen();
  else if (run.screen === "map") body = ui.mapScreen(run);
  else if (run.screen === "combat" || run.screen === "reward") {
    body = ui.combatScreen(run, selected);
    if (run.screen === "reward") body += ui.rewardScreen(run);
  } else if (run.screen === "shop") body = ui.mapScreen(run) + ui.shopScreen(run);
  else if (run.screen === "campfire") body = ui.mapScreen(run) + ui.campfireScreen(run, overlay === "smith");
  else if (run.screen === "event") body = ui.mapScreen(run) + ui.eventScreen(run);
  else if (run.screen === "treasure") body = ui.mapScreen(run) + ui.treasureScreen(run);
  else if (run.screen === "win") body = ui.endScreen(run, true);
  else if (run.screen === "lose") body = ui.endScreen(run, false);
  if (overlay === "deck") body += ui.deckOverlay(run, false);
  if (overlay === "help") body += ui.helpOverlay();
  if (overlay && overlay.pick) body += ui.deckOverlay(run, true, overlay.title);
  app.innerHTML = (inRun ? ui.topBar(run, isMuted()) : "") + body;
  playFx();
}

// Drain combat.fx into floating numbers, banners, shake, and sound.
function playFx() {
  if (!run.combat || !run.combat.fx.length) return;
  const fx = run.combat.fx.splice(0);
  const stage = document.getElementById("combatStage");
  if (!stage) return;
  let delay = 0;
  for (const e of fx) {
    const at = (sel, text, color, size = 30) => {
      const el = stage.querySelector(sel);
      if (!el) return;
      const r = el.getBoundingClientRect();
      const sr = stage.getBoundingClientRect();
      const num = document.createElement("div");
      num.className = "dmgnum";
      num.textContent = text;
      num.style.cssText = `left:${r.left - sr.left + r.width / 2 - 20 + (Math.random() * 36 - 18)}px;` +
        `top:${r.top - sr.top + 40}px;color:${color};font-size:${size}px;animation-delay:${delay}ms`;
      stage.appendChild(num);
      setTimeout(() => num.remove(), 1300 + delay);
    };
    if (e.kind === "damage" && e.amount > 0) {
      at(`[data-foe="${e.foe}"]`, `-${e.amount}`, e.amount >= 14 ? "#ffd98a" : "#fff", e.amount >= 14 ? 42 : 30);
      const foeEl = stage.querySelector(`[data-foe="${e.foe}"]`);
      if (foeEl) { foeEl.classList.add("hitflash"); setTimeout(() => foeEl.classList.remove("hitflash"), 320); }
      sfx.hit(e.amount >= 14);
    } else if (e.kind === "blocked") at(`[data-foe="${e.foe}"]`, `Blocked ${e.amount}`, "#bcd9f2", 20);
    else if (e.kind === "playerDamage" && e.amount > 0) {
      at("#keeperBox", `-${e.amount}`, "#ff8a80", e.amount >= 14 ? 42 : 32);
      stage.classList.add("shake"); setTimeout(() => stage.classList.remove("shake"), 340);
      const kb = document.getElementById("keeperBox");
      if (kb) { kb.classList.add("hitflash"); setTimeout(() => kb.classList.remove("hitflash"), 320); }
      sfx.hurt();
    } else if (e.kind === "playerBlocked") { at("#keeperBox", `Blocked ${e.amount}`, "#bcd9f2", 20); sfx.block(); }
    else if (e.kind === "burnTick") { at(`[data-foe="${e.foe}"]`, `Burn -${e.amount}`, "#ffb37a", 24); sfx.burn(); }
    else if (e.kind === "banked") { toast(`Banked ${e.amount} Ember${e.amount > 1 ? "s" : ""} — spend them when it counts.`); sfx.bank(e.amount); }
    else if (e.kind === "spendEmbers") sfx.spend();
    else if (e.kind === "embers") at("#keeperBox", `+${e.amount} Ember`, "#ffb37a", 20);
    else if (e.kind === "block") sfx.block();
    else if (e.kind === "cardPlayed") sfx.card();
    else if (e.kind === "toll") at("#keeperBox", `-${e.amount} Embers tolled`, "#ffb37a", 22);
    else if (e.kind === "banner") {
      const b = document.createElement("div");
      b.className = "banner";
      b.textContent = e.text;
      stage.appendChild(b);
      setTimeout(() => b.remove(), 1550);
    }
    delay += 90;
  }
}

// ---------- flow ----------
function enterNode(node) {
  run.atNode = node.id;
  run.visited.push(node.id);
  selected = null;
  if (node.type === "fight" || node.type === "elite" || node.type === "boss") {
    const kind = node.type === "boss" ? "boss" : node.type === "elite" ? "elite" : "fight";
    run.combat = startCombat(run, foesForNode(run, node), kind, node.row);
    run.screen = "combat";
    if (kind === "boss") toast("The Ashen Warden: he summons, tolls your Embers, and enrages at half HP.");
  } else if (node.type === "shop") {
    run.shop = makeShop(run);
    run.screen = "shop";
  } else if (node.type === "campfire") {
    run.screen = "campfire";
  } else if (node.type === "event") {
    run.event = { def: EVENTS[Math.floor(run.rng() * EVENTS.length)], resolved: null };
    run.screen = "event";
  } else if (node.type === "treasure") {
    run.treasure = { gold: run.rng.int(45, 75), relic: rollRelic(run) };
    run.screen = "treasure";
  }
  render();
}

function afterCombat() {
  const c = run.combat;
  if (!c.won) {
    run.screen = "lose";
    sfx.defeat();
    render();
    return;
  }
  if (c.kind === "boss") {
    run.stats.fights++;
    run.screen = "win";
    sfx.victory();
    render();
    return;
  }
  if (c.kind === "elite") run.stats.elites++; else run.stats.fights++;
  const gold = fightGold(run, c);
  run.gold += gold;
  run.stats.goldEarned += gold;
  run.reward = {
    kind: c.kind, gold,
    cards: rollRewardCards(run.rng, 3, c.kind === "elite" ? 0.1 : 0),
    relic: c.kind === "elite" ? rollRelic(run) : null,
  };
  run.screen = "reward";
  sfx.victory();
  sfx.coin();
  render();
}

function toMap() {
  run.screen = "map";
  run.combat = null;
  run.reward = null;
  overlay = null;
  selected = null;
  render();
}

function tryPlayCard(index, targetUid = null) {
  const c = run.combat;
  const card = c.hand[index];
  if (!card) return;
  const def = CARD_BY_ID[card.id];
  if (def.cost > c.energy) {
    toast(`Not enough Energy for ${def.name}. End the turn to bank what you have.`);
    return;
  }
  if (cardNeedsTarget(card.id) && !targetUid && aliveFoes(c).length > 1) {
    selected = selected === index ? null : index;
    sfx.select();
    render();
    return;
  }
  const err = playCard(run, c, index, targetUid);
  selected = null;
  if (err) { toast(err); render(); return; }
  render();
  if (c.over) setTimeout(afterCombat, 850);
}

function doEndTurn() {
  const c = run.combat;
  selected = null;
  endTurn(run, c);
  render();
  if (c.over) setTimeout(afterCombat, 950);
}

// ---------- actions ----------
const actions = {
  start() { startDrone(); sfx.select(); run.screen = "map"; render(); },
  restart() { seed = Math.floor(Math.random() * 1e9); run = newRun(seed); overlay = null; selected = null; run.screen = "map"; render(); },
  node(el) {
    const node = nodeById(run, el.dataset.id);
    if (node && reachableNodes(run).includes(node)) { sfx.click(); enterNode(node); }
  },
  card(el) { tryPlayCard(Number(el.dataset.id)); },
  target(el) { if (selected !== null) tryPlayCard(selected, Number(el.dataset.id)); },
  endturn() { doEndTurn(); },
  deck() { overlay = overlay === "deck" ? null : "deck"; render(); },
  help() { overlay = overlay === "help" ? null : "help"; render(); },
  mute() { toggleMute(); render(); },
  "close-overlay"() { overlay = null; render(); },
  leave() { toMap(); },
  "reward-card"(el) {
    const id = run.reward.cards[Number(el.dataset.id)];
    if (id) { run.deck.push(makeCard(id)); toast(`${CARD_BY_ID[id].name} added to your deck.`); }
    if (!run.reward.relic) toMap(); else { run.reward.cards = []; render(); }
  },
  "reward-skip"() {
    if (!run.reward.relic) toMap(); else { run.reward.cards = []; render(); }
  },
  "reward-relic"() {
    if (run.reward.relic) {
      gainRelic(run, run.reward.relic);
      toast(`Relic: ${RELIC_BY_ID[run.reward.relic].name}`);
      run.reward.relic = null;
    }
    if (!run.reward.cards.length) toMap(); else render();
  },
  "shop-card"(el) {
    const item = run.shop.cards[Number(el.dataset.id)];
    if (item && !item.sold && run.gold >= item.price) {
      run.gold -= item.price; item.sold = true;
      run.deck.push(makeCard(item.id));
      sfx.coin(); toast(`${CARD_BY_ID[item.id].name} added to your deck.`);
      render();
    }
  },
  "shop-relic"() {
    const item = run.shop.relic;
    if (item && !item.sold && run.gold >= item.price) {
      run.gold -= item.price; item.sold = true;
      gainRelic(run, item.id);
      sfx.coin(); toast(`Relic: ${RELIC_BY_ID[item.id].name}`);
      render();
    }
  },
  "shop-remove"() {
    overlay = { pick: "remove", title: `Remove a card (${run.shop.removalPrice} gold)` };
    render();
  },
  "pick-card"(el) {
    const idx = Number(el.dataset.id);
    const card = run.deck[idx];
    if (!card) return;
    if (overlay && overlay.pick === "remove") {
      run.gold -= run.shop.removalPrice;
      run.shop.removalUsed = true;
      run.deck.splice(idx, 1);
      toast(`${CARD_BY_ID[card.id].name} removed from your deck.`);
      overlay = null;
      render();
    } else if (overlay && overlay.pick === "eventRemove") {
      run.deck.splice(idx, 1);
      overlay = null;
      run.event.resolved = `The well takes ${CARD_BY_ID[card.id].name}. Your deck feels lighter, and so do you.`;
      render();
    }
  },
  "camp-heal"() {
    const amt = Math.round(run.maxHp * 0.3) + (hasRelic(run, "campkettle") ? 15 : 0);
    run.hp = Math.min(run.maxHp, run.hp + amt);
    sfx.heal();
    toast(`Rested. Healed to ${run.hp}/${run.maxHp} HP.`);
    toMap();
  },
  "camp-smith"() { overlay = "smith"; render(); },
  "smith-back"() { overlay = null; render(); },
  "smith-card"(el) {
    const card = run.deck[Number(el.dataset.id)];
    if (card && !card.up) {
      card.up = true;
      if (hasRelic(run, "campkettle")) run.hp = Math.min(run.maxHp, run.hp + 8);
      sfx.heal();
      toast(`${CARD_BY_ID[card.id].name}+ forged in the campfire coals.`);
      overlay = null;
      toMap();
    }
  },
  "treasure-take"() {
    run.gold += run.treasure.gold;
    run.stats.goldEarned += run.treasure.gold;
    if (run.treasure.relic) gainRelic(run, run.treasure.relic);
    sfx.coin();
    toast(`Claimed ${run.treasure.gold} gold${run.treasure.relic ? " and a relic" : ""}.`);
    toMap();
  },
  "event-choice"(el) {
    const choice = run.event.def.choices[Number(el.dataset.id)];
    const done = (text) => { run.event.resolved = text; render(); };
    switch (choice.effect) {
      case "shrineRelic": {
        run.hp = Math.max(1, run.hp - 12);
        const r = rollRelic(run);
        if (r) gainRelic(run, r);
        done(r ? `The flame drinks 12 HP and leaves you the ${RELIC_BY_ID[r].name}.`
               : "The flame drinks 12 HP and gives back only warmth.");
        break;
      }
      case "heal18": run.hp = Math.min(run.maxHp, run.hp + 18); sfx.heal(); done("Warmth seeps into your bones. Healed 18 HP."); break;
      case "heal10": run.hp = Math.min(run.maxHp, run.hp + 10); sfx.heal(); done("The note fades. You feel steadier. Healed 10 HP."); break;
      case "cartGold":
        run.gold += 70; run.hp = Math.max(1, run.hp - 6);
        done("70 gold in the wreckage — and something with teeth takes 6 HP for the trouble.");
        break;
      case "cartCard": {
        const id = rollRewardCards(run.rng, 1, 0.6)[0];
        run.deck.push(makeCard(id));
        done(`Inside the case: ${CARD_BY_ID[id].name}, added to your deck.`);
        break;
      }
      case "wellRemove":
        overlay = { pick: "eventRemove", title: "Throw a card into the Ember Well" };
        render();
        break;
      case "wellDrink":
        run.hp = Math.min(run.maxHp, run.hp + 12); run.gold += 40;
        done("Warm, metallic, oddly sweet. Healed 12 HP and found 40 gold in the shallows.");
        break;
      case "wellUpgrade": {
        const pool = run.deck.filter((c) => !c.up);
        if (pool.length) {
          const card = pool[Math.floor(run.rng() * pool.length)];
          card.up = true;
          done(`The well returns ${CARD_BY_ID[card.id].name}+, glowing at the edges.`);
        } else done("The well returns your light unchanged. Everything already burns bright.");
        break;
      }
      case "choirRelic": {
        run.maxHp = Math.max(30, run.maxHp - 8);
        run.hp = Math.min(run.hp, run.maxHp);
        const r = rollRelic(run);
        if (r) gainRelic(run, r);
        done(r ? `Your voice joins theirs, briefly. -8 Max HP, and the ${RELIC_BY_ID[r].name} is yours.`
               : "Your voice joins theirs, briefly. -8 Max HP, and silence.");
        break;
      }
      case "choirGold": run.gold += 50; done("You hurry past with your ears covered and 50 gold scooped from the stair."); break;
      default: done("You walk on. The ash closes behind you.");
    }
  },
};

app.addEventListener("click", (ev) => {
  const el = ev.target.closest("[data-action]");
  if (!el || el.disabled) return;
  const fn = actions[el.dataset.action];
  if (fn) { startDrone(); fn(el); }
});

document.addEventListener("keydown", (ev) => {
  if (ev.key === "Escape") {
    if (overlay) { overlay = null; render(); }
    else if (selected !== null) { selected = null; render(); }
    return;
  }
  if (run.screen === "title" && (ev.key === "Enter" || ev.key === " ")) { actions.start(); return; }
  if ((run.screen === "win" || run.screen === "lose") && ev.key === "Enter") { actions.restart(); return; }
  if (ev.key === "d" || ev.key === "D") { actions.deck(); return; }
  if (ev.key === "h" || ev.key === "H") { actions.help(); return; }
  if (run.screen !== "combat" || overlay) return;
  if (ev.key === " ") { ev.preventDefault(); doEndTurn(); return; }
  const n = Number(ev.key);
  if (n >= 1 && n <= 9 && run.combat.hand[n - 1]) tryPlayCard(n - 1);
});

// ---------- ember particles ----------
const canvas = document.getElementById("embers");
const ctx2d = canvas.getContext("2d");
let particles = [];
function sizeCanvas() {
  canvas.width = innerWidth;
  canvas.height = innerHeight;
}
addEventListener("resize", sizeCanvas);
sizeCanvas();
for (let i = 0; i < 90; i++) {
  particles.push({
    x: Math.random() * innerWidth, y: Math.random() * innerHeight,
    r: 0.8 + Math.random() * 2.4, vy: -(0.25 + Math.random() * 0.8),
    vx: (Math.random() - 0.5) * 0.35, phase: Math.random() * Math.PI * 2,
  });
}
(function tick(t) {
  ctx2d.clearRect(0, 0, canvas.width, canvas.height);
  for (const p of particles) {
    p.y += p.vy;
    p.x += p.vx + Math.sin(t / 900 + p.phase) * 0.25;
    if (p.y < -6) { p.y = canvas.height + 6; p.x = Math.random() * canvas.width; }
    const flicker = 0.45 + 0.55 * Math.abs(Math.sin(t / 500 + p.phase));
    ctx2d.beginPath();
    ctx2d.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx2d.fillStyle = `rgba(255, ${140 + Math.floor(60 * flicker)}, 60, ${0.5 * flicker})`;
    ctx2d.fill();
  }
  requestAnimationFrame(tick);
})(0);

// ---------- deterministic screenshot staging (?shot=...) ----------
function stageShot(kind) {
  run = newRun(20261212);
  run.hp = 54; run.maxHp = 82; run.gold = 187;
  run.relics = ["embercoil", "ironlantern", "oilvial", "secondwick"];
  run.deck.push(
    makeCard("backdraft"), makeCard("emberfall"), makeCard("ashveil", true),
    makeCard("expose"), makeCard("stoke"), makeCard("bankedblaze"),
    makeCard("twinflares", true), makeCard("guardedglow"),
  );
  const pathRows = [1, 2, 3, 4, 5, 6];
  let node = run.map[0][1];
  for (const row of pathRows) {
    run.visited.push(node.id);
    run.atNode = node.id;
    const nextId = node.next[0];
    if (nextId) node = nodeById(run, nextId);
    if (node.row !== row + 1) break;
  }
  if (kind === "map") {
    run.screen = "map";
  } else if (kind === "combat" || kind === "boss" || kind === "reward") {
    const foes = kind === "boss" ? ["ashenwarden", "cinderimp"] : ["furnaceknight", "emberwitch"];
    run.combat = startCombat(run, foes, kind === "boss" ? "boss" : "fight", kind === "boss" ? 15 : 9);
    const c = run.combat;
    c.embers = 6;
    c.block = 9;
    c.status.might = 2;
    c.hand = [
      makeCard("backdraft"), makeCard("ashveil", true), makeCard("emberfall"),
      makeCard("strike", true), makeCard("emberward"), makeCard("expose"),
    ];
    c.drawPile = run.deck.slice(0, 9);
    c.discard = run.deck.slice(9, 13);
    c.foes[0].hp = Math.round(c.foes[0].maxHp * (kind === "boss" ? 0.62 : 0.72));
    if (c.foes[0]) c.foes[0].status.burn = 4;
    if (c.foes[1]) { c.foes[1].status.exposed = 2; c.foes[1].hp = Math.round(c.foes[1].maxHp * 0.8); }
    c.log = kind === "boss"
      ? ["The Warden tolls your Embers and calls the ash.", "He is CHARGING — Block, Dim, or burn him down!"]
      : ["Banked 2 Embers last turn.", "Ember Witch is Exposed — strike now!"];
    if (kind === "boss") {
      const bossNode = run.map[14][0];
      run.atNode = bossNode.id;
      if (!run.visited.includes(bossNode.id)) run.visited.push(bossNode.id);
    }
    c.fx = [];
    run.screen = "combat";
    if (kind === "reward") {
      run.reward = { kind: "elite", gold: 74, cards: ["finallantern", "furnace", "wildfire"], relic: "ashencrown" };
      run.screen = "reward";
    }
  }
  render();
}

const shot = params.get("shot");
if (shot) stageShot(shot);
else render();
