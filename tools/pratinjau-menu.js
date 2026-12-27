'use strict';
/* ============================================================================
 * PRATINJAU MENU — menulis HTML kartu menu/katalog APA ADANYA (hasil kode bot,
 * bukan tiruan) supaya bisa dibuka di browser dan dibandingkan dengan
 * referensi `uploads/Screenshot_20261226-132141.jpg`.
 *
 *   node tools/pratinjau-menu.js            → ../pratinjau/menu-pembuka.html
 *   node tools/pratinjau-menu.js <folder>   → folder lain
 *
 * Catatan: skrip ini TIDAK mengirim apa pun ke WhatsApp; ia hanya menjalankan
 * `.menu` dan `.fiturwa` dengan socket tiruan, lalu menyimpan HTML yang
 * seharusnya dikirim.
 * ========================================================================== */
process.env.KAGE_SILENT = '1';
const fs = require('fs');
const path = require('path');

const keluar = path.resolve(process.argv[2] || path.join(__dirname, '..', '..', 'pratinjau'));
const registry = require('../commands');
const cfg = require('../config');
const { rekamSocket } = require('./periksa-ui');

function htmlDariRekaman(rekam) {
  const hasil = [];
  for (const r of rekam || []) {
    const bf = r && r.pesan && r.pesan.botForwardedMessage;
    if (!bf) continue;
    const data = bf.message.richResponseMessage.unifiedResponse.data;
    const buf = Buffer.isBuffer(data) ? data : Buffer.from(String(data), 'base64');
    const json = JSON.parse(buf.toString('utf8'));
    for (const sec of json.sections || []) {
      const p = sec.view_model && sec.view_model.primitive;
      if (p && p.payload) hasil.push(p.payload);
    }
  }
  return hasil.join('\n');
}

async function jalankan(nama, arg) {
  const cmd = registry.get(nama);
  const sock = rekamSocket();
  const m = {
    chat: '6281234@s.whatsapp.net', sender: '6289999@s.whatsapp.net', pushName: 'Uji',
    isGroup: false, command: nama, args: arg ? String(arg).split(' ') : [], arg: arg || '',
    text: '', content: {}, mentions: [], mentionedJid: [], quoted: null,
    reply: async () => {}, react: async () => {}, download: async () => null,
    raw: { key: { id: 'x' } },
  };
  await cmd.run({
    sock, m, args: m.args, arg: m.arg, text: '', registry, cfg,
    db: require('../lib/database'), games: require('../lib/games'),
    tools: require('../lib/tools'), ai: require('../lib/ai'),
  });
  return htmlDariRekaman(sock.rekam);
}

(async () => {
  fs.mkdirSync(keluar, { recursive: true });

  const menu = await jalankan('menu', '');
  const katalog = await jalankan('fiturwa', '');
  const kategori = await jalankan('menu', 'interaktif');

  const bungkus = (judul, html) => `<!DOCTYPE html>
<html lang="id"><head><meta charset="utf-8">
<title>${judul}</title>
<style>
 body{margin:0;background:#07090e;font:14px system-ui,Roboto,sans-serif;color:#cfd8e8}
 .bar{position:sticky;top:0;z-index:9;padding:10px 14px;background:#0d1119;border-bottom:1px solid #1c2432;
   font-size:13px;color:#93a1bd}
 .bar b{color:#e8eefc}
 .panggung{display:flex;gap:26px;justify-content:center;flex-wrap:wrap;padding:22px 12px 40px}
 .hp{width:340px;flex:0 0 auto}
 .hp .nama{font-size:12px;color:#7f8ca6;margin-bottom:8px;text-align:center;letter-spacing:.08em}
 iframe{width:100%;height:900px;border:0;border-radius:18px;background:#05080f;
   box-shadow:0 14px 40px rgba(0,0,0,.6)}
</style></head>
<body>
 <div class="bar">Pratinjau kartu <b>${judul}</b> — HTML ini yang benar-benar dikirim bot (bukan tiruan).
   Bingkai sempit & lebar dipakai untuk membuktikan proporsinya tetap sama.</div>
 <div class="panggung">
   <div class="hp"><div class="nama">LAYAR SEMPIT · 340 px</div>
     <iframe srcdoc="${html.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"></iframe></div>
   <div class="hp" style="width:410px"><div class="nama">LAYAR LEBAR · 410 px</div>
     <iframe style="height:1020px" srcdoc="${html.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"></iframe></div>
 </div>
</body></html>`;

  const berkas = [
    ['menu-pembuka.html', bungkus('MENU PEMBUKA', menu), menu],
    ['katalog-2026-2027.html', bungkus('KATALOG 2026–2027', katalog), katalog],
    ['kategori-interaktif.html', bungkus('KATEGORI INTERAKTIF 2027', kategori), kategori],
  ];
  for (const [nama, halaman, asli] of berkas) {
    fs.writeFileSync(path.join(keluar, nama), halaman);
    /* versi mentah: persis isi payload, untuk dibuka sendiri */
    fs.writeFileSync(path.join(keluar, nama.replace('.html', '-mentah.html')), asli);
    console.log(`✅ ${nama} — ${asli.length} byte HTML`);
  }
  console.log(`\nFolder pratinjau: ${keluar}`);
})();
