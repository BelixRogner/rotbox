import { describe, expect, it } from 'vitest';
import { Room, SHOP_SECONDS, type Link, type Member } from '../../server/room';
import { NetGame, type SocketHandlers } from '../../src/net/client';
import { Writer, decodeInput, decodeSnapshot, encodeInput, encodeSnapshot, normalizeCode, quantizeInput, type ClientMessage } from '../../src/net/protocol';
import { botInput } from '../../src/sim/bot';
import { weapon } from '../../src/sim/content';
import { BTN_ABILITY1, BTN_PRIMARY, BTN_RELOAD, Sim, TICK, type GameEvent, type PlayerInput } from '../../src/sim/sim';

const idle: PlayerInput = { mx: 0, my: 0, buttons: 0 };

/** Server and clients in simulated time with latency and jitter. Messages stay in order like on a real WebSocket. */
class World {
  ms = 0;
  room = new Room('TEST', () => 4242);
  private queue: { at: number; n: number; fn: () => void }[] = [];
  private n = 0;
  private wobble = 7;
  constructor(readonly ping: number, readonly jitter = 0) {}
  at(ms: number, fn: () => void): void { this.queue.push({ at: ms, n: this.n++, fn }); }
  delay(): number { this.wobble = (this.wobble * 16807) % 2147483647; return this.ping / 2 + (this.wobble / 2147483647) * this.jitter; }

  client(input: (c: Client) => PlayerInput[] = (c) => c.net.own.map(() => idle)): Client {
    const c = new Client(this, input);
    this.clients.push(c);
    return c;
  }
  clients: Client[] = [];
  run(seconds: number, each: () => void = () => {}): void {
    for (let i = 0; i < seconds * 60; i++) {
      this.ms += 1000 / 60;
      for (;;) {
        this.queue.sort((a, b) => a.at - b.at || a.n - b.n);
        if (!this.queue.length || this.queue[0]!.at > this.ms) break;
        this.queue.shift()!.fn();
      }
      this.room.tick();
      for (const c of this.clients) c.frame();
      each();
    }
  }
}

class Client {
  net: NetGame;
  events: GameEvent[] = [];
  log: string[] = [];
  member: Member | null = null;
  frozen = false;
  private handlers: SocketHandlers | null = null;
  private online = true;
  constructor(readonly w: World, private readonly input: (c: Client) => PlayerInput[]) {
    this.net = new NetGame((h) => this.connect(h), 'test', {
      seats: () => {}, run: () => this.log.push('run'), notice: (k, p) => this.log.push(`${k} ${p}`), status: (s) => this.log.push(s), end: (c) => this.log.push(`end ${c}`),
    }, () => this.w.ms, (fn, ms) => this.w.at(this.w.ms + ms, fn));
  }
  private connect(h: SocketHandlers) {
    const w = this.w;
    let open = true, up = 0, down = 0;
    const link: Link = { backlog: 0, send: (d) => { down = Math.max(down, w.ms + w.delay()); w.at(down, () => { if (open) h.message(typeof d === 'string' ? d : d.slice().buffer); }); } };
    if (!this.online) { w.at(w.ms + 1, () => h.close()); return { send: () => {}, close: () => {} }; }
    this.handlers = { ...h, close: () => { open = false; h.close(); } };
    w.at(w.ms, () => h.open());
    return {
      close: () => { open = false; },
      send: (d: string | Uint8Array<ArrayBuffer>) => {
        up = Math.max(up, w.ms + w.delay());
        w.at(up, () => {
          if (typeof d !== 'string') { if (this.member) w.room.input(this.member, d); return; }
          const m = JSON.parse(d) as ClientMessage;
          if (m.t === 'create' || m.t === 'join') { const r = w.room.join(link, `token${w.clients.indexOf(this)}`, m.players, m.chars); if (r === 'full') link.send(JSON.stringify({ t: 'error', code: 'full' })); else this.member = r; }
          else if (m.t === 'resume') { this.member = w.room.resume(link, m.token); if (!this.member) link.send(JSON.stringify({ t: 'error', code: 'lost' })); }
          else if (this.member) w.room.message(this.member, m);
        });
      },
    };
  }
  cut(back = true): void { this.online = back; if (this.member) this.w.room.disconnect(this.member); this.member = null; this.handlers?.close(); }
  frame(): void {
    if (this.frozen) return;
    this.net.update(TICK, () => this.input(this));
    this.events.push(...this.net.takeEvents());
  }
  get me() { return this.net.sim!.players[this.net.own[0]!]!; }
}

const asBot = (c: Client) => c.net.own.map((pid) => botInput(c.net.sim!, pid));

describe('Protocol', () => {
  it('inputs survive the round trip and malformed data is rejected', () => {
    const inputs = [{ mx: 0.5, my: -1, buttons: 5 }, { mx: 0, my: 1, ax: 0.7, ay: 0.7, buttons: 8 }].map(quantizeInput);
    expect(decodeInput(encodeInput(77, inputs))).toEqual({ seq: 77, inputs });
    expect(decodeInput(new Uint8Array([1, 2, 3]))).toBeNull();
    expect(decodeInput(new Uint8Array([1, 0, 0, 0, 200]))).toBeNull();
  });

  it('snapshots describe the visible world', () => {
    const s = new Sim(3, 2);
    for (let i = 0; i < 900; i++) s.step(s.players.map((p) => botInput(s, p.id)));
    s.players[0]!.dashA = 1.25;
    const all = { l: -9e3, r: 9e3, t: -9e3, b: 9e3 }, info = { frame: 900, ack: 12, shopLeft: 0, bots: new Set([1]), own: new Set([0]), area: all };
    const d = decodeSnapshot(encodeSnapshot(new Writer(), s, { ...info, events: s.events }));
    expect([d.frame, d.ack, d.zn, d.wave, d.remaining]).toEqual([900, 12, s.zn, 1, s.remaining]);
    for (let i = 0; i < s.zn; i++) { expect(d.zx[i]).toBeCloseTo(s.zx[i]!, 1); expect(d.zflags[i]! & 7).toBe(s.ztype[i]); }
    expect(d.players[0]!.x).toBeCloseTo(s.players[0]!.x, 3);
    expect(d.players[0]!.dashA).toBe(1.25);
    expect(d.players.map((p) => p.bot)).toEqual([false, true]);
    expect(d.events.filter((e) => e.t === 'kill').length).toBe(s.events.filter((e) => e.t === 'kill').length);
    expect(d.events.some((e) => e.t === 'shot' && e.player === 0)).toBe(false);
    expect(d.events.some((e) => e.t === 'shot' && e.player === 1)).toBe(true);
  });

  it('codes ignore case, spaces and unknown characters', () => {
    expect(normalizeCode(' ab-c 1dz')).toBe('ABCD');
  });
});

describe('Online game', () => {
  it('two players at one screen and two remote ones share a run', () => {
    const w = new World(60, 10), a = w.client(asBot), b = w.client(asBot), c = w.client(asBot);
    a.net.create(2); w.run(0.3);
    b.net.join('TEST', 1); c.net.join('TEST', 1); w.run(0.3);
    expect([a.net.own, b.net.own, c.net.own]).toEqual([[0, 1], [2], [3]]);
    expect(b.net.seats).toEqual(['remote', 'remote', 'here', 'remote']);
    const late = w.client(); late.net.join('TEST', 1); w.run(0.3);
    expect(late.log).toEqual(['end full']);
    b.net.send({ t: 'start' });
    w.run(8);
    const server = w.room.sim!;
    expect(server.players).toHaveLength(4);
    for (const k of [a, b, c]) {
      expect(k.log).toContain('run');
      expect(k.net.sim!.map.props).toEqual(server.map.props);
      for (const p of server.players) expect(Math.hypot(k.net.sim!.players[p.id]!.x - p.x, k.net.sim!.players[p.id]!.y - p.y)).toBeLessThan(60);
      expect(k.events.some((e) => e.t === 'hit')).toBe(true);
    }
    expect(server.players.reduce((n, p) => n + p.kills, 0)).toBeGreaterThan(3);
  });

  it('somebody else who teleports is shown jumping, not sliding, however short the jump', () => {
    const w = new World(60, 0);
    let input: PlayerInput = idle;
    const a = w.client(() => [input]), b = w.client();
    a.net.create(1); w.run(0.3); b.net.join('TEST', 1); w.run(0.3); a.net.send({ t: 'start' }); w.run(1);
    const sim = w.room.sim!, p = sim.players[0]!;
    sim.god = true;
    p.abilities[0] = { id: 'blink', tier: 1 };
    // Close to the edge of the map the jump ends early, far below what would count as a jump by its length alone
    // The watcher stands nearby, so that the jump is in their sight
    const q = sim.players[1]!;
    p.x = p.px = 140;
    q.x = q.px = 300;
    w.run(1);
    const seen = () => b.net.sim!.players[0]!.x, from = seen(), trail: number[] = [];
    input = { mx: -1, my: 0, ax: -1, ay: 0, buttons: BTN_ABILITY1 }; w.run(1 / 30);
    input = idle; w.run(1, () => trail.push(seen()));
    const to = seen();
    expect(from - to).toBeGreaterThan(40);
    expect(from - to).toBeLessThan(200);
    // Every frame shows the start or the end of the jump, give or take one step of walking
    expect(trail.filter((x) => Math.abs(x - from) > 12 && Math.abs(x - to) > 12)).toEqual([]);
  });

  it('own movement reacts immediately and matches the server exactly', () => {
    const w = new World(160, 0);
    let dir = 0;
    const a = w.client(() => [{ mx: dir, my: 0, buttons: 0 }]);
    a.net.create(1); w.run(0.4); a.net.send({ t: 'start' }); w.run(1);
    w.room.sim!.god = true;
    const x = a.me.x;
    dir = 1; w.run(0.1);
    expect(a.me.x - x).toBeGreaterThan(12); // the server has not even answered yet
    expect(w.room.sim!.players[0]!.x).toBeLessThan(a.me.x);
    w.run(0.6);
    dir = 0; w.run(0.6);
    expect(a.me.x).toBeCloseTo(w.room.sim!.players[0]!.x, 1);
    expect(a.net.correction).toBeLessThan(1);
    expect(a.net.rtt).toBeGreaterThan(0.15);
  });

  it('walking backwards and dashing are predicted exactly', () => {
    const w = new World(160, 0);
    let input: PlayerInput = idle;
    const a = w.client(() => [input]);
    a.net.create(1); w.run(0.4); a.net.send({ t: 'start' }); w.run(1);
    w.room.sim!.god = true;
    w.room.sim!.barrels = [];
    const x = a.me.x;
    let worst = 0;
    const watch = () => { worst = Math.max(worst, Math.hypot(a.me.ex, a.me.ey)); };
    input = { mx: -1, my: 0, ax: 1, ay: 0, buttons: 0 }; w.run(0.3, watch);
    input = { ...input, buttons: 4 }; w.run(0.5, watch);
    input = idle; w.run(0.6, watch);
    expect(a.me.x - x).toBeLessThan(-150);
    expect(Math.cos(a.me.face)).toBeGreaterThan(0.99);
    expect(a.me.x).toBeCloseTo(w.room.sim!.players[0]!.x, 1);
    expect(worst).toBeLessThan(3);
  });

  it('supplies and reloading are predicted exactly, whole and round by round', () => {
    for (const gun of ['pistol', 'shotgun', 'flamer'] as const) {
      const w = new World(160, 0);
      let input: PlayerInput = idle;
      const a = w.client(() => [input]);
      a.net.create(1); w.run(0.4); a.net.send({ t: 'start' }); w.run(1);
      const sim = w.room.sim!, server = () => sim.players[0]!, full = weapon(gun).capacity!;
      sim.god = true;
      server().weapons[0] = { id: gun, tier: 1 };
      sim.fillWeapons(server());
      w.run(0.5);
      input = { mx: 0, my: 0, buttons: BTN_PRIMARY }; w.run(1);
      input = idle; w.run(0.5);
      expect(server().ammo[0], gun).toBeLessThan(full);
      expect(a.me.ammo, gun).toEqual(server().ammo);
      input = { mx: 0, my: 0, buttons: BTN_RELOAD }; w.run(0.1);
      expect(a.me.reload, gun).toBeGreaterThan(0.3); // the server has not even answered yet
      input = idle; w.run(4);
      expect([a.me.ammo[0], a.me.reload, server().ammo[0]], gun).toEqual([full, 0, full]);
      // Empty the weapon, reload by itself and go on firing
      input = { mx: 0, my: 0, buttons: BTN_PRIMARY }; w.run(9);
      expect(Math.abs(a.me.ammo[0] - server().ammo[0]), gun).toBeLessThanOrEqual(12); // the client is ahead
      input = idle; w.run(4);
      expect([a.me.ammo, a.me.reload], gun).toEqual([server().ammo, server().reload]);
      // Own actions are heard once, from the prediction, and not again from the server
      const heard = (t: string) => a.events.filter((e) => e.t === t).length;
      expect(heard('reload'), gun).toBeGreaterThan(1);
      expect(heard('reloaded'), gun).toBeLessThanOrEqual(heard('reload'));
    }
  });

  it('prediction stays close on a bad line', () => {
    const w = new World(120, 60);
    const a = w.client((c) => [{ mx: Math.sin(c.w.ms / 300), my: Math.cos(c.w.ms / 470), buttons: 1 }]);
    a.net.create(1); w.run(0.5); a.net.send({ t: 'start' }); w.run(1);
    let worst = 0;
    w.run(10, () => { worst = Math.max(worst, Math.hypot(a.me.ex, a.me.ey)); });
    expect(worst).toBeLessThan(45);
    expect(a.net.correction).toBeLessThan(6);
  });

  it('the run goes on when the creator disconnects, and the same code brings the character back', () => {
    const w = new World(40), a = w.client(asBot), b = w.client(asBot);
    a.net.create(1); w.run(0.2); b.net.join('TEST', 1); w.run(0.2); a.net.send({ t: 'start' }); w.run(3);
    w.room.sim!.god = true;
    w.room.sim!.players[0]!.money = 321;
    a.cut(false);
    const t = w.room.sim!.time;
    w.run(4);
    expect(w.room.sim!.time - t).toBeGreaterThan(3.9);
    expect(b.log).toContain('dropped 0');
    expect(b.net.seats[0]).toBe('away');
    expect(b.net.bots.has(0)).toBe(true);
    const again = w.client(asBot); again.net.join('TEST', 1); w.run(1);
    expect(again.net.own).toEqual([0]);
    expect(again.me.money).toBeGreaterThanOrEqual(321);
    expect(b.log).toContain('returned 0');
    expect(b.net.bots.size).toBe(0);
  });

  it('reconnects by itself after a short interruption', () => {
    const w = new World(40), a = w.client(asBot);
    a.net.create(2); w.run(0.2); a.net.send({ t: 'start' }); w.run(2);
    a.cut(); w.run(3);
    expect(a.log).toEqual(['run', 'reconnecting', 'connected', 'run']);
    expect(a.net.own).toEqual([0, 1]);
    const x = a.me.x; w.run(1.5);
    expect(a.me.x).not.toBe(x);
  });

  it('a hidden browser tab is played by a bot and recovers', () => {
    const w = new World(40), a = w.client(), b = w.client();
    a.net.create(1); w.run(0.2); b.net.join('TEST', 1); w.run(0.2); a.net.send({ t: 'start' }); w.run(1);
    w.room.sim!.god = true;
    a.frozen = true; w.run(5);
    expect(b.net.bots.has(0)).toBe(true);
    a.frozen = false; w.run(2);
    expect(b.net.bots.has(0)).toBe(false);
    expect(a.net.sim!.coins.length).toBe(w.room.sim!.coins.length);
  });

  it('shop: everyone buys for themselves, latecomers join, the timer ends the break', () => {
    const w = new World(40), a = w.client(), b = w.client();
    a.net.create(1); w.run(0.2); b.net.join('TEST', 1); w.run(0.2); a.net.send({ t: 'start' }); w.run(1);
    const s = w.room.sim!;
    (s as unknown as { openShop(): void }).openShop();
    s.players[0]!.money = 100; s.players[1]!.money = 100;
    w.run(0.5);
    expect(a.net.sim!.phase).toBe('shop');
    expect(a.net.sim!.players[0]!.offers).toEqual(s.players[0]!.offers);
    a.net.send({ t: 'buy', pid: 0, index: 1, slot: 0 });
    a.net.send({ t: 'buy', pid: 1, index: 1, slot: 0 }); // not mine, must be ignored
    w.run(0.4);
    expect(a.me.money).toBeLessThan(100);
    expect(s.players[1]!.money).toBe(100);
    expect(a.events.filter((e) => e.t === 'buy')).toHaveLength(1);
    expect(b.events.filter((e) => e.t === 'buy')).toHaveLength(0);
    const c = w.client(); c.net.join('TEST', 1); w.run(0.4);
    expect(c.net.own).toEqual([2]);
    expect(c.me.offers).toHaveLength(5);
    expect(a.log).toContain('joined 2');
    a.net.send({ t: 'ready', pid: 0, on: true }); w.run(0.5);
    expect(s.phase).toBe('shop');
    w.run(SHOP_SECONDS);
    expect(s.wave).toBe(2);
    expect(a.net.sim!.phase).toBe('wave');
  });

  it('leaving frees the seat, an empty room gets deleted', () => {
    const w = new World(20), a = w.client(), b = w.client();
    a.net.create(1); w.run(0.2); b.net.join('TEST', 2); w.run(0.2); a.net.send({ t: 'start' }); w.run(1);
    b.net.leave(); w.run(0.3);
    expect(w.room.sim!.headcount).toBe(1);
    expect(a.net.sim!.players.map((p) => p.gone)).toEqual([false, true, true]);
    const c = w.client(); c.net.join('TEST', 1); w.run(0.3);
    expect(c.net.own).toEqual([1]);
    a.net.leave(); c.net.leave(); w.run(0.2);
    expect(w.room.dead).toBe(true);
  });

  it('the creator sets up bots and friendly fire, the server checks them and hands the job on', () => {
    const w = new World(40), a = w.client(), b = w.client();
    a.net.create(1); w.run(0.2); b.net.join('TEST', 1); w.run(0.2);
    expect([a.net.host, b.net.host]).toEqual([true, false]);
    b.net.send({ t: 'settings', settings: { friendlyFire: true, bots: 3, skill: 'hard' } }); w.run(0.2);
    expect(a.net.settings).toEqual({ friendlyFire: false, bots: 0, skill: 'normal' });
    a.net.send({ t: 'settings', settings: { friendlyFire: 'yes', bots: 99, skill: 'toString' } as never }); w.run(0.2);
    expect(a.net.settings).toEqual({ friendlyFire: false, bots: 0, skill: 'normal' });
    a.net.send({ t: 'settings', settings: { friendlyFire: true, bots: 3, skill: 'hard' } }); w.run(0.2);
    expect(b.net.settings).toEqual({ friendlyFire: true, bots: 3, skill: 'hard' });
    expect(b.net.seats).toEqual(['remote', 'here', 'bot', 'bot']);
    a.net.leave(); w.run(0.3);
    expect(b.net.host).toBe(true);
    expect(b.net.seats).toEqual(['bot', 'here', 'bot', 'bot']);
    b.net.send({ t: 'start' }); w.run(0.5);
    const s = w.room.sim!;
    expect([s.friendlyFire, s.players.map((p) => p.cpu)]).toEqual([true, [null, 'hard', 'hard', 'hard']]);
    expect([b.net.sim!.friendlyFire, b.net.sim!.players.map((p) => p.cpu)]).toEqual([true, [null, 'hard', 'hard', 'hard']]);
    b.net.send({ t: 'settings', settings: { friendlyFire: false, bots: 0, skill: 'easy' } }); w.run(0.2);
    expect(b.net.settings.bots).toBe(3); // not during a run
  });

  it('bots play by themselves, a person takes a free seat or else a bot, and bots alone keep no room open', () => {
    const w = new World(40), a = w.client();
    a.net.create(1); w.run(0.2);
    a.net.send({ t: 'settings', settings: { friendlyFire: false, bots: 2, skill: 'hard' } });
    a.net.send({ t: 'start' }); w.run(3);
    const s = w.room.sim!;
    s.god = true;
    expect(s.players.map((p) => p.cpu)).toEqual([null, 'hard', 'hard']);
    const x = s.players[1]!.x, y = s.players[1]!.y;
    w.run(2);
    expect(Math.hypot(s.players[1]!.x - x, s.players[1]!.y - y)).toBeGreaterThan(20);
    expect(a.net.bots.size).toBe(0); // nobody has to be stood in for

    const b = w.client(); b.net.join('TEST', 1); w.run(0.3);
    expect(b.net.own).toEqual([3]);
    s.players[1]!.money = 123;
    const c = w.client(); c.net.join('TEST', 1); w.run(0.3);
    expect(c.net.own).toEqual([1]);
    expect([s.players.length, s.players[1]!.cpu, s.players[1]!.money >= 123]).toEqual([4, null, true]);
    expect(a.net.seats).toEqual(['here', 'remote', 'bot', 'remote']);

    (s as unknown as { openShop(): void }).openShop();
    w.run(1);
    expect(s.players[2]!.ready).toBe(false);
    w.run(1);
    expect(s.players.map((p) => p.ready)).toEqual([false, false, true, false]);

    a.net.leave(); b.net.leave(); c.net.leave(); w.run(0.3);
    expect(w.room.dead).toBe(true);
  });

  it('in the shop everybody gets their own statistics, and only then', () => {
    const w = new World(60), a = w.client(asBot), b = w.client(asBot);
    a.net.create(1); w.run(0.3);
    b.net.join('TEST', 1); w.run(0.3);
    a.net.send({ t: 'start' }); w.run(0.3);
    w.room.sim!.god = true;
    w.run(12);
    const s = w.room.sim!, damage = (p: { last: { by: object } }) => Object.values(p.last.by).reduce((n: number, r) => n + (r as { damage: number }).damage, 0);
    expect(damage(s.players[0]!)).toBe(0);
    // The prediction shoots as well, but only the server counts
    expect(a.me.round.by).toEqual({});
    (s as unknown as { openShop(): void }).openShop();
    w.run(0.5);
    for (const [c, pid] of [[a, 0], [b, 1]] as const) {
      expect(damage(s.players[pid]!)).toBeGreaterThan(0);
      expect(damage(c.me)).toBeCloseTo(damage(s.players[pid]!), 0);
      expect(c.me.total.time).toBeCloseTo(s.players[pid]!.total.time, 0);
      expect(damage(c.net.sim!.players[1 - pid]!)).toBe(0);
    }
  });

  it('needs little bandwidth even with 300 zombies', () => {
    const w = new World(40), a = w.client();
    a.net.create(1); w.run(0.2); a.net.send({ t: 'start' }); w.run(0.5);
    const s = w.room.sim!;
    s.god = true;
    for (let i = 0; i < 300; i++) s.spawnZombie(0, s.players[0]!.x + (i % 20) * 30 - 300, s.players[0]!.y + Math.floor(i / 20) * 30 - 200, 0);
    const before = a.net.received; w.run(3);
    const mbit = ((a.net.received - before) * 8) / 3 / 1e6;
    console.log(`Download with 300 zombies: ${mbit.toFixed(2)} Mbit/s`);
    expect(mbit).toBeLessThan(0.7);
  });
});
