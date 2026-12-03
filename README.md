# TIDEWAY GP

[![best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/c/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/bjh33396fan-hash/tideway-gp/rank.svg)](https://make.fun/c/best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/bjh33396fan-hash/tideway-gp/reward.svg)](https://make.fun/c/best-racing-game-20261202-2000)

A six-car race on a coastal circuit where **the tide rises every lap and the dry line shrinks**.
Lap 1 is dry, lap 2 floods the low corners ankle-deep, lap 3 knee-deep. Water drags speed off
every second you sit in it and loosens the tyres in the bends; only the pale strip along the
kerb stays dry — the inside half of the road on lap 2, just the inside 22 px on lap 3. Hold it
and you pass the cars wading beside you (the big callout shows the speed the tide just gave
you). SABLE, PIP and KESTREL hunt the dry line too; the others plough through. Drifting charges BOOST.

- 14 tracks, each a shape you can draw from memory: Tideway Coast (a coastal loop with the
  Causeway and the Dip), Canyon Switchbacks (a Z of three hairpins), Neon Harbour (an L of
  square street corners at night), Summit Pass (a figure of eight), Lighthouse Bay (a
  horseshoe round the bay), Salt Delta (a triangle of three hairpins), Serpent River (an S
  of river bends), Keyhole Quarry (a keyhole round a flooded pit), Pier Head (a T down the
  pier and back), Dune Waves (a W over the dunes), Tidal Causeway (a bow tie of two islands,
  the causeway crossed twice a lap), Estuary Hook (a J round the mudflats), Lagoon Crescent
  (a C round the lagoon) and Saltworks Steps (a staircase down the salt pans); 19 flood
  zones in all
- 11 cars in the paddock, each with its own silhouette, top speed, acceleration, grip and
  drift: CORSAIR (you), MARLOWE, VEX, OKONKWO, SABLE, PIP, ROOK, GULL, BRINE, KESTREL,
  HARROW; each tide table brings its own five rivals, so 6 cars line up for every race.
  Bumps cost the car behind, not the one in front.
- 7 tide tables, each its own race: RISING TIDE (dry, ankle-deep, knee-deep — the dry line
  shrinks), EBB TIDE (knee-deep at the lights, dry by the flag — the dry line grows),
  STORM SURGE (wet from the lights, deep from lap 2), NEAP TIDE (never more than
  ankle-deep), KING TIDE (knee-deep from the lights to the flag), TIDAL BORE (dry for two
  laps, then the wave floods the last) and SLACK WATER (ankle-deep and still all race)
- 196 races in all: 14 tracks x 2 directions (every track also runs REVERSE) x 7 tide tables,
  built from the data tables in `config.js`; T steps through them
- 3 laps, 3 tide levels, a start-light countdown, a lap counter, a speedometer, a tide gauge,
  four HUD cards (the one rule, the tide now and next lap, the rival to chase, the boost), a
  minimap of the whole circuit in close-ups, and a results table

Controls: arrow keys or WASD to drive (steer hard at speed to drift), Space to boost, Enter to
start, P or Esc to pause, T to change race.

Entry for [make.fun's best racing game bounty](https://make.fun/c/best-racing-game-20261202-2000).
`main.ts` copies `game/` and `screenshots/` to the output and writes `dossier.json`.
