// @ts-check
// QA runner (framework-owned): builds the site, then runs Playwright in one mode.
// node qa/run.mjs <fidelity|calibrate|smoke|regression|approve> [--no-build] [playwright args…]
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createServer } from 'node:net';
import { join, relative } from 'node:path';
import { paths } from './config.mjs';

/** @type {Record<string, { spec: string, args?: string[], report: string }>} */
const MODES = {
  fidelity: { spec: 'fidelity', report: 'summary.md' },
  calibrate: { spec: 'fidelity', report: 'summary.md' },
  smoke: { spec: 'smoke', report: 'smoke.md' },
  regression: { spec: 'regression', report: 'regression.md' },
  approve: { spec: 'regression', args: ['--update-snapshots=all'], report: 'regression.md' },
};

const [mode, ...rest] = process.argv.slice(2);
const config = MODES[mode];
if (!config) {
  console.error(
    `Usage: node qa/run.mjs <${Object.keys(MODES).join('|')}> [--no-build] [playwright args…]`,
  );
  process.exit(1);
}

if ((mode === 'fidelity' || mode === 'calibrate') && !existsSync(paths.targets)) {
  console.log('No design/qa-targets.json yet. Run /design-handoff first.');
  process.exit(0);
}

const windows = process.platform === 'win32';
const noBuild = rest.includes('--no-build');
const passThrough = rest.filter((arg) => arg !== '--no-build');

if (!noBuild) {
  const build = spawnSync('npx', ['astro', 'build'], { stdio: 'inherit', shell: windows });
  if (build.status !== 0) {
    console.error('Build failed; QA not run.');
    process.exit(build.status ?? 1);
  }
}

/** A free TCP port, so a stale server from an earlier run is never reused. */
const port = await new Promise((done, fail) => {
  const server = createServer();
  server.once('error', fail);
  server.listen(0, '127.0.0.1', () => {
    const address = server.address();
    server.close(() => done(typeof address === 'object' && address ? address.port : 4400));
  });
});

const env = {
  ...process.env,
  QA_PORT: String(port),
  QA_MODE: mode,
  ...(mode === 'calibrate' ? { QA_CALIBRATE: '1' } : {}),
};
const args = ['playwright', 'test', config.spec, ...(config.args ?? []), ...passThrough];
const child = spawn('npx', args, { stdio: 'inherit', env, shell: windows });
child.on('exit', (code) => {
  console.log(`\nQA ${mode}: ${relative(process.cwd(), join(paths.results, config.report))}`);
  process.exit(code ?? 1);
});
