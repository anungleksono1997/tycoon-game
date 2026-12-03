// Building, upgrading, pricing and demolishing shops — and the appeal that decides
// which shop a customer walks into. Appeal is shown, not hidden: synergy and
// weather affinity are printed on the shop's own card.
import { PRICES, SHOPS, UPGRADE } from './config.js';
import { awardMedal } from './state.js';

/** Cost to raise a shop to `level` (1-based) from its base price. */
export function upgradeCost(def, level) {
  return Math.round(def.cost * UPGRADE.cost[level - 1]);
}

/** Customers a shop can serve in a day at its level, with a Runner on staff. */
export function shopCapacity(state, plot) {
  const def = SHOPS[plot.shop];
  let cap = def.cap * UPGRADE.cap[plot.level - 1];
  if (state.staff.some((s) => s.id === 'runner')) cap *= 1.2;
  return Math.floor(cap);
}

/** Dollars one sale is worth at this shop's level and price. */
export function salePrice(state, plot) {
  const def = SHOPS[plot.shop];
  const price = PRICES[plot.price];
  return Math.round(def.price * UPGRADE.income[plot.level - 1] * price.pay);
}

/** How much a shop draws customers: base appeal, weather, trend, price, synergy. */
export function shopAppeal(state, plotIndex) {
  const plot = state.plots[plotIndex];
  const def = SHOPS[plot.shop];
  let appeal = def.cap;
  appeal *= def[state.weather === 'rainy' ? 'rain' : 'sun'];
  if (plot.shop === state.trend) appeal *= 2;
  appeal *= PRICES[plot.price].draw;
  // Synergy: a different shop next door brings its crowd (+10% each); the same
  // kind next door splits it (-15% each). Shown on the shop card.
  const neighbours = [plotIndex - 1, plotIndex + 1];
  for (const n of neighbours) {
    if (n < 0 || n >= state.plots.length) continue;
    const other = state.plots[n];
    if (other.shop === null) continue;
    if (other.shop === plot.shop) appeal *= 0.85;
    else appeal *= 1.1;
  }
  return appeal;
}

/** The synergy line the shop card prints, so the player sees the maths. */
export function synergyText(state, plotIndex) {
  const plot = state.plots[plotIndex];
  let same = 0;
  let diff = 0;
  for (const n of [plotIndex - 1, plotIndex + 1]) {
    if (n < 0 || n >= state.plots.length) continue;
    const other = state.plots[n];
    if (other.shop === null) continue;
    if (other.shop === plot.shop) same += 1;
    else diff += 1;
  }
  if (same === 0 && diff === 0) return 'No neighbours yet';
  const parts = [];
  if (diff > 0) parts.push(`+${diff * 10}% neighbours`);
  if (same > 0) parts.push(`-${same * 15}% same kind`);
  return parts.join(' · ');
}

/** Build shop type `shopIndex` on empty plot `plotIndex`. Returns false if it cannot. */
export function buildShop(state, plotIndex, shopIndex) {
  const plot = state.plots[plotIndex];
  if (plot.shop !== null) return false;
  const def = SHOPS[shopIndex];
  if (state.cash < def.cost) return false;
  state.cash -= def.cost;
  plot.shop = shopIndex;
  plot.level = 1;
  plot.price = 1;
  plot.builtDay = state.day;
  plot.servedToday = 0;
  state.selectedPlot = plotIndex;
  state.selectedShop = shopIndex;
  awardMedal(state, 'first-shop');
  const built = state.plots.filter((p) => p.shop !== null).length;
  if (built >= 6) awardMedal(state, 'six-shops');
  if (built >= 12) awardMedal(state, 'full-street');
  const types = new Set(state.plots.map((p) => p.shop).filter((s) => s !== null));
  if (types.size >= 8) awardMedal(state, 'all-types');
  return true;
}

/** Raise a shop one level. Returns false when it is maxed or unaffordable. */
export function upgradeShop(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (plot.shop === null || plot.level >= 3) return false;
  const cost = upgradeCost(SHOPS[plot.shop], plot.level + 1);
  if (state.cash < cost) return false;
  state.cash -= cost;
  plot.level += 1;
  return true;
}

/** Cycle a shop's price: CHEAP → NORMAL → PRICEY → CHEAP. */
export function cyclePrice(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (plot.shop === null) return;
  plot.price = (plot.price + 1) % PRICES.length;
}

/** Tear a shop down; half its build cost comes back. */
export function demolishShop(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (plot.shop === null) return false;
  state.cash += Math.round(SHOPS[plot.shop].cost * 0.5);
  plot.shop = null;
  plot.level = 0;
  plot.price = 1;
  plot.servedToday = 0;
  return true;
}
