// Playwright configuration for the QA system (framework-owned). Run it through `npm run qa*`.
import { defineConfig, type Project } from '@playwright/test';
import {
  DEFAULT_TOLERANCE,
  DEFAULT_VIEWPORTS,
  calibrating,
  loadTargets,
  paths,
} from './qa/config.mjs';

const targets = loadTargets();
const viewports = targets?.viewports ?? DEFAULT_VIEWPORTS;
const tolerance = targets?.tolerance ?? DEFAULT_TOLERANCE;
const baseURL = `http://127.0.0.1:${paths.port}`;

const perViewport = Object.entries(viewports).flatMap(([id, size]): Project[] => [
  {
    name: `fidelity-${id}`,
    testMatch: /fidelity\.spec\.ts/,
    metadata: { viewport: id },
    use: { viewport: size },
    snapshotPathTemplate: `${paths.cache}/reference/{arg}{ext}`,
  },
  {
    name: `regression-${id}`,
    testMatch: /regression\.spec\.ts/,
    metadata: { viewport: id },
    use: { viewport: size },
    snapshotPathTemplate: 'qa/baselines/{arg}--{projectName}-{platform}{ext}',
    expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.001 } },
  },
]);

export default defineConfig({
  testDir: 'qa',
  outputDir: `${paths.results}/artifacts`,
  fullyParallel: true,
  retries: 0,
  reporter: [
    ['list'],
    ['html', { outputFolder: `${paths.results}/html`, open: 'never' }],
    ['./qa/reporter.ts'],
  ],
  globalSetup: './qa/setup.ts',
  updateSnapshots: 'none', // `npm run qa:approve` overrides it on the command line
  webServer: {
    command: `node qa/serve.mjs "${paths.dist}" ${paths.port}`,
    url: `${baseURL}/`,
    reuseExistingServer: false,
  },
  use: {
    browserName: 'chromium',
    baseURL,
    reducedMotion: 'reduce',
    colorScheme: 'light',
    deviceScaleFactor: 1,
  },
  expect: {
    toHaveScreenshot: {
      animations: 'disabled',
      caret: 'hide',
      scale: 'css',
      stylePath: './qa/screenshot.css',
      threshold: tolerance.pixelThreshold,
      // Calibration allows no difference, so every comparison reports its exact ratio.
      maxDiffPixelRatio: calibrating ? 0 : tolerance.maxDiffRatio,
      ...(calibrating ? { maxDiffPixels: 0 } : {}),
    },
  },
  projects: [
    ...perViewport,
    {
      name: 'smoke',
      testMatch: /smoke\.spec\.ts/,
      use: { viewport: { width: 1440, height: 900 } },
    },
  ],
});
