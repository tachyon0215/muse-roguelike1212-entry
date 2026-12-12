// Enemy definitions: each foe telegraphs its next move as an intent
// (attack for N, defend, buff or debuff) and then does exactly that.
export const INTENT_ATTACK = 'attack';
export const INTENT_DEFEND = 'defend';
export const INTENT_BUFF = 'buff';
export const INTENT_DEBUFF = 'debuff';

export const ENEMY_DEFINITIONS = {
  ashImp: {
    id: 'ashImp', name: 'Ash Imp', maxHp: 28, glyph: 'imp', color: '#e07840',
    moves: [
      { intent: INTENT_ATTACK, damage: 6, label: 'Attack 6' },
      { intent: INTENT_ATTACK, damage: 4, hits: 2, label: 'Attack 4x2' },
      { intent: INTENT_DEBUFF, weak: 1, label: 'Weaken' },
    ],
  },
  cinderHound: {
    id: 'cinderHound', name: 'Cinder Hound', maxHp: 36, glyph: 'hound', color: '#d84f35',
    moves: [
      { intent: INTENT_ATTACK, damage: 9, label: 'Attack 9' },
      { intent: INTENT_ATTACK, damage: 13, label: 'Attack 13' },
      { intent: INTENT_DEFEND, block: 8, label: 'Defend 8' },
    ],
  },
  hollowKnight: {
    id: 'hollowKnight', name: 'Hollow Knight', maxHp: 48, glyph: 'knight', color: '#9aa3b5',
    moves: [
      { intent: INTENT_ATTACK, damage: 11, label: 'Attack 11' },
      { intent: INTENT_DEFEND, block: 12, label: 'Defend 12' },
      { intent: INTENT_ATTACK, damage: 7, vulnerable: 1, label: 'Attack 7 + Vuln' },
    ],
  },
  sootWitch: {
    id: 'sootWitch', name: 'Soot Witch', maxHp: 34, glyph: 'witch', color: '#8f6fd8',
    moves: [
      { intent: INTENT_DEBUFF, vulnerable: 1, label: 'Hex: Vulnerable' },
      { intent: INTENT_ATTACK, damage: 8, label: 'Attack 8' },
      { intent: INTENT_BUFF, strength: 2, label: 'Buff +2 Str' },
      { intent: INTENT_ATTACK, damage: 10, label: 'Attack 10' },
    ],
  },
  emberGolem: {
    id: 'emberGolem', name: 'Ember Golem (Elite)', maxHp: 78, glyph: 'golem', color: '#f0922e',
    moves: [
      { intent: INTENT_ATTACK, damage: 14, label: 'Attack 14' },
      { intent: INTENT_DEFEND, block: 15, label: 'Defend 15' },
      { intent: INTENT_ATTACK, damage: 8, hits: 2, label: 'Attack 8x2' },
      { intent: INTENT_BUFF, strength: 1, label: 'Buff +1 Str' },
    ],
  },
  spireLord: {
    id: 'spireLord', name: 'Lord of the Hollow Spire (Boss)', maxHp: 120, glyph: 'lord', color: '#ffb03a',
    moves: [
      { intent: INTENT_ATTACK, damage: 16, label: 'Attack 16' },
      { intent: INTENT_DEBUFF, weak: 1, vulnerable: 1, label: 'Weaken + Vuln' },
      { intent: INTENT_ATTACK, damage: 10, hits: 2, label: 'Attack 10x2' },
      { intent: INTENT_DEFEND, block: 18, label: 'Defend 18' },
      { intent: INTENT_BUFF, strength: 2, label: 'Buff +2 Str' },
      { intent: INTENT_ATTACK, damage: 21, label: 'Attack 21' },
    ],
  },
};

export function makeEnemy(definitionId, rng) {
  const def = ENEMY_DEFINITIONS[definitionId];
  return {
    defId: definitionId, name: def.name, maxHp: def.maxHp, hp: def.maxHp,
    block: 0, strength: 0, vulnerable: 0, weak: 0, glyph: def.glyph, color: def.color,
    moveIndex: rng.nextInt(def.moves.length), intent: null,
  };
}

export function chooseIntent(enemy, rng) {
  const def = ENEMY_DEFINITIONS[enemy.defId];
  // Advance at least one step so the telegraphed move keeps changing, and
  // never repeat a pure-defend move twice in a row: the player should always
  // be planning against pressure, not waiting out a wall.
  let next = (enemy.moveIndex + 1 + rng.nextInt(2)) % def.moves.length;
  if (def.moves[next].intent === INTENT_DEFEND && enemy.intent && enemy.intent.intent === INTENT_DEFEND) {
    next = (next + 1) % def.moves.length;
  }
  enemy.moveIndex = next;
  enemy.intent = def.moves[enemy.moveIndex];
  return enemy.intent;
}

export function encounterFor(kind, rng) {
  if (kind === 'boss') return [makeEnemy('spireLord', rng)];
  if (kind === 'elite') return [makeEnemy('emberGolem', rng)];
  const tables = [
    ['ashImp', 'ashImp'],
    ['cinderHound'],
    ['hollowKnight'],
    ['sootWitch', 'ashImp'],
    ['cinderHound', 'ashImp'],
    ['sootWitch'],
  ];
  return rng.pick(tables).map((id) => makeEnemy(id, rng));
}
