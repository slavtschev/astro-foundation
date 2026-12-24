// @ts-check
// Astro Foundation — static audit of dist/ (framework-owned). No browser.
// node scripts/check-dist.mjs [--strict]
// Errors exit 1. With --strict, leftover TODO( markers, unconfirmed content and old
// addresses that lead nowhere are errors instead of warnings.
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { resolveFile } from '../qa/serve.mjs';
import { parseRedirects, resolves } from './redirects.mjs';

const ROOT = process.cwd();
const DIST = resolve(process.env.QA_DIST ?? 'dist');
const RESULTS = resolve(process.env.QA_RESULTS ?? 'qa/results');
const STRICT = process.argv.includes('--strict');
const MAX_IMAGE_BYTES = 500 * 1024;

/** @type {{ level: 'error' | 'warn' | 'info', file: string, message: string }[]} */
const results = [];
const report = (
  /** @type {'error'|'warn'|'info'} */ level,
  /** @type {string} */ file,
  /** @type {string} */ message,
) => results.push({ level, file, message });

/** @param {string} dir @returns {string[]} */
const walk = (dir) =>
  existsSync(dir)
    ? readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
      )
    : [];

const decode = (/** @type {string} */ s) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

/** Tags with their attributes. Script and style contents are removed first. */
function tags(/** @type {string} */ html) {
  const clean = html
    .replace(/<(script|style)\b([^>]*)>[\s\S]*?<\/\1>/gi, '<$1$2></$1>')
    .replace(/<!--[\s\S]*?-->/g, '');
  return [...clean.matchAll(/<([a-zA-Z][\w-]*)(\s[^>]*)?>/g)].map((m) => {
    /** @type {Record<string, string>} */
    const attrs = {};
    for (const a of (m[2] ?? '').matchAll(
      /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g,
    )) {
      attrs[a[1].toLowerCase()] = decode(a[2] ?? a[3] ?? a[4] ?? '');
    }
    return { name: m[1].toLowerCase(), attrs };
  });
}

const rel = (/** @type {string} */ f) => relative(ROOT, f);

// 1. Required files.
if (!existsSync(DIST)) {
  console.error(`check-dist: ${rel(DIST)}/ not found. Run the build first.`);
  process.exit(1);
}
for (const f of ['index.html', '404.html', 'robots.txt', 'sitemap-index.xml']) {
  if (!existsSync(join(DIST, f))) report('error', `${rel(DIST)}/${f}`, 'required file missing');
}

// 2. Mode and sitemap.
const robotsTxt = existsSync(join(DIST, 'robots.txt'))
  ? readFileSync(join(DIST, 'robots.txt'), 'utf8')
  : '';
const indexable = /^Sitemap:/im.test(robotsTxt);
const sitemapUrls = walk(DIST)
  .filter((f) => /sitemap-\d+\.xml$/.test(f))
  .flatMap((f) =>
    [...readFileSync(f, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => decode(m[1])),
  );
const origin = sitemapUrls[0] ? new URL(sitemapUrls[0]).origin : null;
const inSitemap = new Set(sitemapUrls.map((u) => new URL(u).pathname));

// 3. Pages.
const files = walk(DIST);
const pages = files.filter((f) => f.endsWith('.html'));
const isNotFound = (/** @type {string} */ f) => /(^|\/)404(\.html|\/index\.html)$/.test(rel(f));
const routeOf = (/** @type {string} */ f) =>
  '/' +
  relative(DIST, f)
    .replace(/index\.html$/, '')
    .replace(/\.html$/, '/')
    .replace(/\\/g, '/');
/** @type {Map<string, string[]>} */
const titles = new Map();
/** @type {Map<string, number>} */
const jsPerPage = new Map();
/** @type {string[]} */
const unconfirmedPages = [];

for (const file of pages) {
  const html = readFileSync(file, 'utf8');
  const name = rel(file);
  const all = tags(html);
  const meta = (/** @type {string} */ key) =>
    all.find((t) => t.name === 'meta' && (t.attrs.name === key || t.attrs.property === key))?.attrs
      .content;

  // Internal links and assets must resolve, on every page including 404.
  for (const t of all) {
    const refs = [
      t.attrs.href,
      t.attrs.src,
      ...(t.attrs.srcset ?? '').split(',').map((s) => s.trim().split(/\s+/)[0]),
    ];
    for (const ref of refs) {
      if (ref === undefined || ref === '') continue;
      if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(ref)) continue; // external, mailto:, data:, fragment
      const url = new URL(ref, `http://local${routeOf(file)}`);
      const target = resolveFile(DIST, decodeURIComponent(url.pathname));
      if (!target)
        report(
          'error',
          name,
          `broken internal ${t.attrs.href === ref ? 'link' : 'reference'}: ${ref}`,
        );
    }
    if (t.name === 'a' && 'href' in t.attrs && (t.attrs.href === '' || t.attrs.href === '#')) {
      report('warn', name, `placeholder link: href="${t.attrs.href}"`);
    }
  }
  if (/lorem ipsum/i.test(html)) report('error', name, 'contains "lorem ipsum"');
  if (all.some((t) => 'data-unconfirmed' in t.attrs)) unconfirmedPages.push(name);

  // JS per page: external scripts and module preloads.
  const js = all
    .filter(
      (t) =>
        (t.name === 'script' && t.attrs.src) ||
        (t.name === 'link' && t.attrs.rel === 'modulepreload'),
    )
    .map((t) => resolveFile(DIST, new URL(t.attrs.src ?? t.attrs.href, 'http://local').pathname))
    .filter((f) => f !== null);
  const inlineJs = [
    ...html.matchAll(
      /<script\b(?![^>]*\bsrc=)(?![^>]*application\/ld\+json)[^>]*>([\s\S]*?)<\/script>/gi,
    ),
  ].reduce((n, m) => n + m[1].length, 0);
  jsPerPage.set(
    routeOf(file),
    [...new Set(js)].reduce((n, f) => n + statSync(/** @type {string} */ (f)).size, inlineJs),
  );

  if (isNotFound(file)) continue;

  const htmlTag = all.find((t) => t.name === 'html');
  if (!htmlTag?.attrs.lang) report('error', name, '<html lang> missing');

  const title = decode(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() ?? '');
  if (!title) report('error', name, '<title> missing or empty');
  else titles.set(title, [...(titles.get(title) ?? []), name]);

  const description = meta('description');
  if (!description) report('error', name, 'meta description missing');
  // A TODO marker is reported once, as a marker, not also as a length problem.
  else if (!/TODO\(/.test(description) && (description.length < 50 || description.length > 160)) {
    report(
      'warn',
      name,
      `meta description is ${description.length} characters (50–160 recommended)`,
    );
  }

  const canonical = all.find((t) => t.name === 'link' && t.attrs.rel === 'canonical')?.attrs.href;
  if (!canonical) report('error', name, 'canonical link missing');
  else if (!/^https?:\/\//.test(canonical))
    report('error', name, `canonical is not absolute: ${canonical}`);
  else if (origin && new URL(canonical).origin !== origin) {
    report(
      'error',
      name,
      `canonical origin ${new URL(canonical).origin} differs from the sitemap origin ${origin}`,
    );
  }

  for (const key of ['og:title', 'og:url']) if (!meta(key)) report('error', name, `${key} missing`);
  const ogImage = meta('og:image');
  // Share previews matter once the site is public; before launch a missing image is info only.
  if (!ogImage) report(indexable ? 'warn' : 'info', name, 'og:image missing');
  else if (!/^https?:\/\//.test(ogImage))
    report('error', name, `og:image is not absolute: ${ogImage}`);
  else if (
    origin &&
    new URL(ogImage).origin === origin &&
    !resolveFile(DIST, new URL(ogImage).pathname)
  ) {
    report('error', name, `og:image file not found in dist: ${ogImage}`);
  }

  const h1s = all.filter((t) => t.name === 'h1').length;
  if (h1s !== 1) report('warn', name, `${h1s} <h1> elements (expected exactly one)`);

  all
    .filter((t) => t.name === 'img' && !('alt' in t.attrs))
    .forEach((t) => report('error', name, `<img> without alt: ${t.attrs.src ?? '(no src)'}`));

  const robots = meta('robots') ?? '';
  const noindex = /noindex/i.test(robots);
  const route = routeOf(file);
  if (!indexable && !noindex)
    report('error', name, 'not indexable mode, but the page has no noindex');
  if (indexable && noindex && inSitemap.has(route)) {
    report('error', name, 'noindex page is listed in the sitemap (add it to site.sitemapExclude)');
  }
  if (indexable && !noindex && !inSitemap.has(route))
    report('warn', name, 'indexable page is not in the sitemap');
}

for (const [title, where] of titles) {
  if (where.length > 1) report('error', where.join(', '), `duplicate <title> "${title}"`);
}

// Unconfirmed content (EDIT-4). It must never reach a public page.
if (unconfirmedPages.length) {
  report(
    STRICT || indexable ? 'error' : 'warn',
    unconfirmedPages.join(', '),
    `${unconfirmedPages.length} page(s) with unconfirmed content`,
  );
}

// Addresses of an old site that this one replaces (EDIT-8): one path per line, # for comments.
const OLD = join(ROOT, 'old-addresses.txt');
if (existsSync(OLD)) {
  const redirectsFile = join(DIST, '_redirects');
  const rules = existsSync(redirectsFile)
    ? parseRedirects(readFileSync(redirectsFile, 'utf8'))
    : [];
  const exists = (/** @type {string} */ path) => resolveFile(DIST, path) !== null;
  const old = readFileSync(OLD, 'utf8')
    .split('\n')
    .map((line) => line.replace(/(^|\s)#.*$/, '').trim())
    .filter(Boolean);
  const lost = old.filter((address) => !resolves(address, { rules, exists, origin }));
  for (const address of lost)
    report(STRICT ? 'error' : 'warn', rel(OLD), `old address leads nowhere: ${address}`);
  report('info', rel(OLD), `${old.length - lost.length} of ${old.length} old addresses resolve`);
}

// 4. localhost anywhere in text output.
for (const file of files.filter((f) =>
  /\.(html|xml|txt|css|js|mjs|json|webmanifest|svg)$/.test(f),
)) {
  if (/\blocalhost\b|127\.0\.0\.1/.test(readFileSync(file, 'utf8')))
    report('error', rel(file), 'contains localhost or 127.0.0.1');
}

// 5. Markers in dist/, src/ and public/. A dist/ file copied unchanged from public/ is reported once, as the public/ file.
const PUBLIC = join(ROOT, 'public');
const copiedFromPublic = (file) => {
  const source = join(PUBLIC, relative(DIST, file));
  return existsSync(source) && readFileSync(source, 'utf8') === readFileSync(file, 'utf8');
};
for (const file of [
  ...files.filter((f) => !copiedFromPublic(f)),
  ...walk(join(ROOT, 'src')),
  ...walk(PUBLIC),
]) {
  if (!/\.(html|xml|txt|css|js|mjs|ts|astro|md|mdx|json|svg)$/.test(file)) continue;
  const lines = readFileSync(file, 'utf8').split('\n');
  const hits = lines.flatMap((line, i) =>
    [...line.matchAll(/TODO\([a-z]+\)/g)].map((m) => `${i + 1}:${m[0]}`),
  );
  if (hits.length) {
    const shown = hits.slice(0, 5).join(', ') + (hits.length > 5 ? `, … (${hits.length})` : '');
    report(STRICT ? 'error' : 'warn', rel(file), `markers: ${shown}`);
  }
}

// 6. Sizes.
for (const file of files.filter((f) => /\.(png|jpe?g|webp|avif|gif)$/i.test(f))) {
  const size = statSync(file).size;
  if (size > MAX_IMAGE_BYTES)
    report('warn', rel(file), `image is ${Math.round(size / 1024)} KB (over 500 KB)`);
}
for (const [route, bytes] of jsPerPage)
  report('info', route, `JavaScript: ${(bytes / 1024).toFixed(1)} KB`);

// Output.
const count = (/** @type {string} */ level) => results.filter((r) => r.level === level).length;
const summary = `${count('error')} errors · ${count('warn')} warnings · mode: ${indexable ? 'indexable' : 'not indexable'} · ${pages.length} pages${STRICT ? ' · strict' : ''}`;
const lines = [`# check-dist — ${new Date().toISOString()}`, '', summary, ''];
for (const level of /** @type {const} */ (['error', 'warn', 'info'])) {
  const list = results.filter((r) => r.level === level);
  if (!list.length) continue;
  lines.push(`## ${{ error: 'Errors', warn: 'Warnings', info: 'Info' }[level]}`, '');
  for (const r of list) lines.push(`- ${r.file}: ${r.message}`);
  lines.push('');
}
const out = join(RESULTS, 'check-dist.md');
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, lines.join('\n'));

for (const r of results) console.log(`${r.level.toUpperCase().padEnd(5)} ${r.file}: ${r.message}`);
console.log(`\ncheck-dist: ${summary}\nReport: ${rel(out)}`);
process.exit(count('error') ? 1 : 0);
