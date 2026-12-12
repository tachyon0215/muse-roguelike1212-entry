// Canvas rendering for EMBERDECK: charcoal-and-ash backgrounds, ember
// orange and gold accents. Every screen draws its interactive elements and
// registers their hit boxes, so input stays in one place (hitTest).
import { NODE_GLYPHS, NODE_LABELS, reachableNodeIds } from './mapgen.js';
import { SCREEN_COMBAT, SCREEN_END, SCREEN_EVENT, SCREEN_MAP, SCREEN_REST, SCREEN_REWARD, SCREEN_SHOP, SCREEN_TITLE } from './run.js';

export const VIEW_WIDTH = 980;
export const VIEW_HEIGHT = 700;

const COLORS = {
  bg: '#17120e', panel: '#241b14', panelLight: '#322619', line: '#5a4632',
  text: '#f3e7d3', muted: '#b8a888', ember: '#ff7a29', gold: '#ffc857',
  red: '#e5484d', green: '#7bc47f', blue: '#6cb2e8', purple: '#b48ce8',
};
const RARITY_COLORS = { common: '#9c8f7a', uncommon: '#6cb2e8', rare: '#ffc857' };

export const hitboxes = [];
function box(x, y, w, h, action, data) {
  hitboxes.push({ x, y, w, h, action, data });
}
export function hitTest(x, y) {
  for (let i = hitboxes.length - 1; i >= 0; i -= 1) {
    const b = hitboxes[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
  }
  return null;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function fillPanel(ctx, x, y, w, h, fill) {
  roundRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = COLORS.line;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}
function text(ctx, value, x, y, size, color, align, bold) {
  ctx.fillStyle = color || COLORS.text;
  ctx.font = `${bold ? 'bold ' : ''}${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}
function wrapText(ctx, value, x, y, maxWidth, size, color, lineHeight) {
  ctx.font = `${size}px Georgia, serif`;
  const words = value.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      text(ctx, line, x, yy, size, color);
      line = word;
      yy += lineHeight || size + 5;
    } else line = trial;
  }
  if (line) text(ctx, line, x, yy, size, color);
  return yy;
}
function drawBackground(ctx, game) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  grad.addColorStop(0, '#1d150f');
  grad.addColorStop(1, '#0f0b08');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  // Deterministic ember specks, derived from the run seed so shots are stable.
  const seed = game.run ? game.run.seed : 7;
  for (let i = 0; i < 42; i += 1) {
    const x = ((seed * (i + 3) * 37) % 940) + 20;
    const y = ((seed * (i + 5) * 53) % 640) + 30;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,122,41,0.5)' : 'rgba(255,200,87,0.28)';
    ctx.beginPath();
    ctx.arc(x, y, 1.6 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
}
function drawTopBar(ctx, game) {
  if (!game.run) return;
  const run = game.run;
  fillPanel(ctx, 16, 12, 948, 46, COLORS.panel);
  text(ctx, `♥ HP ${run.hp}/${run.maxHp}`, 34, 35, 19, COLORS.red, 'left', true);
  text(ctx, `Gold ${run.gold}`, 250, 35, 19, COLORS.gold, 'left', true);
  text(ctx, `Deck ${run.deck.length} cards`, 400, 35, 19, COLORS.text, 'left', true);
  text(ctx, `Relics: ${run.relics.map((r) => r.name).join(', ') || 'none'}`, 580, 35, 15, COLORS.muted);
  text(ctx, `Kills ${run.kills}`, 880, 35, 16, COLORS.muted, 'right');
}

export function drawCard(ctx, card, x, y, w, h, options) {
  const opts = options || {};
  const rarityColor = RARITY_COLORS[card.rarity] || COLORS.line;
  roundRect(ctx, x, y, w, h, 9);
  ctx.fillStyle = opts.unplayable ? '#2a2119' : '#3a2a1a';
  ctx.fill();
  ctx.strokeStyle = opts.selected ? COLORS.gold : rarityColor;
  ctx.lineWidth = opts.selected ? 3.5 : 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + 20, y + 20, 13, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.ember;
  ctx.fill();
  text(ctx, String(card.cost), x + 20, y + 21, 16, '#fff', 'center', true);
  text(ctx, card.type.toUpperCase(), x + w - 8, y + 16, 10, rarityColor, 'right', true);
  wrapText(ctx, card.name, x + 10, y + 48, w - 20, 15, COLORS.text, 17);
  ctx.strokeStyle = rarityColor;
  ctx.beginPath(); ctx.moveTo(x + 10, y + 78); ctx.lineTo(x + w - 10, y + 78); ctx.stroke();
  wrapText(ctx, card.text, x + 10, y + 98, w - 18, 12.5, COLORS.muted, 16);
  text(ctx, card.rarity, x + w / 2, y + h - 12, 10, rarityColor, 'center');
}

function drawEnemyFigure(ctx, enemy, cx, cy, scale) {
  const s = scale || 1;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.fillStyle = enemy.color;
  ctx.strokeStyle = '#0d0a07';
  ctx.lineWidth = 2;
  if (enemy.glyph === 'hound') {
    ctx.beginPath(); ctx.ellipse(0, 16, 44, 20, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(38, -2, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-40, 6); ctx.lineTo(-62, -14); ctx.lineTo(-34, -2); ctx.closePath(); ctx.fill();
  } else if (enemy.glyph === 'knight' || enemy.glyph === 'lord') {
    roundRect(ctx, -24, -34, 48, 70, 10); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -48, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd9a0';
    ctx.fillRect(-14, -54, 28, 5);
    if (enemy.glyph === 'lord') { ctx.fillStyle = COLORS.gold; ctx.beginPath(); ctx.moveTo(-16, -66); ctx.lineTo(-8, -80); ctx.lineTo(0, -66); ctx.lineTo(8, -80); ctx.lineTo(16, -66); ctx.closePath(); ctx.fill(); }
  } else if (enemy.glyph === 'witch') {
    ctx.beginPath(); ctx.moveTo(0, -58); ctx.lineTo(30, 34); ctx.lineTo(-30, 34); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -58, 30, 8, 0, 0, Math.PI * 2); ctx.fill();
  } else if (enemy.glyph === 'golem') {
    roundRect(ctx, -36, -44, 72, 84, 14); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffdf9e'; ctx.beginPath(); ctx.arc(-14, -16, 6, 0, Math.PI * 2); ctx.arc(14, -16, 6, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.beginPath(); ctx.ellipse(0, 0, 30, 38, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-20, -30); ctx.lineTo(-30, -54); ctx.lineTo(-6, -40); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(20, -30); ctx.lineTo(30, -54); ctx.lineTo(6, -40); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#fff2cf';
  ctx.beginPath(); ctx.arc(-9, -6, 3.4, 0, Math.PI * 2); ctx.arc(9, -6, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function intentLabel(enemy) {
  if (!enemy.intent) return '';
  const move = enemy.intent;
  if (move.intent === 'attack') return `⚔ INTENT: Attack ${move.damage + enemy.strength}${move.hits ? ` x${move.hits}` : ''}`;
  if (move.intent === 'defend') return `🛡 INTENT: Defend ${move.block}`;
  if (move.intent === 'buff') return `▲ INTENT: Buff +${move.strength} Str`;
  return `▼ INTENT: ${move.label}`;
}

function drawCombat(ctx, game) {
  const combat = game.combat;
  const run = game.run;
  text(ctx, `COMBAT — Turn ${combat.turn}   ${combat.nodeType === 'boss' ? 'BOSS FIGHT' : combat.nodeType === 'elite' ? 'ELITE FIGHT' : 'Battle'}`, 490, 82, 20, COLORS.gold, 'center', true);
  // Player figure and stats (left).
  fillPanel(ctx, 30, 110, 190, 210, COLORS.panel);
  ctx.beginPath(); ctx.arc(125, 175, 38, 0, Math.PI * 2); ctx.fillStyle = '#c65a2e'; ctx.fill(); ctx.strokeStyle = COLORS.gold; ctx.stroke();
  text(ctx, 'YOU', 125, 176, 20, '#fff', 'center', true);
  text(ctx, `HP ${run.hp}/${run.maxHp}`, 125, 240, 18, COLORS.red, 'center', true);
  text(ctx, `Block ${combat.block}`, 125, 268, 17, COLORS.blue, 'center', true);
  if (combat.strength) text(ctx, `Strength +${combat.strength}`, 125, 294, 15, COLORS.ember, 'center');
  // Enemies (right).
  const enemies = combat.enemies;
  enemies.forEach((enemy, index) => {
    const cx = enemies.length === 1 ? 640 : 500 + index * 260;
    const w = enemies.length === 1 ? 360 : 250;
    const x = cx - w / 2;
    fillPanel(ctx, x, 104, w, 224, enemy.hp > 0 ? COLORS.panel : '#191410');
    if (enemy.hp > 0) {
      fillPanel(ctx, x + 14, 114, w - 28, 34, '#4a2413');
      text(ctx, intentLabel(enemy), cx, 131, 15, '#ffd9a0', 'center', true);
      drawEnemyFigure(ctx, enemy, cx, 218, enemy.defId === 'spireLord' || enemy.defId === 'emberGolem' ? 1.15 : 0.95);
      text(ctx, enemy.name, cx, 288, 15, COLORS.text, 'center', true);
      const status = [`HP ${Math.max(0, enemy.hp)}/${enemy.maxHp}`, enemy.block ? `Block ${enemy.block}` : '', enemy.vulnerable ? `Vuln ${enemy.vulnerable}` : '', enemy.weak ? `Weak ${enemy.weak}` : '', enemy.strength ? `Str +${enemy.strength}` : ''].filter(Boolean).join('  ');
      text(ctx, status, cx, 308, 13.5, COLORS.muted, 'center');
      box(x, 104, w, 224, 'target', index);
    } else {
      text(ctx, 'DEFEATED', cx, 210, 20, COLORS.muted, 'center', true);
    }
  });
  // Energy, piles, end turn. The energy orb pulses in size with how much
  // energy remains, so a spent turn reads at a glance.
  const orbRadius = 24 + combat.energy * 2;
  ctx.beginPath(); ctx.arc(70, 384, orbRadius, 0, Math.PI * 2); ctx.fillStyle = combat.energy > 0 ? COLORS.ember : '#5a4632'; ctx.fill(); ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, `${combat.energy}/${combat.maxEnergy}`, 70, 385, 19, '#fff', 'center', true);
  text(ctx, 'ENERGY', 70, 428, 12, COLORS.gold, 'center', true);
  text(ctx, `Draw pile: ${combat.drawPile.length}`, 170, 372, 15, COLORS.text);
  text(ctx, `Discard: ${combat.discardPile.length}   Exhaust: ${combat.exhaustPile.length}`, 170, 396, 15, COLORS.muted);
  text(ctx, `Deck total: ${run.deck.length} cards`, 170, 420, 15, COLORS.muted);
  if (game.message) wrapText(ctx, game.message, 330, 372, 430, 14, COLORS.muted, 18);
  fillPanel(ctx, 800, 356, 150, 52, '#6e3418');
  text(ctx, 'END TURN (E)', 875, 382, 16, '#fff', 'center', true);
  box(800, 356, 150, 52, 'endturn', null);
  text(ctx, 'Click a card, then click an enemy. Number keys 1-5 select a card.', 490, 448, 14, COLORS.muted, 'center');
  // Hand of cards.
  const hand = combat.hand;
  const cardW = 168; const cardH = 208; const gap = 12;
  const totalW = hand.length * cardW + (hand.length - 1) * gap;
  const startX = (VIEW_WIDTH - totalW) / 2;
  hand.forEach((card, index) => {
    const x = startX + index * (cardW + gap);
    const y = 466 - (combat.selected === index ? 14 : 0);
    drawCard(ctx, card, x, y, cardW, cardH, { selected: combat.selected === index, unplayable: card.cost > combat.energy });
    text(ctx, `[${index + 1}]`, x + cardW / 2, y + cardH + 14, 12, COLORS.muted, 'center');
    box(x, y, cardW, cardH, 'card', index);
  });
}

function drawMap(ctx, game) {
  const run = game.run;
  text(ctx, 'THE HOLLOW SPIRE — Choose your route', 490, 88, 24, COLORS.gold, 'center', true);
  text(ctx, 'Battle ⚔  •  Elite E  •  Rest ♥  •  Shop $  •  Event ?  •  BOSS ends the run', 490, 118, 15, COLORS.muted, 'center');
  const byId = new Map(run.map.map((n) => [n.id, n]));
  ctx.strokeStyle = 'rgba(255,200,87,0.4)';
  ctx.lineWidth = 2;
  run.map.forEach((node) => {
    node.next.forEach((id) => {
      const target = byId.get(id);
      ctx.beginPath(); ctx.moveTo(node.x, node.y); ctx.lineTo(target.x, target.y); ctx.stroke();
    });
  });
  const reachable = reachableNodeIds(run.map, run.currentNodeId);
  run.map.forEach((node) => {
    const isCurrent = node.id === run.currentNodeId;
    const isOpen = reachable.includes(node.id) && !node.cleared;
    ctx.beginPath(); ctx.arc(node.x, node.y, node.type === 'boss' ? 34 : 27, 0, Math.PI * 2);
    ctx.fillStyle = node.cleared ? '#3d5a3a' : isCurrent ? '#6e3418' : isOpen ? '#7a3c17' : '#2c2115';
    ctx.fill();
    ctx.strokeStyle = isOpen ? COLORS.gold : COLORS.line;
    ctx.lineWidth = isOpen ? 3 : 1.5;
    ctx.stroke();
    text(ctx, NODE_GLYPHS[node.type], node.x, node.y + 1, node.type === 'boss' ? 22 : 18, '#fff', 'center', true);
    text(ctx, NODE_LABELS[node.type], node.x, node.y + 44, 12.5, node.cleared ? COLORS.green : COLORS.muted, 'center');
    if (isOpen) box(node.x - 30, node.y - 30, 60, 60, 'node', node.id);
  });
  if (game.message) text(ctx, game.message, 490, 640, 16, COLORS.text, 'center');
  text(ctx, `Floor progress: ${run.floorsCleared} rooms cleared — the BOSS waits at the top.`, 490, 668, 14, COLORS.muted, 'center');
}

function drawTitle(ctx, game) {
  text(ctx, 'EMBERDECK', 490, 190, 74, COLORS.ember, 'center', true);
  text(ctx, '— Ashes of the Hollow Spire —', 490, 248, 26, COLORS.gold, 'center');
  wrapText(ctx, 'Climb a burning tower room by room. Build your deck from battle rewards, rest at ember shrines, bargain at the coal shop, and face the Lord of the Hollow Spire — whose every attack is announced before it lands.', 240, 310, 500, 17, COLORS.text, 24);
  fillPanel(ctx, 365, 430, 250, 58, '#6e3418');
  text(ctx, '▶  START THE CLIMB', 490, 459, 19, '#fff', 'center', true);
  box(365, 430, 250, 58, 'start', null);
  text(ctx, 'A roguelike deckbuilder: hand of cards • 3 energy a turn • enemy intents • branching room map • boss ends the run', 490, 540, 14.5, COLORS.muted, 'center');
  text(ctx, 'Mouse: click cards and rooms   •   Keys: 1-5 select a card, E ends the turn', 490, 572, 14, COLORS.muted, 'center');
}

function drawReward(ctx, game) {
  text(ctx, 'VICTORY — Choose a card for your deck', 490, 96, 26, COLORS.gold, 'center', true);
  text(ctx, `You gained ${game.reward.gold} gold.  Deck now: ${game.run.deck.length} cards`, 490, 132, 16, COLORS.text, 'center');
  if (game.message) text(ctx, game.message, 490, 160, 15, COLORS.ember, 'center');
  game.reward.cards.forEach((card, index) => {
    const x = 190 + index * 220;
    drawCard(ctx, card, x, 210, 190, 250, {});
    box(x, 210, 190, 250, 'reward', index);
  });
  fillPanel(ctx, 415, 520, 150, 48, COLORS.panelLight);
  text(ctx, 'SKIP', 490, 544, 16, COLORS.text, 'center', true);
  box(415, 520, 150, 48, 'reward', -1);
}

function drawRest(ctx, game) {
  text(ctx, 'REST — Ember Shrine', 490, 110, 28, COLORS.gold, 'center', true);
  text(ctx, `HP ${game.run.hp}/${game.run.maxHp}`, 490, 160, 19, COLORS.red, 'center', true);
  fillPanel(ctx, 180, 230, 280, 120, COLORS.panelLight);
  text(ctx, '♥  REST', 320, 268, 20, COLORS.text, 'center', true);
  text(ctx, `Heal ${Math.floor(game.run.maxHp * 0.3)} HP`, 320, 306, 15, COLORS.muted, 'center');
  box(180, 230, 280, 120, 'rest-heal', null);
  fillPanel(ctx, 520, 230, 280, 120, COLORS.panelLight);
  text(ctx, '⚒  FORGE', 660, 268, 20, COLORS.text, 'center', true);
  text(ctx, 'Upgrade a random card', 660, 306, 15, COLORS.muted, 'center');
  box(520, 230, 280, 120, 'rest-upgrade', null);
}

function drawShop(ctx, game) {
  text(ctx, 'SHOP — The Coal Merchant', 490, 96, 26, COLORS.gold, 'center', true);
  text(ctx, `Your gold: ${game.run.gold}`, 490, 130, 17, COLORS.gold, 'center', true);
  game.shop.cards.forEach((item, index) => {
    const x = 130 + index * 230;
    drawCard(ctx, item.card, x, 170, 190, 240, { unplayable: item.sold });
    text(ctx, item.sold ? 'SOLD' : `${item.price} gold — click to buy`, x + 95, 436, 15, item.sold ? COLORS.muted : COLORS.gold, 'center', true);
    if (!item.sold) box(x, 170, 190, 266, 'buy', index);
  });
  fillPanel(ctx, 180, 500, 280, 56, COLORS.panelLight);
  text(ctx, `Remove a card — ${game.shop.removePrice} gold`, 320, 528, 15, COLORS.text, 'center', true);
  if (!game.shop.removed) box(180, 500, 280, 56, 'remove', null);
  fillPanel(ctx, 520, 500, 280, 56, '#6e3418');
  text(ctx, 'LEAVE SHOP', 660, 528, 16, '#fff', 'center', true);
  box(520, 500, 280, 56, 'leave', null);
}

function drawEvent(ctx, game) {
  text(ctx, `EVENT — ${game.event.title}`, 490, 110, 26, COLORS.gold, 'center', true);
  wrapText(ctx, game.event.body, 240, 180, 500, 18, COLORS.text, 26);
  if (!game.eventResult) {
    game.event.choices.forEach((choice, index) => {
      const y = 300 + index * 90;
      fillPanel(ctx, 240, y, 500, 62, COLORS.panelLight);
      text(ctx, choice.label, 490, y + 31, 17, COLORS.text, 'center', true);
      box(240, y, 500, 62, 'event', index);
    });
  } else {
    wrapText(ctx, game.eventResult, 240, 320, 500, 18, COLORS.ember, 26);
    fillPanel(ctx, 415, 430, 150, 50, '#6e3418');
    text(ctx, 'CONTINUE', 490, 455, 16, '#fff', 'center', true);
    box(415, 430, 150, 50, 'event-leave', null);
  }
}

function drawEnd(ctx, game) {
  const run = game.run;
  if (run.victory) {
    text(ctx, '★ VICTORY ★', 490, 170, 52, COLORS.gold, 'center', true);
    text(ctx, 'The Hollow Spire falls silent. The last ember is yours.', 490, 230, 19, COLORS.text, 'center');
  } else {
    text(ctx, 'THE EMBER DIES', 490, 170, 48, COLORS.red, 'center', true);
    text(ctx, 'Your run ends in ash — but the tower will burn again.', 490, 230, 19, COLORS.text, 'center');
  }
  text(ctx, `Rooms cleared: ${run.floorsCleared}   •   Enemies defeated: ${run.kills}   •   Turns taken: ${run.turns}`, 490, 300, 18, COLORS.muted, 'center');
  text(ctx, `Final deck: ${run.deck.length} cards   •   Relics: ${run.relics.length}   •   Gold left: ${run.gold}`, 490, 336, 18, COLORS.muted, 'center');
  fillPanel(ctx, 365, 420, 250, 58, '#6e3418');
  text(ctx, '↻  NEW RUN', 490, 449, 19, '#fff', 'center', true);
  box(365, 420, 250, 58, 'start', null);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function draw(game) {
    hitboxes.length = 0;
    drawBackground(ctx, game);
    drawTopBar(ctx, game);
    if (game.screen === SCREEN_TITLE) drawTitle(ctx, game);
    else if (game.screen === SCREEN_MAP) drawMap(ctx, game);
    else if (game.screen === SCREEN_COMBAT) drawCombat(ctx, game);
    else if (game.screen === SCREEN_REWARD) drawReward(ctx, game);
    else if (game.screen === SCREEN_REST) drawRest(ctx, game);
    else if (game.screen === SCREEN_SHOP) drawShop(ctx, game);
    else if (game.screen === SCREEN_EVENT) drawEvent(ctx, game);
    else if (game.screen === SCREEN_END) drawEnd(ctx, game);
  }
  return { draw };
}
