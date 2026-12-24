# Rotbox

Zombie-Roguelike von oben für 1 bis 4 Spieler an einem Bildschirm, direkt im Browser. Inspiriert von Boxhead und Brotato.

**Spielen: https://rotbox.maxkroner.de**

![Rotbox: Welle 10 mit Boss](docs/screenshot.jpg)

## So spielt es sich

- Überlebe Wellen von Zombies. Jede fünfte Welle bringt einen Boss.
- Laufrichtung ist Schussrichtung. Wer schießen will, muss sich dem Gegner zuwenden.
- Du trägst zwei Waffen (Nahkampf oder Fernkampf, frei gemischt) und zwei Fähigkeiten mit Abklingzeit.
- Zwischen den Wellen kaufst du ein: Leben, Items, Waffen und Fähigkeiten. Das Angebot ist jedes Mal zufällig.
- Leben füllt sich nicht von selbst auf. Doppelt gekaufte Waffen und Fähigkeiten steigen eine Stufe auf.
- Im Koop zählt jede Münze für alle. Gefallene kehren nach der Welle mit halbem Leben zurück.
- Nahkampf schlägt Säurekugeln weg, rote Fässer explodieren.

| | Laufen und zielen | Primärwaffe | Sekundärwaffe | Fähigkeit 1 | Fähigkeit 2 | Pause |
|---|---|---|---|---|---|---|
| Controller | linker Stick | A | X | B | Y | Start |
| Tastatur 1 | WASD | J | K | L | I | Esc |
| Tastatur 2 | Pfeiltasten | Num 1 | Num 2 | Num 3 | Num 5 | Num Enter |

`M` schaltet den Ton, `F` das Vollbild, `F3` zeigt Leistungsdaten.

## Entwickeln

```bash
npm install
npm run dev        # Entwicklungsserver
npm test           # Spiellogik (Vitest)
npm run test:e2e   # echtes Chrome mit vier simulierten Controllern (Playwright)
npm run build
```

Nützliche Adressen: `?stress=2000` (Stresstest), `?bot=1` (Computer spielt), `?seed=5` (fester Zufall), `?renderer=webgpu` (WebGPU statt WebGL).

## Aufbau

| Ordner | Inhalt |
|---|---|
| `src/sim/` | Komplette Spiellogik ohne Browser und Grafik. Fester Takt von 60 Hz, gleicher Seed und gleiche Eingaben ergeben denselben Run. |
| `src/sim/content.ts` | **Balancing:** Waffen, Fähigkeiten, Items, Zombies, Wellen und Preise |
| `src/render/` | Darstellung mit PixiJS 8 (WebGL oder WebGPU). Alle Grafiken werden beim Start gezeichnet. |
| `src/input.ts` | Controller und Tastatur |
| `src/audio.ts` | Geräusche und Musik, live erzeugt |
| `src/ui.ts` | Lobby, Anzeige, Shop, Menüs |

Die Trennung ist Absicht: Die Logik kann später auf einem Server laufen (Online-Koop) oder durch Rust/WASM ersetzt werden, ohne den Rest anzufassen.

## Lizenz

MIT
