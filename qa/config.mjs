// @ts-check
// Shared QA configuration (framework-owned): paths, targets loading and validation, helpers.
// Plain ESM, so the Node scripts and the Playwright TypeScript files can both import it.
import { existsSync, openSync, readFileSync, readSync, closeSync, readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const env = process.env;

export const paths = {
  targets: resolve(env.QA_TARGETS ?? 'design/qa-targets.json'),
  dist: resolve(env.QA_DIST ?? 'dist'),
  results: resolve(env.QA_RESULTS ?? 'qa/results'),
  cache: resolve(env.QA_CACHE ?? 'qa/.cache'),
  port: Number(env.QA_PORT ?? 4400),
};

/** @type {Record<string, { width: number, height: number }>} */
export const DEFAULT_VIEWPORTS = {
  mobile: { width: 390, height: 844 },
  desktop: { width: 1440, height: 900 },
};

export const DEFAULT_TOLERANCE = { pixelThreshold: 0.2, maxDiffRatio: 0.02, sizePx: 2, stylePx: 1 };

/** Lowest Lighthouse scores a page may have (qa/speed.mjs). @type {Record<string, number>} */
export const DEFAULT_SPEED = {
  performance: 90,
  accessibility: 100,
  'best-practices': 100,
  seo: 100,
};

export const SWEEP_WIDTHS = [320, 375, 390, 430, 768, 1024, 1280, 1440, 1920];

export const calibrating = env.QA_CALIBRATE === '1';

const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const RESERVED = new Set(['page', 'checks']);

/**
 * Reads and validates design/qa-targets.json (Appendix A of the implementation handoff).
 * Returns null when the file doesn't exist. Throws a readable error naming every bad field.
 * @param {string} [file]
 */
export function loadTargets(file = paths.targets) {
  if (!existsSync(file)) return null;
  const name = relative(process.cwd(), file);
  /** @type {any} */
  let t;
  try {
    t = JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    throw new Error(`${name}: invalid JSON (${/** @type {Error} */ (error).message})`);
  }

  /** @type {string[]} */
  const problems = [];
  const fail = (/** @type {string} */ field, /** @type {string} */ message) =>
    problems.push(`${field} ${message}`);
  const isObject = (/** @type {unknown} */ v) =>
    typeof v === 'object' && v !== null && !Array.isArray(v);
  const isNum = (/** @type {unknown} */ v) => typeof v === 'number' && Number.isFinite(v);

  if (t?.version !== 1) fail('version', 'must be 1');

  if (!isObject(t?.viewports) || !Object.keys(t.viewports).length)
    fail('viewports', 'must be an object with at least one viewport');
  const viewportIds = new Set(Object.keys(isObject(t?.viewports) ? t.viewports : {}));
  for (const [id, vp] of Object.entries(isObject(t?.viewports) ? t.viewports : {})) {
    if (!KEBAB.test(id)) fail(`viewports.${id}`, 'id must be kebab-case');
    if (!isObject(vp) || !(vp.width > 0) || !(vp.height > 0))
      fail(`viewports.${id}`, 'needs a positive width and height');
  }

  if (t?.source !== undefined) {
    if (!['html', 'image', 'figma'].includes(t.source?.type))
      fail('source.type', 'must be html, image or figma');
    if (t.source?.pages !== undefined && !isObject(t.source.pages))
      fail('source.pages', 'must be an object { pageId: path }');
  }
  if (t?.referenceDir !== undefined && typeof t.referenceDir !== 'string')
    fail('referenceDir', 'must be a string');
  if (t?.tolerance !== undefined) {
    if (!isObject(t.tolerance)) fail('tolerance', 'must be an object');
    else
      for (const [k, v] of Object.entries(t.tolerance)) {
        if (!(k in DEFAULT_TOLERANCE)) fail(`tolerance.${k}`, 'is not a known tolerance');
        else if (!isNum(v) || /** @type {number} */ (v) < 0)
          fail(`tolerance.${k}`, 'must be a non-negative number');
      }
  }

  if (t?.speed !== undefined) {
    if (!isObject(t.speed)) fail('speed', 'must be an object');
    else
      for (const [k, v] of Object.entries(t.speed)) {
        if (!(k in DEFAULT_SPEED)) fail(`speed.${k}`, 'is not a known score');
        else if (!isNum(v) || /** @type {number} */ (v) < 0)
          fail(`speed.${k}`, 'must be a non-negative number');
      }
  }

  if (!Array.isArray(t?.pages)) fail('pages', 'must be an array');
  const pageIds = new Set();
  (Array.isArray(t?.pages) ? t.pages : []).forEach((/** @type {any} */ p, i) => {
    const at = `pages[${i}]${typeof p?.id === 'string' ? ` (${p.id})` : ''}`;
    if (typeof p?.id !== 'string' || !KEBAB.test(p.id))
      fail(`${at}.id`, 'must be a kebab-case string');
    else if (pageIds.has(p.id)) fail(`${at}.id`, 'is not unique');
    pageIds.add(p?.id);
    if (typeof p?.path !== 'string' || !p.path.startsWith('/'))
      fail(`${at}.path`, 'must start with "/"');
    if (p?.viewports !== undefined) {
      if (!Array.isArray(p.viewports)) fail(`${at}.viewports`, 'must be an array of viewport ids');
      else
        for (const v of p.viewports)
          if (!viewportIds.has(v)) fail(`${at}.viewports`, `has an unknown viewport "${v}"`);
    }
    if (!Array.isArray(p?.sections)) fail(`${at}.sections`, 'must be an array');
    const sectionIds = new Set();
    (Array.isArray(p?.sections) ? p.sections : []).forEach((/** @type {any} */ s, j) => {
      const sat = `${at}.sections[${j}]${typeof s?.id === 'string' ? ` (${s.id})` : ''}`;
      if (typeof s?.id !== 'string' || !KEBAB.test(s.id))
        fail(`${sat}.id`, 'must be a kebab-case string');
      else if (RESERVED.has(s.id)) fail(`${sat}.id`, '"page" and "checks" are reserved');
      else if (sectionIds.has(s.id)) fail(`${sat}.id`, 'is not unique within the page');
      sectionIds.add(s?.id);
      if (s?.sourceSelector !== undefined && typeof s.sourceSelector !== 'string')
        fail(`${sat}.sourceSelector`, 'must be a string');
      if (s?.box !== undefined) {
        if (!isObject(s.box)) fail(`${sat}.box`, 'must be an object { viewportId: { y, height } }');
        else
          for (const [v, b] of Object.entries(s.box)) {
            if (!viewportIds.has(v)) fail(`${sat}.box.${v}`, 'is an unknown viewport');
            const box = /** @type {any} */ (b);
            if (!isObject(box) || !isNum(box.y) || !(box.height > 0))
              fail(`${sat}.box.${v}`, 'needs a numeric y and a positive height');
          }
      }
    });
    (Array.isArray(p?.checks)
      ? p.checks
      : p?.checks === undefined
        ? []
        : (fail(`${at}.checks`, 'must be an array'), [])
    ).forEach((/** @type {any} */ c, j) => {
      const cat = `${at}.checks[${j}]`;
      if (!viewportIds.has(c?.viewport))
        fail(`${cat}.viewport`, `"${c?.viewport}" is an unknown viewport`);
      if (typeof c?.selector !== 'string' || !c.selector)
        fail(`${cat}.selector`, 'must be a non-empty string');
      if (!isObject(c?.expect) || !Object.keys(c.expect).length)
        fail(`${cat}.expect`, 'must be an object of expected values');
      else
        for (const [k, v] of Object.entries(c.expect))
          if (typeof v !== 'string') fail(`${cat}.expect.${k}`, 'must be a string, e.g. "72px"');
    });
    if (
      p?.mask !== undefined &&
      (!Array.isArray(p.mask) || p.mask.some((/** @type {unknown} */ m) => typeof m !== 'string'))
    ) {
      fail(`${at}.mask`, 'must be an array of selectors');
    }
  });

  (Array.isArray(t?.a11yExceptions) ? t.a11yExceptions : []).forEach((/** @type {any} */ e, i) => {
    if (typeof e?.rule !== 'string' || typeof e?.selector !== 'string')
      fail(`a11yExceptions[${i}]`, 'needs a rule and a selector');
  });

  if (problems.length) throw new Error(`${name} is invalid:\n  - ${problems.join('\n  - ')}`);

  return {
    ...t,
    referenceDir: resolve(t.referenceDir ?? 'design/reference'),
    tolerance: { ...DEFAULT_TOLERANCE, ...(t.tolerance ?? {}) },
    /** @type {Record<string, number>} */
    speed: { ...DEFAULT_SPEED, ...(t.speed ?? {}) },
    a11yExceptions: t.a11yExceptions ?? [],
    /** @type {{ id: string, path: string, viewports?: string[], sections: { id: string, sourceSelector?: string, box?: Record<string, { y: number, height: number }> }[], checks?: { viewport: string, selector: string, expect: Record<string, string> }[], mask?: string[] }[]} */
    pages: t.pages,
    /** @type {Record<string, { width: number, height: number }>} */
    viewports: t.viewports,
  };
}

/** Reference and snapshot file name: {page}--{viewport}.png or {page}--{section}--{viewport}.png. */
export const refName = (
  /** @type {string} */ page,
  /** @type {string} */ viewport,
  /** @type {string} */ section = '',
) => (section ? `${page}--${section}--${viewport}.png` : `${page}--${viewport}.png`);

/** Width and height of a PNG, read from its IHDR header. */
export function pngSize(/** @type {string} */ file) {
  const fd = openSync(file, 'r');
  const header = Buffer.alloc(24);
  readSync(fd, header, 0, 24, 0);
  closeSync(fd);
  if (header.toString('ascii', 12, 16) !== 'IHDR') throw new Error(`${file} is not a PNG`);
  return { width: header.readUInt32BE(16), height: header.readUInt32BE(20) };
}

/** Routes of the HTML pages in a build, Netlify-style, without the 404 page. */
export function routesFromDist(/** @type {string} */ dir = paths.dist) {
  /** @type {(d: string) => string[]} */
  const walk = (d) =>
    existsSync(d)
      ? readdirSync(d, { withFileTypes: true }).flatMap((e) =>
          e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)],
        )
      : [];
  return walk(dir)
    .filter((f) => f.endsWith('.html'))
    .map((f) => '/' + relative(dir, f).replace(/\\/g, '/'))
    .filter((r) => !/^\/404(\.html|\/index\.html)$/.test(r))
    .map((r) =>
      r.endsWith('/index.html') ? r.slice(0, -'index.html'.length) : r.replace(/\.html$/, ''),
    )
    .sort();
}
