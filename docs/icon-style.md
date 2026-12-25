# Icon style

Every picture in the interface is an SVG drawn for this game. No emojis, no icon fonts, no pictures from elsewhere, no generated bitmaps.
There are two families:

| Family | For | File | How it is made |
|---|---|---|---|
| Things | characters, weapons, abilities, items, passives, enemies, coins, ammunition | `src/icons/<kind>-<id>.svg` | drawn in code with the kit in `tools/icons` |
| Signs | arrows, check marks, play, copy and other marks on buttons and in lines of text | `src/icons/ui-<id>.svg` | written by hand |

The id is the one from `src/sim/content.ts`. A test fails when something in there has no icon.

## Things

The rules live in `tools/icons/kit.py`, so that they cannot drift apart. What it does by itself: outlines, colour ramps, direction of
the light, clipping, centring and size. What remains is up to the drawing:

- **One look.** A chunky toy with a sense of humour, seen in a grim place. Bold shapes, fat outline, flat colours with hard edges.
- **Grid** 128 x 128, the longest side fills 90 %. Line weights stay the same however much a drawing is scaled.
- **Outline** one near-black colour. `LINE` for parts, about 3 for small parts, `DETAIL` for folds, cracks and grooves.
- **Light** from the top left. Per volume: base, one core shadow with a hard edge at the bottom right (`lo`), one or two highlights near the upper left edge (`hi`).
- **Colours** only the ramps of the kit, each with highlight, base and shadow. No gradients, filters, transparency or text.
- **View** things from the side or the front. Long things lie diagonally with the business end at the top right, standing things are tilted by 3 to 5 degrees.
- **Proportions** the part that names the thing is much too big: the barrel of the bat, the teeth of the saw, the eye of the turret.
- **Characters** a box head on the same bust, from the front, with one feature that nobody else has and that shows in the silhouette. The expression says who it is.
- **Abilities** show what happens: a figure or an object in motion, or the effect itself, never an abstract symbol.
- **Passives** are a badge: the motif sits on a round, dark disc (`gun`) with a thick rim, so that they are not mistaken for abilities.
- **One joke or trace of use** per icon, never needed to recognise it: a plaster on the clover, a fly on the steak.
- **Small parts** anything thinner than about 6 units is swallowed by the outline. Dark parts need something light next to them, because the menus are dark.
- **Tell apart** no two icons may be mistaken for each other at 24 px. Compare with the whole family, not only with the own drawing.

### Every size counts

The same file is shown between 24 px in a line and 96 px in the catalog, and may never look like mud. So 24 px decides:

1. Name the one feature that has to survive at 24 px.
2. Draw the three to six big parts, back to front, with `part()`. Look at the black silhouette and at 24 px. Fix proportions first.
3. Only then add shadow, light and details. If a detail makes 24 px restless, it goes.

```bash
python3 -m venv .venv-icons && .venv-icons/bin/pip install -r tools/icons/requirements.txt   # once, plus Google Chrome for the preview
.venv-icons/bin/python tools/icons/look.py /tmp/look.png melee:bat     # judge: large, silhouette, 48 px, 24 px, 24 px magnified
.venv-icons/bin/python tools/icons/look.py /tmp/row.png --row          # compare the whole set
.venv-icons/bin/python tools/icons/build.py melee:bat                  # write src/icons/weapon-bat.svg
```

The finished SVG has only plain paths: no ids, CSS, transforms, clip paths or fonts. The tools are not needed for building the game.

## Signs

- `viewBox="0 0 24 24"`, one colour: `currentColor`. They take on the colour of the text around them.
- Filled shapes or strokes of 3 with round ends and joins. Nothing thinner than 2, nothing smaller than 2.
- They must be clear at 12 px, so one shape, two at most.
