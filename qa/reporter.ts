// QA reporter (framework-owned): turns Playwright results into qa/results/summary.md + summary.json
// (fidelity), smoke.md and regression.md. Writes only the files for the kinds that ran.
import type { FullResult, Reporter, TestCase, TestResult } from '@playwright/test/reporter';
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { DEFAULT_TOLERANCE, calibrating, loadTargets, paths } from './config.mjs';

type Status = 'PASS' | 'DIFF' | 'SIZE' | 'MISSING' | 'NO-REF' | 'ERROR';
type Kind = 'fidelity' | 'smoke' | 'regression';
interface Entry {
  title: string;
  project: string;
  kind: Kind;
  status: TestResult['status'];
  errors: string[];
  annotations: { type: string; description?: string }[];
  images: { expected?: string; actual?: string; diff?: string };
}

const SEVERITY: Status[] = ['ERROR', 'MISSING', 'DIFF', 'SIZE', 'PASS', 'NO-REF'];
const TOTALS_ORDER: Status[] = ['PASS', 'DIFF', 'SIZE', 'MISSING', 'NO-REF', 'ERROR'];
// Local time, as in docs/visual-qa.md §6: 2026-12-13 14:02
const stampOf = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ` +
  `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
// Playwright error messages carry ANSI colour codes.
const plain = (s: string) => s.replace(/\u001b\[[0-9;]*m/g, '');
const pct = (r: number | null) =>
  r === null ? '—' : `${(r * 100).toFixed(r < 0.001 && r > 0 ? 3 : 1)}%`;
// First meaningful line of an error, without Playwright's "Error: " prefix.
const firstLine = (err: string, prefer?: RegExp) => {
  const lines = err
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  return ((prefer && lines.find((l) => prefer.test(l))) ?? lines[0] ?? '').replace(
    /^Error:\s*/,
    '',
  );
};
const signed = (n: number | null) => (n === null ? '—' : `${n > 0 ? '+' : ''}${n}px`);

export default class QaReporter implements Reporter {
  private entries: Entry[] = [];

  onTestEnd(test: TestCase, result: TestResult) {
    const project = test.parent.project()?.name ?? '';
    const kind: Kind | null = project.startsWith('fidelity-')
      ? 'fidelity'
      : project.startsWith('regression-')
        ? 'regression'
        : project === 'smoke'
          ? 'smoke'
          : null;
    if (!kind) return;
    const images: Entry['images'] = {};
    for (const a of result.attachments) {
      const m = a.name.match(/-(expected|actual|diff)\.png$/);
      if (m && a.path)
        images[m[1] as keyof Entry['images']] = relative(paths.results, a.path).replace(/\\/g, '/');
    }
    this.entries.push({
      title: test.title,
      project,
      kind,
      status: result.status,
      errors: result.errors.map((e) => plain(e.message ?? String(e.value ?? ''))),
      // Runtime annotations appear on both the test and the result; keep one of each.
      annotations: [...test.annotations, ...result.annotations].filter(
        (a, i, all) =>
          all.findIndex((b) => b.type === a.type && b.description === a.description) === i,
      ),
      images,
    });
  }

  onEnd(_result: FullResult) {
    mkdirSync(paths.results, { recursive: true });
    const kinds = new Set(this.entries.map((e) => e.kind));
    if (kinds.has('fidelity'))
      this.writeFidelity(this.entries.filter((e) => e.kind === 'fidelity'));
    if (kinds.has('smoke')) this.writeSmoke(this.entries.filter((e) => e.kind === 'smoke'));
    if (kinds.has('regression'))
      this.writeRegression(this.entries.filter((e) => e.kind === 'regression'));
  }

  private writeFidelity(entries: Entry[]) {
    let tolerance = DEFAULT_TOLERANCE;
    try {
      tolerance = loadTargets()?.tolerance ?? DEFAULT_TOLERANCE;
    } catch {}
    const json = (e: Entry, type: string) =>
      e.annotations.filter((a) => a.type === type).map((a) => JSON.parse(a.description ?? '{}'));

    const comparisons = entries
      .filter((e) => !e.title.endsWith('/checks'))
      .map((e) => {
        const [page, section] = e.title.split('/');
        const compare = json(e, 'qa:compare')[0] ?? {};
        const viewport = e.project.replace(/^fidelity-/, '');
        const text = e.errors.join('\n');
        const pixels = text.match(/(\d+) pixels \(ratio/);
        const clipArea = compare.clip ? compare.clip.width * compare.clip.height : 0;
        const diffPixels = pixels
          ? Number(pixels[1])
          : e.status === 'passed' && calibrating
            ? 0
            : null;
        const diffRatio = diffPixels !== null && clipArea ? diffPixels / clipArea : null;
        let status: Status;
        let message: string | undefined;
        if (e.annotations.some((a) => a.type === 'qa:status' && a.description === 'NO-REF'))
          status = 'NO-REF';
        else if (e.status === 'passed') status = 'PASS';
        else if (/section not found/.test(text)) status = 'MISSING';
        else if (pixels || /Expected an image/.test(text)) status = 'DIFF';
        else if (/section height/.test(text)) status = 'SIZE';
        else status = 'ERROR';
        if (status === 'ERROR' || status === 'MISSING') message = firstLine(text);
        if (status === 'DIFF' && /section height/.test(text)) message = 'height differs as well';
        return {
          test: e.title,
          page,
          section: section === 'page' ? null : section,
          viewport,
          status,
          diffRatio,
          diffPixels,
          refHeight: compare.refHeight ?? null,
          buildHeight: compare.buildHeight ?? null,
          deltaHeight: compare.deltaHeight ?? null,
          images: e.images,
          ...(message ? { message } : {}),
        };
      })
      .sort(
        (a, b) =>
          SEVERITY.indexOf(a.status) - SEVERITY.indexOf(b.status) ||
          (b.diffRatio ?? -1) - (a.diffRatio ?? -1) ||
          Math.abs(b.deltaHeight ?? 0) - Math.abs(a.deltaHeight ?? 0) ||
          a.test.localeCompare(b.test),
      );

    const checks = entries
      .filter((e) => e.title.endsWith('/checks'))
      .flatMap((e) => json(e, 'qa:check'))
      .sort((a, b) => Number(a.pass) - Number(b.pass));

    const totals = Object.fromEntries(TOTALS_ORDER.map((s) => [s, 0])) as Record<Status, number>;
    for (const c of comparisons) totals[c.status] += 1;

    const ratios = comparisons.map((c) => c.diffRatio).filter((r): r is number => r !== null);
    const suggestion = calibrating
      ? { maxDiffRatio: Number(Math.max(0.01, 1.5 * Math.max(0, ...ratios)).toFixed(4)) }
      : undefined;

    let commit: string | null = null;
    try {
      commit = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
        .toString()
        .trim();
    } catch {}

    const now = new Date();
    const generatedAt = now.toISOString();
    const summary = {
      kind: 'fidelity' as const,
      mode: calibrating ? ('calibrate' as const) : ('normal' as const),
      generatedAt,
      commit,
      tolerance,
      totals,
      comparisons,
      checks,
      ...(suggestion ? { suggestion } : {}),
    };
    writeFileSync(join(paths.results, 'summary.json'), JSON.stringify(summary, null, 2) + '\n');

    const stamp = stampOf(now);
    const links = (i: Entry['images']) =>
      (['diff', 'actual', 'expected'] as const)
        .filter((k) => i[k])
        .map((k) => `[${k}](${encodeURI(i[k]!)})`)
        .join(' · ') || '—';
    const md = [
      `# QA summary — ${stamp}${commit ? ` · commit ${commit}` : ''}${calibrating ? ' · calibration' : ''}`,
      `Tolerances: pixelThreshold ${tolerance.pixelThreshold} · maxDiffRatio ${calibrating ? '0 (calibration)' : tolerance.maxDiffRatio} · sizePx ${tolerance.sizePx} · stylePx ${tolerance.stylePx}`,
      `Totals: ${TOTALS_ORDER.map((s) => `${totals[s]} ${s}`).join(' · ')}`,
      '',
      '## Comparisons (worst first)',
      '| Status | Test | Viewport | Diff ratio | Δ height | Images |',
      '|---|---|---|---|---|---|',
      ...comparisons.map(
        (c) =>
          `| ${c.status} | ${c.test} | ${c.viewport} | ${pct(c.diffRatio)} | ${signed(c.deltaHeight)} | ${links(c.images)}${c.message ? ` ${c.message.replace(/\|/g, '\\|')}` : ''} |`,
      ),
      '',
      '## Style checks',
      ...(checks.length
        ? [
            '| Status | Page | Viewport | Selector | Property | Expected | Actual |',
            '|---|---|---|---|---|---|---|',
            ...checks.map(
              (c) =>
                `| ${c.pass ? 'PASS' : 'FAIL'} | ${c.page} | ${c.viewport} | ${c.selector.replace(/\|/g, '\\|')} | ${c.property} | ${c.expected} | ${c.actual ?? 'no element'} |`,
            ),
          ]
        : ['None.']),
      ...(suggestion
        ? [
            '',
            '## Calibration',
            `Largest diff ratio: ${pct(Math.max(0, ...ratios))}. Suggested maxDiffRatio ≈ max(0.01, 1.5 × largest) = ${suggestion.maxDiffRatio}. Change it only with the designer's agreement.`,
          ]
        : []),
      '',
      'Visual report with a diff slider: `npm run qa:report`.',
      '',
    ];
    writeFileSync(join(paths.results, 'summary.md'), md.join('\n'));
  }

  private writeSmoke(entries: Entry[]) {
    const failed = entries.filter((e) => e.status !== 'passed' && e.status !== 'skipped');
    const notes = entries.flatMap((e) =>
      e.annotations
        .filter((a) => a.type === 'qa:a11y')
        .map((a) => `- ${e.title.replace(/^smoke/, '')}: ${a.description}`),
    );
    const md = [
      `# Smoke — ${stampOf(new Date())}`,
      `${entries.length - failed.length} of ${entries.length} routes passed.`,
      '',
      ...(failed.length
        ? failed.flatMap((e) => [
            `## ${e.title.replace(/^smoke/, '') || '/'}`,
            ...e.errors.map((err) => `- ${firstLine(err)}`),
            '',
          ])
        : ['No failures.', '']),
      '## Moderate and minor accessibility findings',
      ...(notes.length ? notes : ['None.']),
      '',
    ];
    writeFileSync(join(paths.results, 'smoke.md'), md.join('\n'));
  }

  private writeRegression(entries: Entry[]) {
    const rows = entries.map((e) => {
      const viewport = e.project.replace(/^regression-/, '');
      const status =
        e.status === 'passed' ? 'PASS' : e.status === 'skipped' ? 'SKIPPED' : 'CHANGED';
      const reason =
        e.status === 'skipped'
          ? (e.annotations.find((a) => a.type === 'skip')?.description ?? '')
          : firstLine(e.errors.join('\n'), /pixels \(ratio|Expected an image/);
      const imgs = (['diff', 'actual', 'expected'] as const)
        .filter((k) => e.images[k])
        .map((k) => `[${k}](${encodeURI(e.images[k]!)})`)
        .join(' · ');
      return `| ${status} | ${e.title.replace(/^regression/, '') || 'all'} | ${viewport} | ${imgs || '—'} | ${reason.replace(/\|/g, '\\|')} |`;
    });
    const md = [
      `# Regression — ${stampOf(new Date())}`,
      '',
      '| Status | Route | Viewport | Images | Note |',
      '|---|---|---|---|---|',
      ...rows,
      '',
    ];
    writeFileSync(join(paths.results, 'regression.md'), md.join('\n'));
  }
}
