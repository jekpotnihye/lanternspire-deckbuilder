// Lanternspire — boot, input, game loop and test hooks.
// One canvas, one state object. render.js draws it, combat.js fights it,
// runmap.js maps it. Keyboard and mouse both drive every action.
import { makeRng } from './random.js';
import { startingDeck, makeCard, CARD_DEFS } from './cards.js';
import { buildMap, availableNodes, findNode } from './runmap.js';
import { startCombat, playCard, endPlayerTurn, applyRewardChoice, finishReward } from './combat.js';
import { drawGame, hitTest, W, H } from './render.js';
import { sfx, unlockAudio, toggleMute } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;

function newState(seed) {
  return {
    mode: 'title',
    seed,
    rng: makeRng(seed),
    player: {
      hp: 60, maxHp: 60, gold: 30, block: 0, energy: 3, maxEnergy: 3,
      strength: 0, deck: startingDeck(), relics: [],
    },
    map: buildMap(makeRng(seed + 1)),
    combat: null,
    reward: null,
    shop: null,
    restSub: null,
    runResult: null,
    runStats: null,
    relicGained: null,
    showDeck: false,
    timeMs: 0,
  };
}

let state = newState(7);

function startRun() {
  const seed = state.seed;
  state = newState(seed + 13);
  state.mode = 'map';
  state.map.currentNodeId = null;
  state.map.currentCol = -1;
  sfx.click();
}

function enterNode(node) {
  const avail = availableNodes(state.map);
  if (!avail.some((n) => n.id === node.id)) return false;
  node.done = true;
  state.map.currentNodeId = node.id;
  state.map.currentCol = node.col;
  state.relicGained = null;
  if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
    state.mode = 'combat';
    startCombat(state, node.type);
  } else if (node.type === 'shop') {
    const rng = state.rng;
    const pool = ['coal-toss', 'glow-mend', 'ash-veil', 'ember-drain', 'starfall', 'focus-flame', 'brittle-hex', 'swift-step', 'wild-swing', 'flare'];
    const items = [];
    const shuffled = pool.slice();
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(rng.next() * (i + 1));
      const t = shuffled[i]; shuffled[i] = shuffled[j]; shuffled[j] = t;
    }
    for (let i = 0; i < 3; i++) items.push({ card: makeCard(shuffled[i]), price: 45 + i * 10, sold: false });
    state.shop = { items, message: '', removing: false };
    state.mode = 'shop';
  } else if (node.type === 'rest') {
    state.restSub = null;
    state.mode = 'rest';
  }
  sfx.click();
  return true;
}

function leaveRoomToMap() {
  state.mode = 'map';
}

function handleAction(action) {
  if (!action) return;
  unlockAudio();
  if (state.showDeck) {
    if (action.kind === 'closeDeck') state.showDeck = false;
    return;
  }
  switch (action.kind) {
    case 'start':
      startRun();
      return;
    case 'restart':
      startRun();
      return;
    case 'node': {
      const node = findNode(state.map, action.id);
      if (node) enterNode(node);
      return;
    }
    case 'card': {
      const c = state.combat;
      if (!c) return;
      if (c.selected === action.index) {
        // Pressing the same card again plays it on the first living enemy (attacks)
        // or on yourself (skills/powers).
        const card = c.hand[action.index];
        if (card && CARD_DEFS[card.id].target === 'enemy') playCard(state, action.index, 0);
        else playCard(state, action.index, -1);
        sfx.play();
      } else {
        c.selected = action.index;
        sfx.click();
      }
      return;
    }
    case 'enemy': {
      const c = state.combat;
      if (!c) return;
      if (c.selected >= 0) {
        playCard(state, c.selected, action.index);
        sfx.hit();
      }
      return;
    }
    case 'endTurn':
      endPlayerTurn(state);
      sfx.hurt();
      return;
    case 'reward':
      applyRewardChoice(state, action.index);
      sfx.reward();
      return;
    case 'skipReward':
      finishReward(state);
      sfx.click();
      return;
    case 'shopBuy': {
      const item = state.shop.items[action.index];
      if (!item || item.sold) return;
      if (state.player.gold < item.price) { state.shop.message = 'Not enough gold!'; return; }
      state.player.gold -= item.price;
      state.player.deck.push(item.card);
      item.sold = true;
      state.shop.message = 'Bought! Added to your deck.';
      sfx.reward();
      return;
    }
    case 'shopHeal':
      if (state.player.gold < 30) { state.shop.message = 'Not enough gold!'; return; }
      state.player.gold -= 30;
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + 20);
      state.shop.message = 'Healed 20 HP.';
      sfx.reward();
      return;
    case 'shopRemove':
      state.shop.removing = true;
      return;
    case 'shopCancelRemove':
      state.shop.removing = false;
      return;
    case 'shopRemoveCard': {
      if (state.player.deck.length <= 5) { state.shop.message = 'Your deck is too small to remove more.'; return; }
      if (state.player.gold < 60) { state.shop.message = 'Not enough gold!'; return; }
      state.player.gold -= 60;
      state.player.deck.splice(action.index, 1);
      state.shop.removing = false;
      state.shop.message = 'Card removed.';
      return;
    }
    case 'shopLeave':
      state.shop = null;
      leaveRoomToMap();
      return;
    case 'restHeal':
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + 14);
      if (state.player.relics.includes('warm-coal')) state.player.hp = Math.min(state.player.maxHp, state.player.hp + 6);
      sfx.reward();
      leaveRoomToMap();
      return;
    case 'restUpgrade':
      state.restSub = 'upgrade';
      return;
    case 'restUpgradeCard': {
      const card = state.player.deck[action.index];
      if (card && !card.upgraded) {
        card.upgraded = true;
        sfx.reward();
      }
      leaveRoomToMap();
      return;
    }
    default:
      return;
  }
}

function canvasPos(evt) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (evt.clientX - rect.left) * (W / rect.width),
    y: (evt.clientY - rect.top) * (H / rect.height),
  };
}

canvas.addEventListener('click', (evt) => {
  const p = canvasPos(evt);
  handleAction(hitTest(state, p.x, p.y));
});

function pressCardKey(index) {
  if (state.mode !== 'combat' || !state.combat) return;
  const c = state.combat;
  if (index < 0 || index >= c.hand.length) return;
  handleAction({ kind: 'card', index });
}

document.addEventListener('keydown', (evt) => {
  unlockAudio();
  const key = evt.key;
  if (key === 'Escape') {
    if (state.showDeck) state.showDeck = false;
    else if (state.shop && state.shop.removing) state.shop.removing = false;
    else if (state.mode === 'rest' && state.restSub === 'upgrade') state.restSub = null;
    return;
  }
  if (key === 'd' || key === 'D') {
    if (state.mode !== 'title') state.showDeck = !state.showDeck;
    return;
  }
  if (key === 'm' || key === 'M') { toggleMute(); return; }
  if (key === 'f' || key === 'F') {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen().catch(() => {});
    return;
  }
  if (state.showDeck) return;
  if (key === 'Enter') {
    if (state.mode === 'title') startRun();
    else if (state.mode === 'shop') { state.shop = null; leaveRoomToMap(); }
    return;
  }
  if (state.mode === 'combat') {
    if (key >= '1' && key <= '9') pressCardKey(Number(key) - 1);
    else if (key === 'e' || key === 'E') endPlayerTurn(state);
  } else if (state.mode === 'reward') {
    if (key >= '1' && key <= '3') applyRewardChoice(state, Number(key) - 1);
    else if (key === 's' || key === 'S') finishReward(state);
  } else if (state.mode === 'runend') {
    if (key === 'r' || key === 'R') startRun();
  }
});

function update(dt) {
  state.timeMs += dt * 1000;
  if (state.combat) {
    for (const f of state.combat.floaters) { f.y -= dt * 40; f.life -= dt * 0.8; }
    state.combat.floaters = state.combat.floaters.filter((f) => f.life > 0);
    for (const e of state.combat.enemies) if (e.hitFlash > 0) e.hitFlash -= dt * 2;
  }
}

function render() {
  drawGame(ctx, state, state.timeMs);
  const status = document.getElementById('status');
  if (status) status.textContent = renderGameToText();
}

let last = 0;
function frame(t) {
  const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
  last = t;
  update(dt);
  render();
  requestAnimationFrame(frame);
}

function renderGameToText() {
  const p = state.player;
  const payload = {
    mode: state.mode,
    player: {
      hp: p.hp, maxHp: p.maxHp, block: p.block, gold: p.gold,
      energy: p.energy, maxEnergy: p.maxEnergy, strength: p.strength,
      deckSize: p.deck.length, relics: p.relics,
    },
    map: {
      currentNodeId: state.map.currentNodeId, currentCol: state.map.currentCol,
      available: availableNodes(state.map).map((n) => ({ id: n.id, type: n.type })),
    },
    combat: state.combat ? {
      type: state.combat.type, turn: state.combat.turn,
      hand: state.combat.hand.map((c) => c.id),
      drawPile: state.combat.drawPile.length, discardPile: state.combat.discardPile.length,
      selected: state.combat.selected, message: state.combat.message,
      enemies: state.combat.enemies.map((e) => ({
        name: e.name, hp: e.hp, maxHp: e.maxHp, block: e.block,
        alive: e.alive, intent: e.intent,
      })),
    } : null,
    reward: state.reward ? { choices: state.reward.choices.map((c) => c.id), gold: state.reward.gold } : null,
    runResult: state.runResult,
    showDeck: state.showDeck,
  };
  return JSON.stringify(payload);
}

window.render_game_to_text = renderGameToText;
window.advanceTime = (ms) => {
  const steps = Math.max(1, Math.round(ms / (1000 / 60)));
  for (let i = 0; i < steps; i++) { update(1 / 60); render(); }
};

// Test hooks used by the play-test scripts (not part of normal play).
window.__game = {
  get state() { return state; },
  startRun, enterNode, handleAction, playCard, endPlayerTurn,
  newRun(seed) { state = newState(seed); return state; },
  applyShot(name) { applyShot(state, name); },
  hitTest(x, y) { return hitTest(state, x, y); },
  setHp(hp) { state.player.hp = hp; },
};

// Shot presets from the URL, applied through the game's own setup code.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) applyShot(state, shot);
const seedParam = params.get('seed');
if (seedParam && !shot) { state = newState(Number(seedParam)); }

requestAnimationFrame(frame);
render();
