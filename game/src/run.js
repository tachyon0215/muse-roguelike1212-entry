// Run and combat logic for EMBERDECK: the whole state machine a run passes
// through (title -> map -> battle / rest / shop / event -> reward -> boss ->
// victory or defeat), with no drawing in it. render.js paints this state and
// main.js feeds it clicks and keys.
import { makeCardInstance, cardById, rollRewardCards, starterDeck } from './cards.js';
import { chooseIntent, encounterFor } from './enemies.js';
import { generateMap, reachableNodeIds } from './mapgen.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_MAP = 'map';
export const SCREEN_COMBAT = 'combat';
export const SCREEN_REWARD = 'reward';
export const SCREEN_REST = 'rest';
export const SCREEN_SHOP = 'shop';
export const SCREEN_EVENT = 'event';
export const SCREEN_END = 'end';

export const RELIC_DEFINITIONS = [
  { id: 'ember-charm', name: 'Ember Charm', text: 'Start each combat with 6 Block.' },
  { id: 'ashen-dice', name: 'Ashen Dice', text: 'Draw 1 extra card on your first turn.' },
  { id: 'golden-coal', name: 'Golden Coal', text: 'Earn 25% more gold.' },
  { id: 'phoenix-feather', name: 'Phoenix Feather', text: 'Rest sites heal 12 extra HP.' },
  { id: 'merchant-seal', name: 'Merchant Seal', text: 'Shop prices are 20% lower.' },
];

export const EVENT_DEFINITIONS = [
  {
    id: 'wandering-shrine', title: 'The Wandering Shrine',
    body: 'A shrine of warm stone hums in the ash. Something old is listening.',
    choices: [
      { label: 'Pray (heal 14 HP)', apply: (run) => { run.hp = Math.min(run.maxHp, run.hp + 14); return 'Warmth returns. +14 HP.'; } },
      { label: 'Offer 30 gold (gain a relic)', apply: (run, rng) => { if (run.gold < 30) return 'You have too little gold.'; run.gold -= 30; return grantRelic(run, rng); } },
    ],
  },
  {
    id: 'ash-fountain', title: 'Fountain of Ash',
    body: 'Grey water bubbles up through cracked marble, smelling of rain.',
    choices: [
      { label: 'Drink (gain 40 gold, lose 6 HP)', apply: (run) => { run.hp -= 6; run.gold += 40; return 'Bitter, but the coins at the bottom were real. +40 gold, -6 HP.'; } },
      { label: 'Wash a card (upgrade a random card)', apply: (run, rng) => upgradeRandomCard(run, rng) },
    ],
  },
];

export function grantRelic(run, rng) {
  const owned = new Set(run.relics.map((r) => r.id));
  const fresh = RELIC_DEFINITIONS.filter((r) => !owned.has(r.id));
  if (fresh.length === 0) { run.gold += 25; return 'No new relic remains; you find 25 gold instead.'; }
  const relic = rng.pick(fresh);
  run.relics.push(relic);
  return `Gained relic: ${relic.name}.`;
}

export function upgradeRandomCard(run, rng) {
  const candidates = run.deck.filter((c) => !c.upgraded);
  if (candidates.length === 0) return 'Every card is already upgraded.';
  const target = rng.pick(candidates);
  const upgraded = makeCardInstance(cardById(target.id), true);
  run.deck[run.deck.indexOf(target)] = upgraded;
  return `Upgraded ${upgraded.name}.`;
}

export function createRun(seed, rng) {
  return {
    seed, maxHp: 75, hp: 75, gold: 60,
    deck: starterDeck(), relics: [RELIC_DEFINITIONS[0]],
    map: generateMap(rng), currentNodeId: null,
    kills: 0, turns: 0, floorsCleared: 0, victory: false,
  };
}

export function createGame(seed, rng) {
  const game = {
    rng, screen: SCREEN_TITLE, run: null, combat: null,
    reward: null, shop: null, event: null, eventResult: '',
    message: '', selectedCard: -1, targetMode: false,
  };
  game.newRun = () => {
    game.run = createRun(seed, rng);
    game.screen = SCREEN_MAP;
    game.message = 'Choose the Entrance to begin the climb.';
  };
  game.enterNode = (nodeId) => enterNode(game, nodeId);
  return game;
}

function enterNode(game, nodeId) {
  const run = game.run;
  const node = run.map.find((n) => n.id === nodeId);
  if (!node || !reachableNodeIds(run.map, run.currentNodeId).includes(nodeId)) return;
  run.currentNodeId = nodeId;
  game.message = '';
  if (node.type === 'start') { node.cleared = true; game.screen = SCREEN_MAP; game.message = 'The climb begins. Pick a room.'; return; }
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') { startCombat(game, node); return; }
  if (node.type === 'rest') { game.screen = SCREEN_REST; return; }
  if (node.type === 'shop') { game.shop = makeShop(game); game.screen = SCREEN_SHOP; return; }
  if (node.type === 'event') { game.event = game.rng.pick(EVENT_DEFINITIONS); game.eventResult = ''; game.screen = SCREEN_EVENT; }
}

function finishNode(game) {
  const run = game.run;
  const node = run.map.find((n) => n.id === run.currentNodeId);
  if (node) { node.cleared = true; run.floorsCleared += 1; }
}

export function startCombat(game, node) {
  const run = game.run;
  const rng = game.rng;
  const combat = {
    nodeType: node.type, enemies: encounterFor(node.type, rng),
    drawPile: rng.shuffle(run.deck.slice()), hand: [], discardPile: [], exhaustPile: [],
    energy: 3, maxEnergy: 3, block: 0, strength: 0, drawPerTurnBonus: 0,
    turn: 1, selected: -1, over: false,
  };
  combat.enemies.forEach((enemy) => chooseIntent(enemy, rng));
  if (run.relics.some((r) => r.id === 'ember-charm')) combat.block = 6;
  game.combat = combat;
  drawCards(game, 5 + (run.relics.some((r) => r.id === 'ashen-dice') ? 1 : 0));
  game.screen = SCREEN_COMBAT;
  game.message = node.type === 'boss' ? 'The Lord of the Hollow Spire rises!' : 'Enemies appear. Play cards, then End Turn (E).';
}

export function drawCards(game, count) {
  const combat = game.combat;
  for (let i = 0; i < count; i += 1) {
    if (combat.drawPile.length === 0) {
      combat.drawPile = game.rng.shuffle(combat.discardPile);
      combat.discardPile = [];
    }
    if (combat.drawPile.length === 0) return;
    combat.hand.push(combat.drawPile.pop());
  }
}

function damageEnemy(game, enemy, rawAmount) {
  const combat = game.combat;
  let amount = rawAmount + combat.strength;
  if (enemy.vulnerable > 0) amount = Math.floor(amount * 1.5);
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  enemy.hp -= amount - blocked;
}

function damagePlayer(game, rawAmount, attacker) {
  const run = game.run;
  let amount = rawAmount + (attacker ? attacker.strength : 0);
  if (attacker && attacker.weak > 0) amount = Math.floor(amount * 0.75);
  const blocked = Math.min(game.combat.block, amount);
  game.combat.block -= blocked;
  run.hp -= amount - blocked;
}

export function playCard(game, handIndex, targetIndex) {
  const combat = game.combat;
  const run = game.run;
  if (!combat || combat.over) return false;
  const card = combat.hand[handIndex];
  if (!card || card.cost > combat.energy) return false;
  const targets = combat.enemies.filter((e) => e.hp > 0);
  if (targets.length === 0) return false;
  const target = card.allEnemies ? null : (targets[targetIndex] || targets[0]);
  combat.energy -= card.cost;
  combat.hand.splice(handIndex, 1);
  if (card.damage) {
    const hits = card.hits || 1;
    for (let h = 0; h < hits; h += 1) {
      if (card.allEnemies) targets.forEach((e) => { if (e.hp > 0) damageEnemy(game, e, card.damage); });
      else if (target.hp > 0) damageEnemy(game, target, card.damage);
    }
  }
  if (card.block) combat.block += card.block;
  if (card.vulnerable) (card.allEnemies ? targets : [target]).forEach((e) => { e.vulnerable += card.vulnerable; });
  if (card.weak) (card.allEnemies ? targets : [target]).forEach((e) => { e.weak += card.weak; });
  if (card.strength) combat.strength += card.strength;
  if (card.drawPerTurn) combat.drawPerTurnBonus += card.drawPerTurn;
  if (card.heal) run.hp = Math.min(run.maxHp, run.hp + card.heal);
  if (card.energyGain) combat.energy += card.energyGain;
  if (card.draw) drawCards(game, card.draw);
  if (card.type === 'power' || card.exhaust) combat.exhaustPile.push(card);
  else combat.discardPile.push(card);
  combat.selected = -1;
  checkCombatEnd(game);
  return true;
}

function checkCombatEnd(game) {
  const combat = game.combat;
  const run = game.run;
  if (combat.enemies.every((e) => e.hp <= 0)) {
    combat.over = true;
    run.kills += combat.enemies.length;
    const baseGold = combat.nodeType === 'boss' ? 100 : combat.nodeType === 'elite' ? 55 : 28;
    const gold = Math.round(baseGold * (run.relics.some((r) => r.id === 'golden-coal') ? 1.25 : 1)) + game.rng.nextInt(10);
    run.gold += gold;
    finishNode(game);
    if (combat.nodeType === 'boss') {
      run.victory = true;
      game.screen = SCREEN_END;
    } else {
      game.reward = { cards: rollRewardCards(game.rng, 3), gold };
      if (combat.nodeType === 'elite') game.message = grantRelic(run, game.rng);
      game.screen = SCREEN_REWARD;
    }
    return;
  }
  if (run.hp <= 0) { run.hp = 0; run.victory = false; game.screen = SCREEN_END; }
}

export function endTurn(game) {
  const combat = game.combat;
  const run = game.run;
  if (!combat || combat.over) return;
  combat.discardPile.push(...combat.hand);
  combat.hand = [];
  run.turns += 1;
  combat.enemies.forEach((enemy) => {
    if (enemy.hp <= 0 || run.hp <= 0) return;
    const move = enemy.intent;
    enemy.block = 0;
    if (move) {
      if (move.damage) { const hits = move.hits || 1; for (let h = 0; h < hits; h += 1) damagePlayer(game, move.damage, enemy); }
      if (move.block) enemy.block += move.block;
      if (move.strength) enemy.strength += move.strength;
      if (move.vulnerable) run.vulnerableTurns = (run.vulnerableTurns || 0) + move.vulnerable;
      if (move.weak) combat.playerWeak = (combat.playerWeak || 0) + move.weak;
    }
    chooseIntent(enemy, game.rng);
    if (enemy.vulnerable > 0) enemy.vulnerable -= 1;
    if (enemy.weak > 0) enemy.weak -= 1;
  });
  if (run.hp <= 0) { run.hp = 0; run.victory = false; game.screen = SCREEN_END; return; }
  combat.turn += 1;
  combat.block = 0;
  combat.energy = combat.maxEnergy;
  drawCards(game, 5 + combat.drawPerTurnBonus);
  game.message = `Turn ${combat.turn}. Enemies acted as their intents promised.`;
}

export function takeRewardCard(game, index) {
  if (!game.reward) return;
  if (index >= 0 && game.reward.cards[index]) game.run.deck.push(game.reward.cards[index]);
  game.reward = null;
  game.screen = SCREEN_MAP;
  game.message = 'Back to the map. Choose the next room.';
}

function makeShop(game) {
  const run = game.run;
  const discount = run.relics.some((r) => r.id === 'merchant-seal') ? 0.8 : 1;
  const cards = rollRewardCards(game.rng, 3).map((card) => ({
    card, price: Math.round((card.rarity === 'rare' ? 150 : card.rarity === 'uncommon' ? 95 : 55) * discount), sold: false,
  }));
  return { cards, removePrice: Math.round(75 * discount), removed: false };
}

export function buyShopCard(game, index) {
  const item = game.shop.cards[index];
  if (!item || item.sold || game.run.gold < item.price) return;
  game.run.gold -= item.price;
  item.sold = true;
  game.run.deck.push(item.card);
}
export function buyRemoveCard(game) {
  if (game.shop.removed || game.run.gold < game.shop.removePrice || game.run.deck.length <= 5) return;
  game.run.gold -= game.shop.removePrice;
  game.shop.removed = true;
  game.run.deck.splice(game.rng.nextInt(game.run.deck.length), 1);
}
export function leavePlace(game) {
  finishNode(game);
  game.screen = SCREEN_MAP;
  game.message = 'Back to the map. Choose the next room.';
}
export function restHeal(game) {
  const bonus = game.run.relics.some((r) => r.id === 'phoenix-feather') ? 12 : 0;
  game.run.hp = Math.min(game.run.maxHp, game.run.hp + Math.floor(game.run.maxHp * 0.3) + bonus);
  leavePlace(game);
}
export function restUpgrade(game) {
  const result = upgradeRandomCard(game.run, game.rng);
  leavePlace(game);
  game.message = `Rested at the forge. ${result}`;
}
export function chooseEvent(game, index) {
  if (!game.event || game.eventResult) return;
  game.eventResult = game.event.choices[index].apply(game.run, game.rng);
  if (game.run.hp <= 0) { game.run.hp = 0; game.run.victory = false; game.screen = SCREEN_END; }
}
export function leaveEvent(game) {
  if (!game.eventResult) return;
  game.event = null;
  leavePlace(game);
}
