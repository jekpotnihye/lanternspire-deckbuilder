// Every card in Lanternspire. All names, art and effects are original to this game.
// A card definition is data only; combat.js applies it. Upgraded values are +3 damage,
// +3 block, +1 draw, or -1 cost where the card has no damage/block to raise.
export const CARD_DEFS = {
  'ember-jab': { name: 'Ember Jab', cost: 1, kind: 'attack', target: 'enemy', dmg: 6, text: 'Deal 6 damage.' },
  'lantern-guard': { name: 'Lantern Guard', cost: 1, kind: 'skill', target: 'self', block: 5, text: 'Gain 5 Block.' },
  'spark-burst': { name: 'Spark Burst', cost: 1, kind: 'attack', target: 'all', dmg: 3, text: 'Deal 3 damage to ALL enemies.' },
  'flare': { name: 'Flare', cost: 2, kind: 'attack', target: 'enemy', dmg: 10, text: 'Deal 10 damage.' },
  'kindle': { name: 'Kindle', cost: 0, kind: 'skill', target: 'self', energy: 1, draw: 1, text: 'Gain 1 Energy. Draw 1 card.' },
  'coal-toss': { name: 'Coal Toss', cost: 1, kind: 'attack', target: 'enemy', dmg: 4, burn: 2, text: 'Deal 4 damage. Apply 2 Burn.' },
  'glow-mend': { name: 'Glow Mend', cost: 2, kind: 'skill', target: 'self', heal: 6, text: 'Heal 6 HP.' },
  'ash-veil': { name: 'Ash Veil', cost: 1, kind: 'skill', target: 'self', block: 7, draw: 1, text: 'Gain 7 Block. Draw 1 card.' },
  'ember-drain': { name: 'Ember Drain', cost: 1, kind: 'attack', target: 'enemy', dmg: 5, heal: 3, text: 'Deal 5 damage. Heal 3 HP.' },
  'starfall': { name: 'Starfall', cost: 3, kind: 'attack', target: 'all', dmg: 9, text: 'Deal 9 damage to ALL enemies.' },
  'focus-flame': { name: 'Focus Flame', cost: 1, kind: 'power', target: 'self', strength: 2, text: 'Gain 2 Strength this combat.' },
  'brittle-hex': { name: 'Brittle Hex', cost: 1, kind: 'skill', target: 'enemy', vulnerable: 2, text: 'Enemy takes 50% more damage for 2 turns.' },
  'swift-step': { name: 'Swift Step', cost: 0, kind: 'skill', target: 'self', draw: 2, text: 'Draw 2 cards.' },
  'wild-swing': { name: 'Wild Swing', cost: 1, kind: 'attack', target: 'enemy', dmg: 8, text: 'Deal 8 damage.' },
};

export const REWARD_POOL = [
  'coal-toss', 'glow-mend', 'ash-veil', 'ember-drain', 'starfall',
  'focus-flame', 'brittle-hex', 'swift-step', 'wild-swing', 'flare',
  'spark-burst', 'kindle', 'ember-jab', 'lantern-guard',
];

let nextUid = 1;

export function makeCard(id) {
  return { uid: nextUid++, id, upgraded: false };
}

export function cardName(card) {
  const def = CARD_DEFS[card.id];
  return card.upgraded ? def.name + '+' : def.name;
}

export function cardStats(card) {
  const def = CARD_DEFS[card.id];
  const s = {
    cost: def.cost, kind: def.kind, target: def.target,
    dmg: def.dmg || 0, block: def.block || 0, heal: def.heal || 0,
    draw: def.draw || 0, energy: def.energy || 0, burn: def.burn || 0,
    vulnerable: def.vulnerable || 0, strength: def.strength || 0,
  };
  if (card.upgraded) {
    if (s.dmg) s.dmg += 3;
    if (s.block) s.block += 3;
    if (!s.dmg && !s.block && s.draw) s.draw += 1;
    if (card.id === 'focus-flame') s.strength += 1;
    if (card.id === 'kindle') s.energy += 0;
  }
  return s;
}

export function describeCard(card) {
  const def = CARD_DEFS[card.id];
  const s = cardStats(card);
  const parts = [];
  if (s.dmg) parts.push(`Deal ${s.dmg} damage${s.target === 'all' ? ' to ALL enemies' : ''}.`);
  if (s.block) parts.push(`Gain ${s.block} Block.`);
  if (s.heal) parts.push(`Heal ${s.heal} HP.`);
  if (s.burn) parts.push(`Apply ${s.burn} Burn.`);
  if (s.vulnerable) parts.push(`Apply Vulnerable ${s.vulnerable}.`);
  if (s.strength) parts.push(`Gain ${s.strength} Strength.`);
  if (s.energy) parts.push(`Gain ${s.energy} Energy.`);
  if (s.draw) parts.push(`Draw ${s.draw}.`);
  if (parts.length === 0) return def.text;
  return parts.join(' ');
}

export function startingDeck() {
  const ids = [
    'ember-jab', 'ember-jab', 'ember-jab', 'ember-jab', 'ember-jab',
    'lantern-guard', 'lantern-guard', 'lantern-guard', 'lantern-guard',
    'spark-burst', 'flare',
  ];
  return ids.map((id) => makeCard(id));
}
