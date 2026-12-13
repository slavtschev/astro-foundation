// @ts-check
// Reference screenshots from an HTML design source (framework-owned).
// node qa/references.mjs [--page <id>]
// Captures {referenceDir}/{page}--{viewport}.png for every page and viewport, measures each section's
// sourceSelector and writes the boxes back into qa-targets.json. For image or Figma sources it only
// validates the existing reference files.
import { chromium } from '@playwright/test';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';
import { loadTargets, paths, pngSize, refName } from './config.mjs';
import { startServer } from './serve.mjs';
import { stabilize } from './stabilize.mjs';

const { values: opt } = parseArgs({ options: { page: { type: 'string' } } });
const rel = (/** @type {string} */ f) => relative(process.cwd(), f);

const targets = loadTargets();
if (!targets) {
  console.error(`qa:references: ${rel(paths.targets)} not found. Run /design-handoff first.`);
  process.exit(1);
}
const pages = targets.pages.filter((p) => !opt.page || p.id === opt.page);
if (opt.page && !pages.length) {
  console.error(`qa:references: no page "${opt.page}" in ${rel(paths.targets)}.`);
  process.exit(1);
}
const viewportsOf = (/** @type {typeof pages[number]} */ p) =>
  p.viewports ?? Object.keys(targets.viewports);

/** @type {string[][]} */
const table = [['Page', 'Viewport', 'File', 'Size', 'Sections']];

if (targets.source?.type !== 'html') {
  // Exported images: check names and sizes only.
  let problems = 0;
  for (const page of pages) {
    for (const vp of viewportsOf(page)) {
      const file = join(targets.referenceDir, refName(page.id, vp));
      const { width } = targets.viewports[vp];
      let size = 'missing';
      if (existsSync(file)) {
        const s = pngSize(file);
        size = `${s.width}×${s.height}`;
        if (s.width % width !== 0) {
          size += ` (expected ${width}px wide or a multiple)`;
          problems += 1;
        }
      } else problems += 1;
      const boxes = page.sections.filter((s) => s.box?.[vp]).length;
      table.push([page.id, vp, rel(file), size, `${boxes}/${page.sections.length} boxes`]);
    }
  }
  print();
  console.log(
    `\nSource type "${targets.source?.type ?? 'unset'}": put the exports in ${rel(targets.referenceDir)}/ with the names above.`,
  );
  process.exit(problems ? 1 : 0);
}

const sources = pages.map((p) => {
  const file = targets.source?.pages?.[p.id];
  if (!file) throw new Error(`source.pages.${p.id} is missing in ${rel(paths.targets)}.`);
  const abs = resolve(file);
  if (!existsSync(abs)) throw new Error(`${file} (source of ${p.id}) not found.`);
  return abs;
});

// Serve the folder that contains every source file, so relative assets resolve.
const root = sources.map(dirname).reduce((a, b) => {
  const pa = a.split(sep);
  const pb = b.split(sep);
  let i = 0;
  while (i < pa.length && pa[i] === pb[i]) i++;
  return pa.slice(0, i).join(sep) || sep;
});
const server = await startServer({ dir: root, port: 0 });
const browser = await chromium.launch();
/** @type {string[]} */
const errors = [];
/** @type {Record<string, Record<string, Record<string, { y: number, height: number }>>>} */
const boxes = {};

try {
  mkdirSync(targets.referenceDir, { recursive: true });
  for (const [i, page] of pages.entries()) {
    const url = `${server.url}/${relative(root, sources[i]).split(sep).map(encodeURIComponent).join('/')}`;
    for (const vp of viewportsOf(page)) {
      const size = targets.viewports[vp];
      const context = await browser.newContext({
        viewport: size,
        deviceScaleFactor: 1,
        reducedMotion: 'reduce',
        colorScheme: 'light',
      });
      const tab = await context.newPage();
      await tab.goto(url);
      await stabilize(tab);
      const file = join(targets.referenceDir, refName(page.id, vp));
      await tab.screenshot({ path: file, fullPage: true, animations: 'disabled', caret: 'hide' });

      let measured = 0;
      for (const section of page.sections) {
        if (!section.sourceSelector) continue;
        const box = await tab.evaluate((sel) => {
          const el = document.querySelector(sel);
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return { y: Math.round(r.top + window.scrollY), height: Math.round(r.height) };
        }, section.sourceSelector);
        if (!box) {
          errors.push(
            `${page.id}/${section.id} (${vp}): sourceSelector ${section.sourceSelector} matches nothing in ${rel(sources[i])}`,
          );
          continue;
        }
        ((boxes[page.id] ??= {})[section.id] ??= {})[vp] = box;
        measured += 1;
      }
      const s = pngSize(file);
      table.push([
        page.id,
        vp,
        rel(file),
        `${s.width}×${s.height}`,
        `${measured}/${page.sections.length} measured`,
      ]);
      await context.close();
    }
  }
} finally {
  await browser.close();
  await server.close();
}

print();
if (errors.length) {
  console.error(
    `\nqa:references: ${errors.length} selector(s) matched nothing. Boxes were not written.\n  - ${errors.join('\n  - ')}`,
  );
  process.exit(1);
}

// Write the boxes back, keeping the file's key order and 2-space indentation.
const raw = JSON.parse(readFileSync(paths.targets, 'utf8'));
for (const page of raw.pages) {
  for (const section of page.sections ?? []) {
    const measured = boxes[page.id]?.[section.id];
    if (measured) section.box = { ...(section.box ?? {}), ...measured };
  }
}
writeFileSync(paths.targets, JSON.stringify(raw, null, 2) + '\n');
console.log(
  `\nBoxes written to ${rel(paths.targets)}. Open each reference image and check it shows the approved design.`,
);

function print() {
  const widths = table[0].map((_, c) => Math.max(...table.map((r) => r[c].length)));
  for (const [i, row] of table.entries()) {
    console.log(row.map((cell, c) => cell.padEnd(widths[c])).join('  '));
    if (i === 0) console.log(widths.map((w) => '-'.repeat(w)).join('  '));
  }
}
