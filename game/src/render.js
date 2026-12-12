// All drawing for Lanternspire on one 1280x480 canvas, plus the hit-test geometry
// the mouse handler shares so clicks land exactly on what is drawn.
import { cardName, cardStats, describeCard, CARD_DEFS } from './cards.js';
import { NODE_TYPES } from './runmap.js';
import { intentLabel as enemyIntentLabel, intentIcon as enemyIntentIcon } from './enemies.js';
import { availableNodes, findNode } from './runmap.js';

export const W = 1280;
export const H = 480;

export function handRects(state) {
  const hand = state.combat ? state.combat.hand : [];
  const w = 148, h = 118, gap = 6;
  const total = hand.length * w + Math.max(0, hand.length - 1) * gap;
  const startX = 640 - total / 2;
  return hand.map((card, i) => ({
    x: startX + i * (w + gap), y: state.combat && state.combat.selected === i ? 328 : 350,
    w, h, index: i, card,
  }));
}

export function enemyRects(state) {
  if (!state.combat) return [];
  const n = state.combat.enemies.length;
  return state.combat.enemies.map((e, i) => ({
    x: 700 + i * 210 - (n - 1) * 105 - 75, y: 96, w: 150, h: 170, index: i, enemy: e,
  }));
}

export function rewardRects(state) {
  const choices = state.reward ? state.reward.choices : [];
  const w = 160, h = 128, gap = 24;
  const total = choices.length * w + (choices.length - 1) * gap;
  const startX = 640 - total / 2;
  return choices.map((card, i) => ({ x: startX + i * (w + gap), y: 168, w, h, index: i, card }));
}

export function shopRects(state) {
  const items = state.shop ? state.shop.items : [];
  const w = 160, h = 128, gap = 24;
  const total = items.length * w + (items.length - 1) * gap;
  const startX = 640 - total / 2;
  return items.map((item, i) => ({ x: startX + i * (w + gap), y: 130, w, h, index: i, item }));
}

function rr(ctx, x, y, w, h, r, fill, stroke) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}

function text(ctx, str, x, y, size, color, align, bold) {
  ctx.fillStyle = color || '#f5ead2';
  ctx.font = `${bold ? 'bold ' : ''}${size}px system-ui, sans-serif`;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function wrapText(ctx, str, x, y, maxW, size, color) {
  ctx.fillStyle = color;
  ctx.font = `${size}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = word; }
    else line = test;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * (size + 3)));
}

function drawCardFace(ctx, rect, card, opts) {
  const def = CARD_DEFS[card.id];
  const s = cardStats(card);
  const selected = opts && opts.selected;
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 10, selected ? '#fff3c4' : '#2e2a3a', selected ? '#ffd75e' : '#8a7a5c');
  // Cost orb
  ctx.beginPath();
  ctx.arc(rect.x + 22, rect.y + 22, 16, 0, Math.PI * 2);
  ctx.fillStyle = '#3f7fd9';
  ctx.fill();
  text(ctx, String(s.cost), rect.x + 22, rect.y + 23, 18, '#ffffff', 'center', true);
  text(ctx, cardName(card), rect.x + rect.w / 2 + 8, rect.y + 24, 14, '#ffe9a8', 'center', true);
  const kindLabel = s.kind === 'attack' ? 'ATTACK' : s.kind === 'power' ? 'POWER' : 'SKILL';
  text(ctx, kindLabel, rect.x + rect.w / 2, rect.y + 46, 11, '#b8a888');
  wrapText(ctx, describeCard(card), rect.x + rect.w / 2, rect.y + 66, rect.w - 16, 13, '#e8dcc0');
  if (opts && opts.price != null) {
    text(ctx, opts.sold ? 'SOLD' : `${opts.price} gold`, rect.x + rect.w / 2, rect.y + rect.h - 12, 14, opts.sold ? '#888' : '#ffd75e', 'center', true);
  }
  if (opts && opts.keyLabel) {
    text(ctx, opts.keyLabel, rect.x + 14, rect.y + rect.h - 12, 12, '#9a8f7a', 'left');
  }
}

function drawCreature(ctx, x, y, enemy) {
  const cx = x + 75, cy = y + 80;
  const flash = enemy.hitFlash > 0.3;
  ctx.save();
  if (flash) ctx.globalAlpha = 0.65;
  ctx.fillStyle = enemy.color;
  if (enemy.shape === 'moth') {
    ctx.beginPath(); ctx.ellipse(cx - 38, cy - 10, 30, 18, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 38, cy - 10, 30, 18, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx, cy, 22, 34, 0, 0, Math.PI * 2); ctx.fill();
  } else if (enemy.shape === 'golem') {
    rr(ctx, cx - 42, cy - 48, 84, 96, 12, enemy.color);
    rr(ctx, cx - 52, cy + 40, 26, 22, 6, enemy.color);
    rr(ctx, cx + 26, cy + 40, 26, 22, 6, enemy.color);
  } else if (enemy.shape === 'wisp') {
    ctx.beginPath(); ctx.arc(cx, cy, 34, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx - 26, cy + 18); ctx.lineTo(cx - 34, cy + 48); ctx.lineTo(cx - 8, cy + 30); ctx.lineTo(cx, cy + 52); ctx.lineTo(cx + 10, cy + 30); ctx.lineTo(cx + 28, cy + 48); ctx.lineTo(cx + 24, cy + 16); ctx.closePath(); ctx.fill();
  } else if (enemy.shape === 'hound') {
    rr(ctx, cx - 52, cy - 14, 104, 44, 20, enemy.color);
    ctx.beginPath(); ctx.arc(cx + 52, cy - 16, 24, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx + 40, cy - 36); ctx.lineTo(cx + 48, cy - 56); ctx.lineTo(cx + 56, cy - 36); ctx.closePath(); ctx.fill();
  } else if (enemy.shape === 'warden') {
    rr(ctx, cx - 46, cy - 58, 92, 110, 14, enemy.color);
    ctx.beginPath(); ctx.moveTo(cx - 30, cy - 58); ctx.lineTo(cx, cy - 92); ctx.lineTo(cx + 30, cy - 58); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy - 84, 10, 0, Math.PI * 2); ctx.fillStyle = '#ffd75e'; ctx.fill();
  } else {
    // imp
    ctx.beginPath(); ctx.arc(cx, cy - 10, 34, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx - 30, cy - 34); ctx.lineTo(cx - 40, cy - 60); ctx.lineTo(cx - 16, cy - 40); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx + 30, cy - 34); ctx.lineTo(cx + 40, cy - 60); ctx.lineTo(cx + 16, cy - 40); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // Eyes
  ctx.fillStyle = '#1c1420';
  ctx.beginPath(); ctx.arc(cx - 12, cy - 12, 5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 12, cy - 12, 5, 0, Math.PI * 2); ctx.fill();
  if (!enemy.alive) {
    ctx.fillStyle = 'rgba(20,16,26,0.55)';
    ctx.fillRect(x, y, 150, 170);
    text(ctx, 'DEFEATED', cx, cy, 16, '#ffffff', 'center', true);
  }
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = '#1c1826';
  ctx.fillRect(0, 0, W, 46);
  const p = state.player;
  // HP bar
  ctx.fillStyle = '#3a2a2a';
  ctx.fillRect(16, 14, 180, 18);
  ctx.fillStyle = '#d84f4f';
  ctx.fillRect(16, 14, 180 * Math.max(0, p.hp / p.maxHp), 18);
  text(ctx, `HP ${p.hp}/${p.maxHp}`, 106, 24, 14, '#ffffff', 'center', true);
  if (p.block > 0) text(ctx, `🛡 ${p.block}`, 216, 24, 15, '#7ec8ff', 'left', true);
  text(ctx, `Gold ${p.gold}`, 300, 24, 15, '#ffd75e', 'left', true);
  text(ctx, `Deck ${p.deck.length} cards`, 420, 24, 14, '#e8dcc0', 'left');
  if (p.relics.length) text(ctx, `Relics: ${p.relics.join(', ')}`, 560, 24, 13, '#c9a8ff', 'left');
  text(ctx, 'D: deck   M: mute', 1150, 24, 13, '#9a8f7a', 'left');
  if (state.combat && state.mode === 'combat') {
    text(ctx, `ENERGY ${p.energy}/${p.maxEnergy}`, 640, 24, 16, '#7ec8ff', 'center', true);
  }
}

function drawBackground(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#241d33');
  g.addColorStop(0.6, '#33262b');
  g.addColorStop(1, '#1c1826');
  ctx.fillStyle = g;
  ctx.fillRect(0, 46, W, H - 46);
  // Ember stars / spire silhouette
  ctx.fillStyle = 'rgba(255,183,77,0.25)';
  for (let i = 0; i < 26; i++) {
    const x = (i * 173) % W;
    const y = 60 + ((i * 97) % 140);
    ctx.fillRect(x, y, 3, 3);
  }
  ctx.fillStyle = '#171226';
  ctx.beginPath();
  ctx.moveTo(1150, 340); ctx.lineTo(1210, 90); ctx.lineTo(1270, 340); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd75e';
  ctx.beginPath(); ctx.arc(1210, 84, 10, 0, Math.PI * 2); ctx.fill();
}

function drawPlayer(ctx, state) {
  const p = state.player;
  const cx = 150, cy = 220;
  // Lantern keeper: cloak + lantern
  ctx.fillStyle = '#3f7fd9';
  ctx.beginPath(); ctx.moveTo(cx, cy - 70); ctx.lineTo(cx + 34, cy + 50); ctx.lineTo(cx - 34, cy + 50); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath(); ctx.arc(cx, cy - 78, 18, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2e2a3a';
  ctx.beginPath(); ctx.arc(cx, cy - 86, 18, Math.PI, 0); ctx.fill();
  // Lantern on a stick
  ctx.strokeStyle = '#8a7a5c'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(cx + 30, cy + 20); ctx.lineTo(cx + 56, cy - 44); ctx.stroke();
  ctx.fillStyle = '#ffd75e';
  ctx.beginPath(); ctx.arc(cx + 58, cy - 34, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,215,94,0.25)';
  ctx.beginPath(); ctx.arc(cx + 58, cy - 34, 26, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'Lira the Lantern Keeper', cx, cy + 78, 14, '#ffe9a8', 'center', true);
  if (p.strength > 0) text(ctx, `Strength +${p.strength}`, cx, cy + 98, 13, '#ff9a3c', 'center', true);
  if (state.combat && state.combat.weakTurns > 0) text(ctx, 'Weakened!', cx, cy + 98, 13, '#b8a8ff', 'center', true);
}

function drawCombat(ctx, state) {
  const c = state.combat;
  drawPlayer(ctx, state);
  for (const r of enemyRects(state)) {
    const e = r.enemy;
    // Intent bubble above the enemy
    rr(ctx, r.x + 8, r.y - 6, 134, 44, 8, e.alive ? '#f5ead2' : '#555', e.alive ? '#8a7a5c' : '#444');
    if (e.alive) {
      text(ctx, `${enemyIntentIcon(e)} ${enemyIntentLabel(e)}`, r.x + 75, r.y + 16, 14, '#241d33', 'center', true);
    } else {
      text(ctx, '—', r.x + 75, r.y + 16, 14, '#ccc');
    }
    drawCreature(ctx, r.x, r.y + 38, e);
    // HP bar
    ctx.fillStyle = '#3a2a2a';
    ctx.fillRect(r.x + 10, r.y + 184, 130, 14);
    ctx.fillStyle = '#d84f4f';
    ctx.fillRect(r.x + 10, r.y + 184, 130 * Math.max(0, e.hp / e.maxHp), 14);
    text(ctx, `${e.hp}/${e.maxHp}`, r.x + 75, r.y + 191, 12, '#ffffff', 'center', true);
    text(ctx, e.name, r.x + 75, r.y + 212, 14, '#ffe9a8', 'center', true);
    let extra = '';
    if (e.block > 0) extra += `Block ${e.block}  `;
    if (e.burn > 0) extra += `Burn ${e.burn}  `;
    if (e.vulnerable > 0) extra += `Vulnerable  `;
    if (e.strength > 0) extra += `Str +${e.strength}`;
    if (extra) text(ctx, extra.trim(), r.x + 75, r.y + 228, 12, '#c9b8a0');
  }
  // Piles + turn info
  text(ctx, `Draw pile: ${c.drawPile.length}   Discard: ${c.discardPile.length}   Turn ${c.turn}`, 640, 66, 14, '#c9b8a0');
  text(ctx, c.message, 640, 88, 15, '#ffe9a8', 'center', true);
  // Floaters
  for (const f of c.floaters) {
    text(ctx, f.text, f.x, f.y, 20, f.color, 'center', true);
  }
  // End turn button
  rr(ctx, 1080, 292, 170, 46, 10, '#b85c2e', '#ffd75e');
  text(ctx, 'END TURN  [E]', 1165, 315, 16, '#ffffff', 'center', true);
  // Hand
  for (const r of handRects(state)) {
    drawCardFace(ctx, r, r.card, { selected: state.combat.selected === r.index, keyLabel: String(r.index + 1) });
  }
  if (c.selected >= 0) {
    text(ctx, 'Click an enemy to target it (or press the card key again to play on the first enemy).', 640, 330, 13, '#ffd75e');
  } else {
    text(ctx, 'Click a card, then click an enemy. Keys 1-7 play cards, E ends turn.', 640, 330, 13, '#9a8f7a');
  }
}

function drawMap(ctx, state) {
  text(ctx, 'MAP OF THE EMBER SPIRE — choose your next room', 640, 68, 20, '#ffe9a8', 'center', true);
  text(ctx, 'The run ends at the Boss on the far right. Clear it to win.', 640, 90, 14, '#c9b8a0');
  const avail = availableNodes(state.map).map((n) => n.id);
  for (const col of state.map.cols) {
    for (const n of col) {
      for (const edgeId of n.edges) {
        const target = findNode(state.map, edgeId);
        if (!target) continue;
        ctx.strokeStyle = 'rgba(255,215,94,0.5)';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(target.x, target.y); ctx.stroke();
      }
    }
  }
  for (const col of state.map.cols) {
    for (const n of col) {
      const info = NODE_TYPES[n.type];
      const isAvail = avail.includes(n.id);
      const isCurrent = state.map.currentNodeId === n.id;
      ctx.beginPath();
      ctx.arc(n.x, n.y, 30, 0, Math.PI * 2);
      ctx.fillStyle = n.done ? '#4a4458' : info.color;
      ctx.fill();
      ctx.lineWidth = isAvail ? 5 : 2;
      ctx.strokeStyle = isAvail ? '#ffd75e' : '#f5ead2';
      ctx.stroke();
      text(ctx, info.short, n.x, n.y + 1, 22, '#1c1420', 'center', true);
      text(ctx, info.label, n.x, n.y + 44, 14, isAvail ? '#ffd75e' : '#e8dcc0', 'center', true);
      if (isCurrent) text(ctx, 'YOU ARE HERE', n.x, n.y - 42, 11, '#7ec8ff', 'center', true);
    }
  }
  text(ctx, 'Click a glowing room to enter it.', 640, 456, 14, '#9a8f7a');
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(20,16,26,0.35)';
  ctx.fillRect(0, 46, W, H - 46);
  text(ctx, '🔥  LANTERNSPIRE  🔥', 640, 130, 52, '#ffd75e', 'center', true);
  text(ctx, 'A roguelike deckbuilder: climb the Ember Spire, one card at a time.', 640, 172, 18, '#f5ead2');
  text(ctx, 'Build your deck, read enemy intents, and defeat the Spire Warden.', 640, 198, 15, '#c9b8a0');
  rr(ctx, 520, 230, 240, 56, 12, '#b85c2e', '#ffd75e');
  text(ctx, 'BEGIN THE CLIMB  [Enter]', 640, 258, 18, '#ffffff', 'center', true);
  text(ctx, 'Mouse: click cards, enemies and map rooms.   Keys: 1-7 cards · E end turn · D deck · M mute · F fullscreen', 640, 320, 14, '#e8dcc0');
  text(ctx, 'Energy 3 each turn · Block resets each turn · Burn and Vulnerable change every fight', 640, 344, 14, '#9a8f7a');
  text(ctx, 'Original game — own names, art and sounds. No network, no libraries.', 640, 420, 12, '#8a8296');
}

function drawReward(ctx, state) {
  text(ctx, 'VICTORY! Choose a reward card — or skip.', 640, 74, 22, '#ffd75e', 'center', true);
  text(ctx, `You found ${state.reward.gold} gold.`, 640, 100, 15, '#e8dcc0');
  if (state.relicGained) {
    text(ctx, `Relic gained: ${state.relicGained} — it helps every future fight!`, 640, 122, 14, '#c9a8ff', 'center', true);
  }
  for (const r of rewardRects(state)) drawCardFace(ctx, r, r.card, {});
  rr(ctx, 560, 330, 160, 44, 10, '#4a4458', '#f5ead2');
  text(ctx, 'SKIP  [S]', 640, 352, 15, '#ffffff', 'center', true);
  text(ctx, 'Click a card to add it to your deck.', 640, 410, 14, '#9a8f7a');
}

function drawShop(ctx, state) {
  text(ctx, 'EMBER MARKET — spend your gold wisely', 640, 70, 22, '#ffd75e', 'center', true);
  text(ctx, `Your gold: ${state.player.gold}`, 640, 96, 15, '#e8dcc0');
  for (const r of shopRects(state)) {
    drawCardFace(ctx, r, r.item.card, { price: r.item.price, sold: r.item.sold });
  }
  rr(ctx, 340, 300, 260, 48, 10, '#4a4458', '#f5ead2');
  text(ctx, `Heal 20 HP — 30 gold`, 470, 324, 15, '#ffffff', 'center', true);
  rr(ctx, 680, 300, 260, 48, 10, '#4a4458', '#f5ead2');
  text(ctx, `Remove a card — 60 gold`, 810, 324, 15, '#ffffff', 'center', true);
  rr(ctx, 540, 372, 200, 44, 10, '#b85c2e', '#ffd75e');
  text(ctx, 'LEAVE SHOP  [Enter]', 640, 394, 15, '#ffffff', 'center', true);
  if (state.shop.message) text(ctx, state.shop.message, 640, 440, 14, '#ffd75e');
  if (state.shop.removing) {
    text(ctx, 'Click a card in your deck list below to remove it (or press Esc to cancel).', 640, 116, 13, '#ffd75e');
    drawDeckList(ctx, state, 190);
  }
}

function drawRest(ctx, state) {
  text(ctx, 'LANTERN SHRINE — rest and recover', 640, 74, 22, '#ffd75e', 'center', true);
  if (state.restSub === 'upgrade') {
    text(ctx, 'Click a card to upgrade it (+3 damage / +3 block).', 640, 100, 15, '#e8dcc0');
    drawDeckList(ctx, state, 130);
    return;
  }
  rr(ctx, 300, 150, 300, 90, 12, '#2e6b3a', '#7ddb7d');
  text(ctx, 'REST', 450, 180, 20, '#ffffff', 'center', true);
  text(ctx, 'Heal 14 HP', 450, 206, 15, '#e8dcc0');
  rr(ctx, 680, 150, 300, 90, 12, '#3f5a8a', '#7ec8ff');
  text(ctx, 'SMITH', 830, 180, 20, '#ffffff', 'center', true);
  text(ctx, 'Upgrade one card', 830, 206, 15, '#e8dcc0');
  text(ctx, 'Choose one. The climb continues after.', 640, 300, 14, '#9a8f7a');
}

export function deckListRects(state, topY) {
  const deck = state.player.deck;
  const cols = 5;
  const w = 220, h = 36, gapX = 12, gapY = 8;
  const totalW = cols * w + (cols - 1) * gapX;
  const startX = 640 - totalW / 2;
  return deck.map((card, i) => ({
    x: startX + (i % cols) * (w + gapX), y: topY + Math.floor(i / cols) * (h + gapY),
    w, h, index: i, card,
  }));
}

function drawDeckList(ctx, state, topY) {
  for (const r of deckListRects(state, topY)) {
    rr(ctx, r.x, r.y, r.w, r.h, 8, '#2e2a3a', '#8a7a5c');
    text(ctx, cardName(r.card), r.x + 12, r.y + 18, 14, '#ffe9a8', 'left', true);
    text(ctx, CARD_DEFS[r.card.id].kind, r.x + r.w - 12, r.y + 18, 12, '#9a8f7a', 'right');
  }
}

function drawRunEnd(ctx, state) {
  const won = state.runResult === 'victory';
  text(ctx, won ? '🏆 THE SPIRE IS LIT! YOU WIN! 🏆' : '💀 THE LANTERN GOES OUT…', 640, 120, 32, won ? '#ffd75e' : '#ff6b6b', 'center', true);
  text(ctx, won
    ? 'Lira reaches the summit and the Ember Spire glows again.'
    : 'Lira falls on the climb. The spire waits for another lantern keeper.', 640, 158, 16, '#f5ead2');
  const s = state.runStats || { turns: 0, kills: 0, gold: 0, deckSize: 0 };
  text(ctx, `Fights survived: ${s.turns} turns in the last fight · Enemies defeated: ${s.kills} · Gold: ${s.gold} · Deck: ${s.deckSize} cards`, 640, 200, 15, '#e8dcc0');
  rr(ctx, 520, 250, 240, 56, 12, '#b85c2e', '#ffd75e');
  text(ctx, 'NEW RUN  [R]', 640, 278, 18, '#ffffff', 'center', true);
  text(ctx, 'Every run shuffles a new map and new rewards.', 640, 340, 14, '#9a8f7a');
}

function drawDeckOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(10,8,16,0.88)';
  ctx.fillRect(0, 46, W, H - 46);
  text(ctx, 'YOUR DECK — press D or Esc to close', 640, 80, 20, '#ffd75e', 'center', true);
  drawDeckList(ctx, state, 110);
  text(ctx, `${state.player.deck.length} cards`, 640, 430, 14, '#9a8f7a');
}

export function drawGame(ctx, state, timeMs) {
  ctx.clearRect(0, 0, W, H);
  drawBackground(ctx, state);
  drawTopBar(ctx, state);
  if (state.mode === 'title') drawTitle(ctx, state);
  else if (state.mode === 'map') drawMap(ctx, state);
  else if (state.mode === 'combat') drawCombat(ctx, state);
  else if (state.mode === 'reward') drawReward(ctx, state);
  else if (state.mode === 'shop') drawShop(ctx, state);
  else if (state.mode === 'rest') drawRest(ctx, state);
  else if (state.mode === 'runend') drawRunEnd(ctx, state);
  if (state.showDeck && state.mode !== 'title') drawDeckOverlay(ctx, state);
}

export function hitTest(state, x, y) {
  if (state.showDeck) {
    return { kind: 'closeDeck' };
  }
  const inside = (r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  if (state.mode === 'title') {
    if (x >= 520 && x <= 760 && y >= 230 && y <= 286) return { kind: 'start' };
    return null;
  }
  if (state.mode === 'map') {
    for (const col of state.map.cols) {
      for (const n of col) {
        if (Math.hypot(x - n.x, y - n.y) <= 32) return { kind: 'node', id: n.id };
      }
    }
    return null;
  }
  if (state.mode === 'combat') {
    if (x >= 1080 && x <= 1250 && y >= 292 && y <= 338) return { kind: 'endTurn' };
    for (const r of handRects(state)) if (inside(r)) return { kind: 'card', index: r.index };
    for (const r of enemyRects(state)) if (inside(r)) return { kind: 'enemy', index: r.index };
    return null;
  }
  if (state.mode === 'reward') {
    for (const r of rewardRects(state)) if (inside(r)) return { kind: 'reward', index: r.index };
    if (x >= 560 && x <= 720 && y >= 330 && y <= 374) return { kind: 'skipReward' };
    return null;
  }
  if (state.mode === 'shop') {
    if (state.shop.removing) {
      for (const r of deckListRects(state, 190)) if (inside(r)) return { kind: 'shopRemoveCard', index: r.index };
      return { kind: 'shopCancelRemove' };
    }
    for (const r of shopRects(state)) if (inside(r)) return { kind: 'shopBuy', index: r.index };
    if (x >= 340 && x <= 600 && y >= 300 && y <= 348) return { kind: 'shopHeal' };
    if (x >= 680 && x <= 940 && y >= 300 && y <= 348) return { kind: 'shopRemove' };
    if (x >= 540 && x <= 740 && y >= 372 && y <= 416) return { kind: 'shopLeave' };
    return null;
  }
  if (state.mode === 'rest') {
    if (state.restSub === 'upgrade') {
      for (const r of deckListRects(state, 130)) if (inside(r)) return { kind: 'restUpgradeCard', index: r.index };
      return null;
    }
    if (x >= 300 && x <= 600 && y >= 150 && y <= 240) return { kind: 'restHeal' };
    if (x >= 680 && x <= 980 && y >= 150 && y <= 240) return { kind: 'restUpgrade' };
    return null;
  }
  if (state.mode === 'runend') {
    if (x >= 520 && x <= 760 && y >= 250 && y <= 306) return { kind: 'restart' };
    return null;
  }
  return null;
}
