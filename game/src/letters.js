// Word Worm — the letter tiles on the grid.
// One tile is always the next letter the worm must eat (gold, glowing);
// the rest are decoys (cream). Eating the gold letter in order spells the
// word; eating a decoy costs a heart.

import { randomLetter } from './words.js';

export const DECOY_COUNT = 4;

/** An empty tile field. */
export function createLetterField() {
  return { tiles: [] };
}

/** The tile at a grid cell, or null. */
export function tileAt(field, x, y) {
  for (const tile of field.tiles) {
    if (tile.x === x && tile.y === y) return tile;
  }
  return null;
}

/** The gold tile: the next letter the worm needs. */
export function neededTile(field) {
  for (const tile of field.tiles) {
    if (tile.kind === 'need') return tile;
  }
  return null;
}

function freeCell(cols, rows, taken, random) {
  for (let tries = 0; tries < 400; tries += 1) {
    const x = Math.floor(random() * cols);
    const y = Math.floor(random() * rows);
    if (!taken.has(`${x},${y}`)) return { x, y };
  }
  // The grid is nearly full: take the first free cell scanning row by row.
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      if (!taken.has(`${x},${y}`)) return { x, y };
    }
  }
  return null;
}

/** Drop the next needed letter of `word` at `index` onto a free cell. */
export function spawnNeededTile(field, word, index, cols, rows, taken, random) {
  const cell = freeCell(cols, rows, taken, random);
  if (!cell) return null;
  const tile = { x: cell.x, y: cell.y, letter: word[index], kind: 'need', born: 0 };
  field.tiles.push(tile);
  taken.add(`${cell.x},${cell.y}`);
  return tile;
}

/** Keep `count` decoy letters scattered, none of them the needed letter. */
export function topUpDecoys(field, count, neededLetter, cols, rows, taken, random) {
  let decoys = 0;
  for (const tile of field.tiles) if (tile.kind === 'decoy') decoys += 1;
  while (decoys < count) {
    const cell = freeCell(cols, rows, taken, random);
    if (!cell) break;
    field.tiles.push({
      x: cell.x, y: cell.y,
      letter: randomLetter(random, neededLetter),
      kind: 'decoy', born: 0,
    });
    taken.add(`${cell.x},${cell.y}`);
    decoys += 1;
  }
}

/** Remove the tile at a cell and hand it back (or null when there is none). */
export function eatTileAt(field, x, y) {
  for (let i = 0; i < field.tiles.length; i += 1) {
    if (field.tiles[i].x === x && field.tiles[i].y === y) {
      return field.tiles.splice(i, 1)[0];
    }
  }
  return null;
}

/** Age every tile by one step, so the gold tile can pulse. */
export function ageTiles(field) {
  for (const tile of field.tiles) tile.born += 1;
}
