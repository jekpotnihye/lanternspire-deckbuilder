// Screenshot presets: deterministic game states reached through the game's own
// setup code, used only to capture the screenshots. ?shot=start shows the title,
// ?shot=map the map, ?shot=play a mid-combat hand, ?shot=boss the boss fight,
// ?shot=reward the reward choice, ?shot=end the run-end screen.
import { buildMap } from './runmap.js';
import { startCombat, playCard } from './combat.js';
import { makeCard } from './cards.js';

export function applyShot(state, name) {
  if (name === 'start') {
    state.mode = 'title';
    return;
  }
  if (name === 'map') {
    state.mode = 'map';
    state.map = buildMap(state.rng);
    return;
  }
  if (name === 'play') {
    state.map = buildMap(state.rng);
    state.map.currentCol = 0;
    state.map.currentNodeId = state.map.cols[0][0].id;
    state.mode = 'combat';
    startCombat(state, 'combat');
    // Play one opening card so the hand, energy and message show a real mid-turn state.
    const idx = state.combat.hand.findIndex((c) => c.id === 'ember-jab');
    if (idx >= 0) playCard(state, idx, 0);
    return;
  }
  if (name === 'boss') {
    state.map = buildMap(state.rng);
    state.map.currentCol = 4;
    state.map.currentNodeId = state.map.cols[4][0].id;
    state.player.hp = 46;
    state.player.gold = 87;
    state.player.deck.push(makeCard('starfall'), makeCard('focus-flame'), makeCard('coal-toss'));
    state.mode = 'combat';
    startCombat(state, 'boss');
    return;
  }
  if (name === 'reward') {
    state.mode = 'reward';
    state.player.gold = 64;
    state.reward = {
      choices: [makeCard('starfall'), makeCard('ember-drain'), makeCard('focus-flame')],
      gold: 18, type: 'combat',
    };
    return;
  }
  if (name === 'end') {
    state.mode = 'runend';
    state.runResult = 'victory';
    state.runStats = { turns: 7, kills: 9, gold: 128, deckSize: 15 };
    return;
  }
}
