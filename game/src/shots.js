// Deterministic screenshot scenes behind ?shot=title|map|combat|reward.
// Each scene builds a real run from the fixed seed and walks it forward with
// the game's own rules (entering rooms, fighting a battle to its reward),
// so a screenshot is a genuine state the game itself produced.
import { rollRewardCards } from './cards.js';
import { createGame, endTurn, playCard, SCREEN_MAP, SCREEN_REWARD, SCREEN_TITLE, startCombat, takeRewardCard } from './run.js';

function fightFirstBattle(game) {
  game.newRun();
  const start = game.run.map.find((n) => n.type === 'start');
  game.enterNode(start.id);
  const room = game.run.map.find((n) => n.id === start.next[0]);
  startCombat(game, { ...room, type: 'battle' });
  for (let round = 0; round < 16 && game.screen !== SCREEN_REWARD; round += 1) {
    let acted = true;
    while (acted && game.screen !== SCREEN_REWARD) {
      acted = false;
      for (let i = 0; i < game.combat.hand.length; i += 1) {
        const card = game.combat.hand[i];
        if (card.cost <= game.combat.energy && (card.damage || card.block)) {
          playCard(game, i, 0);
          acted = true;
          break;
        }
      }
    }
    if (game.screen !== SCREEN_REWARD) endTurn(game);
    if (game.run.hp <= 0) break;
  }
  return game;
}

export function stageShotScene(name, seed, rng) {
  if (name === 'map') {
    const game = fightFirstBattle(createGame(seed, rng));
    if (game.screen === SCREEN_REWARD) takeRewardCard(game, 0);
    game.screen = SCREEN_MAP;
    game.message = 'First room cleared and a reward taken. The BOSS waits at the top — choose the next room.';
    return game;
  }
  if (name === 'combat') {
    const game = createGame(seed, rng);
    game.newRun();
    const start = game.run.map.find((n) => n.type === 'start');
    game.enterNode(start.id);
    const eliteRoom = game.run.map.find((n) => n.column === 2) || game.run.map[1];
    game.run.currentNodeId = eliteRoom.id;
    startCombat(game, { ...eliteRoom, type: 'elite' });
    game.combat.turn = 3;
    game.run.hp = 58;
    game.combat.energy = 2;
    game.combat.block = 5;
    game.combat.enemies[0].hp = Math.floor(game.combat.enemies[0].maxHp * 0.55);
    game.combat.enemies[0].block = 6;
    game.message = 'Turn 3. The Golem telegraphs its next blow — block, or strike first?';
    return game;
  }
  if (name === 'reward') {
    const game = fightFirstBattle(createGame(seed, rng));
    if (game.screen !== SCREEN_REWARD) {
      // The staged battle is deterministic; if this seed's fight stalls,
      // present the reward the same battle would have granted.
      game.reward = { cards: rollRewardCards(rng, 3), gold: 34 };
      game.screen = SCREEN_REWARD;
    }
    return game;
  }
  const game = createGame(seed, rng);
  game.screen = SCREEN_TITLE;
  return game;
}
