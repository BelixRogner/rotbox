// Called by build.sh
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const SLOTS = ['menu', 'wave', 'boss'];
/** Seconds of the loop repeated on both sides. Padding and warm-up of the codec stay in there, whatever the browser makes of them. */
const PAD = 0.5;
const LOUDNESS = -18, PEAK = -2; // LUFS, dBTP
const BITRATE = '88k';

const [folder, target, ...wishes] = process.argv.slice(2);
const list = JSON.parse(readFileSync(join(folder, 'tracks.json'), 'utf8'));
const ffmpeg = (...args) => {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostdin', '-y', ...args], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(r.stderr);
  return r.stderr;
};

const jsonFile = join(target, 'tracks.json');
const result = existsSync(jsonFile) ? JSON.parse(readFileSync(jsonFile, 'utf8')) : {};
const wanted = wishes.length ? wishes.map((w) => w.split('=')) : SLOTS.map((slot) => [slot, null]);
for (const [slot, number] of wanted) {
  const track = list.find((t) => t.slot === slot && (number === null ? t.favourite : String(t.n) === number));
  if (!SLOTS.includes(slot) || !track) throw new Error(`no track for ${slot}${number === null ? '' : `=${number}`}`);
  const wav = join(folder, track.loop), out = join(target, `${slot}.ogg`);
  const [rate, samples] = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=sample_rate,duration_ts', '-of', 'csv=p=0', wav], { encoding: 'utf8' }).stdout.trim().split(',').map(Number);
  const length = samples / rate, pad = Math.round(PAD * rate);
  if (!(length > 5)) throw new Error(`${wav} is no loop`);
  const measured = JSON.parse(ffmpeg('-i', wav, '-af', 'loudnorm=print_format=json', '-f', 'null', '-').match(/\{[^{}]*\}/)[0]);
  const gain = Math.min(LOUDNESS - Number(measured.input_i), PEAK - Number(measured.input_tp));
  ffmpeg('-i', wav, '-filter_complex',
    `[0]asplit=3[a][b][c];[a]atrim=start_sample=${samples - pad},asetpts=N/SR/TB[tail];[b]atrim=end_sample=${pad},asetpts=N/SR/TB[head];[tail][c][head]concat=n=3:v=0:a=1,volume=${gain}dB,aresample=48000[out]`,
    '-map', '[out]', '-map_metadata', '-1', '-ac', '2', '-c:a', 'libopus', '-b:a', BITRATE, '-vbr', 'on', '-application', 'audio', out);
  const { title, author, licence, licence_url: licenceUrl, page_url: url } = track;
  result[slot] = { title, author, licence, licenceUrl, url, start: pad / rate, length };
  console.log(`${slot}: ${title} (${author}), ${length.toFixed(3)} s, ${(statSync(out).size / 1e6).toFixed(2)} MB, ${gain.toFixed(1)} dB`);
}
const done = SLOTS.filter((s) => result[s]).map((s) => [s, result[s]]);
writeFileSync(jsonFile, `${JSON.stringify(Object.fromEntries(done), null, 2)}\n`);
const NAMES = { menu: 'Menu and shop', wave: 'Waves', boss: 'Boss waves' };
writeFileSync(join(target, '../../docs/credits.md'), `# Credits

Written by \`tools/music/build.sh\`, together with the music in \`src/music/\`. The game names the tracks under Settings → Sound.

## Music

${done.map(([slot, t]) => `- ${NAMES[slot]}: ["${t.title}"](${t.url}) by ${t.author}, licensed under [${t.licence}](${t.licenceUrl}). Changed: cut to a loop, loudness adjusted, encoded as Opus.`).join('\n')}
`);
