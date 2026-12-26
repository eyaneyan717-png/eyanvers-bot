'use strict';
/* ============================================================================
 * HTML MINI — mini web app yang dibuka langsung dari WhatsApp.
 *
 * Ide: WhatsApp punya tombol native flow `open_webview` (in-app webview). Jadi
 * bot bisa membuat halaman HTML kecil dari DATA BOT SENDIRI (menu, hasil
 * pencarian fitur, statistik, kartu profil) lalu mengirim tombol "BUKA".
 * Halamannya dibuka di dalam WhatsApp, tidak perlu keluar aplikasi.
 *
 * Tiga tingkat (dipilih otomatis, sama seperti lib/airich.js):
 *   1. native  — kalau library WhatsApp mendukung HTML app/rich section
 *                (fork tertentu). Belum ada di @whiskeysockets/baileys 7.2.2.
 *   2. webview — sekarang: tombol nativeFlow `open_webview` + URL halaman.
 *   3. teks    — kalau URL publik belum diatur: ringkasan teks + cara set URL.
 *
 * Halaman HTML:
 *   • Ditulis ke disk (tmp/mini/<token>.html) supaya bisa dilayani proses lain
 *     (web/server.js ikut menyajikan /mini/<token>, bukan hanya server bot).
 *   • 100% self-contained: CSS inline, tanpa <link>/<script src> eksternal,
 *     tanpa gambar dari internet — aman dibuka di jaringan apa pun.
 *   • Kedaluwarsa 2 jam, maksimal 200 halaman (auto-bersih).
 *
 * Env yang dibaca:
 *   PUBLIC_URL / MINI_BASE_URL / RENDER_EXTERNAL_URL / RAILWAY_PUBLIC_DOMAIN
 *     → alamat publik bot (mis. https://bot.e2b.app)
 *   MINI_PORT   (default 8090)  → port server mini bila dijalankan sendiri
 *   MINI_SERVER = off           → jangan jalankan server mini
 * ========================================================================== */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DIR = path.join(__dirname, '..', 'tmp', 'mini');
const TTL_MS = 2 * 60 * 60 * 1000;
const MAKS = 200;

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/* ------------------------------- CSS/HTML ------------------------------- */
const CSS = `
:root{--bg:#0b1120;--card:#121a2c;--txt:#e8eefc;--dim:#93a1c4;--aksen:#3ba0ff;--garis:#233049}
@media (prefers-color-scheme:light){:root{--bg:#f5f7fc;--card:#ffffff;--txt:#111a2c;--dim:#5b6a86;--aksen:#0b6cf0;--garis:#dde4f2}}
*{box-sizing:border-box}
body{margin:0;padding:14px;font:15px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:var(--bg);color:var(--txt)}
.kepala{display:flex;align-items:center;gap:10px;margin-bottom:12px}
.logo{width:38px;height:38px;border-radius:12px;background:linear-gradient(135deg,#3ba0ff,#7b5cff);display:flex;align-items:center;justify-content:center;font-size:20px}
h1{font-size:17px;margin:0}
.sub{color:var(--dim);font-size:12px}
.kartu{background:var(--card);border:1px solid var(--garis);border-radius:14px;padding:12px;margin-bottom:10px}
.judul-kartu{font-weight:700;font-size:14px;margin-bottom:8px}
.row{display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px dashed var(--garis)}
.row:last-child{border-bottom:0}
.row b{font-weight:600}
.dim{color:var(--dim);font-size:12px}
table{width:100%;border-collapse:collapse;font-size:13px}
th,td{text-align:left;padding:6px 4px;border-bottom:1px solid var(--garis)}
th{color:var(--dim);font-weight:600;font-size:12px}
code,pre{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12.5px}
pre{background:rgba(59,160,255,.08);border:1px solid var(--garis);border-radius:10px;padding:10px;overflow:auto}
.btn{display:block;text-align:center;background:var(--aksen);color:#fff;text-decoration:none;padding:11px;border-radius:11px;font-weight:600;margin-top:8px}
.btn2{display:block;text-align:center;background:transparent;color:var(--txt);border:1px solid var(--garis);text-decoration:none;padding:10px;border-radius:11px;margin-top:8px}
.kaki{color:var(--dim);font-size:11px;text-align:center;margin-top:14px}
`;

/** Bangun HTML utuh (self-contained) dari blok-blok isi. */
function buatHtml({ judul = 'Mini App', sub = '', blok = [], kaki = '' }) {
  const bagian = (blok || []).map((b) => {
    if (b.tipe === 'tabel') {
      const rows = b.baris || [];
      const head = rows[0] || [];
      const isi = rows.slice(1);
      return `<div class="kartu"><div class="judul-kartu">${esc(b.judul || 'Tabel')}</div>` +
        '<table><thead><tr>' + head.map((h) => `<th>${esc(h)}</th>`).join('') + '</tr></thead><tbody>' +
        isi.map((r) => '<tr>' + r.map((c) => `<td>${esc(c)}</td>`).join('') + '</tr>').join('') +
        '</tbody></table></div>';
    }
    if (b.tipe === 'daftar') {
      return `<div class="kartu"><div class="judul-kartu">${esc(b.judul || 'Daftar')}</div>` +
        (b.item || []).map((it) =>
          `<div class="row"><span><b>${esc(it.nama)}</b><div class="dim">${esc(it.ket || '')}</div></span>` +
          `<span class="dim">${esc(it.nilai || '')}</span></div>`).join('') + '</div>';
    }
    if (b.tipe === 'teks') {
      return `<div class="kartu"><div class="judul-kartu">${esc(b.judul || 'Info')}</div><div>${esc(b.isi || '').replace(/\n/g, '<br>')}</div></div>`;
    }
    if (b.tipe === 'kode') {
      return `<div class="kartu"><div class="judul-kartu">${esc(b.judul || 'Contoh')}</div><pre>${esc(b.isi || '')}</pre></div>`;
    }
    if (b.tipe === 'tombol') {
      return (b.item || []).map((t) =>
        `<a class="${t.utama ? 'btn' : 'btn2'}" href="${esc(t.url)}" target="_blank" rel="noopener">${esc(t.teks)}</a>`).join('');
    }
    return '';
  }).join('\n');

  return `<!doctype html>
<html lang="id"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#0b1120">
<title>${esc(judul)}</title>
<style>${CSS}</style>
</head><body>
<div class="kepala">
  <div class="logo">🤖</div>
  <div><h1>${esc(judul)}</h1><div class="sub">${esc(sub || (process.env.BOT_NAME || 'EYANVERS'))}</div></div>
</div>
${bagian}
<div class="kaki">${esc(kaki || ((process.env.BOT_NAME || 'EYANVERS') + ' • mini app'))}</div>
</body></html>`;
}

/* --------------------------- penyimpanan halaman ------------------------ */
function pastikanDir() {
  try { fs.mkdirSync(DIR, { recursive: true }); } catch (_) {}
}

function bersihkan() {
  try {
    const isi = fs.readdirSync(DIR);
    const sekarang = Date.now();
    for (const f of isi) {
      const p = path.join(DIR, f);
      try {
        const st = fs.statSync(p);
        if (sekarang - st.mtimeMs > TTL_MS) fs.unlinkSync(p);
      } catch (_) {}
    }
    /* kalau masih kebanyakan, buang yang paling tua */
    const sisa = fs.readdirSync(DIR);
    if (sisa.length > MAKS) {
      sisa.sort((a, b) => fs.statSync(path.join(DIR, a)).mtimeMs - fs.statSync(path.join(DIR, b)).mtimeMs);
      for (const f of sisa.slice(0, sisa.length - MAKS)) {
        try { fs.unlinkSync(path.join(DIR, f)); } catch (_) {}
      }
    }
  } catch (_) {}
}

/** Simpan halaman, kembalikan token. */
function simpan(html) {
  pastikanDir();
  bersihkan();
  const token = crypto.randomBytes(8).toString('hex');
  fs.writeFileSync(path.join(DIR, token + '.html'), String(html));
  return token;
}

const TOKEN = /^[a-f0-9]{16}$/;

/** Ambil halaman berdasarkan token (dipakai server bot & web/server.js). */
function sajikan(token) {
  if (!TOKEN.test(String(token || ''))) return null;
  const p = path.join(DIR, token + '.html');
  try {
    const st = fs.statSync(p);
    if (Date.now() - st.mtimeMs > TTL_MS) return null;
    return fs.readFileSync(p, 'utf8');
  } catch (_) { return null; }
}

function jumlahHalaman() {
  try { return fs.readdirSync(DIR).filter((f) => TOKEN.test(f.replace(/\.html$/, ''))).length; } catch (_) { return 0; }
}

/* ------------------------------- URL publik ---------------------------- */
function urlDasar() {
  const kandidat = [
    process.env.PUBLIC_URL,
    process.env.MINI_BASE_URL,
    process.env.RENDER_EXTERNAL_URL,
    process.env.RAILWAY_PUBLIC_DOMAIN && 'https://' + String(process.env.RAILWAY_PUBLIC_DOMAIN).replace(/^https?:\/\//, ''),
    process.env.WEB_URL,
  ].filter(Boolean);
  if (kandidat.length) return String(kandidat[0]).replace(/\/+$/, '');
  if (process.env.PORT && process.env.HOSTING) return 'http://localhost:' + process.env.PORT;
  return null;
}

/* ------------------------- server mini (opsional) ---------------------- */
let serverMini = null;

function mulaiServer(port) {
  if (serverMini) return serverMini;
  if (String(process.env.MINI_SERVER || '').toLowerCase() === 'off') return null;
  const p = Number(port || process.env.MINI_PORT || 8090);
  try {
    serverMini = http.createServer((req, res) => {
      const u = new URL(req.url, 'http://x');
      const m = u.pathname.match(/^\/mini\/([a-f0-9]{16})$/);
      if (!m) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Halaman mini tidak ditemukan.');
      }
      const html = sajikan(m[1]);
      if (!html) {
        res.writeHead(410, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Halaman mini sudah kedaluwarsa (maks 2 jam). Minta lagi dari bot.');
      }
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Length': Buffer.byteLength(html),
        'Cache-Control': 'no-store',
      });
      return res.end(html);
    });
    serverMini.on('error', (e) => {
      console.error('[MINI] server gagal:', e.message);
      serverMini = null;
    });
    serverMini.listen(p, '0.0.0.0', () => console.log('[MINI] HTML mini siap di port ' + p));
    /* JANGAN menahan proses tetap hidup: tanpa unref(), audit/tes yang memanggil
       .htmlmini tidak pernah selesai karena server ini menahan event loop. */
    if (typeof serverMini.unref === 'function') serverMini.unref();
  } catch (e) {
    console.error('[MINI] tidak bisa start:', e.message);
    serverMini = null;
  }
  return serverMini;
}

/* --------------------------- pengiriman ke chat ------------------------ */
function dukungNative(sock) {
  if (sock && typeof sock.sendHtmlApp === 'function') return true;
  try {
    const P = require('@whiskeysockets/baileys/WAProto');
    const proto = (P && (P.proto || (P.default && P.default.proto))) || {};
    return !!(proto.HtmlResponseMessage || proto.HtmlSection || (proto.Message && proto.Message.HtmlResponseMessage));
  } catch (_) { return false; }
}

/**
 * Kirim mini app ke chat.
 * @returns {Promise<{tingkat:'native'|'webview'|'teks', token?:string, url?:string}>}
 */
async function kirim(sock, chat, { judul = 'Mini App', html, url, tombol = [], quoted, prefix = '.' }) {
  const isiHtml = html || buatHtml({ judul, blok: [] });
  const token = simpan(isiHtml);
  const dasar = urlDasar();
  const urlHalaman = url || (dasar ? dasar + '/mini/' + token : null);

  /* 1) native: hanya bila library/fork mendukung HTML app */
  if (dukungNative(sock) && typeof sock.sendHtmlApp === 'function') {
    try {
      await sock.sendHtmlApp(chat, { title: judul, html: isiHtml }, quoted ? { quoted } : {});
      return { tingkat: 'native', token, url: urlHalaman || undefined };
    } catch (_) { /* lanjut */ }
  }

  /* 2) webview: tombol nativeFlow open_webview */
  if (urlHalaman) {
    try {
      const { generateWAMessageFromContent } = require('@whiskeysockets/baileys');
      const buttons = [{
        name: 'open_webview',
        buttonParamsJson: JSON.stringify({
          title: String(judul).slice(0, 24),
          link: { in_app_webview: true, url: urlHalaman },
        }),
      }];
      for (const t of tombol.slice(0, 2)) {
        buttons.push({
          name: 'quick_reply',
          buttonParamsJson: JSON.stringify({ display_text: String(t.teks).slice(0, 22), id: String(t.id) }),
        });
      }
      const konten = {
        viewOnceMessage: {
          message: {
            messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
            interactiveMessage: {
              header: { title: '🧩 ' + (process.env.BOT_NAME || 'EYANVERS'), hasMediaAttachment: false },
              body: { text: `*${judul}*\nHalaman mini siap dibuka di dalam WhatsApp.\n\n${urlHalaman}` },
              footer: { text: 'HTML mini • kedaluwarsa 2 jam' },
              nativeFlowMessage: { buttons },
            },
          },
        },
      };
      const pesan = await generateWAMessageFromContent(chat, konten, { userJid: sock.user && sock.user.id });
      if (typeof sock.relayMessage !== 'function') throw new Error('relayMessage tidak tersedia');
      await sock.relayMessage(chat, pesan.message, {
        messageId: pesan.key.id,
        additionalNodes: [{
          tag: 'biz', attrs: {},
          content: [{
            tag: 'interactive', attrs: { type: 'native_flow', v: '1' },
            content: [{ tag: 'native_flow', attrs: { v: '9', name: 'mixed' } }],
          }],
        }],
      });
      return { tingkat: 'webview', token, url: urlHalaman };
    } catch (_) { /* lanjut ke teks */ }
  }

  /* 3) teks: URL publik belum diatur */
  const pesan = dasar
    ? `🧩 *${judul}*\nHalaman mini: ${urlHalaman}`
    : `🧩 *${judul}*\nHalaman mini sudah dibuat, tapi URL publik bot belum diatur.\n\n` +
      `Owner tinggal isi salah satu di .env:\n• PUBLIC_URL=https://domain-botkamu\n` +
      `• atau jalankan server mini: MINI_PORT=${process.env.MINI_PORT || 8090}\n\n` +
      `Setelah itu tombol *BUKA* otomatis muncul (nativeFlow open_webview).\n` +
      `Token halaman: ${token}`;
  await sock.sendMessage(chat, { text: pesan }, quoted ? { quoted } : {});
  return { tingkat: 'teks', token, url: urlHalaman || undefined };
}

module.exports = {
  buatHtml, simpan, sajikan, jumlahHalaman, urlDasar,
  mulaiServer, kirim, dukungNative, DIR, TTL_MS,
};
