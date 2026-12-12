// The map of rooms: six columns of branching nodes, ending at the Spire Warden.
// Column 0 is always combat. The last column is always the boss. Middle columns mix
// combat, elite, shop and rest rooms. A run ends when the boss room is cleared (win)
// or the player's HP reaches zero (loss).
import { randInt, pick } from './random.js';

export const NODE_TYPES = {
  combat: { label: 'Fight', short: '⚔', color: '#e8843c' },
  elite: { label: 'Elite', short: '◆', color: '#d84f4f' },
  shop: { label: 'Shop', short: '$', color: '#f2c14e' },
  rest: { label: 'Rest', short: '☾', color: '#5cb85c' },
  boss: { label: 'BOSS', short: '♛', color: '#8e4fd8' },
};

export function buildMap(rng) {
  const cols = [];
  for (let c = 0; c < 6; c++) {
    const count = c === 0 || c === 5 ? 1 : (c === 3 ? 3 : 2);
    const nodes = [];
    for (let i = 0; i < count; i++) {
      let type = 'combat';
      if (c === 0) type = 'combat';
      else if (c === 5) type = 'boss';
      else if (c === 1) type = i === 0 ? 'combat' : 'shop';
      else if (c === 2) type = i === 0 ? 'elite' : 'combat';
      else if (c === 3) type = ['combat', 'shop', 'rest'][i];
      else if (c === 4) type = i === 0 ? 'rest' : 'elite';
      nodes.push({
        id: `c${c}n${i}`, col: c, row: i, type,
        x: 170 + c * 195, y: count === 1 ? 250 : (count === 2 ? 180 + i * 150 : 150 + i * 100),
        edges: [], done: false,
      });
    }
    cols.push(nodes);
  }
  // Connect each node to 1-2 nodes in the next column.
  for (let c = 0; c < 5; c++) {
    for (const node of cols[c]) {
      const next = cols[c + 1];
      if (next.length === 1) { node.edges = [next[0].id]; continue; }
      const first = next[randInt(rng, 0, next.length - 1)];
      node.edges = [first.id];
      if (rng.next() < 0.5) {
        const other = next.find((n) => n.id !== first.id);
        if (other && rng.next() < 0.6) node.edges.push(other.id);
      }
    }
    // Guarantee every next-column node is reachable from something.
    for (const node of cols[c + 1]) {
      if (!cols[c].some((n) => n.edges.includes(node.id))) {
        cols[c][randInt(rng, 0, cols[c].length - 1)].edges.push(node.id);
      }
    }
  }
  return { cols, currentNodeId: null, currentCol: -1 };
}

export function findNode(map, id) {
  for (const col of map.cols) for (const n of col) if (n.id === id) return n;
  return null;
}

export function availableNodes(map) {
  if (map.currentNodeId === null) return map.cols[0].slice();
  const cur = findNode(map, map.currentNodeId);
  if (!cur) return [];
  const next = map.cols[cur.col + 1] || [];
  return next.filter((n) => cur.edges.includes(n.id));
}

export function nodeLabel(node) {
  return NODE_TYPES[node.type].label;
}
