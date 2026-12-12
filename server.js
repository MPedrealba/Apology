const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT_DIR = __dirname;
const INDEX_PATH = path.join(ROOT_DIR, 'index.html');
const HOST = '127.0.0.1';
const DEFAULT_PORT = Number(process.env.PORT) || 3000;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg'
};

/**
 * Handles incoming HTTP requests by serving index.html at the root path
 * and optionally serving local image/audio assets referenced in APOLOGY_CONFIG.
 * @param {http.IncomingMessage} req
 * @param {http.ServerResponse} res
 */
function handleRequest(req, res) {
  const rawPath = decodeURIComponent((req.url || '/').split('?')[0]);
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
    return;
  }

  let targetPath = INDEX_PATH;
  let contentType = MIME_TYPES['.html'];

  if (rawPath !== '/' && rawPath !== '/index.html') {
    const ext = path.extname(rawPath).toLowerCase();
    if (!MIME_TYPES[ext] || ext === '.html') {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    const relativePath = rawPath.replace(/^\/+/, '');
    const resolved = path.resolve(ROOT_DIR, relativePath);
    if (!resolved.startsWith(ROOT_DIR + path.sep)) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Forbidden');
      return;
    }

    targetPath = resolved;
    contentType = MIME_TYPES[ext];
  }

  fs.readFile(targetPath, (err, content) => {
    if (err) {
      const status = err.code === 'ENOENT' ? 404 : 500;
      res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(status === 404 ? 'Not Found' : 'Failed to read file');
      return;
    }

    res.writeHead(200, { 'Content-Type': contentType });
    res.end(req.method === 'HEAD' ? undefined : content);
  });
}

function startServer(port) {
  const server = http.createServer(handleRequest);

  server.once('error', (err) => {
    if (err.code === 'EADDRINUSE' && port !== 0) {
      startServer(0);
      return;
    }
    console.error('Server error:', err.message);
    process.exit(1);
  });

  server.listen(port, HOST, () => {
    const address = server.address();
    console.log(`Apology page running at http://localhost:${address.port}`);
  });
}

startServer(DEFAULT_PORT);
