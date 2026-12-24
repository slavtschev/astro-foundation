// @ts-check
// Reads a Netlify _redirects file and follows it for one address (framework-owned).
// Used by check-dist.mjs to test old-addresses.txt.

const MAX_STEPS = 5;

/**
 * @typedef {{ from: RegExp, names: string[], query: [string, string][], to: string, status: number, force: boolean }} Rule
 */

/** Percent-encoded the same way everywhere, without a trailing slash. @param {string} path */
function canonical(path) {
  const segments = path.split('/').map((segment) => {
    try {
      return encodeURIComponent(decodeURIComponent(segment));
    } catch {
      return segment;
    }
  });
  return segments.join('/').replace(/\/+$/, '') || '/';
}

const escape = (/** @type {string} */ s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Rules in file order. Rules with conditions (Country, Language, Role) are left out, because they
 * don't apply to every visitor.
 * @param {string} text @returns {Rule[]}
 */
export function parseRedirects(text) {
  return text.split('\n').flatMap((line) => {
    const [from, ...rest] = line
      .replace(/(^|\s)#.*$/, '')
      .split(/\s+/)
      .filter(Boolean);
    const at = rest.findIndex((part) => /^(\/|https?:\/\/)/.test(part));
    if (!from || at < 0) return [];
    const [status = '301', ...conditions] = rest.slice(at + 1);
    if (conditions.length || !/^\d{3}!?$/.test(status)) return [];

    /** @type {string[]} */
    const names = [];
    const pathname = from.replace(/^https?:\/\/[^/]+/, '');
    const splat = pathname.endsWith('/*');
    const pattern = canonical(splat ? pathname.slice(0, -2) : pathname)
      .split('/')
      .map((segment) => {
        // canonical() encodes the colon of a placeholder.
        if (!segment.startsWith('%3A')) return escape(segment);
        names.push(segment.slice(3));
        return '([^/]+)';
      })
      .join('/');
    const base = pattern === '/' && splat ? '' : pattern;
    return [
      {
        from: new RegExp(`^${base}${splat ? '(?:/(.*))?' : ''}$`),
        names: splat ? [...names, 'splat'] : names,
        query: rest
          .slice(0, at)
          .map((part) => /** @type {[string, string]} */ (part.split('=', 2))),
        to: rest[at],
        status: Number.parseInt(status, 10),
        force: status.endsWith('!'),
      },
    ];
  });
}

/**
 * True when `address` is a page that exists, or the rules lead to one within five steps.
 * Another domain counts as resolved.
 * @param {string} address
 * @param {{ rules: Rule[], exists: (pathname: string) => boolean, origin: string | null }} site
 */
export function resolves(address, { rules, exists, origin }) {
  const base = origin ?? 'http://local';
  const { pathname, searchParams } = new URL(address, base);
  let path = canonical(pathname);

  for (let step = 0; step <= MAX_STEPS; step += 1) {
    const found = exists(decodeURIComponent(path));
    /** @type {RegExpMatchArray | null} */
    let match = null;
    const rule = rules.find((r) => {
      if (found && !r.force) return false; // Netlify serves the file unless the rule is forced.
      if (
        !r.query.every(
          ([k, v]) => searchParams.has(k) && (v?.[0] === ':' || searchParams.get(k) === v),
        )
      )
        return false;
      match = path.match(r.from);
      return match !== null;
    });
    if (!rule) return found;
    if (rule.status >= 400) return false;

    const values = new Map(rule.names.map((name, i) => [name, match?.[i + 1] ?? '']));
    const to = rule.to.replace(/:(\w+)/g, (all, name) => values.get(name) ?? all);
    const target = new URL(to, base);
    if (target.origin !== new URL(base).origin) return true;
    const next = canonical(target.pathname);
    if (rule.status === 200 || next === path) return exists(decodeURIComponent(next));
    path = next;
  }
  return false;
}
