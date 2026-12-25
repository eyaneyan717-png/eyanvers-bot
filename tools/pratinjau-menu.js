'use strict';
/* ============================================================================
 * PRATINJAU MENU — bikin file pratinjau (PNG + HTML) dari kode yang SAMA
 * dengan yang dipakai bot, supaya tampilan bisa diperiksa tanpa menjalankan
 * WhatsApp.
 *
 *   node tools/pratinjau-menu.js [--teks] [--out folder]
 *
 * Hasil default:
 *   preview/menu-kartu.png    — gambar yang dikirim bot (.menu)
 *   preview/menu-kartu.html   — pratinjau: gambar + caption + poll kategori
 * ========================================================================== */
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');
process.env.AUDIT_MODE = '1';

const cfg = require(path.join(ROOT, 'config'));
const reg = require(path.join(ROOT, 'commands'));
const mz = require(path.join(ROOT, 'lib/menu-zireku'));
const { CATEGORY_META } = require(path.join(ROOT, 'commands/menu.js'));

const arg = (nama, def) => {
  const i = process.argv.indexOf('--' + nama);
  return i > -1 ? process.argv[i + 1] : def;
};
const keluar = path.join(arg('out', path.join(ROOT, '..', 'preview')));

const unik = [...new Map([...reg.values()].map(c => [c.name, c])).values()].filter(c => !c.hidden);
const kategori = Object.entries(CATEGORY_META)
  .map(([cat, meta]) => ({ cat, judul: meta.title || cat, emoji: meta.emoji || '📁', jumlah: unik.filter(c => c.category === cat).length }))
  .filter(k => k.jumlah > 0);

const isi = {
  nama: cfg.botName || 'EYANVERS',
  owner: cfg.ownerName || 'Eyan',
  prefix: (cfg.prefix && cfg.prefix[0]) || '.',
  mode: 'PUBLIC',
  total: unik.length,
  kategori,
  runtime: '2 jam 14 menit',
  ping: '42 ms',
  jam: '21:07',
  hari: 'Kamis, 10 Desember 2026',
  sapaan: 'Halo *Eyan* 👋'
};

(async () => {
  const caption = mz.teksMenu(isi);
  fs.mkdirSync(keluar, { recursive: true });
  fs.writeFileSync(path.join(keluar, 'menu-caption.txt'), caption);

  const buf = await mz.kartuMenu(isi);
  fs.writeFileSync(path.join(keluar, 'menu-kartu.png'), buf);

  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const b64 = buf.toString('base64');
  const html = `<!doctype html><html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Menu ${esc(isi.nama)} — pratinjau</title></head>
<body style="margin:0;background:#08060f;font-family:-apple-system,'Segoe UI',Roboto,sans-serif;color:#f5f3ff;padding:24px 14px 48px">
<div style="max-width:1060px;margin:0 auto">
  <h1 style="font-size:22px;margin:0 0 6px">Pratinjau Menu — kartu chat + banner anime</h1>
  <p style="color:#9d94bd;font-size:13px;margin:0 0 20px;line-height:1.6">
    Banner memakai <b>gambar karakter anime asli</b> dari folder <code>assets/</code> (tanpa AI-image, tanpa pencarian gambar).
    Semua ${isi.total} fitur / ${kategori.length} kategori dibaca dari registry, jadi angka tidak pernah basi.
  </p>
  <div style="display:flex;gap:24px;flex-wrap:wrap;align-items:flex-start">
    <div style="flex:0 0 360px;background:#12101f;border-radius:20px;padding:12px;box-shadow:0 18px 50px rgba(0,0,0,.55)">
      <div style="font-size:11px;color:#9d94bd;padding:2px 4px 10px;letter-spacing:.08em">PESAN 1 — GAMBAR + CAPTION</div>
      <img src="data:image/png;base64,${b64}" style="width:100%;border-radius:14px;display:block">
      <pre style="white-space:pre-wrap;word-break:break-word;font-family:ui-monospace,Consolas,monospace;font-size:9.5px;line-height:1.4;background:#1a1730;border-radius:12px;padding:11px;margin:10px 0 0;color:#e8e4ff">${esc(caption)}</pre>
    </div>
    <div style="flex:1 1 380px;min-width:320px">
      <div style="background:#12101f;border-radius:18px;padding:16px;margin-bottom:14px">
        <div style="font-size:13px;color:#67e8f9;font-weight:700;margin-bottom:10px">PESAN 2 — POLL KATEGORI</div>
        ${kategori.slice(0, 11).map((k, i) => `<div style="display:flex;justify-content:space-between;font-size:13px;padding:6px 0;border-bottom:1px solid #221d3d"><span>${i + 1}. ${k.emoji} ${esc(k.judul)}</span><span style="color:#9d94bd">${k.jumlah}</span></div>`).join('')}
        ${kategori.length > 11 ? `<div style="display:flex;justify-content:space-between;font-size:13px;padding:8px 0;color:#a78bfa"><span>➡️ Halaman 2</span><span>${kategori.length - 11} kategori lagi</span></div>` : ''}
      </div>
      <div style="background:#12101f;border-radius:18px;padding:16px">
        <div style="font-size:13px;color:#a78bfa;font-weight:700;margin-bottom:10px">CARA MEMBUKA</div>
        <div style="font-size:13px;color:#c9c2e6;line-height:1.9">
          › Balas angka <b>1–${kategori.length}</b> di chat<br>
          › Ketik <b>.menu &lt;kategori&gt;</b><br>
          › Semua perintah: <b>.menulist</b><br>
          › Cari cepat: <b>.cari &lt;kata&gt;</b>
        </div>
      </div>
    </div>
  </div>
</div></body></html>`;
  fs.writeFileSync(path.join(keluar, 'menu-kartu.html'), html);

  const dim = { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  console.log(`kategori: ${kategori.length} | fitur: ${isi.total} | png: ${buf.length} byte | kanvas ${dim.w}x${dim.h}`);
  console.log(`tersimpan: ${path.join(keluar, 'menu-kartu.png')} dan .html`);
})().catch(e => { console.error('pratinjau gagal:', e); process.exit(1); });
