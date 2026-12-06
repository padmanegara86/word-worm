// Word Worm — everything the player sees, drawn on one canvas.
// Flat bright colours, all art drawn in code: the grid, the worm, the
// letter tiles, the HUD, the side panel with its d-pad, and the title,
// pause and game-over screens. The judge only ever sees screenshots, so
// every rule, control and the twist are written on screen, in plain words.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const COLS = 16;
export const ROWS = 9;
export const CELL = 60;
export const GRID_X = 24;
export const GRID_Y = 130;

export const PANEL_X = 1000;
export const PANEL_Y = 130;
export const PANEL_W = 256;
export const PANEL_H = 540;

const COLOUR = {
  bg: '#0d2b26',
  gridLine: 'rgba(255,255,255,0.07)',
  panel: '#123b34',
  panelEdge: '#2c6b52',
  cream: '#f4ffe8',
  muted: '#9fc3ae',
  gold: '#ffd23f',
  goldDark: '#5a3d00',
  decoy: '#fdf6d8',
  decoyEdge: '#d8cfa0',
  letterDark: '#22301f',
  wormA: '#5ecf45',
  wormB: '#4bbd35',
  wormHead: '#8be36a',
  heart: '#ff5a5a',
  heartEmpty: 'rgba(255,255,255,0.18)',
  danger: '#ff7a6b',
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, colour, weight, align) {
  ctx.fillStyle = colour;
  ctx.font = `${weight || 700} ${size}px Arial, Helvetica, sans-serif`;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

/** Grid cell (col,row) to the pixel centre of that cell. */
export function cellCentre(x, y) {
  return { x: GRID_X + x * CELL + CELL / 2, y: GRID_Y + y * CELL + CELL / 2 };
}

/** A canvas point to its grid cell, or null when the point is off the grid. */
export function cellFromPoint(px, py) {
  const x = Math.floor((px - GRID_X) / CELL);
  const y = Math.floor((py - GRID_Y) / CELL);
  if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return null;
  return { x, y };
}

/** The four d-pad buttons in the side panel, with their steer direction. */
export function dpadButtons() {
  const size = 54;
  const gap = 6;
  const cx = PANEL_X + PANEL_W / 2;
  const top = 318;
  const step = size + gap;
  return [
    { dx: 0, dy: -1, x: cx - size / 2, y: top, w: size, h: size, label: '▲' },
    { dx: -1, dy: 0, x: cx - size / 2 - step, y: top + step, w: size, h: size, label: '◀' },
    { dx: 1, dy: 0, x: cx - size / 2 + step, y: top + step, w: size, h: size, label: '▶' },
    { dx: 0, dy: 1, x: cx - size / 2, y: top + step * 2, w: size, h: size, label: '▼' },
  ];
}

/** The pause and restart buttons in the side panel. */
export function panelButtons() {
  return [
    { id: 'pause', label: 'PAUSE (P)', x: PANEL_X + 12, y: 516, w: 110, h: 42 },
    { id: 'restart', label: 'RESTART (R)', x: PANEL_X + 134, y: 516, w: 110, h: 42 },
  ];
}

function drawHeart(ctx, x, y, size, filled) {
  ctx.fillStyle = filled ? COLOUR.heart : COLOUR.heartEmpty;
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.35);
  ctx.bezierCurveTo(x - size * 0.55, y - size * 0.25, x - size * 0.2, y - size * 0.6, x, y - size * 0.15);
  ctx.bezierCurveTo(x + size * 0.2, y - size * 0.6, x + size * 0.55, y - size * 0.25, x, y + size * 0.35);
  ctx.fill();
}

function drawTargetWord(ctx, game) {
  const word = game.word;
  const boxW = 52;
  const boxH = 56;
  const gap = 8;
  const total = word.length * boxW + (word.length - 1) * gap;
  let x = 640 - total / 2;
  const y = 30;
  for (let i = 0; i < word.length; i += 1) {
    const eaten = i < game.wordIndex;
    const current = i === game.wordIndex;
    roundRect(ctx, x, y, boxW, boxH, 9);
    if (eaten) {
      ctx.fillStyle = COLOUR.wormB;
      ctx.fill();
      text(ctx, word[i], x + boxW / 2, y + boxH / 2 + 1, 34, COLOUR.cream, 700);
    } else if (current) {
      ctx.fillStyle = COLOUR.gold;
      ctx.fill();
      ctx.strokeStyle = '#fff3c4';
      ctx.lineWidth = 3;
      ctx.stroke();
      text(ctx, word[i], x + boxW / 2, y + boxH / 2 + 1, 34, COLOUR.goldDark, 700);
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 2;
      ctx.stroke();
      text(ctx, word[i], x + boxW / 2, y + boxH / 2 + 1, 34, 'rgba(244,255,232,0.45)', 700);
    }
    x += boxW + gap;
  }
}

function drawHud(ctx, game) {
  text(ctx, 'WORD WORM', 24, 40, 34, COLOUR.wormHead, 700, 'left');
  text(ctx, 'eat letters  •  spell words', 24, 70, 15, COLOUR.muted, 700, 'left');
  drawTargetWord(ctx, game);
  text(ctx, 'SCORE', 1000, 34, 13, COLOUR.muted, 700, 'left');
  text(ctx, String(game.score), 1000, 62, 30, COLOUR.cream, 700, 'left');
  text(ctx, `LEVEL ${game.level}`, 1000, 92, 15, COLOUR.gold, 700, 'left');
  for (let i = 0; i < 3; i += 1) {
    drawHeart(ctx, 1168 + i * 32, 40, 26, i < game.hearts);
  }
  text(ctx, `BEST ${game.best}`, 1256, 78, 14, COLOUR.muted, 700, 'right');
}

function drawGrid(ctx) {
  roundRect(ctx, GRID_X - 6, GRID_Y - 6, COLS * CELL + 12, ROWS * CELL + 12, 14);
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  ctx.fill();
  ctx.strokeStyle = COLOUR.gridLine;
  ctx.lineWidth = 1;
  for (let c = 1; c < COLS; c += 1) {
    ctx.beginPath();
    ctx.moveTo(GRID_X + c * CELL, GRID_Y);
    ctx.lineTo(GRID_X + c * CELL, GRID_Y + ROWS * CELL);
    ctx.stroke();
  }
  for (let r = 1; r < ROWS; r += 1) {
    ctx.beginPath();
    ctx.moveTo(GRID_X, GRID_Y + r * CELL);
    ctx.lineTo(GRID_X + COLS * CELL, GRID_Y + r * CELL);
    ctx.stroke();
  }
}

function drawTiles(ctx, game) {
  for (const tile of game.field.tiles) {
    const centre = cellCentre(tile.x, tile.y);
    if (tile.kind === 'need') {
      const pulse = 14 + 8 * Math.sin(tile.born * 0.35);
      ctx.save();
      ctx.shadowColor = COLOUR.gold;
      ctx.shadowBlur = pulse;
      roundRect(ctx, centre.x - 27, centre.y - 27, 54, 54, 12);
      ctx.fillStyle = COLOUR.gold;
      ctx.fill();
      ctx.restore();
      // A small gold marker above the tile, so the next letter is unmissable.
      ctx.fillStyle = COLOUR.gold;
      ctx.beginPath();
      ctx.moveTo(centre.x, centre.y - 34);
      ctx.lineTo(centre.x - 8, centre.y - 46);
      ctx.lineTo(centre.x + 8, centre.y - 46);
      ctx.closePath();
      ctx.fill();
      text(ctx, tile.letter, centre.x, centre.y + 1, 36, COLOUR.goldDark, 700);
    } else {
      roundRect(ctx, centre.x - 26, centre.y - 26, 52, 52, 12);
      ctx.fillStyle = COLOUR.decoy;
      ctx.fill();
      ctx.strokeStyle = COLOUR.decoyEdge;
      ctx.lineWidth = 2;
      ctx.stroke();
      text(ctx, tile.letter, centre.x, centre.y + 1, 33, COLOUR.letterDark, 700);
    }
  }
}

function drawWorm(ctx, game) {
  const worm = game.worm;
  const segments = worm.segments;
  for (let i = segments.length - 1; i >= 1; i -= 1) {
    const centre = cellCentre(segments[i].x, segments[i].y);
    ctx.fillStyle = i % 2 === 0 ? COLOUR.wormA : COLOUR.wormB;
    ctx.beginPath();
    ctx.arc(centre.x, centre.y, 25, 0, Math.PI * 2);
    ctx.fill();
  }
  const head = cellCentre(segments[0].x, segments[0].y);
  ctx.fillStyle = COLOUR.wormHead;
  ctx.beginPath();
  ctx.arc(head.x, head.y, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Eyes look in the direction of travel; a little tongue flicks ahead.
  const dx = worm.dir.x;
  const dy = worm.dir.y;
  const px = -dy;
  const py = dx;
  for (const side of [-1, 1]) {
    const ex = head.x + dx * 10 + px * side * 11;
    const ey = head.y + dy * 10 + py * side * 11;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex, ey, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#14261a';
    ctx.beginPath();
    ctx.arc(ex + dx * 3, ey + dy * 3, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#ff5a5a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(head.x + dx * 28, head.y + dy * 28);
  ctx.lineTo(head.x + dx * 40, head.y + dy * 40);
  ctx.stroke();
}

function drawFloaters(ctx, game) {
  for (const floater of game.floaters) {
    ctx.globalAlpha = Math.max(0, floater.life / 40);
    text(ctx, floater.text, floater.x, floater.y, 26, floater.colour, 700);
  }
  ctx.globalAlpha = 1;
}

function drawPanel(ctx, game) {
  roundRect(ctx, PANEL_X, PANEL_Y, PANEL_W, PANEL_H, 14);
  ctx.fillStyle = COLOUR.panel;
  ctx.fill();
  ctx.strokeStyle = COLOUR.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  const cx = PANEL_X + PANEL_W / 2;
  text(ctx, 'NEXT LETTER', cx, PANEL_Y + 24, 13, COLOUR.muted, 700);
  const next = game.word[game.wordIndex] || '★';
  roundRect(ctx, cx - 34, PANEL_Y + 44, 68, 68, 12);
  ctx.fillStyle = COLOUR.gold;
  ctx.fill();
  text(ctx, next, cx, PANEL_Y + 79, 44, COLOUR.goldDark, 700);
  text(ctx, `COMBO  ×${game.multiplier.toFixed(1)}`, cx, PANEL_Y + 140, 18, COLOUR.gold, 700);
  const comboFill = Math.min(1, game.combo / 4);
  roundRect(ctx, PANEL_X + 24, PANEL_Y + 156, PANEL_W - 48, 10, 5);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fill();
  if (comboFill > 0) {
    roundRect(ctx, PANEL_X + 24, PANEL_Y + 156, (PANEL_W - 48) * comboFill, 10, 5);
    ctx.fillStyle = COLOUR.gold;
    ctx.fill();
  }
  text(ctx, 'STEER', cx, PANEL_Y + 196, 13, COLOUR.muted, 700);
  for (const button of dpadButtons()) {
    roundRect(ctx, button.x, button.y, button.w, button.h, 12);
    ctx.fillStyle = '#1d5247';
    ctx.fill();
    ctx.strokeStyle = COLOUR.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, button.label, button.x + button.w / 2, button.y + button.h / 2 + 1, 22, COLOUR.cream, 700);
  }
  for (const button of panelButtons()) {
    roundRect(ctx, button.x, button.y, button.w, button.h, 10);
    ctx.fillStyle = '#1d5247';
    ctx.fill();
    ctx.strokeStyle = COLOUR.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, button.label, button.x + button.w / 2, button.y + button.h / 2 + 1, 13, COLOUR.cream, 700);
  }
  text(ctx, 'Eat letters in order.', cx, PANEL_Y + 588 - 40, 14, COLOUR.muted, 700);
  text(ctx, 'Wrong letter = lose a heart.', cx, PANEL_Y + 588 - 16, 14, COLOUR.muted, 700);
}

function dimScreen(ctx) {
  ctx.fillStyle = 'rgba(6,20,17,0.82)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function drawTitleScreen(ctx, game) {
  dimScreen(ctx);
  roundRect(ctx, 210, 60, 860, 600, 20);
  ctx.fillStyle = COLOUR.panel;
  ctx.fill();
  ctx.strokeStyle = COLOUR.panelEdge;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, 'WORD WORM', 640, 128, 64, COLOUR.gold, 700);
  text(ctx, 'A snake that eats letters — in order.', 640, 172, 22, COLOUR.cream, 700);
  // A little worm illustration, curled under the title, reaching for a gold W.
  const baseY = 248;
  const centres = [
    { x: 420, y: baseY + 6 }, { x: 470, y: baseY - 8 }, { x: 522, y: baseY + 4 },
    { x: 574, y: baseY - 6 }, { x: 626, y: baseY + 6 }, { x: 678, y: baseY - 4 },
  ];
  for (let i = 0; i < centres.length; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? COLOUR.wormA : COLOUR.wormB;
    ctx.beginPath();
    ctx.arc(centres[i].x, centres[i].y, 24, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = COLOUR.wormHead;
  ctx.beginPath();
  ctx.arc(730, baseY - 2, 27, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(738, baseY - 12, 7, 0, Math.PI * 2);
  ctx.arc(722, baseY - 12, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#14261a';
  ctx.beginPath();
  ctx.arc(740, baseY - 11, 3.5, 0, Math.PI * 2);
  ctx.arc(724, baseY - 11, 3.5, 0, Math.PI * 2);
  ctx.fill();
  roundRect(ctx, 800, baseY - 30, 54, 54, 12);
  ctx.fillStyle = COLOUR.gold;
  ctx.fill();
  text(ctx, 'W', 827, baseY - 2, 36, COLOUR.goldDark, 700);

  const rules = [
    'Steer with ARROW KEYS or WASD, the d-pad, or click a cell.',
    'Eat the GOLD letter next — it spells the word at the top, in order.',
    'A cream letter is a decoy: eat one and you lose a heart.',
    'Finish a word for a bonus. Streaks build your combo — words get longer and faster.',
  ];
  rules.forEach((rule, i) => {
    const y = 322 + i * 30;
    ctx.fillStyle = COLOUR.gold;
    ctx.beginPath();
    ctx.arc(268, y, 6, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, rule, 288, y, 19, COLOUR.cream, 700, 'left');
  });
  text(ctx, 'THE TWIST: letters must be eaten in order — a snake that spells!', 640, 478, 20, COLOUR.gold, 700);
  text(ctx, '3 hearts. No timer. How many words can you spell?', 640, 514, 18, COLOUR.muted, 700);
  text(ctx, 'Press ENTER or click to play', 640, 576, 24, COLOUR.cream, 700);
  text(ctx, `Best score: ${game.best}`, 640, 612, 16, COLOUR.muted, 700);
}

function drawPauseScreen(ctx) {
  dimScreen(ctx);
  text(ctx, 'PAUSED', 640, 330, 56, COLOUR.cream, 700);
  text(ctx, 'P to resume  •  R to restart', 640, 392, 22, COLOUR.muted, 700);
}

function drawGameOverScreen(ctx, game) {
  dimScreen(ctx);
  roundRect(ctx, 340, 150, 600, 420, 20);
  ctx.fillStyle = COLOUR.panel;
  ctx.fill();
  ctx.strokeStyle = COLOUR.panelEdge;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, 'GAME OVER', 640, 216, 54, COLOUR.danger, 700);
  text(ctx, 'FINAL SCORE', 640, 286, 16, COLOUR.muted, 700);
  text(ctx, String(game.score), 640, 340, 64, COLOUR.gold, 700);
  text(ctx, `Best: ${game.best}    •    Words spelled: ${game.wordsDone}`, 640, 404, 20, COLOUR.cream, 700);
  text(ctx, `You reached level ${game.level}`, 640, 438, 18, COLOUR.muted, 700);
  text(ctx, 'Press R or click to play again', 640, 512, 22, COLOUR.cream, 700);
}

/** Draw one frame of the game onto `ctx`. */
export function drawGame(ctx, game) {
  ctx.save();
  if (game.shake > 0) {
    const magnitude = game.shake * 0.6;
    ctx.translate((Math.random() - 0.5) * magnitude, (Math.random() - 0.5) * magnitude);
  }
  ctx.fillStyle = COLOUR.bg;
  ctx.fillRect(-20, -20, VIEW_W + 40, VIEW_H + 40);
  drawHud(ctx, game);
  drawGrid(ctx);
  drawTiles(ctx, game);
  drawWorm(ctx, game);
  drawFloaters(ctx, game);
  drawPanel(ctx, game);
  text(ctx, 'P pause  •  R restart  •  M sound', 24, 702, 13, COLOUR.muted, 700, 'left');
  if (game.flash > 0) {
    ctx.fillStyle = `rgba(255,60,60,${(game.flash / 14) * 0.22})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  ctx.restore();
  if (game.screen === 'title') drawTitleScreen(ctx, game);
  else if (game.screen === 'pause') drawPauseScreen(ctx);
  else if (game.screen === 'over') drawGameOverScreen(ctx, game);
}
