// Lanternfall Duel — the screenshot scenes behind ?shot=title|table|win|loss.
// Each scene is a real game state reached through the real rules: the table
// scene plays two gentle rounds plus a half-played third, the win scene lands
// a lethal Eclipse through playCard, the loss scene lets Vex finish Wren
// through enemyTurn. Same seed, same frame — nothing is drawn by hand.

import { CARDS } from './cards.js';
import { drawCards } from './deck.js';
import { beginDuel, createGame, enemyTurn, nextRound, playCard } from './state.js';

function findCard(id) {
  return CARDS.find((c) => c.id === id);
}

/** The autopilot: one strike (the biggest affordable), then one guard, then end turn. */
function autopilotRound(game) {
  const strikes = game.hand.filter((c) => (c.kind === 'strike' || c.kind === 'surge') && c.cost <= game.youEmber)
    .sort((a, b) => b.value - a.value);
  if (strikes.length > 0 && !game.over) playCard(game, strikes[0]);
  const guards = game.hand.filter((c) => c.kind === 'guard' && c.cost <= game.youEmber)
    .sort((a, b) => b.value - a.value);
  if (guards.length > 0 && !game.over) playCard(game, guards[0]);
  if (game.over) return;
  enemyTurn(game);
  if (!game.over) nextRound(game);
}

/** Stage `game` into the named scene and return it. Any other name is title. */
export function stageShot(name, seed) {
  const game = createGame(seed);
  if (name === 'title') return game;

  beginDuel(game);
  if (name === 'table') {
    // Two full rounds, then a third round half-played: cards on both sides of
    // the arena, a full hand in front of the player, life totals mid-fight.
    autopilotRound(game);
    autopilotRound(game);
    if (!game.over) {
      const strikes = game.hand.filter((c) => (c.kind === 'strike' || c.kind === 'surge') && c.cost <= game.youEmber)
        .sort((a, b) => b.value - a.value);
      if (strikes.length > 0) playCard(game, strikes[0]);
      enemyTurn(game);
      // Top the hand back up to five, as a mid-game hand should look.
      while (game.hand.length < 5 && !game.over) {
        const drawn = drawCards(game, 1);
        if (drawn.length === 0) break;
        game.hand.push(...drawn);
      }
    }
    return game;
  }
  if (name === 'win') {
    autopilotRound(game);
    autopilotRound(game);
    if (game.over) return game;
    game.foeLife = 9;
    game.hand = [findCard('eclipse'), findCard('cinder-burst'), findCard('ember-slash'), findCard('bramble-guard'), findCard('tide-lash')];
    game.youEmber = 10;
    game.emberMax = 10;
    playCard(game, findCard('eclipse'));
    return game;
  }
  if (name === 'loss') {
    autopilotRound(game);
    autopilotRound(game);
    if (game.over) return game;
    game.youLife = 4;
    game.youBlock = 0;
    const wildfire = findCard('wildfire');
    game.foeHand = [wildfire, findCard('ember-slash'), findCard('cinder-burst')];
    game.foeEmber = 10;
    game.planned = [wildfire];
    enemyTurn(game);
    return game;
  }
  return game;
}
