// Which entries a build may show (framework-owned). See docs/rules/editing.md, EDIT-4.
import type { SiteConfig } from './types';
import { site as siteConfig } from '../site.config';
import { isIndexable } from './seo';

export type ContentMode = 'draft' | 'launch' | 'live';
type Confirmable = { confirmed?: boolean | null };

/** draft: previews and everything before launch. launch: public, not yet checked. live: after launch. */
export function contentMode(site: SiteConfig = siteConfig): ContentMode {
  if (!isIndexable(site)) return 'draft';
  return site.launchedOn ? 'live' : 'launch';
}

/**
 * The entries this build may show. Only `confirmed: true` counts as confirmed, so a query that
 * forgets the field fails on launch day instead of publishing unchecked facts.
 */
export function publishable<T extends Confirmable>(
  entries: readonly T[],
  label: (entry: T) => string,
): T[] {
  const mode = contentMode();
  if (mode === 'draft') return [...entries];
  const open = entries.filter((entry) => entry.confirmed !== true).map(label);
  if (open.length && mode === 'launch') {
    throw new Error(
      `Not confirmed yet, so the site can't launch:\n${open.map((name) => `  - ${name}`).join('\n')}`,
    );
  }
  if (open.length) console.warn(`Left out, not confirmed: ${open.join(', ')}`);
  return entries.filter((entry) => entry.confirmed === true);
}

/** Marks an unconfirmed entry in previews: <li {...unconfirmed(entry)}>. */
export const unconfirmed = (entry: Confirmable) =>
  entry.confirmed === true ? {} : { 'data-unconfirmed': '' };
