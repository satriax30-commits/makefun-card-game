// Lanternfall Duel — the four suits and the twelve cards of the deck.
// Suits are told apart by colour AND shape (criterion 4): each suit has its own
// SVG glyph path, its own colour, and its own word. No suit is text alone.

export const SUITS = {
  flame: { name: 'Flame', color: '#e5484d', glyph: 'M25 4 C30 14 40 20 40 32 A15 15 0 1 1 10 32 C10 25 14 21 17 17 C18 22 20 24 22 25 C21 17 22 10 25 4 Z' },
  tide: { name: 'Tide', color: '#3e8fdd', glyph: 'M25 4 C33 16 42 24 42 33 A17 17 0 1 1 8 33 C8 24 17 16 25 4 Z' },
  thorn: { name: 'Thorn', color: '#46a758', glyph: 'M25 46 C8 34 6 16 22 6 C24 16 26 20 28 22 C30 12 40 8 44 10 C44 28 38 40 25 46 Z' },
  moon: { name: 'Moon', color: '#8e6fd8', glyph: 'M32 4 A21 21 0 1 0 32 46 A16 16 0 1 1 32 4 Z' },
};

/**
 * One card definition. kind: 'strike' deals damage, 'guard' adds block,
 * 'mend' heals, 'surge' deals damage and draws. `draw` draws extra cards.
 * `echo` (Crescent Cut) rewards playing two cards of one suit in a turn.
 */
export const CARDS = [
  { id: 'ember-slash', name: 'Ember Slash', suit: 'flame', cost: 1, kind: 'strike', value: 3, text: 'Deal 3 damage.' },
  { id: 'cinder-burst', name: 'Cinder Burst', suit: 'flame', cost: 2, kind: 'strike', value: 5, text: 'Deal 5 damage.' },
  { id: 'wildfire', name: 'Wildfire', suit: 'flame', cost: 4, kind: 'strike', value: 9, text: 'Deal 9 damage.' },
  { id: 'tide-lash', name: 'Tide Lash', suit: 'tide', cost: 1, kind: 'surge', value: 2, draw: 1, text: 'Deal 2. Draw 1.' },
  { id: 'moonwell', name: 'Moonwell', suit: 'tide', cost: 2, kind: 'mend', value: 4, text: 'Restore 4 life.' },
  { id: 'floodgate', name: 'Floodgate', suit: 'tide', cost: 3, kind: 'surge', value: 4, draw: 1, text: 'Deal 4. Draw 1.' },
  { id: 'bramble-guard', name: 'Bramble Guard', suit: 'thorn', cost: 1, kind: 'guard', value: 4, text: 'Gain 4 block.' },
  { id: 'thornmail', name: 'Thornmail', suit: 'thorn', cost: 2, kind: 'guard', value: 5, text: 'Gain 5 block. Prick 2.' },
  { id: 'roothold', name: 'Roothold', suit: 'thorn', cost: 3, kind: 'guard', value: 8, text: 'Gain 8 block.' },
  { id: 'crescent-cut', name: 'Crescent Cut', suit: 'moon', cost: 2, kind: 'strike', value: 4, echo: true, text: 'Deal 4. +3 after Moon.' },
  { id: 'lantern-blessing', name: 'Lantern Blessing', suit: 'moon', cost: 3, kind: 'mend', value: 6, draw: 1, text: 'Restore 6. Draw 1.' },
  { id: 'eclipse', name: 'Eclipse', suit: 'moon', cost: 5, kind: 'strike', value: 12, text: 'Deal 12 damage.' },
];

/** The value label shown big on a card: damage, block or heal, by kind. */
export function valueLabel(card) {
  if (card.kind === 'guard') return 'BLOCK';
  if (card.kind === 'mend') return 'HEAL';
  return 'DMG';
}

/** A short verb for the battle log, by kind. */
export function kindVerb(card) {
  if (card.kind === 'guard') return 'raised';
  if (card.kind === 'mend') return 'drank';
  return 'cast';
}
