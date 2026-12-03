// The street's state: plots and shops, the walking customers, staff, money, the
// day clock and the season ledger. Nothing here reads the wall clock or the DOM:
// the same seed and the same clicks always give the same street.
import {
  DAY_SECONDS, NAMES, PLOTS, PLOT_COUNT, SEASON_DAYS, SHOPS, STAFF, START_CASH,
  START_REPUTATION, WEATHER,
} from './config.js';
import { randInt, randPick } from './random.js';

/** A fresh customer: name, colour, walk speed, and where they are in their visit. */
function makeCustomer(random, id) {
  const colors = ['#c94f4f', '#4fa8e8', '#3fae8a', '#e86aa8', '#7a6fd0', '#d98a3d'];
  return {
    id,
    name: randPick(random, NAMES),
    color: colors[id % colors.length],
    // phase: 'enter' walks in from the edge, 'toShop' heads for a shop, 'queue'
    // waits at its door, 'browse' is inside, 'leave' walks out.
    phase: 'enter',
    x: 0,
    y: 0,
    speed: 80 + random() * 45,
    target: -1,
    wait: 0,
    mood: 'ok',
    want: -1,
    paid: 0,
  };
}

export function createState(random) {
  const state = {
    random,
    cash: START_CASH,
    day: 1,
    dayTime: 0,
    reputation: START_REPUTATION,
    streak: 0,
    bestStreak: 0,
    plots: [],
    customers: [],
    coins: [],
    floats: [],
    staff: [],
    weather: 'sunny',
    trend: 0,
    trendReason: '',
    festivalBooked: false,
    festivalToday: false,
    festivalPaid: false,
    festivalResult: '',
    salesToday: 0,
    customersToday: 0,
    angryToday: 0,
    ledger: [],
    lastDay: null,
    bestDay: 0,
    totalSales: 0,
    medals: [],
    over: false,
    won: false,
    bankruptCause: '',
    bankruptDay: 0,
    nextCustomerId: 1,
    spawnIn: 1,
    selectedPlot: -1,
    selectedShop: -1,
    hoverPlot: -1,
    paused: false,
    speed: 1,
    mode: 'classic',
    dayBanner: '',
    dayBannerTime: 0,
  };
  for (let i = 0; i < PLOT_COUNT; i += 1) {
    state.plots.push({ shop: null, level: 0, price: 1, builtDay: 0, servedToday: 0 });
  }
  return state;
}

/** Start a fresh season in the given mode ('classic' or 'daily'). */
export function resetSeason(state, mode) {
  const fresh = createState(state.random);
  fresh.mode = mode;
  Object.assign(state, fresh);
  rollWeather(state);
  rollTrend(state);
  state.dayBanner = `DAY 1 — ${WEATHER[state.weather].name} · TREND: ${SHOPS[state.trend].name} (${state.trendReason})`;
  state.dayBannerTime = 4;
}

/** Roll tomorrow's weather from the seeded stream. */
export function rollWeather(state) {
  const r = state.random();
  state.weather = r < WEATHER.sunny.chance ? 'sunny' : r < WEATHER.sunny.chance + WEATHER.cloudy.chance ? 'cloudy' : 'rainy';
}

/** Pick which shop type the town wants most today, and why. */
export function rollTrend(state) {
  state.trend = Math.floor(state.random() * SHOPS.length);
  state.trendReason = SHOPS[state.trend].trend;
}

/** Shops standing on the street, as { plot, def, level, price }. */
export function builtShops(state) {
  const out = [];
  for (let i = 0; i < state.plots.length; i += 1) {
    const plot = state.plots[i];
    if (plot.shop !== null) out.push({ plot: i, def: SHOPS[plot.shop], level: plot.level, price: plot.price, servedToday: plot.servedToday });
  }
  return out;
}

/** What the street is worth: cash plus 70% of every shop's build cost. */
export function netWorth(state) {
  let worth = state.cash;
  for (const plot of state.plots) {
    if (plot.shop !== null) worth += Math.round(SHOPS[plot.shop].cost * 0.7);
  }
  return worth;
}

/** Daily upkeep: rent, every shop's upkeep, every wage. */
export function dailyCosts(state) {
  let upkeep = 0;
  for (const plot of state.plots) if (plot.shop !== null) upkeep += SHOPS[plot.shop].upkeep;
  let wages = 0;
  for (const s of state.staff) wages += STAFF.find((d) => d.id === s.id).wage;
  return { rent: 25, upkeep, wages, festival: state.festivalBooked && !state.festivalPaid ? 150 : 0 };
}

/** Foot traffic expected today, before any shop takes its share. */
export function trafficToday(state) {
  let traffic = 34 + state.day * 3;
  traffic *= WEATHER[state.weather].traffic;
  if (state.festivalToday) traffic *= 1.6;
  traffic *= 0.6 + state.reputation / 100;
  if (state.staff.some((s) => s.id === 'marketer')) traffic *= 1.3;
  return Math.round(traffic);
}

/** Spawn one customer at a street edge, walking in. */
export function spawnCustomer(state) {
  const c = makeCustomer(state.random, state.nextCustomerId);
  state.nextCustomerId += 1;
  const fromLeft = state.random() < 0.5;
  c.x = fromLeft ? 96 : 1184;
  c.y = 318 + 12 + state.random() * 92;
  c.dir = fromLeft ? 1 : -1;
  state.customers.push(c);
  return c;
}

/** Award a medal once; returns true when it is new. */
export function awardMedal(state, id) {
  if (state.medals.includes(id)) return false;
  state.medals.push(id);
  return true;
}

/** The day's first headline, shown under the HUD for a few seconds. */
export function setDayBanner(state, text) {
  state.dayBanner = text;
  state.dayBannerTime = 4;
}

/** Count today's happy and angry customers for the ledger. */
export function countMood(state) {
  let happy = 0;
  let angry = 0;
  for (const c of state.customers) {
    if (c.mood === 'happy') happy += 1;
    if (c.mood === 'angry') angry += 1;
  }
  return { happy, angry };
}
