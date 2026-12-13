// Smoke tests (framework-owned): every route in the build, at 1440px and across the sweep widths.
// Console and page errors, failed same-origin requests, images, axe WCAG 2.2 AA, horizontal overflow.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { SWEEP_WIDTHS, loadTargets, paths, routesFromDist } from './config.mjs';
import { stabilize } from './stabilize.mjs';

const routes = routesFromDist(paths.dist);
const exceptions = loadTargets()?.a11yExceptions ?? [];
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

test.skip(routes.length === 0, `no HTML pages in ${paths.dist}. Build first.`);

for (const route of routes) {
  test(`smoke${route}`, async ({ page, baseURL }, testInfo) => {
    const origin = new URL(baseURL!).origin;
    const problems: string[] = [];
    page.on(
      'console',
      (msg) => msg.type() === 'error' && problems.push(`console error: ${msg.text()}`),
    );
    page.on('pageerror', (error) => problems.push(`page error: ${error.message}`));
    page.on('requestfailed', (req) => {
      if (new URL(req.url()).origin === origin)
        problems.push(`request failed: ${req.url()} (${req.failure()?.errorText})`);
    });
    page.on('response', (res) => {
      if (new URL(res.url()).origin === origin && res.status() >= 400)
        problems.push(`HTTP ${res.status()}: ${res.url()}`);
    });

    const response = await page.goto(route);
    expect.soft(response?.status(), `HTTP status of ${route}`).toBeLessThan(400);
    await stabilize(page);

    // Images: alt attribute present and the file decoded.
    const images = await page.$$eval('img', (imgs) =>
      imgs.map((img) => ({
        src: img.currentSrc || img.src,
        alt: img.hasAttribute('alt'),
        loaded: img.naturalWidth > 0,
      })),
    );
    for (const img of images) {
      if (!img.alt) problems.push(`image without alt: ${img.src}`);
      if (!img.loaded) problems.push(`image not loaded: ${img.src}`);
    }

    // Accessibility. Approved exceptions (rule + selector) are removed node by node.
    const axe = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    for (const violation of axe.violations) {
      const nodes = [];
      for (const node of violation.nodes) {
        const selector = node.target.map(String).join(' ');
        const excepted = await Promise.all(
          exceptions
            .filter((e: { rule: string }) => e.rule === violation.id)
            .map((e: { selector: string }) =>
              page
                .locator(String(node.target[0]))
                .first()
                .evaluate((el, sel) => el.matches(sel), e.selector)
                .catch(() => false),
            ),
        );
        if (!excepted.some(Boolean)) nodes.push(selector);
      }
      if (!nodes.length) continue;
      const line = `axe ${violation.impact} ${violation.id}: ${violation.help} (${nodes.slice(0, 5).join(', ')}${nodes.length > 5 ? ', …' : ''})`;
      if (violation.impact === 'serious' || violation.impact === 'critical') problems.push(line);
      else testInfo.annotations.push({ type: 'qa:a11y', description: line });
    }

    // Horizontal overflow at every sweep width.
    for (const width of SWEEP_WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      await page.evaluate(
        () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
      );
      const overflow = await page.evaluate(() => {
        const vw = window.innerWidth;
        if (document.documentElement.scrollWidth <= vw + 1) return null;
        const describe = (el: Element) =>
          el.tagName.toLowerCase() +
          (el.id ? `#${el.id}` : '') +
          (el.getAttribute('data-section')
            ? `[data-section="${el.getAttribute('data-section')}"]`
            : '') +
          [...el.classList]
            .slice(0, 2)
            .map((c) => `.${c}`)
            .join('');
        const offenders = [...document.body.querySelectorAll('*')]
          .map((el) => ({ el, right: el.getBoundingClientRect().right }))
          .filter(({ right }) => right > vw + 1)
          .slice(0, 5)
          .map(({ el, right }) => `${describe(el)} (right edge ${Math.round(right)}px)`);
        return { scrollWidth: document.documentElement.scrollWidth, offenders };
      });
      if (overflow) {
        problems.push(
          `horizontal overflow at ${width}px: scrollWidth ${overflow.scrollWidth}px; ${overflow.offenders.join(', ')}`,
        );
      }
    }

    for (const problem of problems) expect.soft(false, problem).toBe(true);
  });
}
