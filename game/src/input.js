// Word Worm — keyboard, mouse and touch input.
// The game is steered with arrow keys or WASD, by clicking a grid cell to
// head toward it, or with the on-screen d-pad in the side panel. P pauses,
// R restarts, Enter starts, M mutes. All button positions come from
// render.js, so input and drawing can never drift apart.

import { dpadButtons, panelButtons, cellFromPoint } from './render.js';

const KEY_DIRECTIONS = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};

/**
 * Wire up the canvas and the keyboard.
 * `actions` is the set of things input can ask the game to do:
 * steer(dx, dy), startGame(), togglePause(), restartGame(), toggleMute().
 */
export function attachInput(canvas, game, actions) {
  window.addEventListener('keydown', (event) => {
    const direction = KEY_DIRECTIONS[event.code];
    if (direction) {
      event.preventDefault();
      if (game.screen === 'play') actions.steer(direction[0], direction[1]);
      return;
    }
    if (event.code === 'Enter' || event.code === 'Space') {
      event.preventDefault();
      if (game.screen === 'title' || game.screen === 'over') actions.startGame();
      else if (game.screen === 'pause') actions.togglePause();
      return;
    }
    if (event.code === 'KeyP' || event.code === 'Escape') {
      if (game.screen === 'play' || game.screen === 'pause') actions.togglePause();
      return;
    }
    if (event.code === 'KeyR') {
      if (game.screen !== 'title') actions.restartGame();
      return;
    }
    if (event.code === 'KeyM') actions.toggleMute();
  });

  function pointFromEvent(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  function handlePoint(point) {
    if (game.screen === 'title' || game.screen === 'over') {
      actions.startGame();
      return;
    }
    if (game.screen === 'pause') {
      actions.togglePause();
      return;
    }
    if (game.screen !== 'play') return;
    for (const button of dpadButtons()) {
      if (point.x >= button.x && point.x <= button.x + button.w
        && point.y >= button.y && point.y <= button.y + button.h) {
        actions.steer(button.dx, button.dy);
        return;
      }
    }
    for (const button of panelButtons()) {
      if (point.x >= button.x && point.x <= button.x + button.w
        && point.y >= button.y && point.y <= button.y + button.h) {
        if (button.id === 'pause') actions.togglePause();
        if (button.id === 'restart') actions.restartGame();
        return;
      }
    }
    const cell = cellFromPoint(point.x, point.y);
    if (cell) actions.steerTowardCell(cell.x, cell.y);
  }

  canvas.addEventListener('mousedown', (event) => handlePoint(pointFromEvent(event)));
  canvas.addEventListener('touchstart', (event) => {
    event.preventDefault();
    const touch = event.touches[0];
    if (touch) handlePoint(pointFromEvent(touch));
  }, { passive: false });
}
