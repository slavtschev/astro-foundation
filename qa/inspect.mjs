// @ts-check
// Measure elements, list design styles and capture screenshots (framework-owned).
//
// Target (one of):
//   --url <path|url>     the dev server if it runs, otherwise dist/ served temporarily
//   --source <page-id>   the HTML design source of a page in qa-targets.json
//   --file <path>        any local HTML file (before qa-targets.json exists)
// Viewport: --viewport <id> | --viewport-width <px> [--viewport-height <px>]
// Mode: --selector <css> [--all] | --inventory | --screenshot <file> [--selector <css>]
import { chromium } from '@playwright/test';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { basename, dirname, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { DEFAULT_VIEWPORTS, loadTargets, paths } from './config.mjs';
import { startServer } from './serve.mjs';
import { stabilize } from './stabilize.mjs';

const { values: opt } = parseArgs({
  options: {
    url: { type: 'string' },
    source: { type: 'string' },
    file: { type: 'string' },
    viewport: { type: 'string' },
    'viewport-width': { type: 'string' },
    'viewport-height': { type: 'string' },
    selector: { type: 'string' },
    all: { type: 'boolean', default: false },
    inventory: { type: 'boolean', default: false },
    screenshot: { type: 'string' },
  },
});

const die = (/** @type {string} */ message) => {
  console.error(`qa:inspect: ${message}`);
  process.exit(1);
};

if ([opt.url, opt.source, opt.file].filter(Boolean).length !== 1)
  die('give exactly one of --url, --source or --file.');
if (!opt.selector && !opt.inventory && !opt.screenshot)
  die('give a mode: --selector, --inventory or --screenshot.');

const targets = loadTargets();
const viewports = targets?.viewports ?? DEFAULT_VIEWPORTS;
let viewport;
if (opt['viewport-width']) {
  viewport = {
    id: 'custom',
    width: Number(opt['viewport-width']),
    height: Number(opt['viewport-height'] ?? 900),
  };
} else {
  const id = opt.viewport ?? ('desktop' in viewports ? 'desktop' : Object.keys(viewports)[0]);
  if (!viewports[id]) die(`unknown viewport "${id}". Known: ${Object.keys(viewports).join(', ')}.`);
  viewport = { id, ...viewports[id] };
}

/** @type {(() => Promise<void>) | null} */
let closeServer = null;
const serve = async (/** @type {string} */ dir) => {
  const server = await startServer({ dir, port: 0 }); // any free port
  closeServer = server.close;
  return server.url;
};

/** Resolve the URL to open. Design files are served over HTTP, never file://, so local assets load. */
async function targetUrl() {
  if (opt.file || opt.source) {
    let file = opt.file;
    if (opt.source) {
      file = targets?.source?.pages?.[opt.source];
      if (!file) die(`no source.pages.${opt.source} in qa-targets.json.`);
    }
    const abs = resolve(/** @type {string} */ (file));
    if (!existsSync(abs)) die(`${file} not found.`);
    return `${await serve(dirname(abs))}/${encodeURIComponent(basename(abs))}`;
  }
  const url = /** @type {string} */ (opt.url);
  if (/^https?:\/\//.test(url)) return url;
  // A running dev server first (Astro writes .astro/dev.json), then the build.
  const devFile = resolve('.astro/dev.json');
  if (existsSync(devFile)) {
    try {
      const dev = JSON.parse(readFileSync(devFile, 'utf8'));
      const base = dev.url ?? dev.urls?.local?.[0];
      if (base) {
        await fetch(base, { signal: AbortSignal.timeout(1500) }); // throws when nothing answers
        return new URL(url, base).href;
      }
    } catch {}
  }
  if (existsSync(resolve(paths.dist, 'index.html')))
    return new URL(url, `${await serve(paths.dist)}/`).href;
  return die('no running dev server and no build. Run `npm run dev` or `npx astro build` first.');
}

const STYLE_PROPS = [
  'font-family',
  'font-size',
  'font-weight',
  'font-style',
  'line-height',
  'letter-spacing',
  'text-transform',
  'color',
  'background-color',
  'opacity',
  'margin-top',
  'margin-right',
  'margin-bottom',
  'margin-left',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'gap',
  'row-gap',
  'column-gap',
  'border-top-width',
  'border-right-width',
  'border-bottom-width',
  'border-left-width',
  'border-top-color',
  'border-right-color',
  'border-bottom-color',
  'border-left-color',
  'border-top-left-radius',
  'border-top-right-radius',
  'border-bottom-right-radius',
  'border-bottom-left-radius',
  'box-shadow',
  'display',
  'grid-template-columns',
  'flex-direction',
  'justify-content',
  'align-items',
  'width',
  'height',
  'max-width',
  'object-fit',
  'position',
];

const url = await targetUrl();
const browser = await chromium.launch();
try {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
    colorScheme: 'light',
  });
  const page = await context.newPage();
  const response = await page.goto(url);
  if (response && response.status() >= 400)
    console.error(`qa:inspect: warning, ${url} returned HTTP ${response.status()}`);
  await stabilize(page, { hide: ['astro-dev-toolbar'] }); // the dev server's toolbar is not part of the page

  // Shared in-page helper: a short, stable CSS path for an element.
  await page.addScriptTag({
    content: `window.__qaPath = (el) => {
      const parts = [];
      for (let n = el; n && n.nodeType === 1 && n !== document.documentElement; n = n.parentElement) {
        if (n.id) { parts.unshift('#' + CSS.escape(n.id)); break; }
        const ds = n.getAttribute('data-section');
        if (ds) { parts.unshift('[data-section="' + ds + '"]'); break; }
        const tag = n.tagName.toLowerCase();
        const same = n.parentElement ? [...n.parentElement.children].filter((c) => c.tagName === n.tagName) : [];
        parts.unshift(same.length > 1 ? tag + ':nth-of-type(' + (same.indexOf(n) + 1) + ')' : tag);
        if (tag === 'body' || tag === 'main') break;
      }
      return parts.join(' > ');
    };`,
  });

  const vpOut = { id: viewport.id, width: viewport.width, height: viewport.height };

  if (opt.screenshot) {
    const file = resolve(opt.screenshot);
    mkdirSync(dirname(file), { recursive: true });
    if (opt.selector) {
      const el = page.locator(opt.selector).first();
      if ((await el.count()) === 0) die(`no element matches ${opt.selector}`);
      await el.screenshot({ path: file, animations: 'disabled' });
    } else {
      await page.screenshot({ path: file, fullPage: true, animations: 'disabled' });
    }
    console.log(
      JSON.stringify({ url, viewport: vpOut, screenshot: relative(process.cwd(), file) }, null, 2),
    );
  } else if (opt.selector) {
    const result = await page.evaluate(
      ({ selector, all, props }) => {
        const nodes = [...document.querySelectorAll(selector)];
        return {
          matches: nodes.length,
          elements: nodes.slice(0, all ? 20 : 1).map((el, index) => {
            const r = el.getBoundingClientRect();
            const cs = getComputedStyle(el);
            const round = (/** @type {number} */ n) => Math.round(n * 100) / 100;
            return {
              index,
              tag: el.tagName.toLowerCase(),
              text: (el.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 80),
              box: {
                x: round(r.left + scrollX),
                y: round(r.top + scrollY),
                width: round(r.width),
                height: round(r.height),
              },
              styles: Object.fromEntries(props.map((p) => [p, cs.getPropertyValue(p)])),
            };
          }),
        };
      },
      { selector: opt.selector, all: opt.all, props: STYLE_PROPS },
    );
    console.log(
      JSON.stringify({ url, viewport: vpOut, selector: opt.selector, ...result }, null, 2),
    );
  } else {
    const inventory = await page.evaluate(() => {
      /** @type {(el: Element) => string} */
      // @ts-ignore injected above
      const path = window.__qaPath;
      /** @type {(map: Map<string, number>) => { value: string, count: number }[]} */
      const counted = (map) =>
        [...map].sort((a, b) => b[1] - a[1]).map(([value, count]) => ({ value, count }));
      const bump = (/** @type {Map<string, number>} */ map, /** @type {string} */ key) =>
        map.set(key, (map.get(key) ?? 0) + 1);
      const visible = (/** @type {Element} */ el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
      };

      /** @type {Map<string, { style: Record<string, string>, count: number, examples: { text: string, selector: string }[] }>} */
      const textStyles = new Map();
      const textColors = new Map();
      const backgrounds = new Map();
      const borders = new Map();
      const radii = new Map();
      const shadows = new Map();
      for (const el of [document.body, ...document.body.querySelectorAll('*')]) {
        if (!visible(el) || ['SCRIPT', 'STYLE', 'NOSCRIPT'].includes(el.tagName)) continue;
        const cs = getComputedStyle(el);
        const ownText = [...el.childNodes]
          .filter((n) => n.nodeType === 3)
          .map((n) => n.textContent ?? '')
          .join('')
          .replace(/\s+/g, ' ')
          .trim();
        if (ownText) {
          const style = {
            fontFamily: cs.fontFamily,
            fontSize: cs.fontSize,
            fontWeight: cs.fontWeight,
            fontStyle: cs.fontStyle,
            lineHeight: cs.lineHeight,
            letterSpacing: cs.letterSpacing,
            textTransform: cs.textTransform,
            color: cs.color,
          };
          const key = JSON.stringify(style);
          const entry = textStyles.get(key) ?? { style, count: 0, examples: [] };
          entry.count += 1;
          if (entry.examples.length < 3)
            entry.examples.push({ text: ownText.slice(0, 60), selector: path(el) });
          textStyles.set(key, entry);
          bump(textColors, cs.color);
        }
        if (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent')
          bump(backgrounds, cs.backgroundColor);
        for (const side of ['top', 'right', 'bottom', 'left']) {
          if (
            parseFloat(cs.getPropertyValue(`border-${side}-width`)) > 0 &&
            cs.getPropertyValue(`border-${side}-style`) !== 'none'
          ) {
            bump(borders, cs.getPropertyValue(`border-${side}-color`));
          }
        }
        if (cs.borderRadius && !/^0px( 0px)*$/.test(cs.borderRadius)) bump(radii, cs.borderRadius);
        if (cs.boxShadow && cs.boxShadow !== 'none') bump(shadows, cs.boxShadow);
      }

      const images = [...document.images].map((img) => {
        const r = img.getBoundingClientRect();
        return {
          src: img.currentSrc || img.src,
          rendered: { width: Math.round(r.width), height: Math.round(r.height) },
          natural: { width: img.naturalWidth, height: img.naturalHeight },
          alt: img.getAttribute('alt'),
        };
      });

      // Top-level blocks in page order: header and footer, plus main's children in place of main.
      const sections = [...document.body.children]
        .flatMap((el) => (el.tagName === 'MAIN' ? [...el.children] : [el]))
        .map((el) => ({ el, r: el.getBoundingClientRect() }))
        .filter(({ r }) => r.height > 40)
        .map(({ el, r }) => ({
          selector: path(el),
          y: Math.round(r.top + scrollY),
          height: Math.round(r.height),
        }));

      return {
        textStyles: [...textStyles.values()].sort((a, b) => b.count - a.count),
        colors: {
          text: counted(textColors),
          background: counted(backgrounds),
          border: counted(borders),
        },
        radii: counted(radii),
        shadows: counted(shadows),
        images,
        sections,
      };
    });
    console.log(JSON.stringify({ url, viewport: vpOut, ...inventory }, null, 2));
  }
} finally {
  await browser.close();
  // @ts-ignore assigned in serve()
  if (closeServer) await closeServer();
}
