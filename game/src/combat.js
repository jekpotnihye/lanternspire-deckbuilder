// Turn-based combat: draw, play cards, end turn, enemies act on their intents.
// Block resets at the start of the player's turn. Burn ticks at the end of the
// enemy turn. Vulnerable makes an enemy take 50% extra damage while it lasts.
import { cardStats, makeCard, REWARD_POOL } from './cards.js';
import { makeEnemy, rollIntent } from './enemies.js';
import { randInt, shuffle, pick } from './random.js';

function hpMulFor(col) {
  return 1 + Math.max(0, col) * 0.18;
}

export function enemyKindsFor(type, rng, col) {
  if (type === 'boss') return ['spire-warden', 'ember-wisp'];
  const pool = ['cinder-moth', 'ash-imp', 'ember-wisp', 'soot-golem', 'coal-hound'];
  if (type === 'elite') return [pick(rng, ['soot-golem', 'coal-hound']), pick(rng, pool)];
  const n = rng.next() < 0.45 ? 1 : 2;
  const kinds = [];
  for (let i = 0; i < n; i++) kinds.push(pick(rng, pool));
  return kinds;
}

export function startCombat(state, type) {
  const col = state.map.currentCol + 1 >= 0 ? state.map.currentCol + 1 : 0;
  const kinds = enemyKindsFor(type, state.rng, col);
  const mul = hpMulFor(col) * (type === 'elite' ? 1.25 : 1);
  state.combat = {
    type,
    enemies: kinds.map((k) => makeEnemy(k, mul)),
    drawPile: shuffle(state.rng, state.player.deck.map((c) => ({ ...c }))),
    discardPile: [],
    hand: [],
    turn: 1,
    selected: -1,
    message: type === 'boss' ? 'The Spire Warden blocks the summit!' : 'Enemies approach!',
    floaters: [],
    weakTurns: 0,
    kills: 0,
  };
  state.player.block = 0;
  state.player.strength = 0;
  state.player.energy = state.player.maxEnergy + (state.player.relics.includes('bright-wick') ? 1 : 0);
  for (const e of state.combat.enemies) rollIntent(e, state.rng, 1);
  drawCards(state, 5);
}

export function drawCards(state, n) {
  const c = state.combat;
  for (let i = 0; i < n; i++) {
    if (c.drawPile.length === 0) {
      if (c.discardPile.length === 0) return;
      c.drawPile = shuffle(state.rng, c.discardPile);
      c.discardPile = [];
    }
    c.hand.push(c.drawPile.pop());
  }
}

export function addFloater(state, x, y, text, color) {
  state.combat.floaters.push({ x, y, text, color: color || '#ffffff', life: 1 });
}

export function damageEnemy(state, enemy, amount, sourceX) {
  let dmg = amount;
  if (enemy.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
  if (state.combat.weakTurns > 0) dmg = Math.max(1, Math.floor(dmg * 0.75));
  dmg += state.player.strength;
  if (dmg < 1) dmg = 1;
  let rest = dmg;
  if (enemy.block > 0) {
    const absorbed = Math.min(enemy.block, rest);
    enemy.block -= absorbed;
    rest -= absorbed;
  }
  enemy.hp -= rest;
  enemy.hitFlash = 1;
  addFloater(state, sourceX || 700, 150, `-${dmg}`, '#ffd75e');
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    enemy.alive = false;
    state.combat.kills++;
    state.combat.message = `${enemy.name} falls!`;
  }
  return dmg;
}

export function playCard(state, handIndex, targetIndex) {
  const c = state.combat;
  if (!c || state.mode !== 'combat') return false;
  const card = c.hand[handIndex];
  if (!card) return false;
  const s = cardStats(card);
  if (s.cost > state.player.energy) {
    c.message = 'Not enough energy!';
    return false;
  }
  const alive = c.enemies.filter((e) => e.alive);
  if (s.target === 'enemy' && alive.length === 0) return false;
  const target = s.target === 'enemy'
    ? (c.enemies[targetIndex] && c.enemies[targetIndex].alive ? c.enemies[targetIndex] : alive[0])
    : null;
  state.player.energy -= s.cost;
  c.hand.splice(handIndex, 1);
  c.discardPile.push(card);
  c.selected = -1;
  if (s.block) { state.player.block += s.block; addFloater(state, 150, 150, `+${s.block} Block`, '#7ec8ff'); }
  if (s.heal) {
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + s.heal);
    addFloater(state, 150, 150, `+${s.heal} HP`, '#7ddb7d');
  }
  if (s.strength) { state.player.strength += s.strength; c.message = `Strength +${s.strength}!`; }
  if (s.energy) state.player.energy += s.energy;
  if (s.dmg) {
    if (s.target === 'all') {
      for (const e of alive) damageEnemy(state, e, s.dmg);
    } else if (target) {
      damageEnemy(state, target, s.dmg);
      if (s.burn) { target.burn += s.burn; }
      if (s.vulnerable) { target.vulnerable = s.vulnerable; }
    }
  } else {
    if (target && s.vulnerable) target.vulnerable = s.vulnerable;
    if (target && s.burn) target.burn += s.burn;
  }
  if (s.draw) drawCards(state, s.draw);
  c.message = `${card.upgraded ? '' : ''}Played ${card.id.replace(/-/g, ' ')}.`;
  checkCombatEnd(state);
  return true;
}

export function checkCombatEnd(state) {
  const c = state.combat;
  if (!c) return;
  if (c.enemies.every((e) => !e.alive)) {
    const isBoss = c.type === 'boss';
    const gold = isBoss ? 40 : (c.type === 'elite' ? randInt(state.rng, 22, 32) : randInt(state.rng, 12, 20));
    state.player.gold += gold;
    if (isBoss) {
      state.mode = 'runend';
      state.runResult = 'victory';
      state.runStats = { turns: c.turn, kills: c.kills, gold: state.player.gold, deckSize: state.player.deck.length };
      return;
    }
    const choices = shuffle(state.rng, REWARD_POOL.slice()).slice(0, 3).map((id) => makeCard(id));
    state.reward = { choices, gold, type: c.type };
    state.mode = 'reward';
  }
}

export function endPlayerTurn(state) {
  const c = state.combat;
  if (!c || state.mode !== 'combat') return;
  c.discardPile.push(...c.hand);
  c.hand = [];
  c.selected = -1;
  // Enemies act on their intents.
  for (const e of c.enemies) {
    if (!e.alive) continue;
    const it = e.intent;
    if (it.type === 'attack') {
      let dmg = Math.max(1, it.dmg);
      if (state.player.block > 0) {
        const absorbed = Math.min(state.player.block, dmg);
        state.player.block -= absorbed;
        dmg -= absorbed;
      }
      state.player.hp -= dmg;
      addFloater(state, 150, 150, `-${dmg}`, '#ff6b6b');
      c.message = `${e.name} hits you for ${dmg}!`;
    } else if (it.type === 'block') {
      e.block += it.amount;
      c.message = `${e.name} braces for ${it.amount}.`;
    } else if (it.type === 'buff') {
      e.strength += it.amount;
      c.message = `${e.name} grows stronger (+${it.amount}).`;
    } else if (it.type === 'sap') {
      c.weakTurns = 2;
      c.message = `${e.name} saps your flame — your attacks are weakened!`;
    }
    // Burn ticks.
    if (e.alive && e.burn > 0) {
      e.hp -= e.burn;
      addFloater(state, 700, 150, `Burn -${e.burn}`, '#ff9a3c');
      e.burn = Math.max(0, e.burn - 1);
      if (e.hp <= 0) { e.hp = 0; e.alive = false; c.kills++; }
    }
    if (e.vulnerable > 0) e.vulnerable -= 1;
  }
  if (state.player.hp <= 0) {
    state.player.hp = 0;
    state.mode = 'runend';
    state.runResult = 'defeat';
    state.runStats = { turns: c.turn, kills: c.kills, gold: state.player.gold, deckSize: state.player.deck.length };
    return;
  }
  checkCombatEnd(state);
  if (state.mode !== 'combat') return;
  c.turn++;
  state.player.block = 0;
  state.player.energy = state.player.maxEnergy;
  if (c.weakTurns > 0) c.weakTurns -= 1;
  for (const e of c.enemies) if (e.alive) rollIntent(e, state.rng, c.turn);
  drawCards(state, 5);
  c.message = `Turn ${c.turn} — draw!`;
}

export function applyRewardChoice(state, index) {
  if (!state.reward) return;
  const card = state.reward.choices[index];
  if (card) state.player.deck.push(card);
  finishReward(state);
}

export function finishReward(state) {
  const type = state.reward ? state.reward.type : 'combat';
  state.reward = null;
  if (type === 'elite') {
    // Elite reward: a relic.
    const relic = state.player.relics.includes('warm-coal') ? 'bright-wick' : 'warm-coal';
    state.player.relics.push(relic);
    state.relicGained = relic;
  }
  state.mode = 'map';
}
