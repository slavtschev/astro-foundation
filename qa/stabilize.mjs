// @ts-check
// Page stabilisation before any capture or measurement (framework-owned).
// Brings a page to its final, static state so screenshots are deterministic.

/**
 * @param {import('@playwright/test').Page} page
 * @param {{ hide?: string[] }} [options] extra selectors to hide, besides [data-qa-hide]
 */
export async function stabilize(page, { hide = [] } = {}) {
  await page.waitForLoadState('load');
  await page.addStyleTag({
    content: `${['[data-qa-hide]', ...hide].join(', ')} { visibility: hidden !important; }`,
  });
  await page.evaluate(async () => {
    const frame = () => new Promise((done) => requestAnimationFrame(() => done(undefined)));
    for (const img of document.querySelectorAll('img[loading="lazy"]'))
      img.setAttribute('loading', 'eager');
    // Scroll through the page to trigger lazy loading and reveal effects, then back to the top.
    const step = Math.max(window.innerHeight, 1);
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await frame();
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    await Promise.all([...document.images].map((img) => img.decode().catch(() => {})));
    await document.fonts.ready;
    await frame();
    await frame();
  });
}
