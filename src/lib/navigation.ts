import { normalizePath } from './url';

export type NavItem = { label: string; href: string };

const pathOf = (value: string | URL) =>
  normalizePath(
    typeof value === 'string' ? new URL(value, 'http://local').pathname : value.pathname,
  );

/**
 * Whether a navigation link is the current page or the section it belongs to.
 * `/work/` matches `/work/project/`; `/` only matches itself.
 */
export function isActive(href: string, current: string | URL, { exact = false } = {}): boolean {
  const target = pathOf(href);
  const here = pathOf(current);
  if (target === here) return true;
  if (exact || target === '/') return false;
  return here.startsWith(target);
}
