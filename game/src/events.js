// The town's moods: the festival gamble and the trend line. The festival is
// priced honestly — the odds are printed on the button before the player pays —
// and the trend line is the title screen's one-line weather report.
import { FESTIVAL_FEE, SHOPS } from './config.js';

/** The odds a booked festival pays off, as the game prints them. */
export const FESTIVAL_ODDS = '75% SUN · 25% RAIN';

/** The honest festival pitch, shown on the button before the player pays. */
export function festivalPitch(state) {
  if (state.festivalToday) return 'FESTIVAL TODAY — traffic ×1.6, enjoy it!';
  if (state.festivalBooked) return 'FESTIVAL BOOKED — traffic ×1.6 tomorrow if the sun holds.';
  if (state.day >= 30) return 'The season ends tonight — no festival left to book.';
  return `BOOK FESTIVAL $${FESTIVAL_FEE} — ${FESTIVAL_ODDS}. Sun: traffic ×1.6. Rain: flop, fee lost.`;
}

/** The trend line for the title screen: what the town wants today. */
export function trendLine(state) {
  return `Today the town wants ${SHOPS[state.trend].name} — ${state.trendReason}.`;
}

/** Book a festival for tomorrow: $150, charged on the booking day's bills — traffic ×1.6 if the sun holds. */
export function bookFestival(state) {
  if (state.festivalBooked || state.cash < FESTIVAL_FEE) return false;
  state.festivalBooked = true;
  state.festivalToday = false;
  return true;
}
