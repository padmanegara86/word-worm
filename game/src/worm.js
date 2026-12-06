// Word Worm — the worm itself: where it is, how it turns, grows and shrinks.
// The worm is a list of grid cells, head first. Each step the head moves one
// cell in the current direction and the tail follows, unless the worm just
// ate, in which case the tail stays and the worm grows by one.

export const START_LENGTH = 4;
export const MIN_LENGTH = 3;

/** A fresh worm in the middle of the grid, facing right. */
export function createWorm(cols, rows) {
  const startX = Math.floor(cols / 3);
  const startY = Math.floor(rows / 2);
  const segments = [];
  for (let i = 0; i < START_LENGTH; i += 1) {
    segments.push({ x: startX - i, y: startY });
  }
  return {
    segments,
    dir: { x: 1, y: 0 },
    queuedDir: null,
    ateWrongAt: -1,
  };
}

/** The head cell of the worm. */
export function wormHead(worm) {
  return worm.segments[0];
}

/**
 * Queue a turn. A turn into the worm's own neck is ignored (the worm cannot
 * reverse), and only the latest queued turn is kept, so fast key presses
 * do not stack up into a knot.
 */
export function turnWorm(worm, dx, dy) {
  if (dx === 0 && dy === 0) return;
  const current = worm.queuedDir || worm.dir;
  if (dx === -current.x && dy === -current.y) return;
  if (dx === current.x && dy === current.y) return;
  worm.queuedDir = { x: dx, y: dy };
}

/** Is `cell` part of the worm's body (optionally skipping the tail tip, which is about to move away)? */
export function wormOccupies(worm, x, y, skipTail) {
  const count = skipTail ? worm.segments.length - 1 : worm.segments.length;
  for (let i = 0; i < count; i += 1) {
    if (worm.segments[i].x === x && worm.segments[i].y === y) return true;
  }
  return false;
}

/**
 * Move the worm one cell. Returns 'ok', 'wall' or 'self'.
 * `grow` keeps the tail, so the worm gets one segment longer.
 */
export function stepWorm(worm, cols, rows, grow) {
  if (worm.queuedDir) {
    worm.dir = worm.queuedDir;
    worm.queuedDir = null;
  }
  const head = wormHead(worm);
  const next = { x: head.x + worm.dir.x, y: head.y + worm.dir.y };
  if (next.x < 0 || next.x >= cols || next.y < 0 || next.y >= rows) return 'wall';
  // The tail cell is free this step unless the worm is growing into it.
  const bodyHit = wormOccupies(worm, next.x, next.y, !grow);
  if (bodyHit) return 'self';
  worm.segments.unshift(next);
  if (!grow) worm.segments.pop();
  return 'ok';
}

/** Chop `count` segments off the tail (a wrong letter's punishment), never below MIN_LENGTH. */
export function shrinkWorm(worm, count) {
  while (worm.segments.length > MIN_LENGTH && count > 0) {
    worm.segments.pop();
    count -= 1;
  }
}

/** Every cell the worm covers, as "x,y" strings, for fast lookups. */
export function wormCellSet(worm) {
  const set = new Set();
  for (const segment of worm.segments) set.add(`${segment.x},${segment.y}`);
  return set;
}
