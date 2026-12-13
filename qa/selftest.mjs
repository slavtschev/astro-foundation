// @ts-check
// Self-test of the QA system (framework-owned): references, setup, fidelity specs and reporter,
// run against fixtures with known answers. A build identical to the design must pass; a variant
// with three deliberate changes must be caught.
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';

const FIXTURES = 'qa/fixtures/selftest';
const ROOT = 'qa/.cache/selftest';
const targets = join(ROOT, 'qa-targets.json');

rmSync(ROOT, { recursive: true, force: true });
mkdirSync(ROOT, { recursive: true });
copyFileSync(join(FIXTURES, 'qa-targets.json'), targets);

const env = {
  ...process.env,
  QA_TARGETS: targets,
  // The fixture's referenceDir is <ROOT>/reference, so setup's working copies go one level down.
  QA_CACHE: join(ROOT, 'cache'),
};

/** @param {string} label @param {string[]} args @param {Record<string, string>} extra */
function run(label, args, extra = {}) {
  console.log(`\n→ ${label}`);
  const result = spawnSync(process.execPath, args, { env: { ...env, ...extra }, encoding: 'utf8' });
  const output = `${result.stdout}${result.stderr}`;
  return { status: result.status, output };
}

/** @type {{ name: string, pass: boolean, detail: string }[]} */
const expectations = [];
const expectThat = (/** @type {string} */ name, /** @type {boolean} */ pass, detail = '') =>
  expectations.push({ name, pass, detail });

// 1. References from the fixture design.
const refs = run('qa:references on the fixture design', ['qa/references.mjs']);
expectThat(
  'references captured and boxes written',
  refs.status === 0,
  refs.status === 0 ? '' : refs.output.trim(),
);
if (refs.status !== 0) finish();

/** @param {string} name */
function fidelity(name) {
  const results = join(ROOT, `results-${name}`);
  const r = run(`fidelity against ${FIXTURES}/${name}`, ['qa/run.mjs', 'fidelity', '--no-build'], {
    QA_DIST: join(FIXTURES, name),
    QA_RESULTS: results,
  });
  const file = join(results, 'summary.json');
  if (!existsSync(file)) {
    expectThat(`${name}: summary.json written`, false, r.output.split('\n').slice(-30).join('\n'));
    return null;
  }
  return {
    status: r.status,
    output: r.output,
    summary: JSON.parse(readFileSync(file, 'utf8')),
    results,
  };
}

const find = (/** @type {any} */ s, /** @type {string} */ test, /** @type {string} */ viewport) =>
  s.comparisons.find((/** @type {any} */ c) => c.test === test && c.viewport === viewport);

// 2. Identical build: everything passes.
const same = fidelity('build');
if (same) {
  const { comparisons, checks } = same.summary;
  expectThat(
    'build: 8 comparisons (page + 3 sections × 2 viewports)',
    comparisons.length === 8,
    `got ${comparisons.length}`,
  );
  for (const c of comparisons)
    expectThat(
      `build: ${c.test} ${c.viewport} PASS`,
      c.status === 'PASS',
      c.status + (c.message ? ` ${c.message}` : ''),
    );
  expectThat(
    'build: style checks pass',
    checks.length > 0 && checks.every((/** @type {any} */ c) => c.pass),
    JSON.stringify(checks),
  );
  expectThat(
    'build: Playwright exit code 0',
    same.status === 0,
    same.status !== 0 ? same.output.split('\n').slice(-20).join('\n') : '',
  );
}

// 3. Variant: h1 64px on desktop, card gap 48px, different footer colour.
const variant = fidelity('build-variant');
if (variant) {
  const s = variant.summary;
  const caught = (
    /** @type {string} */ test,
    /** @type {string} */ vp,
    statuses = ['DIFF', 'SIZE'],
  ) => {
    const c = find(s, test, vp);
    expectThat(
      `variant: ${test} ${vp} is ${statuses.join(' or ')}`,
      Boolean(c && statuses.includes(c.status)),
      c ? c.status : 'missing',
    );
  };
  caught('home/hero', 'desktop'); // the h1 change is desktop-only
  for (const vp of ['mobile', 'desktop']) {
    caught('home/cards', vp);
    caught('home/footer', vp);
    caught('home/page', vp, ['DIFF']);
  }
  const h1 = s.checks.find(
    (/** @type {any} */ c) => c.property === 'font-size' && c.viewport === 'desktop',
  );
  expectThat(
    'variant: home/checks fails on h1 font-size',
    Boolean(h1 && !h1.pass),
    h1 ? `actual ${h1.actual}` : 'no check',
  );
  expectThat(
    'variant: Playwright exit code is non-zero',
    variant.status !== 0,
    `exit ${variant.status}`,
  );
  const withImages = s.comparisons.filter((/** @type {any} */ c) => c.status === 'DIFF');
  const linksOk = withImages.every((/** @type {any} */ c) =>
    ['diff', 'actual', 'expected'].every(
      (k) => c.images[k] && existsSync(resolve(variant.results, c.images[k])),
    ),
  );
  expectThat(
    'variant: DIFF image links resolve from the results folder',
    withImages.length > 0 && linksOk,
  );
}

finish();

function finish() {
  console.log('\nQA self-test');
  for (const e of expectations) {
    console.log(
      `  ${e.pass ? 'PASS' : 'FAIL'}  ${e.name}${!e.pass && e.detail ? `\n        ${e.detail.replace(/\n/g, '\n        ')}` : ''}`,
    );
  }
  const failed = expectations.filter((e) => !e.pass).length;
  console.log(
    `\n${expectations.length - failed} of ${expectations.length} expectations passed. Results: ${ROOT}/`,
  );
  process.exit(failed ? 1 : 0);
}
