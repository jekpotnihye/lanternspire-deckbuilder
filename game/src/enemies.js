// Enemies of the Ember Spire. Original creatures, drawn as simple shapes in render.js.
// An intent is what the enemy will do on its next turn, shown before it acts so the
// player can plan: attack (sword + damage), block (shield), buff (up arrow) or sap
// (a debuff that weakens the player's attacks for a turn).
import { randInt } from './random.js';

export const ENEMY_DEFS = {
  'cinder-moth': { name: 'Cinder Moth', hp: 18, color: '#e8843c', shape: 'moth', dmg: [5, 8] },
  'ash-imp': { name: 'Ash Imp', hp: 22, color: '#b85c5c', shape: 'imp', dmg: [6, 9] },
  'soot-golem': { name: 'Soot Golem', hp: 30, color: '#7a7f8c', shape: 'golem', dmg: [7, 10] },
  'ember-wisp': { name: 'Ember Wisp', hp: 14, color: '#f2c14e', shape: 'wisp', dmg: [4, 6] },
  'coal-hound': { name: 'Coal Hound', hp: 26, color: '#4c4a55', shape: 'hound', dmg: [8, 11] },
  'spire-warden': { name: 'Spire Warden', hp: 58, color: '#8e4fd8', shape: 'warden', dmg: [10, 13] },
};

let nextEnemyId = 1;

export function makeEnemy(kind, hpMul) {
  const def = ENEMY_DEFS[kind];
  const maxHp = Math.round(def.hp * hpMul);
  return {
    id: nextEnemyId++, kind, name: def.name, color: def.color, shape: def.shape,
    hp: maxHp, maxHp, block: 0, strength: 0, burn: 0, vulnerable: 0,
    intent: { type: 'attack', dmg: def.dmg[0] }, alive: true, hitFlash: 0,
  };
}

export function rollIntent(enemy, rng, turn) {
  const def = ENEMY_DEFS[enemy.kind];
  const roll = rng.next();
  if (enemy.kind === 'spire-warden') {
    if (turn % 3 === 0) { enemy.intent = { type: 'buff', amount: 3 }; return; }
    if (turn % 3 === 2) { enemy.intent = { type: 'sap' }; return; }
  } else if (roll < 0.12) {
    enemy.intent = { type: 'block', amount: 6 };
    return;
  } else if (roll < 0.24 && enemy.kind !== 'ember-wisp') {
    enemy.intent = { type: 'buff', amount: 2 };
    return;
  } else if (roll < 0.34) {
    enemy.intent = { type: 'sap' };
    return;
  }
  const base = randInt(rng, def.dmg[0], def.dmg[1]) + enemy.strength;
  enemy.intent = { type: 'attack', dmg: Math.max(1, base) };
}

export function intentLabel(enemy) {
  const it = enemy.intent;
  if (it.type === 'attack') return `ATTACK ${it.dmg}`;
  if (it.type === 'block') return `BLOCK ${it.amount}`;
  if (it.type === 'buff') return `STRENGTH +${it.amount}`;
  if (it.type === 'sap') return 'SAP: WEAKEN YOU';
  return '???';
}

export function intentIcon(enemy) {
  const it = enemy.intent;
  if (it.type === 'attack') return '⚔';
  if (it.type === 'block') return '🛡';
  if (it.type === 'buff') return '▲';
  return '✦';
}
