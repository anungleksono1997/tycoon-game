// Mouse and keyboard, read every frame: clicks pick plots, shops and buttons;
// keys build (1-8), upgrade (U), price (C), demolish (X), book the festival (F),
// pause (Space/P), cycle speed (S), restart instantly (R), mute (M).
import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;
export const ACTION_SPEED = 8;
export const ACTION_FESTIVAL = 16;
export const ACTION_MUTE = 32;
export const ACTION_BUILD = 64;

/** Key codes the build action carries: 0-7 build that shop, 97 demolish, 98 upgrade, 99 price. */
export const BUILD_DEMOLISH = 97;
export const BUILD_UPGRADE = 98;
export const BUILD_PRICE = 99;

/** Map a client point on the canvas to field coordinates. */
function toField(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * FIELD.width,
    y: ((clientY - rect.top) / rect.height) * FIELD.height,
  };
}

export function createInput(canvas) {
  let actions = 0;
  let buildIndex = -1;
  let click = null;
  let hover = null;

  function onKey(event) {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === 'enter' || key === ' ') actions |= ACTION_CONFIRM;
    else if (key === 'escape' || key === 'p') actions |= ACTION_PAUSE;
    else if (key === 'r') actions |= ACTION_RESTART;
    else if (key === 'f') actions |= ACTION_FESTIVAL;
    else if (key === 'm') actions |= ACTION_MUTE;
    else if (key === 's') actions |= ACTION_SPEED;
    else if (key >= '1' && key <= '8') {
      actions |= ACTION_BUILD;
      buildIndex = Number(key) - 1;
    } else if (key === 'u') {
      actions |= ACTION_BUILD;
      buildIndex = BUILD_UPGRADE;
    } else if (key === 'c') {
      actions |= ACTION_BUILD;
      buildIndex = BUILD_PRICE;
    } else if (key === 'x') {
      actions |= ACTION_BUILD;
      buildIndex = BUILD_DEMOLISH;
    }
  }

  // Keys go on the window: the canvas has focus only after a click, and the
  // title screen must answer Enter before anything is clicked.
  window.addEventListener('keydown', onKey);
  canvas.addEventListener('pointerdown', (event) => {
    hover = toField(canvas, event.clientX, event.clientY);
    click = hover;
  });
  canvas.addEventListener('pointermove', (event) => {
    hover = toField(canvas, event.clientX, event.clientY);
  });
  canvas.tabIndex = 0;

  return {
    /** Actions since the last call, plus the build key pressed, if any. */
    takeActions() {
      const a = actions;
      const b = buildIndex;
      actions = 0;
      buildIndex = -1;
      return { actions: a, buildIndex: b };
    },
    /** The latest click in field coordinates, or null. */
    takeClick() {
      const c = click;
      click = null;
      return c;
    },
    /** The latest pointer position in field coordinates, or null. */
    hoverPos() {
      return hover;
    },
  };
}
