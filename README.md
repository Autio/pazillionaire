# Pazillionaire

A mobile-first incremental space economy, inspired by Gazillionaire and the supplied ASTRA design. Native JavaScript modules; no package installation needed.

- **Play locally:** `node server.mjs`, then http://localhost:4173.
- **Tests:** `node --test` (economy, traffic settlement, and original prototype checks).
- **Balance simulation:** `node balance-sim.mjs`.
- **Build:** `node build.mjs` creates the static `dist/` output for Sites.

Tap Dispatch to fund your first ships, then hire autopilots to earn automatically. Open five businesses, claim contracts, buy research, and reincorporate at 100 million earned for permanent bonuses. The game supports touch controls, bulk purchases, four-hour offline earnings, home-screen installation, reduced motion, save export/import, and concurrent-tab protection where Web Locks are available.

The original turn-based prototype is preserved at `/classic/`. Its device-local save is separate from the incremental game's save. The new edition removes debt and turn limits to support relaxed idle play.

`idle-engine.js` owns the economy and save validation. `console-app.js` owns the dense console UI and persistence. `console.css` defines responsive tables. `traffic.js` projects actual running delivery cycles onto the selectable solar logistics schematic. Settlements drive the transaction tape and local flashes; docked fleets produce no traffic. The traffic model groups ships by wave. On narrow screens the map draws one lead ship per busy wave, with escorts in the zoom view. Destination counts include the entire fleet. `GAME_DESIGN.md` records progression rules, simulated pacing, and remaining real-device playtesting needs. The PWA shell requires one successful online visit before offline play. Saves are local to each browser/origin; export/import moves them between devices.

MIT licensed. No ads, trackers, purchases, or third-party runtime dependencies.

The console includes bulk purchases, marginal production, payback, and a transaction tape. On phones, tap **All columns** to expand the fleet table, then swipe it horizontally. The bars under Net/sec show each route’s share of current automated income. The bars under Auto track the full delivery cycle. Tap any destination and use **Zoom +** to follow its waves. Keyboard: Space dispatches, 1-5 selects routes, B buys, L launches, A hires, F activates frenzy. Motion and flashes can be disabled separately in Setup.

Published game: https://autio.github.io/pazillionaire/ . To move a save from the previous Sites address, use Setup > Export Save there, then Setup > Import Save at the GitHub address. Browser saves are origin-specific.

## Mobile simulation

Run `node fleet-sim.mjs` to compare ten-second and one-minute visits after the opening. The player reinvests after unlocking prestige and spends up to 15% of available cash on extra Luna ships at each visit. Both the text report and the mobile check sample after the last purchase of each tick.

Run `node mobile-check.mjs` with Node 24 and Microsoft Edge on Windows, or set `PAZI_BROWSER` to a Chromium executable. It uses a temporary profile, a loopback server and mobile touch emulation. It runs the ten-second player in the browser, reloads each saved checkpoint with a paused clock, captures 390 × 844 screenshots at 2× in `mobile-review/final/`, checks other widths and resumes time for a purchase and settlement check. Session-only counters restart on reload.
