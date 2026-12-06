// Word Worm — the staged states behind ?shot=start|play|end.
// Each scene plays the real rules forward from a fresh game with the same
// seed, steered by a small autopilot that finds a path to a letter with a
// breadth-first search. The play pilot chases the gold letter; the end
// pilot first builds a real score, then gets careless and eats decoys until
// its hearts run out — so every screenshot is a frame a real game reaches.

import { COLS, ROWS } from './render.js';
import { createGame, startGame, advanceGame, steerGame } from './main.js';
import { wormHead, wormCellSet } from './worm.js';
import { neededTile, tileAt } from './letters.js';

const MAX_TICKS = 4000;

/**
 * A breadth-first search from the worm's head to (`targetX`, `targetY`),
 * steering around the worm's own body. Returns the first step, or null
 * when no path exists.
 */
export function findPathStep(game, targetX, targetY) {
  const head = wormHead(game.worm);
  if (head.x === targetX && head.y === targetY) return null;
  const blocked = wormCellSet(game.worm);
  // The tail tip moves away this step, so the search may pass through it.
  const tail = game.worm.segments[game.worm.segments.length - 1];
  blocked.delete(`${tail.x},${tail.y}`);
  const queue = [{ x: head.x, y: head.y, first: null }];
  const seen = new Set([`${head.x},${head.y}`]);
  const directions = [
    { x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 },
  ];
  while (queue.length > 0) {
    const cell = queue.shift();
    for (const dir of directions) {
      const nx = cell.x + dir.x;
      const ny = cell.y + dir.y;
      if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) continue;
      const key = `${nx},${ny}`;
      if (seen.has(key) || blocked.has(key)) continue;
      seen.add(key);
      const first = cell.first || dir;
      if (nx === targetX && ny === targetY) return first;
      queue.push({ x: nx, y: ny, first });
    }
  }
  return null;
}

/** Any direction that does not run straight into a wall or the worm's body. */
function safeDirection(game) {
  const head = wormHead(game.worm);
  const blocked = wormCellSet(game.worm);
  const directions = [
    { x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 },
  ];
  for (const dir of directions) {
    const nx = head.x + dir.x;
    const ny = head.y + dir.y;
    if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) continue;
    if (blocked.has(`${nx},${ny}`)) continue;
    return dir;
  }
  return { x: 1, y: 0 };
}

/** One autopilot tick: steer toward `target`, then run one worm step. */
function autopilotTick(game, target) {
  const step = target ? findPathStep(game, target.x, target.y) : null;
  if (step) steerGame(game, step.x, step.y);
  else steerGame(game, safeDirection(game).x, safeDirection(game).y);
  advanceGame(game, game.tickMs);
}

/** The nearest decoy tile to the worm's head. */
function nearestDecoy(game) {
  const head = wormHead(game.worm);
  let best = null;
  let bestDistance = Infinity;
  for (const tile of game.field.tiles) {
    if (tile.kind !== 'decoy') continue;
    const distance = Math.abs(tile.x - head.x) + Math.abs(tile.y - head.y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = tile;
    }
  }
  return best;
}

/** The title screen, fresh game, nothing played yet. */
function stageStart(game) {
  game.screen = 'title';
}

/** Mid-round: one word spelled, two letters into the next, score above zero. */
function stagePlay(game) {
  startGame(game);
  for (let tick = 0; tick < MAX_TICKS; tick += 1) {
    if (game.screen !== 'play') break;
    if (game.wordsDone >= 1 && game.wordIndex >= 2) break;
    const target = neededTile(game.field);
    autopilotTick(game, target);
  }
  // Leave a fresh "+points" floater over the head, so the feedback shows.
  const head = wormHead(game.worm);
  const points = game.lastEat ? game.lastEat.points : 10;
  game.floaters.push({
    x: 24 + head.x * 60 + 30,
    y: 130 + head.y * 60 - 10,
    text: `+${points}`,
    colour: '#ffd23f',
    life: 40,
  });
}

/** Game over: a real score first, then three careless decoys in a row. */
function stageEnd(game) {
  startGame(game);
  for (let tick = 0; tick < MAX_TICKS; tick += 1) {
    if (game.screen !== 'play') break;
    if (game.wordsDone >= 2) break;
    const target = neededTile(game.field);
    autopilotTick(game, target);
  }
  for (let tick = 0; tick < MAX_TICKS; tick += 1) {
    if (game.screen === 'over') break;
    const target = nearestDecoy(game);
    autopilotTick(game, target);
  }
  if (game.screen !== 'over') {
    // The careless pilot somehow survived: end the game honestly anyway
    // by letting the worm run into the wall three times.
    for (let tick = 0; tick < MAX_TICKS && game.screen !== 'over'; tick += 1) {
      steerGame(game, -1, 0);
      advanceGame(game, game.tickMs);
    }
  }
}

/**
 * Set `game` to the named scene (start, play or end; any other name is
 * start) and return the game, ready to draw.
 */
export function stageShot(name, game) {
  if (name === 'play') stagePlay(game);
  else if (name === 'end') stageEnd(game);
  else stageStart(game);
  return game;
}

/** A standalone staged game, for headless checks without a browser. */
export function stagedGame(name, seed) {
  const game = createGame(seed || 1);
  return stageShot(name, game);
}
