/* Server statis Block Blast untuk hosting Node.js 20 (mis. panel Pterodactyl,
 * VPS, Railway, Render, atau dititipkan ke hosting bot WhatsApp).
 *
 * Tanpa dependensi sama sekali: cukup Node.js 20. Jadi `npm install` tidak
 * mengunduh apa pun dan server tetap jalan di hosting yang mode npm-nya dibatasi.
 *
 *   PORT  port yang didengar (default 3000, otomatis dipakai hosting PaaS)
 *   HOST  alamat bind (default 0.0.0.0 supaya bisa diakses dari luar)
 *
 * Catatan: berkas ini cuma menyajikan folder statis. Tidak ada kode bot
 * WhatsApp di sini dan tidak ada apa pun milik bot yang diubah.
 */
'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const ROOT = __dirname;
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';
const MAX_AGE_ASSET = 60 * 60 * 24 * 7; // 7 hari untuk aset yang jarang berubah

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.webmanifest': 'application/manifest+json'
};
const COMPRESSIBLE = /^(text\/|application\/(json|manifest\+json)|image\/svg\+xml)/;

function send(res, code, body, headers) {
  res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', ...(headers || {}) });
  res.end(body);
}

function safePath(urlPath) {
  let p;
  try {
    p = decodeURIComponent(urlPath.split('?')[0].split('#')[0]);
  } catch {
    return null;
  }
  if (p.endsWith('/')) p += 'index.html';
  const full = path.normalize(path.join(ROOT, p));
  // jangan biarkan keluar dari folder game (path traversal)
  if (full !== ROOT && !full.startsWith(ROOT + path.sep)) return null;
  return full;
}

function statFile(file) {
  try {
    const st = fs.statSync(file);
    if (st.isDirectory()) return statFile(path.join(file, 'index.html'));
    return st;
  } catch {
    return null;
  }
}

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return send(res, 405, 'Metode tidak didukung', { Allow: 'GET, HEAD' });
  }
  if (req.url === '/healthz' || req.url === '/health') {
    return send(res, 200, 'ok');
  }

  const file = safePath(req.url || '/');
  if (!file) return send(res, 400, 'Alamat tidak valid');

  const st = statFile(file);
  if (!st) return send(res, 404, 'Tidak ditemukan');

  const ext = path.extname(file).toLowerCase();
  const type = TYPES[ext] || 'application/octet-stream';
  const name = path.basename(file);
  const isEntry = ext === '.html' || name === 'scores.json' || name === 'sw.js';
  const acceptsGzip = String(req.headers['accept-encoding'] || '').includes('gzip');

  const headers = {
    'Content-Type': type,
    'Cache-Control': isEntry ? 'no-cache' : `public, max-age=${MAX_AGE_ASSET}`,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    ETag: `W/"${st.size}-${Number(st.mtimeMs).toString(36)}"`
  };

  // dukung permintaan bersyarat supaya notifikasi "304" tetap cepat
  const inm = req.headers['if-none-match'];
  if (inm && String(inm).split(',').map((s) => s.trim()).includes(headers.ETag)) {
    res.writeHead(304, headers);
    return res.end();
  }

  const stream = fs.createReadStream(file);

  if (acceptsGzip && COMPRESSIBLE.test(type) && st.size > 1024) {
    headers['Content-Encoding'] = 'gzip';
    headers['Vary'] = 'Accept-Encoding';
    res.writeHead(200, headers);
    if (req.method === 'HEAD') return res.end();
    stream.pipe(zlib.createGzip({ level: 6 })).pipe(res);
  } else {
    headers['Content-Length'] = String(st.size);
    res.writeHead(200, headers);
    if (req.method === 'HEAD') return res.end();
    stream.pipe(res);
  }
  stream.on('error', () => {
    if (!res.headersSent) send(res, 500, 'Gagal membaca berkas');
    else res.end();
  });
});

server.listen(PORT, HOST, () => {
  const shown = HOST === '0.0.0.0' ? 'localhost' : HOST;
  console.log(`Block Blast jalan di http://${shown}:${PORT} (bind ${HOST}:${PORT})`);
  console.log('Buka dari HP: pakai IP publik/VPS atau domain hosting. Kalau cuma lokal, hanya bisa di jaringan sendiri.');
  console.log(`Sudah bisa disajikan lewat reverse proxy: arahkan domain ke port ${PORT}.`);
});

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    console.log(`\nMenerima ${sig}, menutup server...`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 3000).unref();
  });
}
