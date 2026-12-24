// @ts-check
// Demo test of the editing rules (framework-owned): EDIT-2, EDIT-4 and EDIT-8.
// Builds a small site from the framework files and qa/fixtures/demo/, and checks ten cases without
// any account. The real src/ is only read. Results stay in qa/.cache/demo/.
// node qa/demo.mjs [--skip-studio]
import { execFile } from 'node:child_process';
import {
  appendFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createServer } from 'node:net';
import { join, resolve } from 'node:path';
import { startServer } from './serve.mjs';

const FIXTURES = 'qa/fixtures/demo';
const ROOT = 'qa/.cache/demo';
const SITES = join(ROOT, 'sites');
const LIVE = join(ROOT, 'live');
const STUDIO = join(ROOT, 'studio');
const FRAMEWORK = [
  'package.json',
  'tsconfig.json',
  'scripts/addresses.mjs',
  'src/components/core/SEO.astro',
  'src/layouts/BaseLayout.astro',
  'src/lib/content.ts',
  'src/lib/seo.ts',
  'src/lib/types.ts',
  'src/lib/url.ts',
  'src/pages/robots.txt.ts',
  'src/styles/index.css',
  'src/styles/reset.css',
  'src/styles/base.css',
  'src/styles/utilities.css',
];

const skipStudio = process.argv.includes('--skip-studio');

/** @typedef {{ id: string, slug: string, name: string, confirmed: boolean }} Service */
/** @type {Service[]} */
const services = JSON.parse(readFileSync(join(FIXTURES, 'site/src/data/services.json'), 'utf8'));
const [renamed, removed, open] = services;
const page = (/** @type {string} */ slug) => `/services/${slug}/`;

/** @type {{ id: number, name: string, pass: boolean | null, detail: string }[]} */
const cases = [];
/** Every condition must hold. The names of the others become the detail. */
const check = (
  /** @type {number} */ id,
  /** @type {string} */ name,
  /** @type {Record<string, boolean>} */ conditions,
  output = '',
) => {
  const wrong = Object.keys(conditions).filter((key) => !conditions[key]);
  cases.push({
    id,
    name,
    pass: !wrong.length,
    detail: wrong.length ? `not true: ${wrong.join('; ')}\n${output.trim().slice(-2000)}` : '',
  });
};

/**
 * @param {string} command @param {string[]} args @param {string} cwd
 * @param {Record<string, string>} [extra] @returns {Promise<{ ok: boolean, output: string }>}
 */
const run = (command, args, cwd, extra = {}) =>
  new Promise((done) => {
    const { CONTEXT: _context, ADDRESSES_URL: _url, ...inherited } = process.env;
    const env = { ...inherited, ASTRO_TELEMETRY_DISABLED: '1', ...extra };
    execFile(
      command,
      args,
      { cwd, env, maxBuffer: 1 << 26, shell: process.platform === 'win32' && command === 'npm' },
      (error, stdout, stderr) => done({ ok: !error, output: `${stdout}${stderr}` }),
    );
  });

/**
 * Builds the demo site in its own folder.
 * @param {string} name
 * @param {{ indexable: boolean, launchedOn: string | null }} state
 * @param {Service[]} entries
 * @param {string} [addressesUrl]
 */
async function build(name, state, entries, addressesUrl) {
  const dir = join(SITES, name);
  for (const file of FRAMEWORK) cpSync(file, join(dir, file));
  cpSync(join(FIXTURES, 'site'), dir, { recursive: true });
  writeFileSync(join(dir, 'src/data/state.json'), JSON.stringify(state));
  writeFileSync(join(dir, 'src/data/services.json'), JSON.stringify(entries));
  const result = await run(
    process.execPath,
    [resolve('node_modules/astro/bin/astro.mjs'), 'build'],
    dir,
    addressesUrl ? { ADDRESSES_URL: addressesUrl } : {},
  );
  const read = (/** @type {string} */ file) => {
    const path = join(dir, 'dist', file);
    return existsSync(path) ? readFileSync(path, 'utf8') : '';
  };
  return {
    ...result,
    dir,
    list: read('services/index.html'),
    redirects: read('_redirects').split('\n'),
    has: (/** @type {string} */ slug) => existsSync(join(dir, 'dist', page(slug), 'index.html')),
    /** Puts this build's address list on the "live" site. */
    publish: () => cpSync(join(dir, 'dist/addresses.json'), join(LIVE, 'addresses.json')),
  };
}

const BEFORE = { indexable: false, launchedOn: null };
const LAUNCH = { indexable: true, launchedOn: null };
const AFTER = { indexable: true, launchedOn: '2026-01-15' };

async function beforeLaunch() {
  const site = await build('1-before-launch', BEFORE, services);
  check(
    1,
    'before launch: every entry is there, the unconfirmed one is marked',
    {
      'build passes': site.ok,
      'three pages': services.every((s) => site.has(s.slug)),
      'three entries in the list': services.every((s) => site.list.includes(s.name)),
      'one mark in the list': site.list.split('<li data-unconfirmed').length === 2,
    },
    site.output,
  );
}

async function launchDay() {
  const site = await build('2-launch-day', LAUNCH, services);
  check(
    2,
    'launch day: the build fails and names the unconfirmed entry',
    {
      'build fails': !site.ok,
      'names the entry': site.output.includes(`- ${open.name}`),
      'names no other entry': !site.output.includes(`- ${renamed.name}`),
    },
    site.output,
  );
}

async function afterLaunch() {
  const live = await startServer({ dir: LIVE, port: 0 });
  const url = `${live.url}/addresses.json`;
  try {
    const first = await build('3-after-launch', AFTER, services);
    check(
      3,
      'after launch: the unconfirmed entry has no page and is not listed',
      {
        'build passes': first.ok,
        'no page': !first.has(open.slug),
        'not in the list': first.list.includes(renamed.name) && !first.list.includes(open.name),
        'named in the build log': first.output.includes(`Left out, not confirmed: ${open.name}`),
      },
      first.output,
    );
    if (!first.ok) return;
    first.publish();

    const NEW = 'first-visit-60';
    const toNew = `${page(renamed.slug)} ${page(NEW)} 301`;
    const toParent = `${page(removed.slug)} /services/ 301`;
    const changed = [{ ...renamed, slug: NEW }, open];

    const edited = await build('4-renamed-and-removed', AFTER, changed, url);
    check(
      4,
      'one renamed, one removed: redirects to the new address and to the parent',
      {
        'build passes': edited.ok,
        'renamed page redirects': edited.redirects.includes(toNew),
        'removed page redirects': edited.redirects.includes(toParent),
        "the project's own rules come first": edited.redirects[1]?.startsWith('/about-us'),
      },
      `${edited.output}\n${edited.redirects.join('\n')}`,
    );
    if (!edited.ok) return;
    edited.publish();

    const again = await build('5-same-again', AFTER, changed, url);
    check(
      5,
      'the same build again: both redirects are still there',
      {
        'build passes': again.ok,
        'renamed page redirects': again.redirects.includes(toNew),
        'removed page redirects': again.redirects.includes(toParent),
      },
      `${again.output}\n${again.redirects.join('\n')}`,
    );
    if (!again.ok) return;
    again.publish();

    const reversed = await build('6-rename-reversed', AFTER, [renamed, open], url);
    check(
      6,
      'the rename reversed: the old address is a page, the other one redirects to it',
      {
        'build passes': reversed.ok,
        'the old address is a page': reversed.has(renamed.slug),
        'it has no redirect': !reversed.redirects.some((r) => r.startsWith(page(renamed.slug))),
        'the other address redirects to it': reversed.redirects.includes(
          `${page(NEW)} ${page(renamed.slug)} 301`,
        ),
      },
      `${reversed.output}\n${reversed.redirects.join('\n')}`,
    );
  } finally {
    await live.close();
  }
}

async function listUnreachable() {
  /** A port nobody listens on. @type {number} */
  const port = await new Promise((done) => {
    const server = createServer();
    server.listen(0, '127.0.0.1', () => {
      const address = /** @type {import('node:net').AddressInfo} */ (server.address());
      server.close(() => done(address.port));
    });
  });
  const url = `http://127.0.0.1:${port}/addresses.json`;
  const site = await build('7-list-unreachable', AFTER, services, url);
  check(
    7,
    "the address list can't be reached: the build fails with a readable message",
    {
      'build fails': !site.ok,
      'the message says why': site.output.includes(
        `Can't read ${url}, so old addresses would be lost`,
      ),
    },
    site.output,
  );
}

async function oldAddress() {
  const site = await build('8-old-addresses', AFTER, services);
  const audit = () =>
    run(process.execPath, [resolve('scripts/check-dist.mjs'), '--strict'], site.dir, {
      QA_DIST: 'dist',
      QA_RESULTS: 'results',
    });
  const good = await audit();
  appendFileSync(join(site.dir, 'old-addresses.txt'), '/prices-2019\n');
  const bad = await audit();
  check(
    8,
    'an old address without a destination: check-dist --strict fails and names it',
    {
      'build passes': site.ok,
      'passes while every address has a destination': good.ok,
      fails: !bad.ok,
      'names the address': bad.output.includes('old address leads nowhere: /prices-2019'),
      'names no other address': bad.output.split('leads nowhere').length === 2,
    },
    `${site.output}\n${good.output}\n${bad.output}`,
  );
}

async function studioStarter() {
  const name = 'the Studio starter passes check-schema';
  if (skipStudio) {
    cases.push({ id: 9, name, pass: null, detail: 'skipped with --skip-studio' });
    return;
  }
  // Keep the packages between runs. They only change with the lockfile.
  const source = 'extras/sanity/studio';
  const lock = readFileSync(join(source, 'package-lock.json'), 'utf8');
  const stamp = join(STUDIO, 'node_modules/.demo-lock');
  const installed = existsSync(stamp) && readFileSync(stamp, 'utf8') === lock;
  rmSync(join(STUDIO, 'src'), { recursive: true, force: true });
  cpSync(source, STUDIO, {
    recursive: true,
    filter: (path) => !/[\\/]node_modules([\\/]|$)/.test(path),
  });
  if (!installed) {
    console.log("→ installing the Studio starter's packages (once, about a minute)");
    const flags = ['--prefer-offline', '--no-audit', '--no-fund', '--ignore-scripts'];
    const install = await run('npm', ['ci', ...flags], STUDIO);
    if (!install.ok) {
      check(9, name, { 'npm ci passes (or use --skip-studio)': false }, install.output);
      return;
    }
    writeFileSync(stamp, lock);
  }
  const file = join(STUDIO, 'src/schemaTypes/index.ts');
  const result = await run(process.execPath, ['scripts/check-schema.mjs', file, '--strict'], '.');
  check(9, name, { passes: result.ok }, result.output);
}

async function brokenSchema() {
  const file = join(FIXTURES, 'studio/broken.ts');
  const { ok, output } = await run(process.execPath, ['scripts/check-schema.mjs', file], '.');
  check(
    10,
    'a type with three mistakes: check-schema finds two errors and one warning',
    {
      fails: !ok,
      'two errors, one warning': output.includes('1 types, 2 errors, 1 warnings'),
      'names the missing help text': output.includes('ERROR service.name: no help text'),
      'names the missing limit': output.includes('ERROR service.intro: no limit'),
      'names the parallel lists': output.includes('WARN  service: lengths and prices'),
    },
    output,
  );
}

rmSync(SITES, { recursive: true, force: true });
rmSync(LIVE, { recursive: true, force: true });
mkdirSync(LIVE, { recursive: true });

console.log('→ building the demo site for each case');
await Promise.all([
  beforeLaunch(),
  launchDay(),
  afterLaunch(),
  listUnreachable(),
  oldAddress(),
  studioStarter(),
  brokenSchema(),
]);

// The demo has its own astro.config.ts, so check that the real one uses the address list too.
const wired = /\baddresses\(site\)/.test(readFileSync('astro.config.ts', 'utf8'));
if (!wired) console.log('\nastro.config.ts has no addresses(site) integration.');

console.log('\nDemo test');
for (const c of cases.sort((a, b) => a.id - b.id)) {
  const status = c.pass === null ? 'SKIP' : c.pass ? 'PASS' : 'FAIL';
  console.log(`  ${status}  ${String(c.id).padStart(2)}  ${c.name}`);
  if (c.detail) console.log(`            ${c.detail.replace(/\n/g, '\n            ')}`);
}
const passed = cases.filter((c) => c.pass).length;
const skipped = cases.filter((c) => c.pass === null).length;
console.log(
  `\n${passed} of 10 cases passed${skipped ? `, ${skipped} skipped` : ''}. Sites: ${SITES}/`,
);
process.exit(wired && passed + skipped === 10 ? 0 : 1);
