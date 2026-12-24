// @ts-check
// Speed test (framework-owned): builds the site, then runs Lighthouse on every route.
// node qa/speed.mjs [--no-build] [/route …]
// Pages run one after another on purpose: parallel runs would slow each other down.
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { join, relative } from 'node:path';
import { chromium } from '@playwright/test';
import lighthouse from 'lighthouse';
import { DEFAULT_SPEED, loadTargets, paths, routesFromDist } from './config.mjs';
import { startServer } from './serve.mjs';

/** @type {Record<string, string>} */
const LABELS = {
  performance: 'Performance',
  accessibility: 'Accessibility',
  'best-practices': 'Best practices',
  seo: 'SEO',
};

const args = process.argv.slice(2);
const only = args.filter((arg) => arg.startsWith('/'));
const floors = loadTargets()?.speed ?? DEFAULT_SPEED;

if (!args.includes('--no-build')) {
  const windows = process.platform === 'win32';
  const build = spawnSync('npx', ['astro', 'build'], { stdio: 'inherit', shell: windows });
  if (build.status !== 0) {
    console.error('Build failed; speed test not run.');
    process.exit(build.status ?? 1);
  }
}

const bare = (/** @type {string} */ route) => route.replace(/\/$/, '');
const all = routesFromDist(paths.dist);
const routes = only.length ? all.filter((r) => only.some((o) => bare(o) === bare(r))) : all;
const unknown = only.filter((o) => !all.some((r) => bare(o) === bare(r)));
if (unknown.length || !routes.length) {
  console.error(
    unknown.length
      ? `Not in the build: ${unknown.join(', ')}`
      : `No pages in ${relative(process.cwd(), paths.dist)}/.`,
  );
  process.exit(1);
}

/** @returns {Promise<number>} */
const freePort = () =>
  new Promise((done, fail) => {
    const probe = createServer();
    probe.once('error', fail);
    probe.listen(0, '127.0.0.1', () => {
      const { port } = /** @type {import('node:net').AddressInfo} */ (probe.address());
      probe.close(() => done(port));
    });
  });

const server = await startServer({ dir: paths.dist, port: 0 });
const port = await freePort();
const browser = await chromium.launch({ args: [`--remote-debugging-port=${port}`] });

/** @param {string} route */
async function audit(route) {
  // Pages are noindex until launch, so that one audit would fail on purpose.
  const run = await lighthouse(server.url + route, {
    port,
    logLevel: 'error',
    onlyCategories: Object.keys(LABELS),
    skipAudits: ['is-crawlable'],
  });
  if (!run) throw new Error(`Lighthouse returned nothing for ${route}`);
  const { categories, audits, runtimeError } = run.lhr;
  if (runtimeError) throw new Error(`Lighthouse failed on ${route}: ${runtimeError.message}`);
  const value = (/** @type {string} */ id) => audits[id]?.numericValue ?? 0;
  return {
    route,
    /** @type {Record<string, number>} */
    scores: Object.fromEntries(
      Object.keys(LABELS).map((id) => [id, Math.round((categories[id]?.score ?? 0) * 100)]),
    ),
    lcp: value('largest-contentful-paint'),
    cls: value('cumulative-layout-shift'),
    tbt: value('total-blocking-time'),
    /** Failed audits per category. @type {Record<string, string[]>} */
    failed: Object.fromEntries(
      Object.keys(LABELS).map((id) => [
        id,
        (categories[id]?.auditRefs ?? [])
          .map((ref) => audits[ref.id])
          .filter((a) => a && a.score !== null && a.score < 0.9)
          .map((a) => a.title + (a.displayValue ? ` (${a.displayValue})` : '')),
      ]),
    ),
  };
}

const below = (/** @type {Awaited<ReturnType<typeof audit>>} */ result) =>
  Object.keys(LABELS).filter((id) => result.scores[id] < floors[id]);
const seconds = (/** @type {number} */ ms) => `${(ms / 1000).toFixed(1)} s`;

/** @type {Awaited<ReturnType<typeof audit>>[]} */
const results = [];
try {
  for (const route of routes) {
    let runs = [await audit(route)];
    // One slow run can be noise. Three runs and the middle one decide.
    if (runs[0].scores.performance < floors.performance)
      runs = [...runs, await audit(route), await audit(route)];
    runs.sort((a, b) => a.scores.performance - b.scores.performance);
    const result = runs[Math.floor(runs.length / 2)];
    results.push(result);
    const scores = Object.keys(LABELS).map((id) => `${LABELS[id]} ${result.scores[id]}`);
    console.log(`${below(result).length ? 'LOW ' : 'PASS'}  ${route}  ${scores.join(' · ')}`);
  }
} finally {
  await browser.close();
  await server.close();
}

results.sort((a, b) => a.scores.performance - b.scores.performance || b.lcp - a.lcp);
const low = results.filter((r) => below(r).length);
const lines = [
  `# Speed test — ${new Date().toISOString()}`,
  '',
  `Floors: ${Object.keys(LABELS)
    .map((id) => `${LABELS[id]} ${floors[id]}`)
    .join(' · ')}`,
  `Totals: ${results.length - low.length} PASS · ${low.length} LOW`,
  '',
  '## Pages (slowest first)',
  '',
  `| Status | Page | ${Object.values(LABELS).join(' | ')} | LCP | CLS | Blocking time |`,
  `|${'---|'.repeat(Object.keys(LABELS).length + 5)}`,
  ...results.map(
    (r) =>
      `| ${below(r).length ? 'LOW' : 'PASS'} | ${r.route} | ${Object.keys(LABELS)
        .map((id) => r.scores[id])
        .join(' | ')} | ${seconds(r.lcp)} | ${r.cls.toFixed(3)} | ${Math.round(r.tbt)} ms |`,
  ),
  '',
];
for (const r of low) {
  lines.push(`## ${r.route}`, '');
  for (const id of below(r)) {
    lines.push(`${LABELS[id]} ${r.scores[id]}, floor ${floors[id]}:`, '');
    lines.push(
      ...(r.failed[id].length ? r.failed[id].map((t) => `- ${t}`) : ['- no failed audit']),
    );
    lines.push('');
  }
}
const report = join(paths.results, 'speed.md');
mkdirSync(paths.results, { recursive: true });
writeFileSync(report, lines.join('\n'));

console.log(`\n${results.length - low.length} of ${results.length} pages at or above the floors`);
if (low.length) console.log(`Below a floor: ${low.map((r) => r.route).join(', ')}`);
console.log(`Report: ${relative(process.cwd(), report)}`);
process.exit(low.length ? 1 : 0);
