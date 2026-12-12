// Boot for EMBERDECK: reads ?seed= and ?shot=, builds the game state, wires
// input to the state machine in run.js and paints with render.js.
// ?shot=title|map|combat|reward stages a deterministic scene, paints it
// twice and sets window.__shotReady for the screenshot driver.
import { createRandom } from './random.js';
import { createGame, endTurn, playCard, takeRewardCard, buyShopCard, buyRemoveCard, leavePlace, restHeal, restUpgrade, chooseEvent, leaveEvent, SCREEN_COMBAT, SCREEN_END, SCREEN_MAP, SCREEN_TITLE } from './run.js';
import { createRenderer, hitTest } from './render.js';
import { createInput } from './input.js';
import { stageShotScene } from './shots.js';
import { playTone } from './audio.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 20261212;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);

function announce(game) {
  status.textContent = `EMBERDECK. Screen ${game.screen}. ${game.message || ''}`;
}

function runShot(name) {
  const rng = createRandom(seed);
  const game = stageShotScene(name, seed, rng);
  let painted = 0;
  function paint() {
    renderer.draw(game);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const rng = createRandom(seed ^ Math.floor(Math.random() * 100000));
  let game = createGame(seed, rng);
  // Keep one mutable holder so a new run can swap the whole state.
  const holder = { game };
  function redraw() {
    renderer.draw(holder.game);
    announce(holder.game);
  }
  function handleClick(x, y) {
    const g = holder.game;
    const hit = hitTest(x, y);
    if (!hit) return;
    playTone('click');
    if (hit.action === 'start') {
      if (g.screen === SCREEN_TITLE || g.screen === SCREEN_END) {
        const fresh = createGame(seed, createRandom((seed ^ Date.now()) >>> 0));
        fresh.newRun();
        holder.game = fresh;
      }
    } else if (hit.action === 'node') g.enterNode(hit.data);
    else if (hit.action === 'card') {
      const combat = g.combat;
      if (combat.selected === hit.data) {
        if (playCard(g, hit.data, 0)) playTone('play');
      } else combat.selected = hit.data;
    } else if (hit.action === 'target') {
      const combat = g.combat;
      if (combat && combat.selected >= 0) {
        if (playCard(g, combat.selected, hit.data)) playTone('hit');
      }
    } else if (hit.action === 'endturn') { endTurn(g); playTone('turn'); }
    else if (hit.action === 'reward') takeRewardCard(g, hit.data);
    else if (hit.action === 'rest-heal') restHeal(g);
    else if (hit.action === 'rest-upgrade') restUpgrade(g);
    else if (hit.action === 'buy') buyShopCard(g, hit.data);
    else if (hit.action === 'remove') buyRemoveCard(g);
    else if (hit.action === 'leave') leavePlace(g);
    else if (hit.action === 'event') chooseEvent(g, hit.data);
    else if (hit.action === 'event-leave') leaveEvent(g);
    redraw();
  }
  function handleKey(key) {
    const g = holder.game;
    if (g.screen === SCREEN_COMBAT) {
      if (key >= '1' && key <= '9') {
        const index = Number(key) - 1;
        if (g.combat.hand[index]) { g.combat.selected = index; redraw(); }
      } else if (key === 'e' || key === 'E' || key === 'Enter') {
        if (g.combat.selected >= 0) {
          if (playCard(g, g.combat.selected, 0)) playTone('play');
        } else { endTurn(g); playTone('turn'); }
        redraw();
      }
    } else if ((key === 'Enter' || key === ' ') && (g.screen === SCREEN_TITLE || g.screen === SCREEN_END)) {
      const fresh = createGame(seed, createRandom((seed ^ Date.now()) >>> 0));
      fresh.newRun();
      holder.game = fresh;
      redraw();
    } else if (key === 'Enter' && g.screen === SCREEN_MAP) {
      redraw();
    }
  }
  createInput(canvas, { onClick: handleClick, onMove: () => {}, onKey: handleKey });
  redraw();
}

if (shot) runShot(shot);
else runGame();
