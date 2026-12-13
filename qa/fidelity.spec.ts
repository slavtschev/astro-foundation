// Fidelity tests (framework-owned): the build against the approved references, per design viewport.
// Titles: {page}/page (full page), {page}/{section} (one per data-section), {page}/checks (styles).
import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { loadTargets, paths, pngSize, refName } from './config.mjs';
import { stabilize } from './stabilize.mjs';

const targets = loadTargets();
const refDir = join(paths.cache, 'reference');
const tolerance = targets?.tolerance;

type PageTarget = NonNullable<typeof targets>['pages'][number];

function viewportOf(testInfo: TestInfo) {
  const id = testInfo.project.metadata.viewport as string;
  return { id, ...targets!.viewports[id] };
}

function noRef(testInfo: TestInfo, reason: string) {
  testInfo.annotations.push({ type: 'qa:status', description: 'NO-REF' });
  test.skip(true, reason);
}

async function open(page: Page, target: PageTarget) {
  await page.goto(target.path);
  await stabilize(page);
  return page.evaluate(() => document.documentElement.scrollHeight);
}

const masks = (page: Page, target: PageTarget) => (target.mask ?? []).map((s) => page.locator(s));

for (const target of targets?.pages ?? []) {
  const covers = (viewport: string) => !target.viewports || target.viewports.includes(viewport);

  test(`${target.id}/page`, async ({ page }, testInfo) => {
    const vp = viewportOf(testInfo);
    if (!covers(vp.id)) return noRef(testInfo, `${target.id} has no ${vp.id} design`);
    const ref = join(refDir, refName(target.id, vp.id));
    if (!existsSync(ref)) return noRef(testInfo, `no reference ${refName(target.id, vp.id)}`);

    const refHeight = pngSize(ref).height;
    const pageHeight = await open(page, target);
    const clip = { x: 0, y: 0, width: vp.width, height: Math.min(refHeight, pageHeight) };
    testInfo.annotations.push({
      type: 'qa:compare',
      description: JSON.stringify({
        page: target.id,
        section: null,
        viewport: vp.id,
        refHeight,
        buildHeight: pageHeight,
        deltaHeight: pageHeight - refHeight,
        clip,
      }),
    });
    await expect.soft(page).toHaveScreenshot(refName(target.id, vp.id), {
      fullPage: true,
      clip,
      mask: masks(page, target),
    });
  });

  for (const section of target.sections) {
    test(`${target.id}/${section.id}`, async ({ page }, testInfo) => {
      const vp = viewportOf(testInfo);
      if (!covers(vp.id)) return noRef(testInfo, `${target.id} has no ${vp.id} design`);
      const ref = join(refDir, refName(target.id, vp.id, section.id));
      if (!existsSync(ref))
        return noRef(testInfo, `no reference crop ${refName(target.id, vp.id, section.id)}`);

      const refHeight = pngSize(ref).height;
      const pageHeight = await open(page, target);
      const el = page.locator(`[data-section="${section.id}"]`).first();
      if ((await el.count()) === 0) throw new Error(`section not found: ${section.id}`);

      const { top, height } = await el.evaluate((node) => {
        const r = node.getBoundingClientRect();
        return { top: Math.round(r.top + window.scrollY), height: Math.round(r.height) };
      });
      const clip = {
        x: 0,
        y: top,
        width: vp.width,
        height: Math.max(1, Math.min(refHeight, pageHeight - top)),
      };
      testInfo.annotations.push({
        type: 'qa:compare',
        description: JSON.stringify({
          page: target.id,
          section: section.id,
          viewport: vp.id,
          refHeight,
          buildHeight: height,
          deltaHeight: height - refHeight,
          top,
          refBox: section.box?.[vp.id] ?? null,
          clip,
        }),
      });
      await expect.soft(page).toHaveScreenshot(refName(target.id, vp.id, section.id), {
        fullPage: true,
        clip,
        mask: masks(page, target),
      });
      expect
        .soft(
          Math.abs(height - refHeight),
          `section height ${height}px vs reference ${refHeight}px`,
        )
        .toBeLessThanOrEqual(tolerance!.sizePx);
    });
  }

  test(`${target.id}/checks`, async ({ page }, testInfo) => {
    const vp = viewportOf(testInfo);
    const checks = (target.checks ?? []).filter((c) => c.viewport === vp.id);
    test.skip(!covers(vp.id) || checks.length === 0, `no ${vp.id} checks for ${target.id}`);
    await open(page, target);

    for (const check of checks) {
      const el = page.locator(check.selector).first();
      const found = (await el.count()) > 0;
      const actual: Record<string, string> = found
        ? await el.evaluate((node, props) => {
            const cs = getComputedStyle(node);
            const r = node.getBoundingClientRect();
            const box: Record<string, number> = {
              'box.x': r.left + window.scrollX,
              'box.y': r.top + window.scrollY,
              'box.width': r.width,
              'box.height': r.height,
            };
            return Object.fromEntries(
              props.map((p) => [
                p,
                p in box ? `${Math.round(box[p] * 100) / 100}px` : cs.getPropertyValue(p),
              ]),
            );
          }, Object.keys(check.expect))
        : {};

      for (const [property, expected] of Object.entries(check.expect)) {
        const value = found ? actual[property] : null;
        const pass = value !== null && matches(property, expected, value, tolerance!.stylePx);
        testInfo.annotations.push({
          type: 'qa:check',
          description: JSON.stringify({
            page: target.id,
            viewport: vp.id,
            selector: check.selector,
            property,
            expected,
            actual: value,
            pass,
          }),
        });
        expect
          .soft(
            pass,
            found
              ? `${check.selector} ${property}: expected ${expected}, got ${value}`
              : `no element: ${check.selector}`,
          )
          .toBe(true);
      }
    }
  });
}

function matches(property: string, expected: string, actual: string, stylePx: number) {
  const px = /^(-?\d*\.?\d+)px$/;
  const e = expected.trim().match(px);
  const a = actual.trim().match(px);
  if (e && a) return Math.abs(Number(e[1]) - Number(a[1])) <= stylePx;
  if (property === 'font-family') {
    const first = (v: string) =>
      v
        .split(',')[0]
        .trim()
        .replace(/^["']|["']$/g, '')
        .toLowerCase();
    return first(expected) === first(actual);
  }
  const norm = (v: string) => v.replace(/\s+/g, ' ').trim();
  return norm(expected) === norm(actual);
}
