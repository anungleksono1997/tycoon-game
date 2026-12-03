// The money: one day ticks by in real time while customers buy, then the ledger
// closes the day — sales minus rent, upkeep, wages and any festival fee — and the
// profit streak multiplies a profitable day. A day that ends below $0 names
// exactly what bankrupted the street.
import {
  SEASON_DAYS, SHOPS, STREAK_CAP, WEATHER, WIN_NET_WORTH,
} from './config.js';
import { awardMedal, dailyCosts, netWorth, rollTrend, rollWeather, setDayBanner } from './state.js';

/** Advance the day clock one fixed step; returns 'dayEnd' when the day closes. */
export function stepDay(state, dt) {
  state.dayTime += dt;
  if (state.dayBannerTime > 0) state.dayBannerTime -= dt;
  if (state.dayTime >= 22) return 'dayEnd';
  return null;
}

/** Close the day: pay the bills, apply the streak, roll tomorrow, decide the season. */
export function closeDay(state) {
  const costs = dailyCosts(state);
  const bills = costs.rent + costs.upkeep + costs.wages + costs.festival;
  // The festival fee lands once, on the bill of the day it was booked.
  if (state.festivalBooked && !state.festivalPaid) state.festivalPaid = true;
  const profit = state.salesToday - bills;
  let streakMult = 1;
  let finalProfit = profit;
  if (profit > 0) {
    state.streak += 1;
    if (state.streak > state.bestStreak) state.bestStreak = state.streak;
    streakMult = Math.min(state.streak, STREAK_CAP);
    finalProfit = Math.round(profit * streakMult);
    if (state.streak >= 3) awardMedal(state, 'streak-3');
    if (state.streak >= 5) awardMedal(state, 'streak-5');
  } else {
    state.streak = 0;
  }
  // Sales already landed in cash during the day; now pay the bills, then add the
  // streak bonus (a profitable day's profit, multiplied, minus itself).
  state.cash -= bills;
  if (profit > 0) state.cash += finalProfit - profit;
  if (state.salesToday > state.bestDay) state.bestDay = state.salesToday;
  if (state.cash >= 5000) awardMedal(state, 'rich');

  // The ledger line the profit screen and the morning banner quote.
  const entry = {
    day: state.day,
    weather: state.weather,
    sales: state.salesToday,
    bills,
    rent: costs.rent,
    upkeep: costs.upkeep,
    wages: costs.wages,
    festival: costs.festival,
    profit,
    streakMult,
    finalProfit,
    cash: state.cash,
  };
  state.ledger.push(entry);
  state.lastDay = entry;

  // Festival verdict, at the close of the festival day itself: a sunny festival
  // day pays; a rainy one flops. The flag clears so tomorrow is ordinary again.
  if (state.festivalToday) {
    if (state.weather === 'rainy') {
      state.festivalResult = 'FESTIVAL FLOP — rain kept everyone home.';
    } else {
      state.festivalResult = 'FESTIVAL HIT — the street was packed!';
      awardMedal(state, 'festival-win');
    }
    state.festivalToday = false;
    state.festivalBooked = false;
    state.festivalPaid = false;
  }

  // Bankrupt: cash below zero names the cause, with the numbers.
  if (state.cash < 0) {
    state.over = true;
    state.won = false;
    state.bankruptDay = state.day;
    const biggest = costs.upkeep >= costs.rent && costs.upkeep >= costs.wages
      ? `upkeep $${costs.upkeep}`
      : costs.wages > costs.rent ? `wages $${costs.wages}` : `rent $${costs.rent}`;
    state.bankruptCause = state.salesToday === 0
      ? `NO SALES on day ${state.day} — no shop served a customer, but ${biggest} was still due.`
      : `Day ${state.day}: sales $${state.salesToday} could not cover ${biggest} + the rest of $${bills} in bills.`;
    return 'over';
  }

  // Season over: the ledger decides the win.
  if (state.day >= SEASON_DAYS) {
    state.over = true;
    const worth = netWorth(state);
    state.won = worth >= WIN_NET_WORTH;
    if (state.won) awardMedal(state, 'tycoon');
    return 'over';
  }

  // Tomorrow: fresh weather, fresh trend, festival if booked.
  state.day += 1;
  state.dayTime = 0;
  state.salesToday = 0;
  state.customersToday = 0;
  state.angryToday = 0;
  state.customers = [];
  for (const plot of state.plots) plot.servedToday = 0;
  rollWeather(state);
  rollTrend(state);
  state.festivalToday = state.festivalBooked;
  const fest = state.festivalToday ? ' · FESTIVAL TODAY!' : '';
  const result = state.festivalResult ? `${state.festivalResult} ` : '';
  state.festivalResult = '';
  setDayBanner(state, `${result}DAY ${state.day} — ${WEATHER[state.weather].name} · TREND: ${SHOPS[state.trend].name} (${state.trendReason})${fest}`);
  return 'nextDay';
}

/** Final score: net worth, plus 100 per medal, plus 50 per best-streak step. */
export function finalScore(state) {
  return netWorth(state) + state.medals.length * 100 + state.bestStreak * 50;
}
