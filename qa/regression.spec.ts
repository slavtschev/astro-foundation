// Regression tests (framework-owned): the build against the designer-approved baselines.
// Baselines live in qa/baselines/ and are written only by `npm run qa:approve`.
import { test, expect } from '@playwright/test';
import { existsSync, readdirSync } from 'node:fs';
import { paths, routesFromDist } from './config.mjs';
import { stabilize } from './stabilize.mjs';

const BASELINES = 'qa/baselines';
const hasBaselines =
  existsSync(BASELINES) && readdirSync(BASELINES).some((f) => f.endsWith('.png'));
const approving = process.env.QA_MODE === 'approve';

/** `/` → index, `/a/b/` → a--b */
const slug = (route: string) => route.replace(/^\/|\/$/g, '').replace(/\//g, '--') || 'index';

if (!hasBaselines && !approving) {
  test('regression', () => {
    test.skip(true, 'No baselines yet. After designer approval run npm run qa:approve');
  });
} else {
  for (const route of routesFromDist(paths.dist)) {
    test(`regression${route}`, async ({ page }) => {
      await page.goto(route);
      await stabilize(page);
      await expect(page).toHaveScreenshot(`${slug(route)}.png`, { fullPage: true });
    });
  }
}
