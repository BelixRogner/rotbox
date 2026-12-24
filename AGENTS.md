# Rotbox: Regeln für Agenten

- `src/sim/` bleibt frei von DOM, Pixi, `Math.random()` und Uhrzeit. Zufall nur über `sim.rng`, sonst brechen Determinismus und späterer Online-Modus.
- Effekte, Ton und Menüs reagieren auf `sim.events`. Die Simulation kennt sie nicht.
- Zombies und Kugeln liegen in flachen Arrays. Neue Felder auch in `removeDead()` bzw. `stepBullets()` mitkopieren.
- Balancing nur in `src/sim/content.ts`.
- Vor jedem Commit: `npm run build && npm test`, bei Änderungen an Eingabe oder Oberfläche zusätzlich `npm run test:e2e`.
- Oberflächentexte und Doku auf Deutsch.
