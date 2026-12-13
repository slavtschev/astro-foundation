// @ts-check
// Astro Foundation — fluid value generator (framework-owned).
// node scripts/fluid.mjs <minPx> <maxPx> [--from <px>] [--to <px>] [--px]
// Prints a clamp() that is exact at both design widths and clamped outside them.
// The design widths default to the smallest and largest viewport in design/qa-targets.json.
import { existsSync, readFileSync } from 'node:fs';

const args = process.argv.slice(2);
const flag = (/** @type {string} */ name) => {
  const i = args.indexOf(name);
  return i === -1 ? undefined : args.splice(i, 2)[1];
};
const usePx = args.includes('--px');
if (usePx) args.splice(args.indexOf('--px'), 1);
let from = flag('--from');
let to = flag('--to');
const [min, max] = args.map(Number);

if (args.length !== 2 || !Number.isFinite(min) || !Number.isFinite(max)) {
  console.error('Usage: npm run fluid -- <minPx> <maxPx> [--from <px>] [--to <px>] [--px]');
  process.exit(1);
}

if (from === undefined || to === undefined) {
  let widths = [390, 1440];
  const targets = 'design/qa-targets.json';
  if (existsSync(targets)) {
    const viewports = Object.values(JSON.parse(readFileSync(targets, 'utf8')).viewports ?? {});
    const all = viewports
      .map((v) => Number(/** @type {{ width: number }} */ (v).width))
      .filter(Boolean);
    if (all.length >= 2) widths = [Math.min(...all), Math.max(...all)];
  }
  from ??= String(widths[0]);
  to ??= String(widths[1]);
}
const fromPx = Number(from);
const toPx = Number(to);
if (!(toPx > fromPx)) {
  console.error(`--to (${to}) must be larger than --from (${from}).`);
  process.exit(1);
}

const round = (/** @type {number} */ n) => Number(n.toFixed(4)) || 0;
const len = (/** @type {number} */ px) => (usePx ? `${round(px)}px` : `${round(px / 16)}rem`);
const comment = `/* ${min}px @${fromPx} → ${max}px @${toPx} */`;

if (min === max) {
  console.log(len(min));
  console.log(comment);
} else {
  const slope = (max - min) / (toPx - fromPx);
  const intercept = min - slope * fromPx;
  const vw = round(slope * 100);
  const preferred = `${len(intercept)} ${vw < 0 ? '-' : '+'} ${Math.abs(vw)}vw`;
  console.log(`clamp(${len(Math.min(min, max))}, ${preferred}, ${len(Math.max(min, max))})`);
  console.log(comment);
}
