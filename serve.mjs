import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { dirname, extname, isAbsolute, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const routes = new Set(['/', '/services', '/work', '/reviews', '/book', '/contact', '/faq']);
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.geojson': 'application/geo+json', '.mp4': 'video/mp4',
};

function byteRange(header, size) {
  const match = typeof header === 'string' && /^bytes=(\d*)-(\d*)$/.exec(header);
  if (!match || (!match[1] && !match[2])) return undefined;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  if (start >= size || end < start) return null;
  return { start, end };
}

const server = createServer(async (request, response) => {
  try {
    if (!['GET', 'HEAD'].includes(request.method)) {
      response.writeHead(405, { Allow: 'GET, HEAD' }).end('Method not allowed');
      return;
    }
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const route = pathname.replace(/\/+$/, '') || '/';
    const file = routes.has(route) ? resolve(root, 'index.html') : resolve(root, `.${pathname}`);
    const name = relative(root, file);
    const type = types[extname(file)];
    if (!type || isAbsolute(name) || name.split(/[\\/]/).some((part) => part.startsWith('.'))) {
      response.writeHead(404).end('File not found');
      return;
    }
    const properties = await stat(file);
    if (!properties.isFile()) { response.writeHead(404).end('File not found'); return; }
    const headers = { 'Content-Type': type, 'Content-Length': properties.size, 'Cache-Control': 'no-cache' };
    let range;
    if (type === 'video/mp4') {
      headers['Accept-Ranges'] = 'bytes';
      if (request.method === 'GET' && !request.headers['if-range']) {
        range = byteRange(request.headers.range, properties.size);
      }
      if (range === null) {
        response.writeHead(416, { 'Content-Range': `bytes */${properties.size}` }).end();
        return;
      }
      if (range) {
        headers['Content-Range'] = `bytes ${range.start}-${range.end}/${properties.size}`;
        headers['Content-Length'] = range.end - range.start + 1;
      }
    }
    response.writeHead(range ? 206 : 200, headers);
    if (request.method === 'HEAD') response.end();
    else createReadStream(file, range).on('error', () => response.destroy()).pipe(response);
  } catch (error) {
    response.writeHead(error instanceof URIError ? 400 : 404).end('File not found');
  }
});

const port = Number(process.argv[2] ?? 8099);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Choose an HTTP port between 1 and 65535.');
server.listen(port, '::1', () => console.log(`ForgeWeb preview at http://[::1]:${port}/`));
