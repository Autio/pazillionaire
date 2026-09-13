# Pazillionaire

A mobile-first incremental space economy, inspired by Gazillionaire and the supplied ASTRA design. Native JavaScript modules; no package installation needed.

- **Play locally:** `node server.mjs`, then http://localhost:4173.
- **Tests:** `node --test` (15 incremental engine checks plus 5 original prototype checks).
- **Balance simulation:** `node balance-sim.mjs`.
- **Build:** `node build.mjs` creates the static `dist/` output for Sites.

Tap Dispatch to fund your first ships, then hire autopilots to earn automatically. Open five businesses, claim contracts, buy research, and reincorporate at 100 million earned for permanent bonuses. The game supports touch controls, bulk purchases, four-hour offline earnings, home-screen installation, reduced motion, save export/import, and concurrent-tab protection where Web Locks are available.

The original turn-based prototype is preserved at `/classic/`. Its device-local save is separate from the incremental game's save. The new edition removes debt and turn limits to support relaxed idle play.

`idle-engine.js` owns the economy and save validation. `app.js` owns the UI and persistence. `style.css` and `mobile.css` define layout and touch readability. `GAME_DESIGN.md` records progression rules, simulated pacing, and remaining real-device playtesting needs. The PWA shell requires one successful online visit before offline play. Saves are local to each browser/origin; export/import moves them between devices.

MIT licensed. No ads, trackers, purchases, or third-party runtime dependencies.
