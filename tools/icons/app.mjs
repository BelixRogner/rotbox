// Makes the PNG icons for home screens from public/favicon.svg, with the installed Chrome: node tools/icons/app.mjs
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const file = (name) => new URL(`../../public/${name}`, import.meta.url);
const svg = readFileSync(file('favicon.svg'), 'utf8');
/** share: how much of the square the picture covers. Without a background it stays transparent. */
const ICONS = [
  { name: 'icon-192.png', size: 192, share: 1 },
  { name: 'icon-512.png', size: 512, share: 1 },
  { name: 'icon-maskable.png', size: 512, share: 0.72, background: '#33402a' }, // Android cuts a circle out of it
  { name: 'apple-touch-icon.png', size: 180, share: 0.86, background: '#33402a' }, // iPhones round the corners and know no transparency
];
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();
for (const { name, size, share, background = 'transparent' } of ICONS) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>body{margin:0;height:100vh;display:grid;place-items:center;background:${background}}svg{width:${share * 100}%}</style>${svg}`);
  await page.screenshot({ path: file(name).pathname, omitBackground: true });
}
await browser.close();
