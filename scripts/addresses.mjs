// @ts-check
// Keeps old addresses working (framework-owned). See docs/rules/editing.md, EDIT-8.
// Every indexable build publishes addresses.json. The next production build reads it from the live
// site and adds a redirect for each page that was renamed or removed since.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Path → stable id of the content behind it, or null. @typedef {Record<string, string | null>} Paths */
/** @typedef {{ version: 1, current: Paths, gone: Paths }} Ledger */

const FILE = 'addresses.json';
const TIMEOUT_MS = 20_000;

/** @param {string} dir @returns {string[]} */
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );

/** The nearest parent page that exists. @param {string} path @param {Paths} current */
function parentOf(path, current) {
  let parent = path;
  while (parent !== '/') {
    parent = parent.replace(/[^/]+\/$/, '');
    if (parent in current) return parent;
  }
  return '/';
}

/** @param {{ current: Paths, gone: Paths }} previous @param {Paths} current */
export function nextLedger(previous, current) {
  const gone = { ...previous.gone };
  for (const [path, id] of Object.entries(previous.current))
    if (!(path in current)) gone[path] = id;
  // A page that came back loses its redirect.
  for (const path of Object.keys(gone)) if (path in current) delete gone[path];
  const byId = new Map(Object.entries(current).flatMap(([path, id]) => (id ? [[id, path]] : [])));
  const redirects = Object.fromEntries(
    Object.entries(gone).map(([path, id]) => [
      path,
      (id && byId.get(id)) || parentOf(path, current),
    ]),
  );
  return { ledger: /** @type {Ledger} */ ({ version: 1, current, gone }), redirects };
}

/** Public pages in dist/. The 404 page and noindex pages stay out. @param {string} dist */
function currentPaths(dist) {
  /** @type {Paths} */
  const paths = {};
  for (const file of walk(dist).filter((f) => f.endsWith('.html'))) {
    const path = encodeURI(
      `/${relative(dist, file).replaceAll('\\', '/')}`
        .replace(/index\.html$/, '')
        .replace(/\.html$/, '/'),
    );
    const html = readFileSync(file, 'utf8');
    if (path === '/404/' || /<meta name="robots" content="[^"]*noindex/.test(html)) continue;
    paths[path] = html.match(/<meta name="page-id" content="([^"]*)"/)?.[1] ?? null;
  }
  return paths;
}

/** The list of the live site, or null when there is none yet. @param {string} source */
async function readLedger(source) {
  const lost = 'so old addresses would be lost';
  /** @type {Response} */
  let response;
  try {
    response = await fetch(source, { cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (cause) {
    throw new Error(`Can't read ${source}, ${lost}. Try again.`, { cause });
  }
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`${source} answered ${response.status}, ${lost}.`);
  const list = await response.json().catch(() => null);
  if (list?.version !== 1 || !list.current || !list.gone)
    throw new Error(`${source} is not an address list, ${lost}.`);
  return /** @type {Ledger} */ (list);
}

/**
 * @param {{ url: string, indexable: boolean, launchedOn?: string | null }} site
 * @returns {import('astro').AstroIntegration}
 */
export function addresses(site) {
  return {
    name: 'astro-foundation:addresses',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        // The same condition as isIndexable(): previews and branch deploys have no public pages.
        const { CONTEXT, ADDRESSES_URL } = process.env;
        if (!site.indexable || (CONTEXT && CONTEXT !== 'production')) return;
        const dist = fileURLToPath(dir);
        const source = ADDRESSES_URL ?? new URL(`/${FILE}`, site.url).href;

        /** @type {Ledger | null} */
        let previous = null;
        // Local builds never use the network. ADDRESSES_URL is for tests.
        if (CONTEXT === 'production' || ADDRESSES_URL) {
          try {
            previous = await readLedger(source);
            if (!previous) logger.warn(`${source} not found. Starting a new list.`);
          } catch (error) {
            // Until launchedOn is set, the domain may still show the old site, or nothing.
            if (site.launchedOn) throw error;
            logger.warn(`${/** @type {Error} */ (error).message} Not launched yet: new list.`);
          }
        }

        const { ledger, redirects } = nextLedger(
          previous ?? { current: {}, gone: {} },
          currentPaths(dist),
        );
        writeFileSync(join(dist, FILE), JSON.stringify(ledger));
        const rules = Object.entries(redirects).map(([from, to]) => `${from} ${to} 301`);
        if (rules.length) {
          // The project's own rules in public/_redirects come first: Netlify uses the first match.
          const file = join(dist, '_redirects');
          const own = existsSync(file) ? `${readFileSync(file, 'utf8').trimEnd()}\n` : '';
          writeFileSync(
            file,
            `${own}# Generated: pages that were renamed or removed\n${rules.join('\n')}\n`,
          );
        }
        logger.info(`${Object.keys(ledger.current).length} addresses, ${rules.length} redirects`);
      },
    },
  };
}
