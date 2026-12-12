// The card pool of EMBERDECK: 24 original cards in three rarities.
// A card definition is plain data; combat.js turns it into damage, block,
// draws, energy and status effects. Upgraded copies carry upgraded:true and
// stronger numbers, produced by upgradeCardDefinition.
export const RARITY_COMMON = 'common';
export const RARITY_UNCOMMON = 'uncommon';
export const RARITY_RARE = 'rare';

export const CARD_DEFINITIONS = [
  { id: 'ember-slash', name: 'Ember Slash', cost: 1, type: 'attack', rarity: 'common', damage: 6, text: 'Deal 6 damage.' },
  { id: 'cinder-jab', name: 'Cinder Jab', cost: 0, type: 'attack', rarity: 'common', damage: 3, draw: 1, text: 'Deal 3 damage. Draw 1 card.' },
  { id: 'ash-guard', name: 'Ash Guard', cost: 1, type: 'skill', rarity: 'common', block: 5, text: 'Gain 5 Block.' },
  { id: 'coal-wall', name: 'Coal Wall', cost: 1, type: 'skill', rarity: 'common', block: 8, text: 'Gain 8 Block.' },
  { id: 'kindle', name: 'Kindle', cost: 0, type: 'skill', rarity: 'common', energyGain: 1, exhaust: true, text: 'Gain 1 Energy. Exhaust.' },
  { id: 'smoke-veil', name: 'Smoke Veil', cost: 1, type: 'skill', rarity: 'common', block: 4, weak: 1, text: 'Gain 4 Block. Apply 1 Weak.' },
  { id: 'heavy-brand', name: 'Heavy Brand', cost: 2, type: 'attack', rarity: 'common', damage: 12, text: 'Deal 12 damage.' },
  { id: 'spark-volley', name: 'Spark Volley', cost: 1, type: 'attack', rarity: 'common', damage: 4, hits: 2, text: 'Deal 4 damage twice.' },
  { id: 'brace', name: 'Brace', cost: 0, type: 'skill', rarity: 'common', block: 3, text: 'Gain 3 Block.' },
  { id: 'expose-ash', name: 'Expose Ash', cost: 1, type: 'skill', rarity: 'common', vulnerable: 2, text: 'Apply 2 Vulnerable.' },
  { id: 'flame-lance', name: 'Flame Lance', cost: 2, type: 'attack', rarity: 'uncommon', damage: 10, vulnerable: 1, text: 'Deal 10 damage. Apply 1 Vulnerable.' },
  { id: 'ember-ward', name: 'Ember Ward', cost: 1, type: 'skill', rarity: 'uncommon', block: 7, draw: 1, text: 'Gain 7 Block. Draw 1 card.' },
  { id: 'wildfire', name: 'Wildfire', cost: 2, type: 'attack', rarity: 'uncommon', damage: 7, allEnemies: true, text: 'Deal 7 damage to ALL enemies.' },
  { id: 'stoke', name: 'Stoke the Coals', cost: 1, type: 'skill', rarity: 'uncommon', draw: 2, text: 'Draw 2 cards.' },
  { id: 'iron-ash', name: 'Iron Ash Form', cost: 1, type: 'power', rarity: 'uncommon', strength: 1, text: 'Gain 1 Strength for this combat.' },
  { id: 'backdraft', name: 'Backdraft', cost: 1, type: 'attack', rarity: 'uncommon', damage: 5, energyGain: 1, text: 'Deal 5 damage. Gain 1 Energy.' },
  { id: 'char-step', name: 'Char Step', cost: 0, type: 'skill', rarity: 'uncommon', block: 2, draw: 1, text: 'Gain 2 Block. Draw 1 card.' },
  { id: 'searing-oath', name: 'Searing Oath', cost: 2, type: 'skill', rarity: 'uncommon', block: 14, text: 'Gain 14 Block.' },
  { id: 'phoenix-edge', name: 'Phoenix Edge', cost: 3, type: 'attack', rarity: 'rare', damage: 22, text: 'Deal 22 damage.' },
  { id: 'inferno-heart', name: 'Inferno Heart', cost: 2, type: 'power', rarity: 'rare', strength: 2, text: 'Gain 2 Strength for this combat.' },
  { id: 'ashen-rebirth', name: 'Ashen Rebirth', cost: 2, type: 'skill', rarity: 'rare', heal: 8, exhaust: true, text: 'Heal 8 HP. Exhaust.' },
  { id: 'crown-of-coals', name: 'Crown of Coals', cost: 1, type: 'power', rarity: 'rare', drawPerTurn: 1, text: 'Draw 1 extra card each turn.' },
  { id: 'magma-fall', name: 'Magma Fall', cost: 3, type: 'attack', rarity: 'rare', damage: 12, allEnemies: true, vulnerable: 1, text: 'Deal 12 to ALL. Apply 1 Vulnerable.' },
  { id: 'last-ember', name: 'Last Ember', cost: 0, type: 'attack', rarity: 'rare', damage: 9, exhaust: true, text: 'Deal 9 damage. Exhaust.' },
];

export function cardById(id) {
  return CARD_DEFINITIONS.find((card) => card.id === id) || CARD_DEFINITIONS[0];
}

export function upgradeCardDefinition(card) {
  const up = { ...card, upgraded: true, name: `${card.name}+` };
  if (up.damage) up.damage += up.cost >= 2 ? 5 : 3;
  if (up.block) up.block += 3;
  if (up.heal) up.heal += 4;
  if (up.vulnerable) up.vulnerable += 1;
  if (up.weak) up.weak += 1;
  up.text = card.text.replace(/\d+/g, (n) => {
    const value = Number(n);
    if (card.damage && value === card.damage) return String(up.damage);
    if (card.block && value === card.block) return String(up.block);
    if (card.heal && value === card.heal) return String(up.heal);
    return n;
  }) + ' (Upgraded)';
  return up;
}

export function makeCardInstance(definition, upgraded) {
  const base = upgraded ? upgradeCardDefinition(definition) : { ...definition };
  return base;
}

export function starterDeck() {
  const ids = ['ember-slash', 'ember-slash', 'ember-slash', 'ember-slash', 'ash-guard', 'ash-guard', 'ash-guard', 'ash-guard', 'cinder-jab', 'expose-ash'];
  return ids.map((id) => makeCardInstance(cardById(id), false));
}

export function rollRewardCards(rng, count) {
  const picks = [];
  const pool = CARD_DEFINITIONS.slice();
  while (picks.length < count && pool.length > 0) {
    const roll = rng.nextFloat();
    const rarity = roll < 0.55 ? RARITY_COMMON : roll < 0.88 ? RARITY_UNCOMMON : RARITY_RARE;
    const candidates = pool.filter((card) => card.rarity === rarity);
    const chosen = candidates.length > 0 ? rng.pick(candidates) : rng.pick(pool);
    pool.splice(pool.indexOf(chosen), 1);
    picks.push(makeCardInstance(chosen, false));
  }
  return picks;
}
