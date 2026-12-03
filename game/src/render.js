// Every pixel: the title brochure, the street with its shops and walking
// customers, the HUD strip (money centre, day right), the customer and staff
// panel, the build menu, the day ledger, and the profit screen that names
// exactly why the street went bankrupt. Layout is fixed, so the hit areas
// below are the same rectangles main.js tests clicks against.
import {
  FIELD, FONT, FONT_UI, MEDALS, PALETTE, PLOTS, PLOT_COUNT, ROAD, SEASON_DAYS,
  SHOPS, STAFF, UPGRADE, WEATHER, WIN_NET_WORTH,
} from './config.js';
import { netWorth } from './state.js';
import { salePrice, shopCapacity, shopAppeal, synergyText, upgradeCost } from './shops.js';
import { doorOf, queueAt } from './customers.js';
import { FESTIVAL_ODDS, festivalPitch, trendLine } from './events.js';
import { finalScore } from './economy.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** Fixed layout rectangles, shared with the click handling in main.js. */
export const LAYOUT = {
  hud: { x: 0, y: 0, w: 1280, h: 64 },
  leftPanel: { x: 8, y: 72, w: 134, h: 520 },
  buildBar: { x: 8, y: 600, w: 1264, h: 112 },
  festival: { x: 1116, y: 604, w: 156, h: 104 },
  modeClassic: { x: 430, y: 520, w: 200, h: 52 },
  modeDaily: { x: 650, y: 520, w: 200, h: 52 },
  titleStart: { x: 490, y: 584, w: 300, h: 56 },
};

/** The build card for shop `i` in the bottom bar. */
export function buildCardRect(i) {
  return { x: 8 + i * 138, y: 604, w: 132, h: 104 };
}

/** The staff hire/fire button for staff `i` in the left panel. */
export function staffRect(i) {
  return { x: 16, y: 322 + i * 52, w: 118, h: 44 };
}

/** The shop-panel buttons (upgrade / price / demolish) in the bottom bar. */
export function shopButtonRect(i) {
  return { x: 700 + i * 130, y: 640, w: 122, h: 56 };
}

function inRect(p, r) {
  return p && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

export function pointIn(rect, p) {
  return inRect(p, rect);
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, font = FONT_UI, align = 'left', weight = '') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function money(n) {
  const sign = n < 0 ? '-$' : '$';
  return sign + Math.abs(Math.round(n)).toLocaleString('en-US');
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  // The backing store is the logical field itself; CSS stretches it to the
  // window, so one field pixel is one canvas pixel and text stays crisp.
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;

  function fit() {
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  }

  function drawShopBody(plot, shop, def) {
    const x = plot.x;
    const y = plot.y;
    const w = plot.w;
    const h = plot.h;
    // Base: dark shopfront with a gold-trimmed awning.
    ctx.fillStyle = '#241f1a';
    ctx.fillRect(x + 6, y + 34, w - 12, h - 40);
    ctx.fillStyle = def.color;
    ctx.fillRect(x + 6, y + 34, w - 12, 10);
    ctx.fillStyle = def.dark;
    for (let i = 0; i < 5; i += 1) ctx.fillRect(x + 6 + i * 28, y + 44, 14, 12);
    // Sign board with the shop's three-letter mark.
    ctx.fillStyle = PALETTE.cream;
    rr(ctx, x + w / 2 - 30, y + 62, 60, 22, 4);
    ctx.fill();
    text(ctx, def.sign, x + w / 2, y + 78, 14, PALETTE.ink, FONT_UI, 'center', 'bold');
    // Distinct silhouette per type, drawn above the awning.
    ctx.fillStyle = def.color;
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 3;
    if (def.id === 'lemon') {
      ctx.beginPath();
      ctx.moveTo(x + 30, y + 34);
      ctx.lineTo(x + 75, y + 6);
      ctx.lineTo(x + 120, y + 34);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(x + 73, y + 34, 4, 4);
    } else if (def.id === 'flower') {
      for (let i = 0; i < 3; i += 1) {
        const fx = x + 38 + i * 37;
        ctx.beginPath();
        ctx.arc(fx, y + 16, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(fx - 2, y + 16, 4, 18);
      }
    } else if (def.id === 'bakery') {
      ctx.fillRect(x + 30, y + 14, 90, 20);
      ctx.fillRect(x + 108, y + 2, 12, 16);
      ctx.fillStyle = PALETTE.goldBright;
      ctx.beginPath();
      ctx.arc(x + 75, y + 24, 7, 0, Math.PI * 2);
      ctx.fill();
    } else if (def.id === 'toys') {
      ctx.beginPath();
      ctx.arc(x + 52, y + 18, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + 100, y + 32);
      ctx.lineTo(x + 112, y + 4);
      ctx.lineTo(x + 124, y + 32);
      ctx.closePath();
      ctx.fill();
    } else if (def.id === 'books') {
      for (let i = 0; i < 3; i += 1) ctx.fillRect(x + 42 + i * 4, y + 28 - i * 9, 66, 8);
    } else if (def.id === 'cafe') {
      ctx.beginPath();
      ctx.moveTo(x + 45, y + 10);
      ctx.lineTo(x + 105, y + 10);
      ctx.lineTo(x + 98, y + 34);
      ctx.lineTo(x + 52, y + 34);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + 112, y + 20, 8, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
    } else if (def.id === 'cinema') {
      ctx.beginPath();
      ctx.moveTo(x + 30, y + 34);
      ctx.lineTo(x + 75, y + 8);
      ctx.lineTo(x + 120, y + 34);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.goldBright;
      ctx.fillRect(x + 68, y + 14, 14, 14);
    } else if (def.id === 'jewel') {
      ctx.beginPath();
      ctx.moveTo(x + 75, y + 2);
      ctx.lineTo(x + 108, y + 18);
      ctx.lineTo(x + 92, y + 34);
      ctx.lineTo(x + 58, y + 34);
      ctx.lineTo(x + 42, y + 18);
      ctx.closePath();
      ctx.fill();
    }
    // Level stars and the day's served count.
    ctx.fillStyle = PALETTE.goldBright;
    for (let i = 0; i < shop.level; i += 1) {
      text(ctx, '★', x + 16 + i * 16, y + h - 8, 13, PALETTE.goldBright, FONT_UI, 'left');
    }
    text(ctx, `${shop.servedToday} sold`, x + w - 10, y + h - 8, 11, PALETTE.cream, FONT_UI, 'right');
  }

  function drawPlot(state, i) {
    const plot = PLOTS[i];
    const shop = state.plots[i];
    const selected = state.selectedPlot === i;
    const hover = state.hoverPlot === i;
    ctx.fillStyle = PALETTE.plotEmpty;
    ctx.fillRect(plot.x, plot.y, plot.w, plot.h);
    ctx.strokeStyle = selected ? PALETTE.goldBright : hover ? PALETTE.gold : PALETTE.plotBorder;
    ctx.lineWidth = selected ? 4 : 2;
    ctx.strokeRect(plot.x, plot.y, plot.w, plot.h);
    if (shop.shop === null) {
      text(ctx, '+ BUILD', plot.x + plot.w / 2, plot.y + 52, 15, PALETTE.dim, FONT_UI, 'center', 'bold');
      text(ctx, `PLOT ${i + 1}`, plot.x + plot.w / 2, plot.y + 72, 11, PALETTE.dim, FONT_UI, 'center');
      text(ctx, 'click to build', plot.x + plot.w / 2, plot.y + 92, 11, PALETTE.dim, FONT_UI, 'center');
    } else {
      const def = SHOPS[shop.shop];
      drawShopBody(plot, shop, def);
      // Queue dots at the door: how busy this shop is, at a glance.
      const door = doorOf(i);
      const q = queueAt(state, i);
      for (let k = 0; k < q; k += 1) {
        ctx.fillStyle = PALETTE.goldBright;
        ctx.beginPath();
        ctx.arc(door.x - 14 + k * 14, door.y + (plot.row === 0 ? 12 : -12), 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawCustomer(c, time) {
    const bob = Math.sin(time * 10 + c.id * 2) * 1.5;
    ctx.fillStyle = c.color;
    ctx.fillRect(c.x - 6, c.y - 12 + bob, 12, 14);
    ctx.fillStyle = '#e8c39a';
    ctx.beginPath();
    ctx.arc(c.x, c.y - 18 + bob, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(c.x - 6, c.y + 2 + bob, 4, 6);
    ctx.fillRect(c.x + 2, c.y + 2 + bob, 4, 6);
    if (c.mood === 'happy') {
      text(ctx, '✓', c.x + 9, c.y - 20, 12, PALETTE.green, FONT_UI, 'left', 'bold');
    } else if (c.mood === 'angry') {
      text(ctx, '!', c.x + 9, c.y - 20, 13, PALETTE.red, FONT_UI, 'left', 'bold');
    }
    if (c.want >= 0 && (c.phase === 'queue' || c.phase === 'browse')) {
      text(ctx, SHOPS[c.want].sign, c.x, c.y - 28, 10, c.color, FONT_UI, 'center', 'bold');
    }
  }

  function drawHud(state, best) {
    const hud = LAYOUT.hud;
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(hud.x, hud.y, hud.w, hud.h);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(0, 62, 1280, 2);
    // Left: reputation and today's expected traffic.
    text(ctx, `REP ${state.reputation}`, 16, 26, 14, PALETTE.cream, FONT_UI, 'left', 'bold');
    text(ctx, `${state.customersToday} served · ${state.angryToday} left angry`, 16, 46, 12, PALETTE.muted, FONT_UI, 'left');
    // Centre: the money, big and gold — red when the street is in the red.
    text(ctx, money(state.cash), 640, 38, 34, state.cash < 0 ? PALETTE.red : PALETTE.goldBright, FONT, 'center', 'bold');
    const streakLabel = state.streak > 1 ? `STREAK ×${Math.min(state.streak, 5)} — profit ×${Math.min(state.streak, 5)}` : state.streak === 1 ? 'STREAK ×1 — one good day' : 'NO STREAK — a profitable day starts one';
    text(ctx, streakLabel, 640, 56, 11, state.streak > 1 ? PALETTE.green : PALETTE.muted, FONT_UI, 'center', 'bold');
    // Right: day, weather, and how far the street is from its goal.
    text(ctx, `DAY ${state.day}/${SEASON_DAYS}`, 1264, 22, 15, PALETTE.cream, FONT_UI, 'right', 'bold');
    const w = WEATHER[state.weather];
    text(ctx, `${w.name} · goal ${money(WIN_NET_WORTH)} net worth`, 1264, 38, 12, w.color, FONT_UI, 'right');
    const toGo = Math.max(0, WIN_NET_WORTH - netWorth(state));
    text(ctx, `NET WORTH ${money(netWorth(state))} · ${money(toGo)} TO GO`, 1264, 54, 12, PALETTE.goldBright, FONT_UI, 'right');
    // Day banner under the HUD.
    if (state.dayBannerTime > 0 && state.dayBanner) {
      ctx.font = 'bold 13px system-ui, -apple-system, "Segoe UI", sans-serif';
      const bw = ctx.measureText(state.dayBanner).width + 28;
      ctx.fillStyle = 'rgba(34,31,28,0.92)';
      rr(ctx, 640 - bw / 2, 72, bw, 26, 6);
      ctx.fill();
      text(ctx, state.dayBanner, 640, 90, 13, PALETTE.goldBright, FONT_UI, 'center', 'bold');
    }
  }

  function drawLeftPanel(state, best) {
    const p = LAYOUT.leftPanel;
    ctx.fillStyle = 'rgba(34,31,28,0.94)';
    rr(ctx, p.x, p.y, p.w, p.h, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    rr(ctx, p.x, p.y, p.w, p.h, 8);
    ctx.stroke();
    text(ctx, 'CUSTOMERS', p.x + 10, p.y + 20, 12, PALETTE.goldBright, FONT_UI, 'left', 'bold');
    const walkers = state.customers.slice(0, 6);
    walkers.forEach((c, i) => {
      const y = p.y + 42 + i * 30;
      ctx.fillStyle = c.color;
      ctx.beginPath();
      ctx.arc(p.x + 16, y - 4, 6, 0, Math.PI * 2);
      ctx.fill();
      const want = c.want >= 0 ? SHOPS[c.want].name : 'BROWSING';
      text(ctx, c.name, p.x + 28, y, 12, PALETTE.cream, FONT_UI, 'left', 'bold');
      text(ctx, want, p.x + 28, y + 12, 10, c.mood === 'angry' ? PALETTE.red : PALETTE.muted, FONT_UI, 'left');
    });
    if (walkers.length === 0) text(ctx, 'No one on the', p.x + 10, p.y + 46, 11, PALETTE.muted, FONT_UI, 'left');
    if (walkers.length === 0) text(ctx, 'street yet…', p.x + 10, p.y + 62, 11, PALETTE.muted, FONT_UI, 'left');
    text(ctx, 'STAFF', p.x + 10, p.y + 238, 12, PALETTE.goldBright, FONT_UI, 'left', 'bold');
    STAFF.forEach((s, i) => {
      const r = staffRect(i);
      const hired = state.staff.some((h) => h.id === s.id);
      ctx.fillStyle = hired ? s.color : '#3a352f';
      rr(ctx, r.x, r.y, r.w, r.h, 6);
      ctx.fill();
      text(ctx, hired ? `✓ ${s.name}` : `HIRE ${s.name}`, r.x + 8, r.y + 17, 11, PALETTE.cream, FONT_UI, 'left', 'bold');
      text(ctx, `$${s.wage}/day · ${s.blurb}`, r.x + 8, r.y + 33, 9, PALETTE.cream, FONT_UI, 'left');
    });
    // Mini ledger: yesterday's numbers, always visible.
    text(ctx, 'LEDGER', p.x + 10, p.y + 368, 12, PALETTE.goldBright, FONT_UI, 'left', 'bold');
    if (state.lastDay) {
      const d = state.lastDay;
      text(ctx, `Day ${d.day}: sales ${money(d.sales)}`, p.x + 10, p.y + 388, 11, PALETTE.cream, FONT_UI, 'left');
      text(ctx, `bills ${money(-d.bills)}`, p.x + 10, p.y + 404, 11, PALETTE.muted, FONT_UI, 'left');
      text(ctx, `profit ${money(d.finalProfit)}`, p.x + 10, p.y + 420, 11, d.finalProfit >= 0 ? PALETTE.green : PALETTE.red, FONT_UI, 'left');
      text(ctx, `cash now ${money(state.cash)}`, p.x + 10, p.y + 436, 11, PALETTE.cream, FONT_UI, 'left');
    } else {
      text(ctx, 'Day 1: no sales yet.', p.x + 10, p.y + 388, 11, PALETTE.muted, FONT_UI, 'left');
      text(ctx, 'Build a shop and', p.x + 10, p.y + 404, 11, PALETTE.muted, FONT_UI, 'left');
      text(ctx, 'the coins roll in.', p.x + 10, p.y + 420, 11, PALETTE.muted, FONT_UI, 'left');
    }
    text(ctx, `BEST ${money(best)}`, p.x + 10, p.y + 500, 11, PALETTE.muted, FONT_UI, 'left');
  }

  function drawBuildBar(state) {
    const bar = LAYOUT.buildBar;
    ctx.fillStyle = 'rgba(34,31,28,0.94)';
    rr(ctx, bar.x, bar.y, bar.w, bar.h, 8);
    ctx.fill();
    const sel = state.selectedPlot >= 0 ? state.plots[state.selectedPlot] : null;
    if (state.selectedPlot >= 0 && sel && sel.shop === null) {
      text(ctx, `BUILD ON PLOT ${state.selectedPlot + 1} — click a shop, or press 1–8`, bar.x + 12, bar.y + 18, 12, PALETTE.goldBright, FONT_UI, 'left', 'bold');
      SHOPS.forEach((def, i) => {
        const r = buildCardRect(i);
        const afford = state.cash >= def.cost;
        ctx.fillStyle = afford ? def.color : '#4a4238';
        rr(ctx, r.x, r.y + 16, r.w, r.h - 16, 6);
        ctx.fill();
        ctx.fillStyle = afford ? PALETTE.ink : PALETTE.muted;
        text(ctx, `${i + 1} ${def.name}`, r.x + 8, r.y + 36, 12, afford ? PALETTE.ink : PALETTE.muted, FONT_UI, 'left', 'bold');
        text(ctx, `$${def.cost} · $${def.price}/sale`, r.x + 8, r.y + 54, 11, afford ? PALETTE.ink : PALETTE.muted, FONT_UI, 'left');
        text(ctx, `cap ${def.cap}/day · upkeep $${def.upkeep}`, r.x + 8, r.y + 70, 10, afford ? PALETTE.ink : PALETTE.muted, FONT_UI, 'left');
        if (state.trend === i) text(ctx, '★ TREND ×2', r.x + 8, r.y + 86, 10, afford ? PALETTE.ink : PALETTE.muted, FONT_UI, 'left', 'bold');
        else if (def.sun > 1.2 && state.weather === 'sunny') text(ctx, '☀ loves sun', r.x + 8, r.y + 86, 10, afford ? PALETTE.ink : PALETTE.muted, FONT_UI, 'left');
        else if (def.rain > 1.2 && state.weather === 'rainy') text(ctx, '☂ loves rain', r.x + 8, r.y + 86, 10, afford ? PALETTE.ink : PALETTE.muted, FONT_UI, 'left');
      });
    } else if (state.selectedPlot >= 0 && sel && sel.shop !== null) {
      const def = SHOPS[sel.shop];
      const price = ['CHEAP', 'NORMAL', 'PRICEY'][sel.price];
      text(ctx, `${def.name} — LEVEL ${sel.level} · ${price} · ${money(salePrice(state, sel))}/sale · cap ${shopCapacity(state, sel)}/day`, bar.x + 12, bar.y + 18, 12, PALETTE.goldBright, FONT_UI, 'left', 'bold');
      text(ctx, `Appeal ${Math.round(shopAppeal(state, state.selectedPlot))} · ${synergyText(state, state.selectedPlot)} · served ${sel.servedToday} today`, bar.x + 12, bar.y + 38, 12, PALETTE.cream, FONT_UI, 'left');
      text(ctx, `Weather: sun ×${def.sun} · rain ×${def.rain}${sel.shop === state.trend ? ' · TREND ×2 today' : ''}`, bar.x + 12, bar.y + 58, 12, PALETTE.muted, FONT_UI, 'left');
      const buttons = ['UPGRADE', 'PRICE', 'DEMOLISH'];
      buttons.forEach((label, i) => {
        const r = shopButtonRect(i);
        let cost = '';
        if (i === 0) cost = sel.level >= 3 ? 'MAX' : `$${upgradeCost(def, sel.level + 1)}`;
        if (i === 1) cost = 'cycle';
        if (i === 2) cost = `+$${Math.round(def.cost * 0.5)}`;
        ctx.fillStyle = i === 2 ? '#5e1a1a' : def.color;
        rr(ctx, r.x, r.y, r.w, r.h, 6);
        ctx.fill();
        text(ctx, label, r.x + r.w / 2, r.y + 22, 12, PALETTE.cream, FONT_UI, 'center', 'bold');
        text(ctx, cost, r.x + r.w / 2, r.y + 42, 11, PALETTE.cream, FONT_UI, 'center');
      });
      text(ctx, 'Keys: U upgrade · C price · X demolish', bar.x + 12, bar.y + 96, 11, PALETTE.muted, FONT_UI, 'left');
      text(ctx, festivalPitch(state), bar.x + 12, bar.y + 78, 11, PALETTE.muted, FONT_UI, 'left');
    } else {
      text(ctx, 'CLICK AN EMPTY PLOT TO BUILD — or a shop to manage it', bar.x + 12, bar.y + 22, 13, PALETTE.cream, FONT_UI, 'left', 'bold');
      text(ctx, 'Each shop draws its own crowd. Weather, trend and neighbours change who comes. A profitable day starts a STREAK that multiplies the next profit.', bar.x + 12, bar.y + 44, 12, PALETTE.muted, FONT_UI, 'left');
      text(ctx, `Today: ${WEATHER[state.weather].name} · trend ${SHOPS[state.trend].name} ×2 · ${state.customersToday} served so far`, bar.x + 12, bar.y + 64, 12, PALETTE.cream, FONT_UI, 'left');
      text(ctx, 'Space pause · S speed · F festival · R restart · M sound', bar.x + 12, bar.y + 96, 11, PALETTE.muted, FONT_UI, 'left');
    }
    // Festival button, always on the right of the bar.
    const f = LAYOUT.festival;
    ctx.fillStyle = state.festivalToday ? PALETTE.green : state.festivalBooked ? PALETTE.green : PALETTE.gold;
    rr(ctx, f.x, f.y, f.w, f.h, 8);
    ctx.fill();
    text(ctx, state.festivalToday ? 'FESTIVAL!' : state.festivalBooked ? 'FESTIVAL!' : 'FESTIVAL', f.x + f.w / 2, f.y + 26, 15, PALETTE.ink, FONT_UI, 'center', 'bold');
    text(ctx, state.festivalToday ? 'TODAY — the street' : state.festivalBooked ? 'booked for' : '$150 · press F', f.x + f.w / 2, f.y + 46, 11, PALETTE.ink, FONT_UI, 'center');
    text(ctx, state.festivalToday ? 'is packed ×1.6' : state.festivalBooked ? 'tomorrow' : FESTIVAL_ODDS, f.x + f.w / 2, f.y + 64, 11, PALETTE.ink, FONT_UI, 'center');
    text(ctx, state.festivalToday ? 'enjoy it!' : state.festivalBooked ? 'traffic ×1.6' : 'sun: ×1.6 traffic', f.x + f.w / 2, f.y + 82, 11, PALETTE.ink, FONT_UI, 'center');
  }

  function drawStreet(state, time) {
    // Sky and sun.
    const grad = ctx.createLinearGradient(0, 64, 0, 600);
    grad.addColorStop(0, PALETTE.skyTop);
    grad.addColorStop(1, PALETTE.sky);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 64, 1280, 536);
    if (state.weather === 'sunny') {
      ctx.fillStyle = PALETTE.goldBright;
      ctx.beginPath();
      ctx.arc(1180, 130, 34, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // A grey cloud instead of the sun when the weather turns.
      ctx.fillStyle = '#b8b2a4';
      ctx.beginPath();
      ctx.arc(1160, 130, 24, 0, Math.PI * 2);
      ctx.arc(1188, 122, 28, 0, Math.PI * 2);
      ctx.arc(1210, 134, 20, 0, Math.PI * 2);
      ctx.fill();
    }
    if (state.weather === 'rainy') {
      ctx.fillStyle = 'rgba(111,159,216,0.25)';
      ctx.fillRect(0, 64, 1280, 536);
    }
    // Deco sunburst behind the street.
    ctx.strokeStyle = 'rgba(212,160,23,0.25)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 12; i += 1) {
      const a = (Math.PI * i) / 12;
      ctx.beginPath();
      ctx.moveTo(640, 600);
      ctx.lineTo(640 + Math.cos(a) * 560, 600 - Math.sin(a) * 480);
      ctx.stroke();
    }
    // Road with gold dashes.
    ctx.fillStyle = PALETTE.road;
    ctx.fillRect(ROAD.x, ROAD.y, ROAD.w, ROAD.h);
    ctx.fillStyle = PALETTE.roadLine;
    for (let x = ROAD.x + 10; x < ROAD.x + ROAD.w; x += 46) ctx.fillRect(x, ROAD.y + ROAD.h / 2 - 2, 26, 4);
    // Plots, upper row first so the road overlaps nothing.
    for (let i = 0; i < PLOT_COUNT; i += 1) drawPlot(state, i);
    // Customers walk the road.
    for (const c of state.customers) drawCustomer(c, time);
    // Coins fly to the tills.
    for (const coin of state.coins) {
      const x = coin.x + (coin.tx - coin.x) * coin.t;
      const y = coin.y + (coin.ty - coin.y) * coin.t - Math.sin(coin.t * Math.PI) * 30;
      ctx.fillStyle = PALETTE.goldBright;
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1;
      ctx.stroke();
      text(ctx, '$', x, y + 4, 10, PALETTE.ink, FONT_UI, 'center', 'bold');
    }
    // Rising floats.
    for (const f of state.floats) {
      ctx.globalAlpha = Math.max(0, 1 - f.t / 1.4);
      text(ctx, f.text, f.x, f.y, 14, f.color, FONT_UI, 'center', 'bold');
      ctx.globalAlpha = 1;
    }
    // Rain streaks on rainy days.
    if (state.weather === 'rainy') {
      ctx.strokeStyle = 'rgba(111,159,216,0.7)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 40; i += 1) {
        const rx = ((i * 173 + time * 300) % 1280);
        const ry = ((i * 97 + time * 500) % 536) + 64;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 4, ry + 12);
        ctx.stroke();
      }
    }
  }

  function drawTitle(state, best) {
    ctx.fillStyle = PALETTE.sky;
    ctx.fillRect(0, 0, 1280, 720);
    // Deco frame.
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, 1232, 672);
    ctx.lineWidth = 1;
    ctx.strokeRect(36, 36, 1208, 648);
    // Sunburst.
    ctx.strokeStyle = 'rgba(212,160,23,0.18)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 16; i += 1) {
      const a = Math.PI + (Math.PI * i) / 15;
      ctx.beginPath();
      ctx.moveTo(640, 210);
      ctx.lineTo(640 + Math.cos(a) * 620, 210 + Math.sin(a) * 200);
      ctx.stroke();
    }
    text(ctx, 'MAKE.FUN PRESENTS', 640, 92, 15, PALETTE.dim, FONT_UI, 'center', 'bold');
    text(ctx, 'GOLD STREET', 640, 200, 96, PALETTE.ink, FONT, 'center', 'bold');
    text(ctx, 'A MARKET-STREET TYCOON', 640, 232, 20, PALETTE.gold, FONT_UI, 'center', 'bold');
    // The one rule.
    text(ctx, 'BUY SHOPS · SERVE CUSTOMERS · DON’T GO BROKE', 640, 292, 24, PALETTE.ink, FONT, 'center', 'bold');
    text(ctx, `Reach ${money(WIN_NET_WORTH)} net worth by Day ${SEASON_DAYS} — or the street takes it all back.`, 640, 322, 15, PALETTE.dim, FONT_UI, 'center');
    // The brochure numbers.
    const nums = '8 SHOPS · 12 PLOTS · 3 WEATHERS · 12 MEDALS · 2 MODES';
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, 640 - 300, 348, 600, 40, 8);
    ctx.fill();
    text(ctx, nums, 640, 374, 15, PALETTE.goldBright, FONT_UI, 'center', 'bold');
    // How it pays.
    text(ctx, 'Profitable days in a row build a STREAK that multiplies your profit — ×2, ×3, up to ×5.', 640, 420, 14, PALETTE.ink, FONT_UI, 'center');
    text(ctx, 'One bad day resets it. A $150 FESTIVAL packs the street ×1.6 if the sun holds — and flops in the rain.', 640, 444, 14, PALETTE.ink, FONT_UI, 'center');
    text(ctx, trendLine(state), 640, 468, 14, PALETTE.ink, FONT_UI, 'center', 'bold');
    // Modes.
    const modes = [
      { rect: LAYOUT.modeClassic, label: 'CLASSIC', sub: 'a fresh street' },
      { rect: LAYOUT.modeDaily, label: 'DAILY SEED', sub: 'one street a day' },
    ];
    modes.forEach((m, i) => {
      const active = (i === 0 && state.mode === 'classic') || (i === 1 && state.mode === 'daily');
      ctx.fillStyle = active ? PALETTE.gold : PALETTE.panel;
      rr(ctx, m.rect.x, m.rect.y, m.rect.w, m.rect.h, 8);
      ctx.fill();
      text(ctx, m.label, m.rect.x + m.rect.w / 2, m.rect.y + 22, 15, active ? PALETTE.ink : PALETTE.cream, FONT_UI, 'center', 'bold');
      text(ctx, m.sub, m.rect.x + m.rect.w / 2, m.rect.y + 42, 11, active ? PALETTE.ink : PALETTE.muted, FONT_UI, 'center');
    });
    // Start button.
    const s = LAYOUT.titleStart;
    ctx.fillStyle = PALETTE.goldBright;
    rr(ctx, s.x, s.y, s.w, s.h, 10);
    ctx.fill();
    text(ctx, 'OPEN THE STREET', s.x + s.w / 2, s.y + 36, 20, PALETTE.ink, FONT_UI, 'center', 'bold');
    text(ctx, 'Click a plot to build · 1–8 build · U upgrade · C price · F festival · Space pause · S speed · R restart', 640, 678, 12, PALETTE.dim, FONT_UI, 'center');
    if (best > 0) text(ctx, `BEST NET WORTH ${money(best)}`, 640, 658, 13, PALETTE.dim, FONT_UI, 'center', 'bold');
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(34,31,28,0.96)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    ctx.strokeRect(180, 40, 920, 640);
    const worth = netWorth(state);
    if (state.won) {
      text(ctx, '★ GOLD STREET FESTIVAL ★', 640, 110, 40, PALETTE.goldBright, FONT, 'center', 'bold');
      text(ctx, `The street is yours — ${money(WIN_NET_WORTH)} net worth on Day ${SEASON_DAYS}.`, 640, 146, 16, PALETTE.cream, FONT_UI, 'center');
    } else {
      text(ctx, 'BANKRUPT', 640, 110, 48, PALETTE.red, FONT, 'center', 'bold');
      text(ctx, 'The street takes it all back.', 640, 146, 16, PALETTE.cream, FONT_UI, 'center');
    }
    // WHY YOU WENT BANKRUPT — the cause, named, with the numbers.
    if (!state.won && state.bankruptCause) {
      text(ctx, 'WHY YOU WENT BANKRUPT', 640, 190, 16, PALETTE.red, FONT_UI, 'center', 'bold');
      const words = state.bankruptCause.split(' ');
      let line = '';
      let y = 214;
      for (const word of words) {
        if ((line + ' ' + word).trim().length > 78) {
          text(ctx, line.trim(), 640, y, 14, PALETTE.cream, FONT_UI, 'center');
          line = word;
          y += 20;
        } else line += ' ' + word;
      }
      if (line.trim()) text(ctx, line.trim(), 640, y, 14, PALETTE.cream, FONT_UI, 'center');
    }
    // The ledger: the season's days, and the totals.
    text(ctx, 'SEASON LEDGER', 640, 280, 16, PALETTE.goldBright, FONT_UI, 'center', 'bold');
    const rows = state.ledger.slice(-6);
    let y = 306;
    text(ctx, 'DAY   WEATHER    SALES      BILLS      PROFIT     CASH', 640, y, 12, PALETTE.muted, FONT_UI, 'center', 'bold');
    y += 22;
    for (const d of rows) {
      const line = `${String(d.day).padStart(2, ' ')}    ${d.weather.padEnd(7, ' ')}  ${money(d.sales).padStart(8, ' ')}  ${money(-d.bills).padStart(8, ' ')}  ${money(d.finalProfit).padStart(8, ' ')}  ${money(d.cash).padStart(8, ' ')}`;
      text(ctx, line, 640, y, 13, PALETTE.cream, 'ui-monospace, monospace', 'center');
      y += 20;
    }
    y += 8;
    text(ctx, `TOTAL SALES ${money(state.totalSales)} · BEST DAY ${money(state.bestDay)} · BEST STREAK ×${state.bestStreak}`, 640, y, 13, PALETTE.cream, FONT_UI, 'center');
    y += 22;
    if (state.ledger.length > 0) {
      const bestEntry = state.ledger.reduce((a, b) => (b.finalProfit > a.finalProfit ? b : a), state.ledger[0]);
      const raw = bestEntry.sales - bestEntry.bills;
      if (raw > 0) {
        const mult = Math.round(bestEntry.finalProfit / raw);
        text(ctx, `STREAK MATH — DAY ${bestEntry.day}: ${money(raw)} PROFIT ×${mult} STREAK = ${money(bestEntry.finalProfit)}`, 640, y, 13, PALETTE.green, FONT_UI, 'center');
      }
    }
    y += 26;
    text(ctx, `FINAL SCORE ${finalScore(state).toLocaleString('en-US')}  ·  NET WORTH ${money(worth)}  ·  BEST ${money(best)}`, 640, y, 15, PALETTE.goldBright, FONT_UI, 'center', 'bold');
    // Medals earned.
    y += 34;
    text(ctx, `MEDALS ${state.medals.length}/${MEDALS.length}`, 640, y, 14, PALETTE.goldBright, FONT_UI, 'center', 'bold');
    y += 22;
    const earned = MEDALS.filter((m) => state.medals.includes(m.id));
    const names = earned.map((m) => m.name).join('  ·  ') || 'None yet — the street was not kind.';
    text(ctx, names, 640, y, 12, PALETTE.cream, FONT_UI, 'center');
    y += 40;
    text(ctx, 'Press R or click to open a new street.', 640, y, 14, PALETTE.muted, FONT_UI, 'center');
  }

  function drawPaused(state) {
    ctx.fillStyle = 'rgba(34,31,28,0.75)';
    ctx.fillRect(0, 0, 1280, 720);
    text(ctx, 'PAUSED', 640, 330, 48, PALETTE.goldBright, FONT, 'center', 'bold');
    text(ctx, 'Space to resume · R to restart', 640, 372, 16, PALETTE.cream, FONT_UI, 'center');
  }

  function draw(state, screen, best, time) {
    fit();
    if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
      return;
    }
    drawStreet(state, time);
    drawLeftPanel(state, best);
    drawBuildBar(state);
    drawHud(state, best);
    if (screen === SCREEN_OVER) drawOver(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused(state);
  }

  return { draw, layout: LAYOUT };
}
