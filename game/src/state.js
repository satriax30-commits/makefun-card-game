// Lanternfall Duel — the state machine: turns, ember, damage, block, resonance,
// win and loss. Pure logic: no DOM here, so the same functions drive the live
// game and the staged screenshot states.

import { mulberry32 } from './rng.js';
import { buildDeck, drawCards, spendCard } from './deck.js';
import { chooseEnemyPlays, intentText, openingTaunt } from './ai.js';

export const MAX_LIFE = 20;
export const MAX_EMBER = 10;
export const START_HAND = 4;
export const MAX_HAND = 7;

/** A fresh duel. `seed` drives every shuffle, so a seed replays the same duel. */
export function createGame(seed) {
  const rand = mulberry32(seed);
  const game = {
    seed,
    rand,
    screen: 'title', // title | play | win | loss
    round: 1,
    youLife: MAX_LIFE,
    foeLife: MAX_LIFE,
    youBlock: 0,
    foeBlock: 0,
    youEmber: 3,
    foeEmber: 3,
    emberMax: 3,
    deck: buildDeck(rand),
    discard: [],
    hand: [],
    foeHand: [],
    playedYou: [],
    playedFoe: [],
    playedSuitsThisTurn: [],
    planned: [],
    log: [],
    stats: { cardsPlayed: 0, damageDealt: 0, damageTaken: 0, rounds: 0 },
    reshuffles: 0,
    over: false,
  };
  game.hand = drawCards(game, START_HAND);
  game.foeHand = drawCards(game, START_HAND);
  game.planned = chooseEnemyPlays(game).plays;
  game.log.push(openingTaunt(rand));
  return game;
}

/** Start the duel from the title screen. */
export function beginDuel(game) {
  game.screen = 'play';
  game.log.unshift('The duel begins. Your move, keeper.');
  return game;
}

/** Resonance: a second card of a suit already played this turn hits +2. */
export function resonanceBonus(game, card) {
  const already = game.playedSuitsThisTurn.filter((s) => s === card.suit).length;
  return already > 0 ? 2 : 0;
}

/** Can this card be played right now? (screen, ember, hand size are checked.) */
export function canPlay(game, card) {
  return game.screen === 'play' && !game.over && game.hand.includes(card) && card.cost <= game.youEmber;
}

/** Apply one card's effect and move it to the spent pile. Returns a report. */
export function playCard(game, card) {
  if (!canPlay(game, card)) return null;
  game.youEmber -= card.cost;
  game.hand.splice(game.hand.indexOf(card), 1);
  game.playedYou.push(card);
  const repeatSuit = game.playedSuitsThisTurn.includes(card.suit);
  game.playedSuitsThisTurn.push(card.suit);
  game.stats.cardsPlayed += 1;

  const echo = card.echo && repeatSuit && card.suit === 'moon' ? 3 : 0;
  const report = { card, bonus: 0, damage: 0, block: 0, heal: 0, draw: 0, resonant: false };

  if (card.kind === 'strike' || card.kind === 'surge') {
    let dmg = card.value + echo;
    if (repeatSuit) {
      dmg += 2;
      report.resonant = true;
      report.bonus = 2;
    }
    report.damage = dealDamage(game, 'foe', dmg);
    game.stats.damageDealt += report.damage;
  } else if (card.kind === 'guard') {
    let block = card.value;
    if (repeatSuit) {
      block += 2;
      report.resonant = true;
      report.bonus = 2;
    }
    game.youBlock += block;
    report.block = block;
    if (card.id === 'thornmail') {
      report.damage = dealDamage(game, 'foe', 2);
      game.stats.damageDealt += report.damage;
    }
  } else if (card.kind === 'mend') {
    game.youLife = Math.min(MAX_LIFE, game.youLife + card.value);
    report.heal = card.value;
  }
  if (card.draw) {
    const drawn = drawCards(game, card.draw);
    game.hand.push(...drawn);
    report.draw = drawn.length;
  }
  spendCard(game, card);
  checkEnd(game);
  return report;
}

/** Damage first eats block, then life. Returns life damage actually dealt. */
export function dealDamage(game, target, amount) {
  if (target === 'foe') {
    const absorbed = Math.min(game.foeBlock, amount);
    game.foeBlock -= absorbed;
    const hurt = amount - absorbed;
    game.foeLife = Math.max(0, game.foeLife - hurt);
    return hurt;
  }
  const absorbed = Math.min(game.youBlock, amount);
  game.youBlock -= absorbed;
  const hurt = amount - absorbed;
  game.youLife = Math.max(0, game.youLife - hurt);
  game.stats.damageTaken += hurt;
  return hurt;
}

/** Vex acts on his planned cards, then a new round begins. Returns his reports. */
export function enemyTurn(game) {
  const reports = [];
  const chosen = game.planned.slice();
  for (const card of chosen) {
    if (game.over) break;
    game.foeHand.splice(game.foeHand.indexOf(card), 1);
    game.playedFoe.push(card);
    game.foeEmber -= card.cost;
    const report = { card, damage: 0, block: 0, heal: 0 };
    if (card.kind === 'strike' || card.kind === 'surge') {
      report.damage = dealDamage(game, 'you', card.value);
    } else if (card.kind === 'guard') {
      game.foeBlock += card.value;
      report.block = card.value;
    } else if (card.kind === 'mend') {
      game.foeLife = Math.min(MAX_LIFE, game.foeLife + card.value);
      report.heal = card.value;
    }
    spendCard(game, card);
    reports.push(report);
    if (checkEnd(game)) break;
  }
  return reports;
}

/** Open the next round: ember grows, both sides draw, Vex plans again. */
export function nextRound(game) {
  if (game.over) return game;
  game.round += 1;
  game.stats.rounds = game.round;
  game.emberMax = Math.min(MAX_EMBER, game.emberMax + 1);
  game.youEmber = game.emberMax;
  game.foeEmber = Math.min(MAX_EMBER, 3 + game.round - 1);
  game.youBlock = 0;
  game.foeBlock = 0;
  game.playedYou = [];
  game.playedFoe = [];
  game.playedSuitsThisTurn = [];
  const drawn = drawCards(game, 1);
  game.hand.push(...drawn.slice(0, Math.max(0, MAX_HAND - game.hand.length)));
  // Vex draws to keep a hand: two cards when he is running low, else one.
  const foeDrawn = drawCards(game, game.foeHand.length < 3 ? 2 : 1);
  game.foeHand.push(...foeDrawn.slice(0, Math.max(0, MAX_HAND - game.foeHand.length)));
  game.planned = chooseEnemyPlays(game).plays;
  return game;
}

/** True when the duel just ended; sets the screen to win or loss. */
export function checkEnd(game) {
  if (game.over) return true;
  if (game.foeLife <= 0) {
    game.over = true;
    game.screen = 'win';
    return true;
  }
  if (game.youLife <= 0) {
    game.over = true;
    game.screen = 'loss';
    return true;
  }
  return false;
}

/** The intent line the table shows, from Vex's current plan. */
export function currentIntent(game) {
  return game.screen === 'play' && !game.over ? intentText(game.planned) : '';
}
