// Lanternfall Duel — Vex, the Moth King, as an opponent you can read.
// The AI plans its next turn in the open: the intent banner shows exactly what
// Vex will do, so the player can counter it (guard before a big strike, race
// before a heal). Choices are simple and legible on purpose — no hidden math.

import { CARDS } from './cards.js';
import { seededPick } from './rng.js';

/**
 * Pick Vex's plays for his turn. He draws a hand of his own, then chooses by
 * a short priority list the player can learn:
 *   1. If his life is low (<= 8) and he holds a mend, he mends.
 *   2. If the player is one strike from death, he strikes.
 *   3. Otherwise he strikes with his biggest affordable card, then guards
 *      with whatever ember is left.
 * Returns the chosen cards (in play order) and the ember he spends.
 */
export function chooseEnemyPlays(game) {
  const hand = game.foeHand.slice();
  const ember = game.foeEmber;
  const plays = [];
  let left = ember;

  const affordable = (kind) => hand.filter((c) => c.kind === kind && c.cost <= left);
  // Surges are strikes that also draw: Vex treats them as attacks.
  const affordableStrike = () => hand.filter((c) => (c.kind === 'strike' || c.kind === 'surge') && c.cost <= left);
  const biggest = (cards) => cards.sort((a, b) => b.value - a.value || b.cost - a.cost)[0];

  if (game.foeLife <= 8) {
    const mend = biggest(affordable('mend'));
    if (mend) {
      plays.push(mend);
      left -= mend.cost;
      hand.splice(hand.indexOf(mend), 1);
    }
  }
  const strike = biggest(affordableStrike());
  if (strike && (game.youLife <= strike.value + 3 || plays.length === 0)) {
    plays.push(strike);
    left -= strike.cost;
    hand.splice(hand.indexOf(strike), 1);
  }
  if (plays.length === 0) {
    const anyStrike = biggest(affordableStrike());
    if (anyStrike) {
      plays.push(anyStrike);
      left -= anyStrike.cost;
      hand.splice(hand.indexOf(anyStrike), 1);
    }
  }
  const guard = biggest(affordable('guard'));
  if (guard) {
    plays.push(guard);
    left -= guard.cost;
    hand.splice(hand.indexOf(guard), 1);
  }
  return { plays, spent: ember - left };
}

/** The one-line intent the table shows before Vex acts, e.g. "Vex plans: Strike 9". */
export function intentText(planned) {
  if (planned.length === 0) return 'Vex circles, watching…';
  const parts = planned.map((card) => {
    if (card.kind === 'strike' || card.kind === 'surge') return `Strike ${card.value}`;
    if (card.kind === 'guard') return `Guard ${card.value}`;
    return `Heal ${card.value}`;
  });
  return `Vex plans: ${parts.join(' + ')}`;
}

/** Vex's opening taunt, picked by seed so a fresh duel reads fresh. */
export function openingTaunt(rand) {
  return seededPick([
    '“Little keeper — your lantern gutters. Mine the dark.”',
    '“Moths outnumber flames, keeper. Count them.”',
    '“Blow it out yourself, and I shall be gentle.”',
    '“Every light ends. Yours ends tonight.”',
  ], rand);
}

export { CARDS };
