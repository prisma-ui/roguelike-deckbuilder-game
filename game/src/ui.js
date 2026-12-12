// ui.js — renders every screen as HTML: title, the branching map, combat
// with hand/energy/Ember bank/intents, rewards, shop, campfire, events,
// deck view, and win/lose summaries. main.js owns state and input; buttons
// here carry data-action attributes that main.js handles by delegation.

import { CARD_BY_ID, RELIC_BY_ID, RARITY_COLORS } from "./cards.js";
import { FOE_BY_ID, intentText, intentIcon } from "./foes.js";
import { NODE_META, reachableNodes, nodeById } from "./run.js";
import { EMBER_CAP, incomingDamage } from "./combat.js";
import { icon, keeperArt, foeArt, emberPips } from "./art.js";

export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

export function cardHtml(card, opts = {}) {
  const def = CARD_BY_ID[card.id];
  const rarity = RARITY_COLORS[def.rarity];
  const classes = ["card", opts.big ? "big" : "", opts.unplayable ? "unplayable" : "",
    opts.selected ? "selected" : ""].join(" ");
  const fan = opts.fan !== undefined
    ? `style="--rarity:${rarity};transform:rotate(${opts.fan}deg) translateY(${Math.abs(opts.fan) * 1.6}px)"`
    : `style="--rarity:${rarity}"`;
  return `<button type="button" class="${classes}" ${fan} ${opts.attrs || ""}
    aria-label="${esc(def.name)}: ${esc(card.up ? def.upText : def.text)}">
    <span class="cost">${def.cost}</span>
    <span class="cname">${esc(def.name)}${card.up ? ' <span class="upmark">+</span>' : ""}</span>
    <span class="ctype">${def.type} · ${def.rarity}</span>
    <span class="cart">${icon(def.icon, opts.big ? 52 : 42)}</span>
    <span class="ctext">${esc(card.up ? def.upText : def.text)}</span>
    ${opts.key ? `<span class="ckey">[${opts.key}]</span>` : ""}
  </button>`;
}

export function relicChip(id) {
  const r = RELIC_BY_ID[id];
  return `<span class="relicchip" title="${esc(r.name)} — ${esc(r.text)}">${icon(r.icon, 19)}</span>`;
}

export function topBar(run, muted) {
  const hpPct = Math.max(0, Math.round((run.hp / run.maxHp) * 100));
  const depth = run.atNode ? nodeById(run, run.atNode).row : 0;
  return `<header class="topbar">
    <span class="brand">${icon("lantern", 22)} EMBERDECK</span>
    <span class="stat">${icon("hp", 19)} <span class="hpbar"><div style="width:${hpPct}%"></div></span>
      <b>${run.hp}/${run.maxHp}</b></span>
    <span class="stat">${icon("coin", 19)} <b>${run.gold}</b> gold</span>
    <span class="stat">${icon("deck", 19)} Deck <b>${run.deck.length}</b></span>
    <span class="stat">Depth <b>${depth}/15</b></span>
    <span class="relicrow">${run.relics.map(relicChip).join("")}</span>
    <span class="spacer"></span>
    <button class="topbtn" data-action="deck">Deck [D]</button>
    <button class="topbtn" data-action="help">How to play [H]</button>
    <button class="topbtn" data-action="mute">${muted ? "Unmute" : "Mute"}</button>
  </header>`;
}

export function titleScreen() {
  return `<div class="centercol">
    <div>${keeperArt(150)}</div>
    <h1 class="title">EMBERDECK</h1>
    <div class="subtitle">THE ASHEN DESCENT</div>
    <div class="panel howto">
      You are the <b>Lantern-Keeper</b>, descending <b>15 rows of ash</b> to face
      <b>The Ashen Warden</b>. Build your deck fight by fight — and mind the
      <b>Ember bank</b>: every point of Energy you leave unspent at end of turn
      becomes an <b>Ember</b>, fuel for <b>Backdraft</b>, <b>Ember Ward</b> and
      <b>Emberfall</b>. Spend now, or bank for the blow that ends it?
      Enemies telegraph their intents — plan around the hit you can see coming.
    </div>
    <button class="bigbtn" data-action="start">Begin the Descent</button>
    <div style="color:var(--dim);font-size:15px">
      Mouse or <span class="kbd">1</span>–<span class="kbd">9</span> play cards ·
      <span class="kbd">Space</span> end turn (banks Energy) · <span class="kbd">Esc</span> cancel
    </div>
  </div>`;
}

export function mapScreen(run) {
  const reach = new Set(reachableNodes(run).map((n) => n.id));
  const pos = (node) => ({
    x: 8 + node.col * 21,
    y: 96 - ((node.row - 1) / 14) * 92,
  });
  let edges = "";
  for (const row of run.map) {
    for (const node of row) {
      const a = pos(node);
      for (const nextId of node.next) {
        const b = pos(nodeById(run, nextId));
        const hot = run.visited.includes(node.id) && run.visited.includes(nextId);
        const open = node.id === run.atNode && reach.has(nextId);
        edges += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"
          stroke="${hot ? "#e8a33d" : open ? "#ffb37a" : "#5a4a63"}"
          stroke-width="${hot || open ? 0.55 : 0.32}" stroke-dasharray="${hot ? "" : "1.4 1.1"}" opacity="${hot || open ? 0.95 : 0.6}"/>`;
      }
    }
  }
  let nodes = "";
  for (const row of run.map) {
    for (const node of row) {
      const p = pos(node);
      const meta = NODE_META[node.type];
      const cls = ["mapnode", node.type === "boss" ? "bossnode" : "",
        run.visited.includes(node.id) ? "visited" : "",
        reach.has(node.id) ? "reachable" : ""].join(" ");
      const label = node.type === "boss" || reach.has(node.id)
        ? `<span class="nodelabel">${meta.label}</span>` : "";
      nodes += `<button type="button" class="${cls}" style="left:${p.x}%;top:${p.y}%"
        data-action="node" data-id="${node.id}" title="Row ${node.row}: ${meta.label}"
        ${reach.has(node.id) ? "" : "disabled"}>${icon(meta.icon, node.type === "boss" ? 34 : 24)}${label}</button>`;
    }
  }
  const depth = run.atNode ? nodeById(run, run.atNode).row : 0;
  return `<div class="mapwrap">
    <div class="maphead">
      <h2>THE DESCENT</h2>
      <p>${depth === 0 ? "Choose your first step into the ash." : `Row ${depth} of 15 — the Warden waits at the top of the stair.`}
      Glowing rooms are reachable.</p>
    </div>
    <div class="mapboard">
      <svg class="edges" viewBox="0 0 100 100" preserveAspectRatio="none">${edges}</svg>
      ${nodes}
    </div>
    <div class="legend">
      ${Object.values(NODE_META).map((m) => `<span>${icon(m.icon, 16)} ${m.label}</span>`).join("")}
    </div>
  </div>`;
}

function statusChips(status, block) {
  const chips = [];
  if (block > 0) chips.push(`<span class="chip blockchip">${icon("shield", 13)} ${block} Block</span>`);
  if (status.burn > 0) chips.push(`<span class="chip burn">${icon("flame", 13)} Burn ${status.burn}</span>`);
  if (status.dimmed > 0) chips.push(`<span class="chip dimmed">${icon("dim", 13)} Dimmed ${status.dimmed}</span>`);
  if (status.exposed > 0) chips.push(`<span class="chip exposed">${icon("eye", 13)} Exposed ${status.exposed}</span>`);
  if (status.might > 0) chips.push(`<span class="chip might">${icon("fist", 13)} Might +${status.might}</span>`);
  return chips.join("");
}

function foeHtml(foe, targetable) {
  const def = FOE_BY_ID[foe.defId];
  const intent = foe.intent;
  const kind = intent ? intent.move.kind : "";
  const intentCls = kind === "hit" || kind === "charge" ? "" : kind === "buff" ? "buff" : "calm";
  const hpPct = Math.max(0, Math.round((foe.hp / foe.maxHp) * 100));
  const size = foe.boss ? 250 : foe.elite ? 218 : 188;
  return `<div class="foe ${targetable ? "targetable" : ""} ${foe.hp <= 0 ? "dead" : ""}"
      data-foe="${foe.uid}" ${targetable ? `data-action="target" data-id="${foe.uid}" role="button"` : ""}>
    <div class="intent ${intentCls}">${icon(intentIcon(intent), 20)}
      <span>${esc(intentText(intent))}</span>
      <span class="intentlabel">${esc(intent ? intent.move.label : "")}</span></div>
    <div class="foeart">${foeArt(def.shape, def.hue, size, foe.boss)}</div>
    <div class="foename">${esc(foe.name)}${foe.enraged ? " — ENRAGED" : ""}</div>
    <div class="foehp"><div style="width:${hpPct}%"></div><span>${foe.hp} / ${foe.maxHp} HP</span></div>
    <div class="chips">${statusChips(foe.status, foe.block)}</div>
  </div>`;
}

export function combatScreen(run, selected) {
  const c = run.combat;
  const targetable = selected !== null;
  const incoming = incomingDamage(run, c);
  const powerChips = [
    c.powers.stoke ? `<span class="chip powerchip">${icon("wick", 13)} Stoke +${c.powers.stoke}/turn</span>` : "",
    c.powers.furnace ? `<span class="chip powerchip">${icon("heart", 13)} Furnace +${c.powers.furnace} bank</span>` : "",
  ].join("");
  const n = c.hand.length;
  const hand = c.hand.map((card, i) => {
    const def = CARD_BY_ID[card.id];
    return cardHtml(card, {
      key: i + 1,
      fan: n > 1 ? (i - (n - 1) / 2) * 3.4 : 0,
      unplayable: def.cost > c.energy,
      selected: selected === i,
      attrs: `data-action="card" data-id="${i}"`,
    });
  }).join("");
  const log = c.log.slice(-5).map((l) => `<div>${esc(l)}</div>`).join("");
  return `<div class="stage" id="combatStage">
    <div class="combatlog">${log}</div>
    <div class="arena">
      <div class="keeper" id="keeperBox">
        <div class="chips">${statusChips(c.status, c.block)}${powerChips}</div>
        ${keeperArt(196)}
        <div class="keeperplate">Lantern-Keeper · ${run.hp}/${run.maxHp} HP</div>
        ${incoming > 0 ? `<div class="chip exposed" style="margin-top:5px">${icon("sword", 13)} Incoming ${incoming}${c.block ? ` vs ${c.block} Block` : ""}</div>` : ""}
      </div>
      <div class="foes">${c.foes.map((f) => foeHtml(f, targetable && f.hp > 0)).join("")}</div>
    </div>
    <div class="handbar">
      <div class="orbwrap">
        <div class="orb">${icon("energy", 26)} ${c.energy}/${c.maxEnergy}</div>
        <div class="orblabel">ENERGY</div>
        <div class="emberbank">
          <div class="banklabel">${icon("flame", 15)} EMBER BANK ${c.embers}/${EMBER_CAP}</div>
          <div class="pips">${emberPips(c.embers, EMBER_CAP)}</div>
        </div>
      </div>
      <div class="hand">${hand || `<div style="color:var(--dim);padding-bottom:80px;font-size:18px">No cards in hand — end the turn to bank Energy.</div>`}</div>
      <div class="pilewrap">
        <div style="display:flex;gap:8px">
          <div class="pile" title="Draw pile">${icon("deck", 20)}<b>${c.drawPile.length}</b>draw</div>
          <div class="pile" title="Discard pile">${icon("discard", 20)}<b>${c.discard.length}</b>discard</div>
          <div class="pile" title="Exhausted cards">${icon("exhaust", 20)}<b>${c.exhaustPile.length}</b>exhaust</div>
        </div>
        <button class="endturn" data-action="endturn">End Turn [Space]
          <span class="bankhint">${c.energy > 0 ? `banks ${c.energy} Energy → Embers` : "no Energy to bank"}</span>
        </button>
      </div>
    </div>
    ${targetable ? `<div class="banner" style="font-size:30px;top:12%">Choose a target — Esc to cancel</div>` : ""}
  </div>`;
}

export function rewardScreen(run) {
  const r = run.reward;
  const cards = r.cards.map((id, i) =>
    `<button type="button" class="cardpick" data-action="reward-card" data-id="${i}">${
      cardHtml({ id, up: false }, { big: true })}</button>`).join("");
  const relic = r.relic ? `<div class="panel" style="margin:0 auto 18px;max-width:520px">
      ${relicChip(r.relic)} <b>${esc(RELIC_BY_ID[r.relic].name)}</b> — ${esc(RELIC_BY_ID[r.relic].text)}
      <div style="margin-top:10px"><button class="bigbtn" data-action="reward-relic">Take Relic</button></div>
    </div>` : "";
  return `<div class="overlay"><div class="panel">
    <h2>${r.kind === "elite" ? "Elite Slain!" : "Victory!"}</h2>
    <p class="sub">The ash settles. You claim <b style="color:var(--gold)">${r.gold} gold</b>.
    ${r.cards.length ? "Choose one card to add to your deck — or skip to keep it lean." : ""}</p>
    ${relic}
    <div class="choicecards">${cards}</div>
    <div style="margin-top:22px"><button class="ghostbtn" data-action="reward-skip">Skip card reward</button></div>
  </div></div>`;
}

export function shopScreen(run) {
  const s = run.shop;
  const items = s.cards.map((item, i) => `<div class="shopitem ${item.sold ? "sold" : ""}">
      <button type="button" class="cardpick" data-action="shop-card" data-id="${i}"
        ${item.sold || run.gold < item.price ? "disabled" : ""}>
        ${cardHtml({ id: item.id, up: false }, {})}</button>
      <div class="price">${icon("coin", 16)} ${item.sold ? "Sold" : item.price}</div>
    </div>`).join("");
  const relic = s.relic ? `<div class="shopitem ${s.relic.sold ? "sold" : ""}">
      <div class="panel" style="width:190px;height:204px;display:flex;flex-direction:column;justify-content:center;gap:8px">
        <div>${relicChip(s.relic.id)}</div>
        <b style="font-size:18px">${esc(RELIC_BY_ID[s.relic.id].name)}</b>
        <span style="color:var(--dim);font-size:14.5px">${esc(RELIC_BY_ID[s.relic.id].text)}</span>
      </div>
      <div class="price"><button class="topbtn" data-action="shop-relic"
        ${s.relic.sold || run.gold < s.relic.price ? "disabled" : ""}>
        ${icon("coin", 15)} ${s.relic.sold ? "Sold" : `Buy ${s.relic.price}`}</button></div>
    </div>` : "";
  return `<div class="overlay"><div class="panel">
    <h2>The Ash Merchant</h2>
    <p class="sub">"Warm hands, warm prices." You carry <b style="color:var(--gold)">${run.gold} gold</b>.</p>
    <div class="shopgrid">${items}${relic}</div>
    <div class="choicebtns" style="margin-top:20px">
      <button class="choicebtn" data-action="shop-remove" ${s.removalUsed || run.gold < s.removalPrice ? "disabled" : ""}>
        ${icon("exhaust", 18)} Card removal — ${s.removalPrice} gold
        <span class="hint">${s.removalUsed ? "Already used at this shop." : "Thin your deck: remove one card forever."}</span>
      </button>
      <button class="bigbtn" data-action="leave">Leave shop</button>
    </div>
  </div></div>`;
}

export function campfireScreen(run, smithing) {
  if (smithing) {
    const cards = run.deck.map((card, i) => card.up ? "" :
      `<button type="button" class="cardpick" data-action="smith-card" data-id="${i}">${
        cardHtml(card, {})}</button>`).join("");
    return `<div class="overlay"><div class="panel">
      <h2>Smith at the Campfire</h2>
      <p class="sub">Choose a card to upgrade forever. Upgraded cards gain a green +.</p>
      <div class="deckgrid">${cards || "<p>Every card is already upgraded.</p>"}</div>
      <div style="margin-top:18px"><button class="ghostbtn" data-action="smith-back">Back</button></div>
    </div></div>`;
  }
  const healAmt = Math.round(run.maxHp * 0.3) + (run.relics.includes("campkettle") ? 15 : 0);
  return `<div class="overlay"><div class="panel">
    <h2>${icon("campfire", 32)} Campfire</h2>
    <p class="sub">A pocket of real warmth in the ash. HP ${run.hp}/${run.maxHp}. Rest, or work the coals?</p>
    <div class="choicebtns">
      <button class="choicebtn" data-action="camp-heal">${icon("hp", 18)} Rest
        <span class="hint">Heal ${healAmt} HP.</span></button>
      <button class="choicebtn" data-action="camp-smith">${icon("fist", 18)} Smith
        <span class="hint">Upgrade one card in your deck${run.relics.includes("campkettle") ? " and heal 8 (Camp Kettle)" : ""}.</span></button>
    </div>
  </div></div>`;
}

export function eventScreen(run) {
  const ev = run.event;
  if (ev.resolved) {
    return `<div class="overlay"><div class="panel">
      <h2>${esc(ev.def.title)}</h2>
      <p class="sub">${esc(ev.resolved)}</p>
      <button class="bigbtn" data-action="leave">Continue the descent</button>
    </div></div>`;
  }
  const choices = ev.def.choices.map((ch, i) =>
    `<button class="choicebtn" data-action="event-choice" data-id="${i}">${esc(ch.label)}
      <span class="hint">${esc(ch.hint)}</span></button>`).join("");
  return `<div class="overlay"><div class="panel" style="max-width:680px">
    <h2>${icon("mystery", 30)} ${esc(ev.def.title)}</h2>
    <p class="sub">${esc(ev.def.body)}</p>
    <div class="choicebtns">${choices}</div>
  </div></div>`;
}

export function treasureScreen(run) {
  const t = run.treasure;
  return `<div class="overlay"><div class="panel" style="max-width:620px">
    <h2>${icon("chest", 32)} Treasure in the Ash</h2>
    <p class="sub">A keeper's cache, sealed against the grey. Inside:
      <b style="color:var(--gold)">${t.gold} gold</b>${t.relic ? ` and a relic.` : "."}</p>
    ${t.relic ? `<div class="panel" style="margin-bottom:18px">${relicChip(t.relic)}
      <b>${esc(RELIC_BY_ID[t.relic].name)}</b> — ${esc(RELIC_BY_ID[t.relic].text)}</div>` : ""}
    <button class="bigbtn" data-action="treasure-take">Take it all</button>
  </div></div>`;
}

export function deckOverlay(run, picking, title) {
  const cards = run.deck.map((card, i) => picking
    ? `<button type="button" class="cardpick" data-action="pick-card" data-id="${i}">${cardHtml(card, {})}</button>`
    : cardHtml(card, {})).join("");
  return `<div class="overlay"><div class="panel">
    <h2>${esc(title || `Your Deck (${run.deck.length})`)}</h2>
    <p class="sub">${picking ? "Choose a card." : "Relics: " + (run.relics.map((r) => RELIC_BY_ID[r].name).join(", ") || "none yet")}</p>
    <div class="deckgrid">${cards}</div>
    <div style="margin-top:18px"><button class="ghostbtn" data-action="close-overlay">Close [Esc]</button></div>
  </div></div>`;
}

export function helpOverlay() {
  return `<div class="overlay"><div class="panel" style="max-width:720px;text-align:left">
    <h2 style="text-align:center">How to Play</h2>
    <div class="howto">
      <p><b>Goal:</b> climb down 15 rows and defeat The Ashen Warden. HP carries
      between fights; death ends the run.</p>
      <p><b>The Ember bank:</b> unspent Energy becomes Embers at end of turn
      (cap ${EMBER_CAP}). Ember cards spend the bank for burst damage or Block,
      so ending a turn early is a real decision, not a waste.</p>
      <p><b>Intents:</b> the badge over each foe shows exactly what it will do,
      damage already adjusted for Might, Dimmed and Exposed.</p>
      <p><b>Statuses:</b> Burn ticks before foes act and ignores Block.
      Dimmed foes deal 25% less. Exposed foes take 50% more. Might adds
      damage to every hit.</p>
      <p><b>Rooms:</b> fights pay gold and a card choice; elites pay a relic;
      campfires heal or upgrade; shops sell cards, a relic, and card removal;
      mystery rooms gamble; treasure is free value.</p>
      <p><b>Keys:</b> <span class="kbd">1</span>–<span class="kbd">9</span> play a card,
      <span class="kbd">Space</span> end turn, <span class="kbd">D</span> deck,
      <span class="kbd">H</span> help, <span class="kbd">Esc</span> cancel/close.</p>
    </div>
    <div style="text-align:center;margin-top:16px">
      <button class="bigbtn" data-action="close-overlay">Back to the ash</button></div>
  </div></div>`;
}

export function endScreen(run, won) {
  const s = run.stats;
  const depth = run.atNode ? nodeById(run, run.atNode).row : 0;
  return `<div class="centercol">
    <div>${keeperArt(150)}</div>
    <h1 class="title" style="font-size:58px">${won ? "DAWN BELOW" : "THE LIGHT GOES OUT"}</h1>
    <div class="subtitle">${won ? "THE WARDEN FALLS — THE STAIR IS YOURS" : `FELL AT ROW ${depth} OF 15`}</div>
    <div class="panel" style="width:min(760px,92vw)">
      <div class="summarygrid">
        <div class="cell"><div class="num">${s.fights + s.elites}</div><div class="cap">FIGHTS WON</div></div>
        <div class="cell"><div class="num">${run.deck.length}</div><div class="cap">CARDS IN DECK</div></div>
        <div class="cell"><div class="num">${run.relics.length}</div><div class="cap">RELICS</div></div>
        <div class="cell"><div class="num">${s.cardsPlayed}</div><div class="cap">CARDS PLAYED</div></div>
        <div class="cell"><div class="num">${s.embersBanked}</div><div class="cap">EMBERS BANKED</div></div>
        <div class="cell"><div class="num">${s.turns}</div><div class="cap">TURNS TAKEN</div></div>
      </div>
      <p style="text-align:center;color:var(--dim)">${won
        ? "You banked your light when it mattered and spent it when it counted. The ash, for once, is quiet."
        : "The ash keeps what it catches. Bank earlier, block the telegraphed hits, and descend again."}</p>
    </div>
    <button class="bigbtn" data-action="restart">Descend Again</button>
  </div>`;
}
