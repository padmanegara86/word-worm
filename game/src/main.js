// Word Worm — the game itself: state, the tick loop, scoring and screens.
// A tick moves the worm one cell. Eating the gold letter in order spells the
// word at the top; a cream decoy costs a heart and shrinks the worm; a wall
// or the worm's own body costs a heart and puts the worm back in the middle.
// Three hearts, then game over. Words get longer and the worm gets faster.

import { COLS, ROWS, VIEW_W, VIEW_H, drawGame } from './render.js';
import { createWorm, turnWorm, stepWorm, shrinkWorm, wormHead, wormCellSet } from './worm.js';
import { createLetterField, spawnNeededTile, topUpDecoys, eatTileAt, ageTiles, DECOY_COUNT } from './letters.js';
import { pickWord, wordLengthForLevel, makeSeededRandom } from './words.js';
import { attachInput } from './input.js';
import { eatSound, wrongSound, wordSound, overSound, toggleMute } from './audio.js';

const BEST_KEY = 'word-worm-best';
const START_TICK_MS = 170;
const MIN_TICK_MS = 90;
const TICK_STEP_MS = 12;
const LETTER_POINTS = 10;
const WORD_BONUS_PER_LETTER = 20;

/** The best score saved on this machine, or 0 when there is none. */
export function loadBest() {
  try {
    if (typeof localStorage === 'undefined') return 0;
    return Number(localStorage.getItem(BEST_KEY) || 0) || 0;
  } catch {
    return 0;
  }
}

function saveBest(best) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(BEST_KEY, String(best));
  } catch {
    // A browser that refuses storage just forgets the best score.
  }
}

/** Combo multiplier: x1 with no streak, up to x3 after four clean words. */
export function comboMultiplier(game) {
  return 1 + Math.min(game.combo, 4) * 0.5;
}

/** A brand-new game: title screen, level 1, a fresh worm and word. */
export function createGame(seed) {
  const game = {
    screen: 'title',
    seed: seed || 1,
    random: makeSeededRandom(seed || 1),
    level: 1,
    score: 0,
    best: loadBest(),
    hearts: 3,
    combo: 0,
    multiplier: 1,
    wordsDone: 0,
    word: '',
    wordIndex: 0,
    recentWords: [],
    worm: null,
    field: null,
    tickMs: START_TICK_MS,
    accumulator: 0,
    floaters: [],
    shake: 0,
    flash: 0,
    cleanWord: true,
    lastEat: null,
  };
  resetGame(game);
  return game;
}

/** Back to level 1 with a fresh worm, word and tiles. Score and hearts reset. */
export function resetGame(game) {
  game.level = 1;
  game.score = 0;
  game.hearts = 3;
  game.combo = 0;
  game.multiplier = 1;
  game.wordsDone = 0;
  game.wordIndex = 0;
  game.recentWords = [];
  game.tickMs = START_TICK_MS;
  game.accumulator = 0;
  game.floaters = [];
  game.shake = 0;
  game.flash = 0;
  game.cleanWord = true;
  game.worm = createWorm(COLS, ROWS);
  game.field = createLetterField();
  dealWord(game);
}

/** Deal the next word for the current level and scatter its tiles. */
export function dealWord(game) {
  const length = wordLengthForLevel(game.level);
  game.word = pickWord(length, game.random, game.recentWords);
  game.recentWords.push(game.word);
  if (game.recentWords.length > 6) game.recentWords.shift();
  game.wordIndex = 0;
  game.cleanWord = true;
  game.field.tiles = [];
  const taken = wormCellSet(game.worm);
  spawnNeededTile(game.field, game.word, 0, COLS, ROWS, taken, game.random);
  topUpDecoys(game.field, DECOY_COUNT, game.word[0], COLS, ROWS, taken, game.random);
}

function addFloater(game, x, y, text, colour) {
  game.floaters.push({ x, y, text, colour, life: 40 });
}

/** Start a fresh game and play. */
export function startGame(game) {
  resetGame(game);
  game.screen = 'play';
}

/** Pause, or resume from pause. */
export function togglePause(game) {
  if (game.screen === 'play') game.screen = 'pause';
  else if (game.screen === 'pause') game.screen = 'play';
}

/** Steer the worm one way (arrow keys, WASD, d-pad). */
export function steerGame(game, dx, dy) {
  turnWorm(game.worm, dx, dy);
}

/** Steer toward a grid cell the player clicked (the larger axis wins). */
export function steerTowardCell(game, x, y) {
  const head = wormHead(game.worm);
  const dx = x - head.x;
  const dy = y - head.y;
  if (dx === 0 && dy === 0) return;
  if (Math.abs(dx) >= Math.abs(dy)) turnWorm(game.worm, Math.sign(dx), 0);
  else turnWorm(game.worm, 0, Math.sign(dy));
}

function finishWord(game) {
  const bonus = Math.round(WORD_BONUS_PER_LETTER * game.word.length * comboMultiplier(game));
  game.score += bonus;
  game.combo += 1;
  game.multiplier = comboMultiplier(game);
  game.wordsDone += 1;
  const head = wormHead(game.worm);
  const centre = { x: 24 + head.x * 60 + 30, y: 130 + head.y * 60 + 30 };
  addFloater(game, centre.x, centre.y - 30, `WORD BONUS +${bonus}`, '#ffd23f');
  wordSound();
  game.level = game.wordsDone + 1;
  game.tickMs = Math.max(MIN_TICK_MS, START_TICK_MS - (game.level - 1) * TICK_STEP_MS);
  dealWord(game);
}

function loseHeart(game, cause) {
  game.hearts -= 1;
  game.combo = 0;
  game.multiplier = 1;
  game.cleanWord = false;
  game.shake = 14;
  game.flash = 14;
  if (game.hearts <= 0) {
    game.screen = 'over';
    if (game.score > game.best) {
      game.best = game.score;
      saveBest(game.best);
    }
    overSound();
    return;
  }
  if (cause === 'crash') {
    // A crash puts the worm back in the middle, word progress kept.
    game.worm = createWorm(COLS, ROWS);
  }
}

/** One worm step: move, eat, score, or lose a heart. */
export function doTick(game) {
  ageTiles(game.field);
  const worm = game.worm;
  const dir = worm.queuedDir || worm.dir;
  const head = wormHead(worm);
  const nextX = head.x + dir.x;
  const nextY = head.y + dir.y;
  const tile = nextX >= 0 && nextX < COLS && nextY >= 0 && nextY < ROWS
    ? tileAtCell(game, nextX, nextY)
    : null;
  const growing = tile !== null && tile.kind === 'need';
  const result = stepWorm(worm, COLS, ROWS, growing);
  if (result === 'wall' || result === 'self') {
    wrongSound();
    loseHeart(game, 'crash');
    return;
  }
  if (!tile) return;
  eatTileAt(game.field, nextX, nextY);
  const centre = { x: 24 + nextX * 60 + 30, y: 130 + nextY * 60 + 30 };
  if (tile.kind === 'need') {
    const points = Math.round(LETTER_POINTS * comboMultiplier(game));
    game.score += points;
    game.wordIndex += 1;
    game.lastEat = { x: nextX, y: nextY, points };
    addFloater(game, centre.x, centre.y - 20, `+${points}`, '#ffd23f');
    eatSound();
    if (game.wordIndex >= game.word.length) {
      finishWord(game);
    } else {
      const taken = wormCellSet(game.worm);
      for (const other of game.field.tiles) taken.add(`${other.x},${other.y}`);
      spawnNeededTile(game.field, game.word, game.wordIndex, COLS, ROWS, taken, game.random);
      topUpDecoys(game.field, DECOY_COUNT, game.word[game.wordIndex], COLS, ROWS, taken, game.random);
    }
  } else {
    shrinkWorm(worm, 2);
    addFloater(game, centre.x, centre.y - 20, '-1 ♥', '#ff7a6b');
    wrongSound();
    loseHeart(game, 'decoy');
    if (game.screen === 'play') {
      const taken = wormCellSet(game.worm);
      for (const other of game.field.tiles) taken.add(`${other.x},${other.y}`);
      topUpDecoys(game.field, DECOY_COUNT, game.word[game.wordIndex], COLS, ROWS, taken, game.random);
    }
  }
}

function tileAtCell(game, x, y) {
  for (const tile of game.field.tiles) {
    if (tile.x === x && tile.y === y) return tile;
  }
  return null;
}

/**
 * Advance the game by `dtMs` of real time: run whole worm steps, then let
 * the floating scores rise and the hurt flash fade. Only the play screen
 * moves; every other screen is frozen.
 */
export function advanceGame(game, dtMs) {
  if (game.screen !== 'play') return;
  game.accumulator += dtMs;
  let guard = 0;
  while (game.accumulator >= game.tickMs && guard < 8) {
    game.accumulator -= game.tickMs;
    guard += 1;
    doTick(game);
    if (game.screen !== 'play') break;
  }
  if (game.accumulator > game.tickMs * 4) game.accumulator = 0;
  for (const floater of game.floaters) {
    floater.y -= dtMs * 0.03;
    floater.life -= 1;
  }
  game.floaters = game.floaters.filter((floater) => floater.life > 0);
  if (game.flash > 0) game.flash -= 1;
  if (game.shake > 0) game.shake -= 1;
}

/** The browser entry point: fit the canvas, wire input, run the loop. */
export function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const status = document.getElementById('status');
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;

  function fitCanvas() {
    const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
    canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
    canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
  }
  window.addEventListener('resize', fitCanvas);
  fitCanvas();

  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed') || 1) || 1;
  const game = createGame(seed);

  window.addEventListener('error', (event) => {
    status.textContent = `ERROR: ${event.message}`;
  });

  attachInput(canvas, game, {
    steer: (dx, dy) => steerGame(game, dx, dy),
    steerTowardCell: (x, y) => steerTowardCell(game, x, y),
    startGame: () => startGame(game),
    togglePause: () => togglePause(game),
    restartGame: () => startGame(game),
    toggleMute: () => toggleMute(),
  });

  const shot = params.get('shot');
  if (shot) {
    // A staged screenshot state: set it up once, draw once, stay still.
    import('./shots.js').then(({ stageShot }) => {
      stageShot(shot, game);
      drawGame(ctx, game);
      status.textContent = `SHOT ${shot}: screen=${game.screen} score=${game.score} word=${game.word} idx=${game.wordIndex}`;
    }).catch((error) => {
      status.textContent = `SHOT ERROR: ${error.message}`;
    });
    return;
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(100, now - last);
    last = now;
    advanceGame(game, dt);
    drawGame(ctx, game);
    window.requestAnimationFrame(frame);
  }
  window.requestAnimationFrame(frame);
}

if (typeof document !== 'undefined') boot();
