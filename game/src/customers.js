// The customers: they walk in from the street's ends, pick a shop by its appeal,
// queue at its door, buy, and walk out happy — or leave angry when the queue is
// full. Every sale throws a coin that visibly flies to the shop, and a "+$N"
// float rises from the door.
import { PLOTS } from './config.js';
import { salePrice, shopAppeal, shopCapacity } from './shops.js';
import { awardMedal, spawnCustomer } from './state.js';

/** How many customers may queue at one door before the rest try another shop. */
const QUEUE_MAX = 4;
/** Seconds a customer browses inside before paying. */
const BROWSE_SECONDS = 0.8;
/** Walking speed multiplier while leaving. */
const LEAVE_SPEED = 1.4;

/** Pick a shop for a customer, weighted by appeal. Returns the plot index or -1.
 *  `exclude` skips one plot (a customer whose first choice was full tries another). */
export function chooseShop(state, exclude = -1) {
  let total = 0;
  const weights = [];
  for (let i = 0; i < state.plots.length; i += 1) {
    const plot = state.plots[i];
    if (plot.shop === null || i === exclude) {
      weights.push(0);
      continue;
    }
    const w = shopAppeal(state, i);
    weights.push(w);
    total += w;
  }
  if (total <= 0) return -1;
  let roll = state.random() * total;
  for (let i = 0; i < weights.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) return i;
  }
  return weights.length - 1;
}

/** Where a shop's door is: the plot edge facing the road. */
export function doorOf(plotIndex) {
  const plot = PLOTS[plotIndex];
  const onTop = plot.row === 0;
  return { x: plot.x + plot.w / 2, y: onTop ? plot.y + plot.h + 6 : plot.y - 6 };
}

/** How many customers are queued or browsing at this shop right now. */
export function queueAt(state, plotIndex) {
  let n = 0;
  for (const c of state.customers) {
    if (c.target === plotIndex && (c.phase === 'queue' || c.phase === 'browse')) n += 1;
  }
  return n;
}

/** A coin that flies from the customer to the shop's till. */
function throwCoin(state, fromX, fromY, toX, toY, amount) {
  state.coins.push({ x: fromX, y: fromY, tx: toX, ty: toY, t: 0, amount });
}

/** A rising "+$N" float above a shop. */
function addFloat(state, x, y, text, color) {
  state.floats.push({ x, y, text, color, t: 0 });
}

/** One customer buys: cash, counts, medal checks, coin and float. */
function completeSale(state, c) {
  const plot = state.plots[c.target];
  if (!plot || plot.shop === null) return;
  const amount = salePrice(state, plot);
  state.cash += amount;
  state.salesToday += amount;
  state.totalSales += amount;
  state.customersToday += 1;
  plot.servedToday += 1;
  // A served customer tells their friends: reputation recovers one point a sale.
  state.reputation = Math.min(100, state.reputation + 1);
  c.paid = amount;
  c.mood = 'happy';
  const door = doorOf(c.target);
  throwCoin(state, c.x, c.y - 14, door.x, door.y - 8, amount);
  addFloat(state, door.x, door.y - 18, `+$${amount}`, '#f2c531');
  awardMedal(state, 'first-sale');
  if (state.salesToday >= 1000) awardMedal(state, 'day-1000');
  if (state.salesToday >= 1500) awardMedal(state, 'day-1500');
}

/** A customer gives up: angry, reputation falls, a red float. */
function walkAwayAngry(state, c, reason) {
  c.mood = 'angry';
  c.phase = 'leave';
  c.wait = 0;
  state.angryToday += 1;
  state.reputation = Math.max(10, state.reputation - 2);
  addFloat(state, c.x, c.y - 22, reason, '#c94f4f');
}

/** Advance every customer one fixed step. */
export function stepCustomers(state, dt) {
  for (const c of state.customers) {
    if (c.phase === 'enter') {
      c.x += c.dir * c.speed * dt;
      if (c.x > 150 && c.x < 1130) {
        const target = chooseShop(state);
        if (target === -1) {
          // No shop yet: stroll on to the far end and leave.
          c.phase = 'leave';
        } else {
          c.target = target;
          c.want = state.plots[target].shop;
          c.phase = 'toShop';
        }
      }
    } else if (c.phase === 'toShop') {
      const door = doorOf(c.target);
      const dx = door.x - c.x;
      const dy = door.y - c.y;
      const dist = Math.hypot(dx, dy);
      const step = c.speed * dt;
      if (dist <= step) {
        c.x = door.x;
        c.y = door.y;
        const plot = state.plots[c.target];
        if (!plot || plot.shop === null) {
          walkAwayAngry(state, c, 'CLOSED!');
          continue;
        }
        if (queueAt(state, c.target) >= QUEUE_MAX || queueAt(state, c.target) + plot.servedToday >= shopCapacity(state, plot)) {
          // Full here — try another shop before giving up on the street.
          const alt = chooseShop(state, c.target);
          if (alt === -1) {
            walkAwayAngry(state, c, 'TOO BUSY!');
            continue;
          }
          c.target = alt;
          c.want = state.plots[alt].shop;
          continue;
        }
        c.phase = 'queue';
        c.wait = 0.3 + state.random() * 0.4;
      } else {
        c.x += (dx / dist) * step;
        c.y += (dy / dist) * step;
      }
    } else if (c.phase === 'queue') {
      c.wait -= dt;
      if (c.wait <= 0) {
        c.phase = 'browse';
        c.wait = BROWSE_SECONDS;
      }
    } else if (c.phase === 'browse') {
      c.wait -= dt;
      if (c.wait <= 0) {
        completeSale(state, c);
        c.phase = 'leave';
        c.dir = c.x < 640 ? -1 : 1;
      }
    } else if (c.phase === 'leave') {
      c.x += c.dir * c.speed * LEAVE_SPEED * dt;
      c.y += (c.y < 376 ? 1 : -1) * c.speed * 0.4 * dt;
    }
  }
  // Drop customers who walked off the street.
  state.customers = state.customers.filter((c) => c.x > 60 && c.x < 1220);

  // Coins fly to the till; floats rise and fade.
  for (const coin of state.coins) coin.t += dt * 2.2;
  state.coins = state.coins.filter((coin) => coin.t < 1);
  for (const f of state.floats) {
    f.t += dt;
    f.y -= 22 * dt;
  }
  state.floats = state.floats.filter((f) => f.t < 1.4);
}

/** Spawn customers for this step, from the day's traffic budget. */
export function stepSpawning(state, dt, traffic) {
  state.spawnIn -= dt;
  if (state.spawnIn > 0) return;
  const perSecond = traffic / 22;
  state.spawnIn = 1 / Math.max(0.2, perSecond);
  if (state.customers.length < 32) spawnCustomer(state);
}
