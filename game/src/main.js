// Boot and the one loop: input is read every frame, the street advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between four screens: title, play, paused
// and season over. R restarts instantly from anywhere.
//
// ?seed=N fixes the street. ?shot=play|title|rush|profit (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, PLOTS, STEP } from './config.js';
import { createRandom, dailySeed } from './random.js';
import { createState, netWorth, resetSeason, trafficToday } from './state.js';
import { buildShop, cyclePrice, demolishShop, upgradeShop } from './shops.js';
import { stepCustomers, stepSpawning } from './customers.js';
import { closeDay, stepDay } from './economy.js';
import { bookFestival } from './events.js';
import { createAudio } from './audio.js';
import {
  ACTION_BUILD, ACTION_CONFIRM, ACTION_FESTIVAL, ACTION_MUTE, ACTION_PAUSE,
  ACTION_RESTART, ACTION_SPEED, BUILD_DEMOLISH, BUILD_PRICE, BUILD_UPGRADE,
  createInput,
} from './input.js';
import {
  LAYOUT, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE,
  buildCardRect, createRenderer, pointIn, shopButtonRect, staffRect,
} from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const audio = createAudio();
const state = createState(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

/** Which plot, if any, a field point falls on. */
function plotAt(p) {
  if (!p) return -1;
  for (let i = 0; i < PLOTS.length; i += 1) {
    const r = PLOTS[i];
    if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) return i;
  }
  return -1;
}

function runShot(name) {
  const scene = stageShot(name, state);
  let painted = 0;
  function paint() {
    renderer.draw(state, scene.screen, scene.best, 0);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let lastSales = 0;
  let time = 0;

  function announce(message) {
    status.textContent = message;
  }

  function startGame(mode) {
    resetSeason(state, mode || state.mode);
    state.speed = 1;
    lastSales = 0;
    screen = SCREEN_PLAY;
    announce(`Playing. Day 1. ${state.dayBanner}`);
  }

  function endSeason() {
    screen = SCREEN_OVER;
    if (state.won) {
      audio.win();
      announce('You won. Net worth reached the goal.');
    } else {
      audio.lose();
      announce(`Bankrupt on day ${state.bankruptDay}. ${state.bankruptCause}`);
    }
    const finalWorth = netWorth(state);
    if (finalWorth > best) {
      best = finalWorth;
      saveBest(best);
    }
  }

  function doBuildAction(code) {
    const sel = state.selectedPlot;
    if (sel < 0) return;
    const plot = state.plots[sel];
    if (code >= 0 && code <= 7) {
      if (plot.shop === null) {
        if (buildShop(state, sel, code)) audio.build();
        else audio.error();
      }
    } else if (code === BUILD_UPGRADE) {
      if (upgradeShop(state, sel)) audio.upgrade();
      else audio.error();
    } else if (code === BUILD_PRICE) {
      cyclePrice(state, sel);
      audio.click();
    } else if (code === BUILD_DEMOLISH) {
      if (demolishShop(state, sel)) audio.build();
      else audio.error();
    }
  }

  function handleClick(p) {
    if (!p) return;
    if (screen === SCREEN_TITLE) {
      if (pointIn(p, LAYOUT.modeClassic)) {
        state.mode = 'classic';
        audio.click();
        return;
      }
      if (pointIn(p, LAYOUT.modeDaily)) {
        state.mode = 'daily';
        const now = new Date();
        state.random = createRandom(dailySeed(now.getFullYear(), now.getMonth() + 1, now.getDate()));
        resetSeason(state, 'daily');
        audio.click();
        return;
      }
      if (pointIn(p, LAYOUT.titleStart)) {
        startGame(state.mode);
        audio.day();
      }
      return;
    }
    if (screen === SCREEN_OVER) {
      resetSeason(state, state.mode);
      screen = SCREEN_TITLE;
      announce('Gold Street. Press Space or click to start.');
      return;
    }
    if (screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      return;
    }
    // Play screen: staff buttons first (left panel).
    for (let i = 0; i < 2; i += 1) {
      if (pointIn(p, staffRect(i))) {
        const id = ['runner', 'marketer'][i];
        const hired = state.staff.findIndex((s) => s.id === id);
        if (hired >= 0) {
          state.staff.splice(hired, 1);
          audio.click();
        } else {
          const wage = [20, 35][i];
          if (state.cash >= wage) {
            state.staff.push({ id });
            audio.upgrade();
          } else audio.error();
        }
        return;
      }
    }
    // Festival button.
    if (pointIn(p, LAYOUT.festival)) {
      if (bookFestival(state)) audio.festival();
      else audio.error();
      return;
    }
    // A plot: select it.
    const plot = plotAt(p);
    if (plot >= 0) {
      state.selectedPlot = plot;
      audio.click();
      return;
    }
    // Build cards, when an empty plot is selected.
    if (state.selectedPlot >= 0 && state.plots[state.selectedPlot].shop === null) {
      for (let i = 0; i < 8; i += 1) {
        if (pointIn(p, buildCardRect(i))) {
          doBuildAction(i);
          return;
        }
      }
    }
    // Shop buttons, when a built shop is selected.
    if (state.selectedPlot >= 0 && state.plots[state.selectedPlot].shop !== null) {
      for (let i = 0; i < 3; i += 1) {
        if (pointIn(p, shopButtonRect(i))) {
          doBuildAction([BUILD_UPGRADE, BUILD_PRICE, BUILD_DEMOLISH][i]);
          return;
        }
      }
    }
    // Anywhere else: deselect.
    state.selectedPlot = -1;
  }

  function handleActions() {
    const { actions, buildIndex } = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_RESTART) {
      resetSeason(state, state.mode);
      screen = SCREEN_PLAY;
      lastSales = 0;
      announce('New street. Day 1.');
      return;
    }
    if (actions & ACTION_CONFIRM && screen === SCREEN_TITLE) startGame(state.mode);
    else if (actions & ACTION_CONFIRM && screen === SCREEN_OVER) {
      resetSeason(state, state.mode);
      screen = SCREEN_TITLE;
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    if (actions & ACTION_SPEED && screen === SCREEN_PLAY) {
      state.speed = state.speed >= 3 ? 1 : state.speed + 1;
      announce(`Speed ${state.speed}.`);
    }
    if (actions & ACTION_FESTIVAL && screen === SCREEN_PLAY) {
      if (bookFestival(state)) audio.festival();
      else audio.error();
    }
    if (actions & ACTION_BUILD && screen === SCREEN_PLAY) doBuildAction(buildIndex);
    const click = input.takeClick();
    if (click) handleClick(click);
    const hover = input.hoverPos();
    state.hoverPlot = plotAt(hover);
  }

  function step() {
    time += STEP;
    if (screen === SCREEN_TITLE) return;
    if (screen !== SCREEN_PLAY) return;
    const traffic = trafficToday(state);
    stepSpawning(state, STEP * state.speed, traffic);
    stepCustomers(state, STEP * state.speed);
    if (state.salesToday !== lastSales) {
      audio.coin();
      lastSales = state.salesToday;
    }
    if (stepDay(state, STEP * state.speed) === 'dayEnd') {
      const result = closeDay(state);
      audio.day();
      if (result === 'over') endSeason();
      else announce(state.dayBanner);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    while (accumulator >= STEP) {
      step();
      accumulator -= STEP;
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) accumulator = 0;
    }
    renderer.draw(state, screen, best, time);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Gold Street. Press Space or click to start.');
  // Test hook for the headless play-test: read-only view of the street.
  window.__goldStreet = state;
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
