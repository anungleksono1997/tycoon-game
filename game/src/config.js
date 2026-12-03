// GOLD STREET — every tuning number, shop, weather, medal and colour in one place.
// The street is a fixed 1280x720 logical area; the renderer scales it to the window,
// so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds of real play in one business day at speed 1. */
export const DAY_SECONDS = 22;

/** The season: survive this many days, then the ledger decides win or loss. */
export const SEASON_DAYS = 30;

/** Net worth (cash + 70% of shop build cost) that wins the season. */
export const WIN_NET_WORTH = 10000;

/** Cash you open the street with. */
export const START_CASH = 500;

/** Daily ground rent for the street, before any shop's own upkeep. */
export const DAILY_RENT = 25;

/** Festival fee, paid when you book one; a sunny festival day packs the street ×1.6. */
export const FESTIVAL_FEE = 150;

/** Streak cap: consecutive profitable days multiply that day's profit, up to this. */
export const STREAK_CAP = 5;

/** Reputation starts here; traffic scales with it, and angry customers cost it. */
export const START_REPUTATION = 70;

/** How many plots the street holds: two rows of six, road between them. */
export const PLOT_COUNT = 12;

/** Plot rectangles, in field coordinates: upper row y=150, lower row y=470. */
export const PLOTS = [];
for (let row = 0; row < 2; row += 1) {
  for (let col = 0; col < 6; col += 1) {
    PLOTS.push({ x: 150 + col * 172, y: row === 0 ? 150 : 470, w: 150, h: 120, row, col });
  }
}

/** The road customers walk along, between the two rows of plots. */
export const ROAD = { x: 130, y: 318, w: 1020, h: 116 };

/** The eight shop types. cost: build price. price: dollars per sale at Normal.
 *  cap: customers served a day at level 1. upkeep: dollars a day at level 1.
 *  sun/rain: demand multipliers in that weather. trend: what the town says when it is hot. */
export const SHOPS = [
  { id: 'lemon', name: 'LEMONADE', cost: 60, price: 4, cap: 14, upkeep: 4, sun: 1.6, rain: 0.5, color: '#f2c531', dark: '#8a6d00', sign: 'LEM', trend: 'a heatwave hits town' },
  { id: 'flower', name: 'FLOWERS', cost: 150, price: 7, cap: 12, upkeep: 8, sun: 1.3, rain: 0.8, color: '#e86aa8', dark: '#7c2d52', sign: 'FLW', trend: 'a wedding is coming' },
  { id: 'bakery', name: 'BAKERY', cost: 300, price: 9, cap: 16, upkeep: 14, sun: 1.0, rain: 1.1, color: '#d98a3d', dark: '#6e3f0e', sign: 'BRD', trend: 'fresh bread is the talk' },
  { id: 'toys', name: 'TOY SHOP', cost: 500, price: 14, cap: 13, upkeep: 20, sun: 1.1, rain: 1.2, color: '#4fa8e8', dark: '#174a73', sign: 'TOY', trend: 'a toy fair is in town' },
  { id: 'books', name: 'BOOKS', cost: 800, price: 16, cap: 11, upkeep: 26, sun: 0.9, rain: 1.4, color: '#7a6fd0', dark: '#332a6e', sign: 'BOK', trend: 'a novel everyone quotes' },
  { id: 'cafe', name: 'CAFÉ', cost: 1200, price: 18, cap: 18, upkeep: 38, sun: 1.2, rain: 1.3, color: '#3fae8a', dark: '#14503d', sign: 'CAF', trend: 'coffee morning rush' },
  { id: 'cinema', name: 'CINEMA', cost: 1800, price: 22, cap: 20, upkeep: 55, sun: 0.7, rain: 1.7, color: '#c94f4f', dark: '#5e1a1a', sign: 'CIN', trend: 'a premiere tonight' },
  { id: 'jewel', name: 'JEWELRY', cost: 2600, price: 45, cap: 7, upkeep: 80, sun: 1.0, rain: 1.0, color: '#9b7ede', dark: '#3d2a6e', sign: 'GEM', trend: 'an anniversary season' },
];

/** Upgrade multipliers per level (level 1 is the base). */
export const UPGRADE = { cap: [1, 1.6, 2.4], income: [1, 1.35, 1.8], cost: [0, 0.8, 1.6] };

/** Price levels: what the customer pays, and how many still come. */
export const PRICES = [
  { id: 'cheap', name: 'CHEAP', pay: 0.7, draw: 1.5 },
  { id: 'normal', name: 'NORMAL', pay: 1.0, draw: 1.0 },
  { id: 'pricey', name: 'PRICEY', pay: 1.6, draw: 0.55 },
];

/** Weather: traffic multiplier, and the chance it follows a festival booking. */
export const WEATHER = {
  sunny: { name: 'SUNNY', traffic: 1.25, color: '#f2c531', chance: 0.45 },
  cloudy: { name: 'CLOUDY', traffic: 1.0, color: '#b8b2a4', chance: 0.3 },
  rainy: { name: 'RAINY', traffic: 0.7, color: '#6f9fd8', chance: 0.25 },
};

/** Staff for hire: one of each at most, wages a day, what they do. */
export const STAFF = [
  { id: 'runner', name: 'RUNNER', wage: 20, blurb: '+20% shop capacity', color: '#3fae8a' },
  { id: 'marketer', name: 'MARKETER', wage: 35, blurb: '+30% foot traffic', color: '#e86aa8' },
];

/** Customer first names, drawn in seed order so replays match. */
export const NAMES = [
  'Maya', 'Dimas', 'Sinta', 'Raka', 'Laras', 'Bimo', 'Nadia', 'Fajar', 'Rani', 'Eko',
  'Putri', 'Agus', 'Dewi', 'Joko', 'Tari', 'Rizky', 'Ayu', 'Budi', 'Sari', 'Andi',
  'Lina', 'Hendra', 'Ratna', 'Yoga', 'Intan', 'Dedi', 'Wulan', 'Rudi', 'Fitri', 'Arif',
];

/** Medals: id, name, and the line shown when earned. */
export const MEDALS = [
  { id: 'first-sale', name: 'FIRST SALE', line: 'Your first customer paid.' },
  { id: 'first-shop', name: 'FIRST SHOP', line: 'The street has a shop.' },
  { id: 'six-shops', name: 'SIX SHOPS', line: 'Half the street is built.' },
  { id: 'full-street', name: 'FULL STREET', line: 'All 12 plots are built.' },
  { id: 'all-types', name: 'ALL 8 TYPES', line: 'Every kind of shop, one street.' },
  { id: 'day-1000', name: '$1,000 DAY', line: 'A thousand dollars in one day.' },
  { id: 'day-1500', name: '$1,500 DAY', line: 'A day worth fifteen hundred.' },
  { id: 'streak-3', name: 'STREAK ×3', line: 'Three profitable days in a row.' },
  { id: 'streak-5', name: 'STREAK ×5', line: 'Five profitable days in a row.' },
  { id: 'festival-win', name: 'FESTIVAL WIN', line: 'A sunny festival paid off.' },
  { id: 'rich', name: 'RICH', line: '$5,000 cash in hand.' },
  { id: 'tycoon', name: 'TYCOON', line: '$10,000 net worth. The street is yours.' },
];

/** Art-deco gold on charcoal and cream: high contrast, readable at 768x480. */
export const PALETTE = {
  sky: '#f6e8c8',
  skyTop: '#e8d5a4',
  street: '#2e2a26',
  road: '#3a352f',
  roadLine: '#d4a017',
  plotEmpty: '#d9c9a0',
  plotBorder: '#8a7a52',
  panel: '#221f1c',
  panelEdge: '#d4a017',
  gold: '#d4a017',
  goldBright: '#f2c531',
  cream: '#f6e8c8',
  ink: '#221f1c',
  muted: '#a89a7c',
  red: '#c94f4f',
  green: '#3fae8a',
  blue: '#4fa8e8',
  text: '#f6e8c8',
  dim: '#8a7a52',
};

/** System font stack only — no webfont, no network. */
export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best net worth is kept between visits (this browser only). */
export const BEST_KEY = 'gold-street.best';
