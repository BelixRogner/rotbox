/**
 * Pictures for the showcase, painted from the same atlas as the game: a character with their weapon, turning and
 * walking, and weapons on their own.
 */
import type { Texture } from 'pixi.js';
import { S, type Atlas } from '../render/atlas';
import { CHARACTERS, PASSIVES, weapon, type CharacterId, type WeaponId } from '../sim/content';

type Ctx = CanvasRenderingContext2D;
const source = (t: Texture) => t.source.resource as HTMLCanvasElement;

/** Draws a part of the atlas in world units, the anchor at x, y */
function blit(g: Ctx, t: Texture, x: number, y: number, ax = 0.5): void {
  const f = t.frame, w = f.width / S, h = f.height / S;
  g.drawImage(source(t), f.x, f.y, f.width, f.height, x - w * ax, y - h / 2, w, h);
}

const tinted = new WeakMap<Texture, HTMLCanvasElement>();
/** The body is drawn bright in the atlas and gets the player's colour here, like the tint of a sprite */
function body(t: Texture, color: string): HTMLCanvasElement {
  let c = tinted.get(t);
  if (c) return c;
  const f = t.frame;
  c = document.createElement('canvas');
  c.width = f.width; c.height = f.height;
  const g = c.getContext('2d')!, copy = () => g.drawImage(source(t), f.x, f.y, f.width, f.height, 0, 0, f.width, f.height);
  copy();
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = color;
  g.fillRect(0, 0, f.width, f.height);
  g.globalCompositeOperation = 'destination-in';
  copy();
  tinted.set(t, c);
  return c;
}

/** Sizes a canvas to what it covers on screen and clears it, with the origin in the middle */
function prepare(canvas: HTMLCanvasElement, world: number): Ctx {
  const px = Math.round(canvas.clientWidth * devicePixelRatio) || 1, py = Math.round(canvas.clientHeight * devicePixelRatio) || 1;
  if (canvas.width !== px || canvas.height !== py) { canvas.width = px; canvas.height = py; }
  const g = canvas.getContext('2d')!;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, px, py);
  const k = Math.min(px, py) / world;
  g.setTransform(k, 0, 0, k, px / 2, py / 2);
  return g;
}

/** time in seconds: the figure turns slowly and walks on the spot */
export function paintCharacter(canvas: HTMLCanvasElement, atlas: Atlas, id: CharacterId, color: string, time: number): void {
  const g = prepare(canvas, 86), art = atlas.characters[id], [first, second] = CHARACTERS[id].weapons;
  g.rotate(time * 0.7 - 0.6);
  const swing = Math.sin(time * 9) * 6;
  blit(g, atlas.foot, swing - 1, -7);
  blit(g, atlas.foot, -swing - 1, 7);
  const both = PASSIVES[CHARACTERS[id].passive] === PASSIVES.akimbo;
  blit(g, atlas.weapons[first], 15, both ? 6 : 0, 12 / 80);
  if (both) blit(g, atlas.weapons[second], 15, -6, 12 / 80);
  if (weapon(second).kind === 'shield') blit(g, atlas.weapons[second], 11, -11, 12 / 80);
  const b = body(art.body, color), f = art.body.frame;
  g.drawImage(b, -f.width / S / 2, -f.height / S / 2, f.width / S, f.height / S);
  blit(g, art.head, 0, 0);
}

/** The part of a weapon's frame that has something in it, so that short and long ones are both centred and large */
const boxes = new WeakMap<Texture, [number, number, number, number]>();
function box(t: Texture): [number, number, number, number] {
  let b = boxes.get(t);
  if (b) return b;
  const f = t.frame, c = document.createElement('canvas');
  c.width = f.width; c.height = f.height;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(source(t), f.x, f.y, f.width, f.height, 0, 0, f.width, f.height);
  const data = g.getImageData(0, 0, f.width, f.height).data;
  let l = f.width, r = 0, top = f.height, bottom = 0;
  for (let y = 0; y < f.height; y++)
    for (let x = 0; x < f.width; x++) {
      if (data[(y * f.width + x) * 4 + 3]! < 24) continue;
      l = Math.min(l, x); r = Math.max(r, x + 1); top = Math.min(top, y); bottom = Math.max(bottom, y + 1);
    }
  b = r > l ? [f.x + l, f.y + top, r - l, bottom - top] : [f.x, f.y, f.width, f.height];
  boxes.set(t, b);
  return b;
}

export function paintWeapon(canvas: HTMLCanvasElement, atlas: Atlas, id: WeaponId, time: number): void {
  const g = prepare(canvas, 100), t = atlas.weapons[id], [x, y, w, h] = box(t);
  // The room has to hold it while it is tilted
  const room = 100 * Math.max(1, canvas.width / canvas.height), k = Math.min((room * 0.9) / (w * 0.9 + h * 0.45), 92 / (w * 0.45 + h * 0.9));
  g.rotate(-0.35 + Math.sin(time * 1.6) * 0.12);
  g.drawImage(source(t), x, y, w, h, (-w * k) / 2, (-h * k) / 2, w * k, h * k);
}

/**
 * The player as the game shows them right now, enlarged: cut out of the game's canvas. Has to be called in the same
 * frame right after the renderer, the browser does not keep the picture any longer.
 */
export function paintCloseUp(canvas: HTMLCanvasElement, game: HTMLCanvasElement, at: { x: number; y: number }): void {
  const g = canvas.getContext('2d')!;
  const px = Math.round(canvas.clientWidth * devicePixelRatio) || 1, py = Math.round(canvas.clientHeight * devicePixelRatio) || 1;
  if (canvas.width !== px || canvas.height !== py) { canvas.width = px; canvas.height = py; }
  // 130 units of the world around the player, the camera shows about 740 from top to bottom
  const ratio = game.width / game.clientWidth, side = ((130 * innerHeight) / 740) * ratio, wide = side * (px / py);
  g.drawImage(game, at.x * ratio - wide / 2, at.y * ratio - side / 2, wide, side, 0, 0, px, py);
}
