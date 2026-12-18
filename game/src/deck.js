// Lanternfall Duel — the draw pile, the hand and the spent pile.
// Two copies of each of the twelve cards make a 24-card deck. When the draw
// pile runs dry the spent pile is shuffled back in, so a duel never stalls.

import { CARDS } from './cards.js';
import { seededShuffle } from './rng.js';

export function buildDeck(rand) {
  const doubled = [];
  for (const card of CARDS) doubled.push(card, card);
  return seededShuffle(doubled, rand);
}

/** Draw up to `count` cards, reshuffling the spent pile when the deck empties. */
export function drawCards(game, count) {
  const drawn = [];
  for (let i = 0; i < count; i++) {
    if (game.deck.length === 0) {
      if (game.discard.length === 0) break;
      game.deck = seededShuffle(game.discard, game.rand);
      game.discard = [];
      game.reshuffles += 1;
    }
    drawn.push(game.deck.pop());
  }
  return drawn;
}

/** Move a played card to the spent pile. */
export function spendCard(game, card) {
  game.discard.push(card);
}

/** Count how many cards of each suit sit in a hand — the resonance fuel. */
export function suitCounts(hand) {
  const counts = { flame: 0, tide: 0, thorn: 0, moon: 0 };
  for (const card of hand) counts[card.suit] += 1;
  return counts;
}
