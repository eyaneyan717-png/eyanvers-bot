'use strict';
/* Server kecil untuk menyajikan tmp/media (wallpaper live) di /media/... dengan
 * dukungan HTTP Range supaya video bisa di-stream & di-loop.
 * Jalankan: PORT=8099 node tools/serve-media.js
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const DIR = path.join(__dirname, '..', 'tmp', 'media');
const PORT = Number(process.env.PORT || 8099);
const TIPE = {
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp',
};

http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (!u.pathname.startsWith('/media/')) {
    res.writeHead(404, { 'content-type': 'text/plain' });
    return res.end('hanya /media/...');
  }
  const nama = path.basename(decodeURIComponent(u.pathname.slice(7)));
  const berkas = path.join(DIR, nama);
  if (!fs.existsSync(berkas)) {
    res.writeHead(404); return res.end('tidak ada');
  }
  const tipe = TIPE[path.extname(nama).toLowerCase()] || 'application/octet-stream';
  const ukuran = fs.statSync(berkas).size;
  const rentang = req.headers.range;
  if (rentang) {
    const [awal, akhir] = rentang.replace(/bytes=/, '').split('-');
    const mulai = Number(awal) || 0;
    const selesai = akhir ? Number(akhir) : ukuran - 1;
    res.writeHead(206, {
      'content-type': tipe,
      'content-range': `bytes ${mulai}-${selesai}/${ukuran}`,
      'accept-ranges': 'bytes',
      'content-length': selesai - mulai + 1,
      'cache-control': 'public, max-age=60',
    });
    return fs.createReadStream(berkas, { start: mulai, end: selesai }).pipe(res);
  }
  res.writeHead(200, {
    'content-type': tipe, 'content-length': ukuran,
    'accept-ranges': 'bytes', 'cache-control': 'public, max-age=60',
  });
  fs.createReadStream(berkas).pipe(res);
}).listen(PORT, '0.0.0.0', () => console.log('media server: http://0.0.0.0:' + PORT + '/media/'));
