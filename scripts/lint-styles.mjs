// @ts-check
// Astro Foundation — style lint (framework-owned).
// Raw design values belong in src/styles/tokens.css. This finds colour literals, literal font
// families and font sizes, and query widths that are not --bp-* values, everywhere else in src/.
// Skip a line with /* lint-allow: <reason> */.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const ROOT = process.cwd();
const SRC = join(ROOT, 'src');
const TOKENS = join(SRC, 'styles', 'tokens.css');
const EXCLUDED = [TOKENS, join(SRC, 'dev') + sep];

const COLOR =
  /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/i;
const LENGTH =
  /-?\d*\.?\d+(?:px|rem|em|ex|ch|pt|pc|cm|mm|in|q|vw|vh|vi|vb|vmin|vmax|svh|lvh|dvh|cqi|cqw|%)/i;

/** @param {string} dir @returns {string[]} */
function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}

/** Replace comments with spaces, keeping newlines, so offsets and line numbers stay valid. */
const stripComments = (/** @type {string} */ css) =>
  css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));

/** Normalised --bp-* values from tokens.css, e.g. "1024px". */
function breakpoints() {
  if (!existsSync(TOKENS)) return new Set();
  const css = stripComments(readFileSync(TOKENS, 'utf8'));
  return new Set(
    [...css.matchAll(/--bp-[\w-]+\s*:\s*([^;]+);/g)].map((m) => m[1].trim().toLowerCase()),
  );
}

/**
 * Lint one chunk of CSS.
 * @param {string} css the CSS text
 * @param {(offset: number) => number} lineAt maps an offset in `css` to a file line
 * @param {Set<string>} bps
 * @returns {{ line: number, rule: string, snippet: string }[]}
 */
function lintCss(css, lineAt, bps) {
  const text = stripComments(css);
  const found = [];
  // Declarations: a property after `{`, `;` or the chunk start, and a value ending at `;` or `}`.
  for (const m of text.matchAll(
    /(?<=^|[{;])\s*(--[\w-]+|[a-z-]+)\s*:\s*([^;{}]*?)\s*(?=[;}]|$)/gi,
  )) {
    const prop = m[1].toLowerCase();
    const value = m[2].trim();
    if (!value || prop.startsWith('--')) {
      if (prop.startsWith('--') && COLOR.test(value)) push('color-literal', value);
      continue;
    }
    if (COLOR.test(value)) push('color-literal', `${prop}: ${value}`);
    if (prop === 'font-family' && !value.startsWith('var(') && value !== 'inherit') {
      push('font-family-literal', `${prop}: ${value}`);
    }
    if (
      prop === 'font-size' &&
      !value.startsWith('var(') &&
      !['inherit', '1em', '100%'].includes(value) &&
      LENGTH.test(value)
    ) {
      push('font-size-literal', `${prop}: ${value}`);
    }
    function push(/** @type {string} */ rule, /** @type {string} */ snippet) {
      found.push({
        line: lineAt(/** @type {number} */ (m.index) + m[0].indexOf(m[1])),
        rule,
        snippet,
      });
    }
  }
  // Query widths must be --bp-* values.
  for (const m of text.matchAll(/@(media|container)\b([^{]*)\{/gi)) {
    for (const part of m[2].split(/\(|\)|,|\band\b|\bor\b/i)) {
      if (!/width|inline-size/i.test(part)) continue;
      for (const len of part.match(new RegExp(LENGTH.source, 'gi')) ?? []) {
        if (!bps.has(len.toLowerCase())) {
          found.push({
            line: lineAt(/** @type {number} */ (m.index)),
            rule: 'query-width-not-bp',
            snippet: `@${m[1]}${m[2].trimEnd()} (${len} is not a --bp-* value)`,
          });
        }
      }
    }
  }
  return found;
}

/** @param {string} source @returns {(offset: number) => number} */
function lineMapper(source, base = 0) {
  return (offset) => source.slice(0, base + offset).split('\n').length;
}

const bps = breakpoints();
const files = walk(SRC).filter(
  (f) => /\.(css|astro)$/.test(f) && !EXCLUDED.some((ex) => f === ex || f.startsWith(ex)),
);
const findings = [];

for (const file of files) {
  const source = readFileSync(file, 'utf8');
  const lines = source.split('\n');
  const chunks = [];
  if (file.endsWith('.css')) {
    chunks.push({ css: source, base: 0 });
  } else {
    for (const m of source.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) {
      chunks.push({ css: m[1], base: /** @type {number} */ (m.index) + m[0].indexOf(m[1]) });
    }
    for (const m of source.matchAll(/\sstyle="([^"]*)"/gi)) {
      chunks.push({ css: m[1], base: /** @type {number} */ (m.index) + m[0].indexOf(m[1]) });
    }
  }
  for (const { css, base } of chunks) {
    for (const f of lintCss(css, lineMapper(source, base), bps)) {
      if (/\/\*\s*lint-allow:/.test(lines[f.line - 1] ?? '')) continue;
      findings.push({ file: relative(ROOT, file), ...f });
    }
  }
}

for (const f of findings) console.log(`${f.file}:${f.line}  ${f.rule}  ${f.snippet}`);
console.log(
  `lint-styles: ${findings.length} finding${findings.length === 1 ? '' : 's'} in ${files.length} files`,
);
process.exit(findings.length ? 1 : 0);
