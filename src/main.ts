import './style.css';
import 'pixi.js/unsafe-eval'; // erlaubt eine strenge Content-Security-Policy ohne eval
import { Sound } from './audio';
import { Inputs, type Device, type MenuInput } from './input';
import { Renderer } from './render/renderer';
import { botInput, botShop } from './sim/bot';
import { Sim, TICK } from './sim/sim';
import { Ui } from './ui';

const query = new URLSearchParams(location.search);
const stress = Math.min(2500, Number(query.get('stress')) || 0);
const autoplay = query.has('bot');

type Mode = 'title' | 'game' | 'shop' | 'pause' | 'over';

async function boot(): Promise<void> {
  const ui = new Ui(), sound = new Sound(), inputs = new Inputs();
  const renderer = await Renderer.create(document.getElementById('stage')!, query.get('renderer') === 'webgpu' ? 'webgpu' : 'webgl');
  renderer.shakeOn = localStorage.getItem('rotbox.shake') !== '0';
  ui.sound = (k) => sound.ui(k);

  let mode: Mode = 'title', resumeTo: Mode = 'game';
  let joined: Device[] = [];
  let sim: Sim;
  let demo = true;
  let acc = 0, last = performance.now();
  let best = Number(localStorage.getItem('rotbox.best')) || 0;
  let debug = stress > 0, simMs = 0, drawMs = 0, fps = 60;
  const debugEl = document.getElementById('debug')!;

  const setMode = (m: Mode) => { mode = m; ui.show(m); };

  function newSim(players: number, seed = Number(query.get('seed')) || (Math.random() * 2 ** 31) | 0): void {
    sim = new Sim(seed, players);
    renderer.reset(sim, seed);
    acc = 0;
  }
  function title(): void {
    demo = true;
    newSim(2);
    sim.god = true;
    for (let i = 0; i < 3; i++) sim.startWave(); // etwas Leben im Hintergrund
    setMode('title');
  }
  function start(): void {
    if (!joined.length) return;
    demo = false;
    newSim(joined.length);
    if (stress) {
      sim.god = true;
      sim.toSpawn = 0;
      while (sim.zn < stress) {
        const x = 40 + Math.random() * 2320, y = 40 + Math.random() * 1520;
        if (!sim.map.isSolid(x, y)) sim.spawnZombie([0, 0, 0, 1, 2, 3, 4][(Math.random() * 7) | 0]!, x, y, 0);
      }
    }
    sound.ui('start');
    setMode('game');
    handleEvents();
  }
  function pause(): void {
    if (mode !== 'game' && mode !== 'shop') return;
    resumeTo = mode;
    setMode('pause');
  }

  const pauseEntries = () => ['Weiter', `Ton: ${sound.muted ? 'aus' : 'an'}`, `Wackeln: ${renderer.shakeOn ? 'an' : 'aus'}`, 'Vollbild', 'Zum Hauptmenü'];
  function pick(i: number): void {
    if (mode === 'pause') {
      if (i === 0) setMode(resumeTo);
      else if (i === 1) sound.toggle();
      else if (i === 2) { renderer.shakeOn = !renderer.shakeOn; localStorage.setItem('rotbox.shake', renderer.shakeOn ? '1' : '0'); }
      else if (i === 3) fullscreen();
      else title();
    } else if (mode === 'over') { if (i === 0) start(); else title(); }
    sound.ui('ok');
  }
  function fullscreen(): void {
    if (document.fullscreenElement) void document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  }

  /** Ereignisse des letzten Schritts an Grafik, Ton, Vibration und Menüs verteilen */
  function handleEvents(): void {
    const ev = sim.events;
    if (!ev.length) return;
    sim.events = [];
    renderer.handle(ev, sim);
    if (demo) return;
    sound.play(ev);
    for (const e of ev) {
      if (e.t === 'wave') ui.banner(`Welle ${e.n}`, e.boss ? 'Der Kasten kommt!' : `${sim.remaining} Zombies`);
      else if (e.t === 'cleared') ui.banner('Geschafft!', 'Der Shop öffnet');
      else if (e.t === 'shop') { ui.openShop(sim); setMode('shop'); }
      else if (e.t === 'buy') sound.ui(e.ok ? 'ok' : 'no');
      else if (e.t === 'hurt') joined[e.player]?.rumble(0.7, 160);
      else if (e.t === 'over') {
        const record = sim.wave > best;
        if (record && !stress) { best = sim.wave; localStorage.setItem('rotbox.best', String(best)); }
        ui.over(sim, record);
        setMode('over');
        overAt = performance.now();
      }
    }
  }
  let overAt = 0;

  addEventListener('pointerdown', () => sound.unlock());
  addEventListener('keydown', () => sound.unlock());
  addEventListener('gamepaddisconnected', pause);
  document.addEventListener('visibilitychange', () => { if (document.hidden && !stress) pause(); });
  inputs.onKey = (code) => {
    if (code === 'F3') { debug = !debug; debugEl.textContent = ''; }
    if (code === 'KeyM') sound.toggle();
    if (code === 'KeyF') fullscreen();
  };
  document.getElementById('startBtn')!.addEventListener('click', () => start());
  document.getElementById('shopCols')!.addEventListener('click', (e) => { ui.shopClick(sim, e.target as HTMLElement); });
  for (const id of ['pauseList', 'overList'])
    document.getElementById(id)!.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-i]');
      if (b) pick(Number(b.dataset.i));
    });

  function menus(now: number): void {
    const read = new Map<Device, MenuInput>(inputs.devices.map((d) => [d, d.menu(now)]));
    if (mode === 'title') {
      for (const [d, m] of read) {
        const i = joined.indexOf(d);
        if (i < 0 && m.confirm && joined.length < 4) { joined.push(d); sound.unlock(); sound.ui('ok'); d.rumble(0.4, 90); }
        else if (i >= 0 && (m.back || !d.connected)) { joined = joined.filter((x) => x !== d); sound.ui('no'); }
        else if (m.start && joined.length) { start(); return; }
      }
      ui.lobby(joined, inputs.devices, best);
      return;
    }
    if (mode === 'shop') {
      joined.forEach((d, i) => { const m = read.get(d)!; if (mode === 'shop' && sim.phase === 'shop') m.start ? pause() : ui.shopInput(sim, i, m); });
      if (autoplay && sim.phase === 'shop') botShop(sim, 0);
      handleEvents();
      if (mode !== 'shop') return;
      if (sim.phase === 'wave') setMode('game');
      else ui.shop(sim, joined);
      return;
    }
    const entries = mode === 'pause' ? pauseEntries() : ['Nochmal', 'Zum Hauptmenü'];
    for (const d of joined) {
      const m = read.get(d)!;
      if (m.up || m.down) { ui.menuIndex = (ui.menuIndex + (m.down ? 1 : entries.length - 1)) % entries.length; sound.ui('move'); }
      if (m.start && mode === 'pause') { setMode(resumeTo); return; }
      // Kurze Sperre, damit Dauerfeuer beim Tod nicht sofort neu startet
      if (m.confirm && (mode !== 'over' || now - overAt > 900)) { pick(ui.menuIndex); return; }
    }
    ui.list(mode === 'pause' ? 'pauseList' : 'overList', entries);
  }

  function frame(now: number): void {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    fps += (1 / Math.max(dt, 0.001) - fps) * 0.05;
    inputs.poll();

    const running = mode === 'game' || mode === 'title';
    if (mode === 'game') {
      // Start/Esc ist die einzige Menütaste während des Kampfs
      for (const d of joined) if (d.startPressed()) { pause(); break; }
    }
    if (mode !== 'game') menus(now);

    if (running && (mode === 'game' || mode === 'title')) {
      acc = Math.min(acc + dt, TICK * 5);
      const t0 = performance.now();
      while (acc >= TICK) {
        acc -= TICK;
        const input = demo ? sim.players.map((p) => botInput(sim, p.id)) : joined.map((d, i) => (autoplay && i === 0 ? botInput(sim, 0) : d.consume()));
        sim.step(input);
        handleEvents();
        if (demo && sim.phase === 'shop') sim.players.forEach((p) => botShop(sim, p.id));
        if ((mode as Mode) !== 'game' && (mode as Mode) !== 'title') break;
      }
      simMs += (performance.now() - t0 - simMs) * 0.05;
    }
    const t1 = performance.now();
    renderer.render(sim, mode === 'game' || mode === 'title' ? acc / TICK : 1, mode === 'pause' ? 0 : dt);
    drawMs += (performance.now() - t1 - drawMs) * 0.05;
    if (!demo) ui.hud(sim, joined);
    sound.intensity = mode === 'game' ? Math.min(1, 0.3 + sim.zn / 70) : 0;
    sound.music();
    if (debug) debugEl.textContent = `${fps.toFixed(0)} fps · Logik ${simMs.toFixed(1)} ms · Grafik ${drawMs.toFixed(1)} ms · ${sim.zn} Zombies · ${sim.bn} Kugeln · ${renderer.effectCount} Effekte · ${renderer.backend}`;
  }

  title();
  if (stress || autoplay) { joined = [inputs.devices[0]!]; start(); }
  // Lesezugriff für automatische Tests
  Object.assign(window, { __ROTBOX__: { get sim() { return sim; }, get mode() { return mode; }, get perf() { return { fps, simMs, drawMs, backend: renderer.backend }; } } });
  document.body.classList.add('loaded');
  requestAnimationFrame(frame);
}

boot().catch((e: unknown) => {
  console.error(e);
  const box = document.getElementById('fail')!;
  box.hidden = false;
  box.querySelector('pre')!.textContent = String(e);
});
