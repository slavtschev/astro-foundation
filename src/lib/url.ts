/** Leading slash, collapsed duplicate slashes, and a trailing slash unless the last segment has a file extension. */
export function normalizePath(p: string): string {
  let path = `/${p}`.replace(/\/{2,}/g, '/');
  const last = path.slice(path.lastIndexOf('/') + 1);
  if (!/\.[a-z0-9]+$/i.test(last) && !path.endsWith('/')) path += '/';
  return path;
}

/** http(s) URLs unchanged; anything else resolved against `base`. */
export function absoluteUrl(input: string, base: string): string {
  if (/^https?:\/\//i.test(input)) return input;
  return new URL(input, base).href;
}
