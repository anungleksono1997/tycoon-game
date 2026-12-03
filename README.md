# Gold Street — a market-street tycoon

[![make.fun bounty](https://make.fun/badge/best-tycoon-game-20261203-0400.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400)
[![rank](https://make.fun/badge/best-tycoon-game-20261203-0400/anungleksono1997/tycoon-game/rank.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400)
[![reward](https://make.fun/badge/best-tycoon-game-20261203-0400/anungleksono1997/tycoon-game/reward.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400)

An original tycoon game built for the [make.fun "Make the best tycoon game" bounty](https://make.fun/bounty/best-tycoon-game-20261203-0400). Buy shops on a 12-plot street, serve named customers who walk in off the road, and do not go broke — in a desktop browser from static files, no network requests, no build step.

## The one rule

**BUY SHOPS · SERVE CUSTOMERS · DON'T GO BROKE.** Profitable days in a row build a STREAK that multiplies your profit (×2, ×3, up to ×5); one bad day resets it.

**To win:** reach $10,000 net worth by the end of Day 30 — the Gold Street Festival lights up and the season is yours.

## How to play

Open `game/index.html` in a desktop browser, or serve the folder with any static server, e.g. `python3 -m http.server` from `game/`.

- **Build:** click an empty plot, then click a shop in the bottom bar (or press 1–8). Each of the 8 shop types has its own cost, price per sale, daily capacity and upkeep — and its own weather: lemonade loves sun, cinemas love rain.
- **Manage:** click a built shop to upgrade it (U), cycle its price (C: CHEAP draws more customers, PRICEY pays more per sale), or demolish it (X, half the cost back). Neighbours matter: a different shop next door brings its crowd (+10%), the same kind next door splits it (−15%).
- **Festival:** press F to book a Street Festival for tomorrow ($150, paid with the day's bills). Sunny festival: traffic ×1.6. Rainy festival: flop, fee lost. The odds (75% sun, 25% rain) are printed on the button before you pay.
- **Staff:** hire a Runner (+20% shop capacity, $20/day) or a Marketer (+30% foot traffic, $35/day) from the left panel.
- **Pause:** Space — **Speed:** S cycles 1/2/3 — **Restart instantly:** R — **Sound:** M

## The street

- **8 shop types** (lemonade, flowers, bakery, toys, books, café, cinema, jewelry) on **12 plots**, each with 3 levels, 3 price levels, and its own silhouette and awning colour.
- **Demand that shifts:** 3 weathers, a daily trend (one shop type the town wants, ×2 demand, with the reason printed), and reputation that rises with every happy customer and falls with every angry one.
- **Customers with names** walk the road, queue at doors, pay with a coin that visibly flies to the till, and leave happy or angry — a full shop sends them to try another shop first.
- **A ledger that updates:** every day closes with sales, bills (rent, upkeep, wages, festival fee), profit, and the streak multiplier — and the morning banner tells you the truth about today before a single coin is spent.
- **Game over names its cause:** BANKRUPT spells out the day, the sales, and the bill that broke the street; the season ledger shows every day, the best day, the best streak, and the 12 medals earned. **Winning names its festival:** reach $10,000 net worth and the Gold Street Festival screen shows the same honours.
- **2 modes:** Classic and Daily Seed — one street per calendar day, the same for every player.

## Files

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library.
- `game/index.html` — the page and canvas.
- `game/src/config.js` — tuning, shops, weather, medals, palette.
- `game/src/random.js` — the seeded RNG (mulberry32).
- `game/src/state.js` — the street's state: plots, customers, staff, money, clock.
- `game/src/shops.js` — building, upgrading, pricing, appeal and synergy.
- `game/src/customers.js` — walkers: choosing a shop, queuing, buying, coins.
- `game/src/economy.js` — the day tick: ledger, streak, bankruptcy, win.
- `game/src/events.js` — the festival gamble and the trend line.
- `game/src/render.js` — every pixel: HUD, street, panels, title, profit screen.
- `game/src/audio.js` — WebAudio bleeps, no audio files.
- `game/src/input.js` — mouse and keyboard, read every frame.
- `game/src/main.js` — boot and the fixed-timestep loop.
- `game/src/shots.js` — the four screenshot scenes (play, title, festival, profit).
- `vendor/makefun-game.ts` — the kit's library, unchanged.
- `screenshots/` — four real renders of the game's own code.

Sound is generated with WebAudio oscillators only. Best net worth persists in `localStorage`.
