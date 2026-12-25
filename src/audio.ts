/** All sounds are synthesized live with Web Audio, there are no sound files. */
import type { GameEvent } from './sim/sim';
import { weapon, type Feed } from './sim/content';
import { ABILITY_SOUNDS, BROKEN_SOUNDS, SHOT_SOUNDS } from './render/looks';
import { blockSound } from './render/looks/knight';

interface FeedSounds { reload: () => void; insert?: () => void; reloaded: () => void }

export class Sound {
  private ctx: AudioContext | null = null;
  private out!: GainNode;
  private sfx!: GainNode;
  private noise!: AudioBuffer;
  private last: Record<string, number> = {};
  private beat = 0;
  private nextBeat = 0;
  /** 0 = menu/shop, 1 = full wave */
  intensity = 0;
  muted = localStorage.getItem('rotbox.muted') === '1';

  /** Browsers only allow sound after user input. */
  unlock(): void {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      const c = this.ctx;
      this.out = c.createGain();
      this.out.gain.value = this.muted ? 0 : 0.5;
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -16; comp.ratio.value = 8;
      this.out.connect(comp).connect(c.destination);
      this.sfx = c.createGain();
      this.sfx.connect(this.out);
      this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  toggle(): void {
    this.muted = !this.muted;
    localStorage.setItem('rotbox.muted', this.muted ? '1' : '0');
    if (this.ctx) this.out.gain.setTargetAtTime(this.muted ? 0 : 0.5, this.ctx.currentTime, 0.02);
  }

  burst(len: number, vol: number, type: BiquadFilterType, f0: number, f1: number, q = 1, at = 0): void {
    const c = this.ctx!, t = c.currentTime + at, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise;
    f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    s.connect(f).connect(g).connect(this.sfx);
    s.start(t, Math.random() * 0.8, len + 0.02);
  }

  tone(type: OscillatorType, f0: number, f1: number, len: number, vol: number, at = 0): void {
    const c = this.ctx!, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g).connect(this.sfx);
    o.start(t); o.stop(t + len + 0.02);
  }

  /** Limits identical sounds, otherwise 200 hits turn to mush. */
  gate(key: string, ms: number): boolean {
    const now = performance.now();
    if (now - (this.last[key] ?? -1e9) < ms) return false;
    this.last[key] = now;
    return true;
  }

  ui(kind: 'move' | 'ok' | 'no' | 'start'): void {
    if (!this.ctx) return;
    if (kind === 'move') this.tone('square', 520, 480, 0.04, 0.06);
    else if (kind === 'ok') { this.tone('triangle', 620, 640, 0.08, 0.22); this.tone('triangle', 930, 950, 0.12, 0.2, 0.06); }
    else if (kind === 'no') this.tone('sawtooth', 160, 110, 0.14, 0.14);
    else { this.tone('sawtooth', 110, 440, 0.3, 0.14); this.burst(0.35, 0.2, 'lowpass', 400, 4000); }
  }

  play(events: readonly GameEvent[]): void {
    if (!this.ctx || this.muted) return;
    for (const e of events) {
      switch (e.t) {
        case 'shot': {
          if (!this.gate(`shot${e.player}${e.weapon}`, 28)) break;
          const w = weapon(e.weapon);
          if (SHOT_SOUNDS[e.weapon]) { SHOT_SOUNDS[e.weapon]!(this); break; }
          if (w.flame) { if (this.gate('flame', 70)) this.burst(0.18, 0.16, 'bandpass', 700, 300, 0.7); break; }
          const k = Math.min(1, (w.damage * (w.pellets ?? 1)) / 60), v = Math.random() * 0.15 + 0.92;
          this.burst(0.07 + k * 0.22, 0.24 + k * 0.32, 'lowpass', 5200 * v, 420 - k * 250);
          this.tone('triangle', (190 - k * 70) * v, 45, 0.08 + k * 0.12, 0.3 + k * 0.25);
          break;
        }
        case 'swing':
          if (weapon(e.weapon).cooldown < 0.1) { if (this.gate('saw', 65)) this.tone('sawtooth', 95 + Math.random() * 25 + (e.hits ? 40 : 0), 80, 0.09, 0.14); break; }
          this.burst(0.13, 0.2, 'bandpass', 500, 1900, 1.4);
          if (e.hits) { this.burst(0.1, 0.42, 'lowpass', 900, 130, 1, 0.02); this.tone('sine', 150, 50, 0.13, 0.42, 0.02); }
          break;
        case 'hit': if (!e.flame && this.gate('hit', 38)) this.burst(0.05, e.crit ? 0.26 : 0.12, 'bandpass', e.crit ? 1600 : 800, 300, 1.2); break;
        case 'kill': if (this.gate('kill', 45)) { this.burst(0.17, 0.24, 'lowpass', 1100 * (0.8 + Math.random() * 0.5), 110, 3); this.tone('sawtooth', 110 + Math.random() * 60, 48, 0.2, 0.09); } break;
        case 'explosion': if (this.gate('boom', 50)) { this.burst(0.65, 0.75, 'lowpass', 2200, 50); this.tone('sine', 110, 24, 0.55, 0.8); } break;
        case 'spit': if (this.gate('spit', 60)) this.tone('sine', 700, 180, 0.16, 0.1); break;
        case 'hurt': this.tone('sawtooth', 210, 75, 0.2, 0.32); this.burst(0.12, 0.3, 'lowpass', 1300, 180); break;
        case 'down': this.tone('sawtooth', 300, 40, 1, 0.34); break;
        case 'coin': if (this.gate('coin', 35)) { const f = 980 + Math.random() * 260; this.tone('square', f, f, 0.04, 0.05); this.tone('square', f * 1.5, f * 1.5, 0.08, 0.05, 0.04); } break;
        case 'dash': this.burst(0.22, 0.32, 'bandpass', 2600, 380, 0.8); break;
        case 'reload': case 'insert': case 'reloaded':
          if (this.gate(`${e.t}${e.player}`, e.t === 'reload' ? 250 : 60)) this.feeds[weapon(e.weapon).feed!][e.t]?.();
          break;
        case 'appear': this.burst(0.24, 0.2, 'bandpass', 380, 2200, 1.1); this.tone('triangle', 260, 520, 0.12, 0.16, 0.05); break;
        // A thin, quick swish past the ear
        case 'dodge': if (this.gate(`dodge${e.player}`, 90)) this.burst(0.11, 0.24, 'highpass', 1600, 5200, 0.8); break;
        case 'saved': [330, 494, 659, 988].forEach((f, i) => this.tone('triangle', f, f * 1.02, 0.5, 0.24, i * 0.07)); this.burst(0.6, 0.18, 'highpass', 900, 6000); break;
        case 'healed': this.tone('sine', 620, 640, 0.12, 0.2); this.tone('sine', 930, 940, 0.2, 0.18, 0.08); break;
        case 'revived': this.tone('sine', 90, 34, 0.25, 0.6); [392, 523, 784].forEach((f, i) => this.tone('triangle', f, f, 0.4, 0.22, 0.12 + i * 0.09)); break;
        case 'interrupted': if (this.gate(`interrupted${e.player}`, 200)) this.tone('square', 240, 130, 0.22, 0.16); break;
        // The bow creaks tight: a short high tick
        case 'drawn': this.tone('triangle', 1250, 1900, 0.07, 0.16); this.tone('sine', 2500, 2500, 0.09, 0.07, 0.04); break;
        case 'dry': if (this.gate(`dry${e.player}`, 90)) this.tone('square', 1300, 900, 0.025, 0.14); break;
        case 'block': if (this.gate(`block${e.player}${e.how}`, 90)) blockSound(this, e.how); break;
        case 'ability':
          if (ABILITY_SOUNDS[e.id]) { ABILITY_SOUNDS[e.id]!(this, e.strength); break; }
          switch (e.id) {
            case 'shockwave': this.tone('sine', 220, 28, 0.6, 0.7); this.burst(0.5, 0.35, 'lowpass', 1600, 60); break;
            case 'rage': this.tone('sawtooth', 90, 380, 0.4, 0.22); break;
            // Heavy steps building up, and the rush of air
            case 'ram': this.tone('sawtooth', 70, 150, 0.35, 0.28); this.burst(0.42, 0.42, 'lowpass', 300, 1100, 1.5); for (let i = 0; i < 3; i++) this.tone('sine', 110, 40, 0.09, 0.36, i * 0.13); break;
            // Sucked away here, popping out there
            case 'blink': this.tone('sine', 240, 1900, 0.13, 0.24); this.tone('square', 1700, 300, 0.16, 0.07, 0.1); this.burst(0.12, 0.2, 'bandpass', 4000, 900, 2, 0.1); break;
            case 'vanish': this.burst(0.45, 0.3, 'lowpass', 2600, 180); this.tone('sine', 520, 110, 0.35, 0.18); break;
            case 'knives': for (let i = 0; i < 4; i++) { this.burst(0.06, 0.2, 'bandpass', 2400 + i * 500, 5200, 2.5, i * 0.028); this.tone('triangle', 2600 + i * 260, 2100, 0.05, 0.05, i * 0.028); } break;
            // A swish of cloth, then the body hits the ground
            case 'roll': this.burst(0.2, 0.22, 'bandpass', 500, 1400, 0.9); this.burst(0.14, 0.34, 'lowpass', 700, 90, 1, 0.24); this.tone('sine', 130, 45, 0.14, 0.34, 0.24); break;
            case 'dash': break; // has its own event
            default: this.tone('triangle', 300, 420, 0.1, 0.2);
          }
          break;
        // Hammer on stone
        case 'mend': if (this.gate('mend', 60)) { this.tone('square', 1250, 900, 0.05, 0.12); this.tone('triangle', 2300, 2100, 0.14, 0.09); this.burst(0.06, 0.28, 'bandpass', 2000, 700, 2); } break;
        // Steel through cloth and a high ring
        case 'stab': if (this.gate('stab', 70)) { this.burst(0.09, 0.34, 'highpass', 2600, 7000, 1.5); this.tone('square', 2350, 2200, 0.12, 0.09, 0.02); this.tone('sine', 190, 45, 0.14, 0.5, 0.03); } break;
        case 'broken': if (BROKEN_SOUNDS[e.kind]) { if (this.gate(`broken${e.kind}`, 60)) BROKEN_SOUNDS[e.kind]!(this); break; } if (this.gate('broken', 60)) { this.burst(0.3, 0.4, 'lowpass', 1200, 120); this.tone('triangle', 160, 50, 0.2, 0.2); } break;
        case 'ignite': if (this.gate('ignite', 60)) { this.burst(e.big ? 0.6 : 0.35, e.big ? 0.45 : 0.3, 'lowpass', 500, 2600, 0.8); this.burst(0.5, 0.2, 'bandpass', 1400, 400, 0.6, 0.05); if (e.big) this.burst(0.08, 0.3, 'highpass', 3500, 5000, 1); } break;
        case 'windup': if (this.gate('wind', 200)) this.tone('sawtooth', 60, 125, 0.55, 0.26); break;
        case 'wave': this.tone('sawtooth', 55, 58, 1.3, e.boss ? 0.42 : 0.24); this.tone('sawtooth', 82, 87, 1.3, e.boss ? 0.36 : 0.18); break;
        case 'fury': this.tone('sawtooth', 70, 140, 1.1, 0.3); break;
        case 'cleared': [392, 523, 659, 784].forEach((f, i) => this.tone('triangle', f, f, 0.24, 0.22, i * 0.09)); break;
        case 'over': [220, 196, 165, 110].forEach((f, i) => this.tone('sawtooth', f, f * 0.98, 0.5, 0.2, i * 0.28)); break;
      }
    }
  }

  private click(f: number, vol: number, at = 0): void {
    this.burst(0.04, vol, 'bandpass', f, f * 0.7, 3, at);
  }

  /** Reload sounds per kind of supply: taking out, one single round going in, ready to fire */
  private readonly feeds: Record<Feed, FeedSounds> = {
    magazine: {
      reload: () => { this.click(2400, 0.3); this.tone('triangle', 190, 70, 0.09, 0.22, 0.07); },
      reloaded: () => { this.click(1900, 0.34); this.click(2600, 0.42, 0.09); },
    },
    shells: {
      reload: () => this.click(900, 0.2),
      insert: () => { this.click(700, 0.32); this.tone('sine', 220, 120, 0.05, 0.18); },
      reloaded: () => { this.burst(0.09, 0.4, 'bandpass', 1500, 600, 2); this.burst(0.08, 0.45, 'bandpass', 700, 1800, 2, 0.13); },
    },
    rounds: {
      reload: () => this.click(3000, 0.26),
      insert: () => this.click(2100, 0.3),
      reloaded: () => { this.click(1400, 0.34); this.click(3200, 0.4, 0.11); },
    },
    grenades: {
      reload: () => this.tone('triangle', 150, 90, 0.1, 0.22),
      insert: () => this.tone('sine', 310, 90, 0.11, 0.32),
      reloaded: () => { this.click(1100, 0.38); this.tone('square', 180, 120, 0.05, 0.12); },
    },
    tank: {
      reload: () => { this.burst(0.5, 0.18, 'highpass', 3000, 1200); this.tone('sine', 420, 200, 0.12, 0.16); },
      reloaded: () => { this.tone('triangle', 260, 180, 0.14, 0.3); this.burst(0.35, 0.16, 'highpass', 1500, 4000, 1, 0.08); },
    },
    belt: {
      reload: () => { this.click(600, 0.4); this.tone('square', 140, 80, 0.12, 0.14, 0.1); },
      reloaded: () => { for (let i = 0; i < 4; i++) this.click(2000 + i * 200, 0.22, i * 0.05); this.click(700, 0.45, 0.26); },
    },
    // Steel slides out of a sheath
    blades: {
      reload: () => this.burst(0.09, 0.14, 'highpass', 2600, 5200),
      insert: () => { this.burst(0.05, 0.12, 'highpass', 4200, 6500); this.click(4600, 0.12); },
      reloaded: () => { this.burst(0.12, 0.18, 'highpass', 3000, 7500); this.click(5200, 0.2, 0.05); },
    },
    bottles: {
      reload: () => this.click(1500, 0.18),
      insert: () => { this.tone('sine', 1250, 1100, 0.09, 0.16); this.click(2300, 0.14); },
      reloaded: () => { this.tone('sine', 1500, 1350, 0.12, 0.18); this.burst(0.2, 0.12, 'highpass', 1800, 3800, 1, 0.06); },
    },
    mana: {
      reload: () => this.tone('sine', 260, 390, 0.16, 0.1),
      insert: () => this.tone('sine', 520, 780, 0.07, 0.07),
      reloaded: () => { this.tone('sine', 520, 1040, 0.2, 0.14); this.tone('triangle', 780, 1560, 0.22, 0.07, 0.05); },
    },
  };

  /** Simple driving beat that gets denser with the number of zombies. */
  music(): void {
    const c = this.ctx;
    if (!c || this.muted || c.state !== 'running') return;
    if (this.nextBeat < c.currentTime) this.nextBeat = c.currentTime + 0.05;
    while (this.nextBeat < c.currentTime + 0.12) {
      const at = this.nextBeat - c.currentTime, s = this.beat % 32, n = this.intensity;
      const root = [41.2, 41.2, 49, 36.7][Math.floor(this.beat / 32) % 4]!;
      if (n > 0) {
        if (s % 8 === 0 || (n > 0.6 && s % 8 === 6)) this.tone('sine', 120, 36, 0.16, 0.36, at);
        if (s % 8 === 4) this.burst(0.1, 0.12, 'highpass', 1500, 2500, 1, at);
        if (n > 0.35 && s % 2 === 0) this.burst(0.025, 0.045, 'highpass', 7000, 8000, 1, at);
        if ([0, 3, 6, 10, 12, 16, 19, 22, 26, 29].includes(s)) this.tone('sawtooth', root * (s % 12 === 10 ? 2 : 1), root, 0.17, 0.09 + 0.05 * n, at);
      } else if (s % 16 === 0) this.tone('triangle', root * 2, root * 2, 1.8, 0.07, at);
      this.beat++;
      this.nextBeat += 0.125;
    }
  }
}
