# Pazillionaire: incremental edition

## Core loop

Dispatch a few cargo loads → buy ships → hire an autopilot → reinvest passive income → open the next destination → research better logistics → reincorporate for permanent star cores.

The mobile game has no bankruptcy, daily streaks, required ads, purchases, or expiring contracts. Active play helps, but automation keeps working at full rate for four hours offline. Legacy server upgrades extend this to twenty hours; the telemetry faction adds two more.

## Progression

Five businesses ship moon cheese, toasters, snacks, predictions and bottled atmosphere. Hull prices grow by 11.5% per ship through the first hundred, then by 0.9% in the orbital yard. Route income doubles at 10, 25, 50, 100, 200, and 400 ships. Research and legacy bonuses stack with these multipliers. A free market rush triples delivery speed for 30 seconds and recharges every five minutes. Offline calculations split boosted and regular production correctly.

Contracts award finite, one-time capital injections. All are available without time pressure. Research improves fleet output, manual dispatches, or delivery speed. Manual dispatch scales with passive income; it does not use an uncapped multiplicative tap-feedback loop.

At 100 million credits earned in one empire, reincorporation becomes available. It awards floor(sqrt(earned / 1 million)) star cores. Each core ever earned increases passive income by 10%, including cores spent on legacy upgrades. Fleets, credits, research, contracts, and temporary boosts reset. Lifetime earnings, cores, legacy upgrades, settings, and faction persist. A faction may be changed before earning the first credits of a new empire.

## Balance checkpoint

`node balance-sim.mjs` models two dispatches per second for the first ninety seconds, then a reinvestment visit each minute. The top-level milestones and snapshots describe the original player. The times below come from a fixed purchasing policy. Actual players may progress at different rates.

The same command reports a second run under `freight`. It uses fleet dispatch for each tap and books the highest automated route (Luna until then) whenever a visit finds no open order. Orders require three cycles during the opening and twelve thereafter. Both runs launch idle routes on each visit and skip market rushes.

| Milestone | Baseline (min:sec) | With freight (min:sec) |
| --- | ---: | ---: |
| Luna autopilot | 0:21 | 0:20 |
| Mars autopilot | 2:00 | 2:00 |
| Ceres autopilot | 7:00 | 6:00 |
| Psyche autopilot | 13:00 | 11:00 |
| Titan autopilot | 17:00 | 16:00 |
| First prestige available | 22:32 | 21:21 |

Future playtesting should assess first-session clarity, whether each purchase feels worthwhile, prestige pacing over several empires, and actual touch ergonomics on iOS and Android. Do not present the game as proven to have perfect balance.

## Saves and installation

The incremental game uses a separate, validated device-local save key. It autosaves every four seconds and on significant purchases or page backgrounding, with a backup snapshot. A Web Lock prevents concurrent tabs from modifying the same save on supporting browsers. Import/export is explicit; imported saves require confirmation. The original prototype and save key remain available at `/classic/`.

The PWA caches the game shell for offline use after its first online visit. Saves do not sync automatically across origins, browsers, devices, or installations; export/import transfers progress. Install and browser-specific vibration behavior still need real-device validation.


## Space-comedy polish

The mobile edition now includes original comic-style Merv artwork, 16 player-advanced SpaceWire bulletins, five absurd businesses with named autopilots, and context-sensitive flavor receipts. Palette, outlines, lettering, and button feedback carry a colorful space-comedy direction. Economy coefficients, save identifiers, progression thresholds, and contract rewards are unchanged. The portrait is an original generated asset. Narrative text never silently changes production.
