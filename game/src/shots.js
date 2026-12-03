// The screenshot scenes behind ?shot=title|play|rush|profit. Each one plays the
// real rules forward from a fresh street for a fixed number of steps, steered by
// a simple autopilot (build the cheapest shop it can afford while keeping a
// reserve for the bills, upgrade when rich, book a festival when flush), so the
// frame is what a real game looks like and the same seed always gives the
// same frame.
import { SHOPS, STEP } from './config.js';
import { resetSeason, setDayBanner, trafficToday } from './state.js';
import { buildShop, upgradeShop } from './shops.js';
import { stepCustomers, stepSpawning } from './customers.js';
import { closeDay, stepDay } from './economy.js';
import { bookFestival } from './events.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** The order the autopilot builds in: cheap crowd-pullers first, then the big earners. */
const BUILD_ORDER = [0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3];

/** One autopilot decision per step: build, upgrade, or book a festival. */
function autopilot(state) {
  if (state.over) return;
  const empty = state.plots.findIndex((p) => p.shop === null);
  if (empty >= 0) {
    for (const type of BUILD_ORDER) {
      const cost = [60, 150, 300, 500, 800, 1200, 1800, 2600][type];
      const already = state.plots.some((p) => p.shop === type);
      if (!already && state.cash - cost >= 120) {
        buildShop(state, empty, type);
        return;
      }
    }
    // A second shop of a cheap type is better than an empty plot — but only
    // once every type stands, so the street keeps its distinct silhouettes.
    const types = new Set(state.plots.map((p) => p.shop).filter((s) => s !== null));
    if (types.size >= 8) {
      for (const type of [0, 1, 2]) {
        const cost = [60, 150, 300][type];
        if (state.cash - cost >= 120) {
          buildShop(state, empty, type);
          return;
        }
      }
    }
  }
  if (state.cash > 1200) {
    for (let i = 0; i < state.plots.length; i += 1) {
      if (state.plots[i].shop !== null && state.plots[i].level < 3) {
        if (upgradeShop(state, i)) return;
      }
    }
  }
  if (state.cash > 600 && state.day < 28 && !state.festivalBooked) bookFestival(state);
}

/** Play the real rules forward `seconds`, one fixed step at a time. */
function simulate(state, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (state.over) break;
    autopilot(state);
    const traffic = trafficToday(state);
    stepSpawning(state, STEP, traffic);
    stepCustomers(state, STEP);
    if (stepDay(state, STEP) === 'dayEnd') closeDay(state);
  }
}

/**
 * Set `state` to the named scene and return the screen to draw over it and the
 * best score to show. Names: title, play, rush, profit; anything else is title.
 */
export function stageShot(name, state) {
  resetSeason(state, 'classic');
  if (name === 'title') {
    return { screen: SCREEN_TITLE, best: 8420 };
  }
  if (name === 'play') {
    simulate(state, 6 * 22 + 3);
    // Leave an empty plot selected so the build menu is open over the street.
    const empty = state.plots.findIndex((p) => p.shop === null);
    state.selectedPlot = empty >= 0 ? empty : 0;
    return { screen: SCREEN_PLAY, best: 8420 };
  }
  if (name === 'rush') {
    simulate(state, 9 * 22 + 3);
    state.weather = 'sunny';
    state.festivalBooked = true;
    state.festivalToday = true;
    // The banner was written when the day rolled cloudy; rewrite it for the sun.
    setDayBanner(state, `DAY ${state.day} — SUNNY · TREND: ${SHOPS[state.trend].name} (${state.trendReason}) · FESTIVAL TODAY!`);
    return { screen: SCREEN_PLAY, best: 8420 };
  }
  // profit: play the whole season out; the ledger screen is the result.
  simulate(state, 30 * 22 + 2);
  return { screen: SCREEN_OVER, best: 8420 };
}
