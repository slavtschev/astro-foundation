// @ts-check
// Static server for dist/ and design sources (framework-owned).
// Resolves URLs the way Netlify does, so QA sees what visitors get.
// CLI: node qa/serve.mjs <dir> <port>
import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
};

/** @param {string} path */
const isFile = (path) => {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
};

/**
 * Netlify-like lookup: / → index.html; /x/ → x/index.html; /x → x/index.html, x.html, x.
 * @param {string} root absolute directory
 * @param {string} pathname decoded URL pathname
 * @returns {string | null}
 */
export function resolveFile(root, pathname) {
  const target = resolve(root, `.${pathname}`);
  if (target !== root && !target.startsWith(root + sep)) return null; // path traversal
  const candidates = pathname.endsWith('/')
    ? [join(target, 'index.html')]
    : [join(target, 'index.html'), `${target}.html`, target];
  return candidates.find(isFile) ?? null;
}

/**
 * @param {{ dir: string, port: number, host?: string }} options
 * @returns {Promise<{ url: string, close: () => Promise<void> }>}
 */
export function startServer({ dir, port, host = '127.0.0.1' }) {
  const root = resolve(dir);
  const server = createServer((req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://local').pathname);
    } catch {
      res.writeHead(400).end();
      return;
    }
    let file = resolveFile(root, pathname);
    let status = 200;
    if (!file) {
      status = 404;
      file = isFile(join(root, '404.html')) ? join(root, '404.html') : null;
    }
    const headers = { 'Cache-Control': 'no-store' };
    if (!file) {
      res.writeHead(404, { ...headers, 'Content-Type': MIME['.txt'] }).end('Not found');
      return;
    }
    const type = MIME[/** @type {keyof typeof MIME} */ (extname(file).toLowerCase())];
    res.writeHead(status, { ...headers, 'Content-Type': type ?? 'application/octet-stream' });
    if (req.method === 'HEAD') res.end();
    else createReadStream(file).pipe(res);
  });
  return new Promise((done, fail) => {
    server.once('error', fail);
    server.listen(port, host, () =>
      done({
        // Port 0 picks a free port; report the one actually bound.
        url: `http://${host}:${/** @type {import('node:net').AddressInfo} */ (server.address()).port}`,
        close: () => new Promise((closed) => server.close(() => closed())),
      }),
    );
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [dir = 'dist', port = '4400'] = process.argv.slice(2);
  const { url } = await startServer({ dir, port: Number(port) });
  console.log(`Serving ${dir} at ${url}/`);
}
