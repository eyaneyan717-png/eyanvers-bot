/* ============ STICKER LAB 2: 11 FITUR STIKER KREATIF (Desember 2026) ============ */
const cfg = require('../config');
const tools = require('../lib/tools');
const panel = require('../lib/panel');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');
const execFileP = require('util').promisify(execFile);

async function getMedia(m) {
  const target = m.quoted || m;
  const type = m.quoted ? m.quoted.type : m.type;
  if (!/image|video|sticker|webp/.test(type)) return null;
  const buf = m.quoted ? await m.quoted.download() : await m.download();
  return { buf, type };
}
function tmp(ext) { return path.join(os.tmpdir(), 'st2-' + Date.now() + '-' + Math.random().toString(36).slice(2) + '.' + ext); }
async function convert(args, timeout) {
  const out = args[args.length - 1];
  await execFileP('convert', args, { timeout: timeout || 60000 });
  const data = fs.readFileSync(out);
  fs.unlinkSync(out);
  return data;
}
async function keStiker(sock, m, imgBuf) {
  const webp = await tools.imageToSticker(imgBuf);
  await sock.sendMessage(m.chat, { sticker: webp }, { quoted: m.raw });
}
function bungkus(teks, maks) {
  const kata = String(teks).split(/\s+/);
  const baris = [];
  let cur = '';
  for (const k of kata) {
    if ((cur + ' ' + k).trim().length > maks) { if (cur) baris.push(cur); cur = k; }
    else cur = (cur ? cur + ' ' : '') + k;
  }
  if (cur) baris.push(cur);
  return baris.slice(0, 6);
}
function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

const WARNA = {
  merah: ['#e74c3c', '#c0392b'], biru: ['#3498db', '#2c3e50'], hijau: ['#2ecc71', '#27ae60'],
  kuning: ['#f1c40f', '#e67e22'], ungu: ['#9b59b6', '#8e44ad'], pink: ['#fd79a8', '#e84393'],
  putih: ['#ecf0f1', '#bdc3c7'], hitam: ['#2c3e50', '#1a252f'], oranye: ['#e67e22', '#d35400'],
  emas: ['#f5b041', '#b9770e']
};
const QUOTES = [
  ['Hujan itu tenang, bukan berarti tak punya kekuatan.', 'Eyan'],
  ['Langkah kecil yang konsisten mengalahkan lompatan besar yang sesekali.', 'Pepatah'],
  ['Bahagia itu sederhana: cukup tahu dirimu sedang bertumbuh.', 'Eyan'],
  ['Jangan takut salah, takutlah berhenti mencoba.', 'Nasihat'],
  ['Senyummu bisa jadi obat untuk orang yang lelah.', 'Eyan'],
  ['Sabar bukan diam, tapi tetap berjalan dengan tenang.', 'Pepatah'],
  ['Hari berat membentuk orang hebat.', 'Eyan'],
  ['Yang ikhlas hatinya, jalannya selalu terasa lapang.', 'Nasihat'],
  ['Tidak ada yang sia-sia, semua jadi pelajaran.', 'Eyan'],
  ['Mimpi besar dimulai dari bangun tidur dan bergerak.', 'Pepatah'],
  ['Kebaikan kecil yang konsisten itu luar biasa.', 'Eyan'],
  ['Ketika lelah, istirahatlah. Bukan berhenti.', 'Nasihat'],
  ['Percaya proses, hasilnya tidak akan mengkhianati usaha.', 'Eyan'],
  ['Omongan orang itu angin, tetaplah pada arahmu.', 'Pepatah'],
  ['Hati yang bersyukur selalu punya alasan tersenyum.', 'Eyan'],
  ['Kamu lebih kuat dari yang kamu kira kemarin.', 'Nasihat'],
  ['Sedikit demi sedikit, lama-lama jadi bukit.', 'Pepatah'],
  ['Dunia ini luas, jangan sibuk mengurusi satu omongan.', 'Eyan'],
  ['Yang tulus niatnya, jalannya selalu diberi kemudahan.', 'Nasihat'],
  ['Setiap hari adalah halaman baru, tulis yang indah.', 'Eyan']
];
const EFEK = {
  blur: ['-blur', '0x8'], gray: ['-colorspace', 'Gray'], sepia: ['-sepia-tone', '70%'],
  invert: ['-negate'], pixel: ['-scale', '8%', '-scale', '1250%'],
  vintage: ['-sepia-tone', '60%', '-modulate', '105,85', '-vignette', '0x12'],
  sketsa: ['-colorspace', 'Gray', '-sketch', '0x12+135'],
  kartun: ['-median', '3', '-modulate', '110,180', '-paint', '3']
};
const BINGKAI = {
  bunga: { warna: '#e84393', hiasan: 'bunga' }, neon: { warna: '#00cec9', hiasan: 'neon' },
  klasik: { warna: '#8d6e63', hiasan: 'klasik' }, kawaii: { warna: '#fd79a8', hiasan: 'kawaii' }
};

module.exports = {
  category: 'sticker',
  commands: [
    {
      name: 'ttp', desc: '🔤 Teks jadi stiker bergaya warna-warni!', usage: 'ttp merah Semangat pagi!',
      alias: ['teksstiker', 'textsticker'], category: 'sticker',
      async run({ sock, m, args, arg, cfg }) {
        let warnaKey = (args[0] || '').toLowerCase();
        let teks, namaWarna;
        if (WARNA[warnaKey]) { namaWarna = warnaKey; teks = args.slice(1).join(' '); }
        else { namaWarna = Object.keys(WARNA)[Math.floor(Math.random() * 10)]; teks = arg; }
        if (!teks || !teks.trim()) return m.reply('Contoh: *' + cfg.prefix[0] + 'ttp merah Semangat pagi!*\n\nWarna: ' + Object.keys(WARNA).join(', '));
        const [c1, c2] = WARNA[namaWarna];
        const baris = bungkus(teks, 16);
        const tinggi = 512;
        const step = Math.min(64, Math.floor(360 / Math.max(1, baris.length)));
        const mulai = 256 - Math.floor((baris.length - 1) * step / 2);
        const teksSvg = baris.map((b, i) => '<text x=\"256\" y=\"' + (mulai + i * step) + '\" font-family=\"DejaVu Sans, sans-serif\" font-size=\"44\" font-weight=\"bold\" fill=\"white\" stroke=\"black\" stroke-width=\"1.5\" text-anchor=\"middle\">' + esc(b) + '</text>').join('');
        const svg = '<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"512\" height=\"512\"><defs><linearGradient id=\"g\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"' + c1 + '\"/><stop offset=\"1\" stop-color=\"' + c2 + '\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"36\" fill=\"url(#g)\"/><circle cx=\"60\" cy=\"60\" r=\"26\" fill=\"rgba(255,255,255,0.25)\"/><circle cx=\"452\" cy=\"452\" r=\"34\" fill=\"rgba(255,255,255,0.18)\"/>' + teksSvg + '</svg>';
        const inp = tmp('svg'); fs.writeFileSync(inp, svg);
        const out = tmp('png');
        const png = await convert([inp, out]);
        fs.unlinkSync(inp);
        await keStiker(sock, m, png);
      }
    },
    {
      name: 'katabijak', desc: '🌿 Kutipan bijak jadi stiker cantik (acak)!', usage: 'katabijak',
      alias: ['quotestiker', 'katacantik'], category: 'sticker',
      async run({ sock, m, cfg }) {
        const [q, by] = QUOTES[Math.floor(Math.random() * QUOTES.length)];
        const baris = bungkus(q, 24);
        const step = 52;
        const mulai = 256 - Math.floor((baris.length - 1) * step / 2);
        const teksSvg = baris.map((b, i) => '<text x=\"256\" y=\"' + (mulai + i * step) + '\" font-family=\"DejaVu Sans, sans-serif\" font-size=\"34\" fill=\"#2d3436\" text-anchor=\"middle\">' + esc(b) + '</text>').join('');
        const svg = '<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"512\" height=\"512\"><defs><linearGradient id=\"g\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#dfe6e9\"/><stop offset=\"1\" stop-color=\"#ffeaa7\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"30\" fill=\"url(#g)\"/><rect x=\"24\" y=\"24\" width=\"464\" height=\"464\" rx=\"22\" fill=\"none\" stroke=\"#fdcb6e\" stroke-width=\"5\"/><text x=\"256\" y=\"86\" font-family=\"DejaVu Sans, sans-serif\" font-size=\"46\" fill=\"#e17055\" text-anchor=\"middle\">&#10077;</text>' + teksSvg + '<text x=\"256\" y=\"452\" font-family=\"DejaVu Sans, sans-serif\" font-size=\"26\" fill=\"#636e72\" font-style=\"italic\" text-anchor=\"middle\">- ' + esc(by) + ' -</text></svg>';
        const inp = tmp('svg'); fs.writeFileSync(inp, svg);
        const out = tmp('png');
        const png = await convert([inp, out]);
        fs.unlinkSync(inp);
        await keStiker(sock, m, png);
      }
    },

    {
      name: 'efekfoto', desc: '🎨 Efek foto jadi stiker: blur, gray, sepia, invert, pixel, vintage!', usage: 'efekfoto sepia (reply foto)',
      alias: ['fotofilter', 'efekstiker'], category: 'sticker',
      async run({ sock, m, args, cfg }) {
        const sub = (args[0] || '').toLowerCase();
        if (!EFEK[sub]) {
          return panel.sendInteractive(sock, m.chat, {
            title: '🎨 EFEK FOTO', text: 'Reply foto lalu pilih efek 👇\n\n' + Object.keys(EFEK).map(k => '• *' + k + '*').join('\n'),
            buttons: Object.keys(EFEK).slice(0, 3).map(k => ({ id: cfg.prefix[0] + 'efekfoto ' + k, text: '🎨 ' + k })),
          }, m.raw);
        }
        const media = await getMedia(m);
        if (!media || !/image/.test(media.type)) return m.reply('Reply *foto* dengan caption *' + cfg.prefix[0] + 'efekfoto ' + sub + '*');
        await m.react('🎨');
        try {
          const inp = tmp('img'); fs.writeFileSync(inp, media.buf);
          const out = tmp('png');
          const png = await convert([inp].concat(EFEK[sub], [out]), 90000);
          fs.unlinkSync(inp);
          await keStiker(sock, m, png);
        } catch (e) { await m.reply('Gagal efek ' + sub + ' 😵 ' + e.message); }
      }
    },
    {
      name: 'bingkai', desc: '🖼️ Bingkai foto tematik: bunga, neon, klasik, kawaii!', usage: 'bingkai bunga (reply foto)',
      alias: ['framefoto', 'fotobingkai'], category: 'sticker',
      async run({ sock, m, args, cfg }) {
        const sub = (args[0] || '').toLowerCase();
        if (!BINGKAI[sub]) {
          return panel.sendInteractive(sock, m.chat, {
            title: '🖼️ BINGKAI FOTO', text: 'Reply foto lalu pilih bingkai 👇\n\n' + Object.keys(BINGKAI).map(k => '• *' + k + '*').join('\n'),
            buttons: Object.keys(BINGKAI).map(k => ({ id: cfg.prefix[0] + 'bingkai ' + k, text: '🖼️ ' + k })),
          }, m.raw);
        }
        const media = await getMedia(m);
        if (!media || !/image/.test(media.type)) return m.reply('Reply *foto* dengan caption *' + cfg.prefix[0] + 'bingkai ' + sub + '*');
        await m.react('🖼️');
        try {
          const B = BINGKAI[sub];
          const inp = tmp('img'); fs.writeFileSync(inp, media.buf);
          const out = tmp('png');
          // FIX: kanvas final 512x512 (foto 416 + border 48). Koordinat draw
          // HARUS di dalam 512 — angka lama (494/498) keluar kanvas -> convert error.
          const hias = B.hiasan === 'bunga'
            ? 'circle 40,40 70,40 circle 472,40 442,40 circle 40,472 70,472 circle 472,472 442,472 fill ' + B.warna
            : B.hiasan === 'neon'
            ? 'rectangle 10,10 502,502 fill none stroke ' + B.warna + ' stroke-width 10 rectangle 26,26 486,486 fill none stroke ' + B.warna + ' stroke-width 3'
            : B.hiasan === 'klasik'
            ? 'rectangle 7,7 505,505 fill none stroke ' + B.warna + ' stroke-width 14 rectangle 30,30 482,482 fill none stroke ' + B.warna + ' stroke-width 4'
            : 'circle 256,26 40,26 circle 26,256 26,40 circle 486,256 486,40 circle 256,486 40,486 fill ' + B.warna + ' circle 80,80 100,80 circle 432,80 412,80 fill ' + B.warna;
          const png = await convert([
            inp, '-resize', '416x416^', '-gravity', 'center', '-extent', '416x416',
            '-bordercolor', B.warna, '-border', '48',
            '-fill', 'none', '-draw', hias, out
          ], 90000);
          fs.unlinkSync(inp);
          await keStiker(sock, m, png);
        } catch (e) { await m.reply('Gagal bingkai 😵 ' + e.message); }
      }
    },
    {
      name: 'stikernama', desc: '✨ Name art stiker — namamu jadi karya seni!', usage: 'stikernama Budi',
      alias: ['nameart', 'namastiker'], category: 'sticker',
      async run({ sock, m, args, arg, cfg }) {
        const nama = args.join(' ').trim();
        if (!nama) return m.reply('Contoh: *' + cfg.prefix[0] + 'stikernama Budi Santoso*');
        await m.react('✨');
        const [c1, c2] = Object.values(WARNA)[Math.floor(Math.random() * 10)];
        const baris = bungkus(nama, 14);
        const step = 70;
        const mulai = 250 - Math.floor((baris.length - 1) * step / 2);
        const teksSvg = baris.map((b, i) => '<text x=\"256\" y=\"' + (mulai + i * step) + '\" font-family=\"DejaVu Sans, sans-serif\" font-size=\"58\" font-weight=\"bold\" fill=\"white\" stroke=\"' + c2 + '\" stroke-width=\"2.5\" text-anchor=\"middle\">' + esc(b) + '</text>').join('');
        const svg = '<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"512\" height=\"512\"><defs><linearGradient id=\"g\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"' + c1 + '\"/><stop offset=\"1\" stop-color=\"' + c2 + '\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"40\" fill=\"url(#g)\"/>' + '<path d=\"M80 80 l12 26 28 4 -20 20 5 28 -25 -13 -25 13 5 -28 -20 -20 28 -4z\" fill=\"rgba(255,255,255,0.7)\"/><path d=\"M430 400 l10 22 24 3 -17 17 4 24 -21 -11 -21 11 4 -24 -17 -17 24 -3z\" fill=\"rgba(255,255,255,0.55)\"/>' + teksSvg + '<text x=\"256\" y=\"462\" font-family=\"DejaVu Sans, sans-serif\" font-size=\"22\" fill=\"rgba(255,255,255,0.85)\" text-anchor=\"middle\">~ made by EYANVERS ~</text></svg>';
        const inp = tmp('svg'); fs.writeFileSync(inp, svg);
        const out = tmp('png');
        const png = await convert([inp, out]);
        fs.unlinkSync(inp);
        await keStiker(sock, m, png);
      }
    },
    {
      name: 'balikstiker', desc: '🔄 Balik/putar stiker atau foto!', usage: 'balikstiker kiri|kanan|atas|bawah|putar (reply media)',
      alias: ['flipstiker', 'stikerbalik'], category: 'sticker',
      async run({ sock, m, args, cfg }) {
        const sub = (args[0] || '').toLowerCase() || 'kanan';
        const media = await getMedia(m);
        if (!media) return m.reply('Reply stiker/foto dengan caption *' + cfg.prefix[0] + 'balikstiker ' + sub + '*\n\nMode: kiri (balik horizontal), atas, bawah, putar (90°)');
        await m.react('🔄');
        try {
          const inp = tmp('img'); fs.writeFileSync(inp, media.buf);
          const out = tmp('png');
          let ops = [];
          if (sub === 'kanan' || sub === 'kiri' || sub === 'flip') ops = ['-flop'];
          else if (sub === 'atas' || sub === 'bawah' || sub === 'vertikal') ops = ['-flip'];
          else if (sub === 'putar' || sub === 'rotate') ops = ['-rotate', '90'];
          else ops = ['-flop'];
          const png = await convert([inp, '-resize', '512x512', '-background', 'none', '-gravity', 'center', '-extent', '512x512'].concat(ops, [out]), 60000);
          fs.unlinkSync(inp);
          await keStiker(sock, m, png);
        } catch (e) { await m.reply('Gagal membalik 😵 ' + e.message); }
      }
    },
    {
      name: 'polaroid', desc: '📸 Foto jadi kartu polaroid lucu + caption!', usage: 'polaroid liburan asik (reply foto)',
      alias: ['fotopolaroid', 'kartupolaroid'], category: 'sticker',
      async run({ sock, m, args, arg, cfg }) {
        const media = await getMedia(m);
        if (!media || !/image/.test(media.type)) return m.reply('Reply *foto* dengan caption *' + cfg.prefix[0] + 'polaroid <caption>*\nContoh: *' + cfg.prefix[0] + 'polaroid liburan asik!*');
        await m.react('📸');
        try {
          const caption = (arg || 'kenangan indah').slice(0, 40);
          const inp = tmp('img'); fs.writeFileSync(inp, media.buf);
          const out = tmp('png');
          const png = await convert([
            inp, '-resize', '420x420', '-background', 'white', '-gravity', 'north', '-extent', '480x570',
            '-font', 'DejaVu-Sans-Oblique', '-pointsize', '30', '-fill', '#555555',
            '-annotate', '+0+475', caption,
            '-bordercolor', 'white', '-border', '14', out
          ], 90000);
          fs.unlinkSync(inp);
          await keStiker(sock, m, png);
        } catch (e) { await m.reply('Gagal polaroid 😵 ' + e.message); }
      }
    },

    {
      name: 'memeklasik', desc: '😹 Meme template klasik: drake, pilihan, apes, otak!', usage: 'memeklasik drake | teks atas | teks bawah',
      alias: ['memetpl', 'templatememe'], category: 'sticker',
      async run({ sock, m, args, arg, cfg }) {
        const TPL = {
          drake: 'Drake (2 panel)', pilihan: 'Pacar & Pilihan', apes: 'This Is Fine', otak: 'Otak Mengembang'
        };
        const parts = arg.split('|').map(x => x.trim());
        const tpl = (parts[0] || '').toLowerCase().split(/\s+/)[0];
        if (!TPL[tpl]) {
          return panel.sendInteractive(sock, m.chat, {
            title: '😹 MEME KLASIK', text: 'Pilih template, lalu kasih teksnya!\n\n*memeklasik <tpl> | <teks1> | <teks2>*\n\n' + Object.entries(TPL).map(([k, v]) => '• *' + k + '* — ' + v).join('\n'),
            buttons: Object.keys(TPL).slice(0, 3).map(k => ({ id: cfg.prefix[0] + 'memeklasik ' + k + ' | teks1 | teks2', text: '😹 ' + k })),
          }, m.raw);
        }
        const t1 = (parts[1] || 'teks pertama').slice(0, 28);
        const t2 = (parts[2] || 'teks kedua').slice(0, 28);
        await m.react('😹');
        let svg;
        const style = '<style>text{font-family:DejaVu Sans,sans-serif;font-weight:bold;fill:black;font-size:26px}</style>';
        if (tpl === 'drake') {
          svg = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">' + style + '<rect x="10" y="10" width="230" height="240" fill="#a8d8ff" stroke="#333" stroke-width="4"/><rect x="10" y="262" width="230" height="240" fill="#a8d8ff" stroke="#333" stroke-width="4"/><rect x="252" y="10" width="250" height="240" fill="#fff3cd" stroke="#333" stroke-width="4"/><rect x="252" y="262" width="250" height="240" fill="#d4edda" stroke="#333" stroke-width="4"/><text x="60" y="120" font-size="60">:|</text><text x="60" y="380" font-size="60">:D</text><text x="377" y="110" text-anchor="middle"><tspan x="377" dy="0">' + esc(t1) + '</tspan></text><text x="377" y="370" text-anchor="middle"><tspan x="377" dy="0">' + esc(t2) + '</tspan></text></svg>';
        } else if (tpl === 'pilihan') {
          svg = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">' + style + '<rect width="512" height="512" fill="#ffeaa7"/><circle cx="150" cy="180" r="52" fill="#fd79a8"/><text x="150" y="300" text-anchor="middle"><tspan x="150">' + esc(t1) + '</tspan></text><circle cx="380" cy="180" r="52" fill="#74b9ff"/><text x="380" y="300" text-anchor="middle"><tspan x="380">' + esc(t2) + '</tspan></text><text x="256" y="460" text-anchor="middle" font-size="30">mana yang dipilih?</text></svg>';
        } else if (tpl === 'apes') {
          svg = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">' + style + '<rect width="512" height="512" fill="#d63031"/><rect x="40" y="330" width="432" height="150" fill="#e17055"/><path d="M120 330 q30 -120 60 0z" fill="#f39c12"/><path d="M300 330 q40 -160 80 0z" fill="#f39c12"/><rect x="120" y="140" width="272" height="130" rx="14" fill="#fff"/><text x="256" y="195" text-anchor="middle"><tspan x="256">' + esc(t1) + '</tspan></text><text x="256" y="235" text-anchor="middle"><tspan x="256">' + esc(t2) + '</tspan></text><text x="256" y="440" text-anchor="middle" fill="#fff">ini baik-baik saja.</text></svg>';
        } else {
          svg = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">' + style + '<rect width="512" height="512" fill="#2c3e50"/><rect x="30" y="360" width="452" height="120" rx="12" fill="#74b9ff"/><text x="256" y="430" text-anchor="middle" fill="#fff"><tspan x="256">' + esc(t2) + '</tspan></text><circle cx="256" cy="190" r="80" fill="#fdcb6e"/><circle cx="256" cy="120" r="54" fill="#ffeaa7"/><circle cx="256" cy="70" r="34" fill="#fff"/><text x="256" y="320" text-anchor="middle" fill="#fff"><tspan x="256">' + esc(t1) + '</tspan></text></svg>';
        }
        const inp = tmp('svg'); fs.writeFileSync(inp, svg);
        const out = tmp('png');
        const png = await convert([inp, out]);
        fs.unlinkSync(inp);
        await keStiker(sock, m, png);
      }
    },
    {
      name: 'kartun', desc: '🎭 Foto jadi gaya kartun!', usage: 'kartun (reply foto)',
      alias: ['kartunize', 'fotokartun'], category: 'sticker',
      async run({ sock, m, cfg }) {
        const media = await getMedia(m);
        if (!media || !/image/.test(media.type)) return m.reply('Reply *foto* dengan caption *' + cfg.prefix[0] + 'kartun*');
        await m.react('🎭');
        try {
          const inp = tmp('img'); fs.writeFileSync(inp, media.buf);
          const out = tmp('png');
          const png = await convert([inp, '-resize', '512x512', '-background', 'none', '-gravity', 'center', '-extent', '512x512', '-median', '3', '-modulate', '112,190', '-paint', '3', '-sharpen', '0x1', out], 90000);
          fs.unlinkSync(inp);
          await keStiker(sock, m, png);
        } catch (e) { await m.reply('Gagal kartun 😵 ' + e.message); }
      }
    },
    {
      name: 'gridfoto', desc: '🔳 1 foto jadi grid 4 panel dengan efek berbeda!', usage: 'gridfoto (reply foto)',
      alias: ['fotogrid', 'gridstiker'], category: 'sticker',
      async run({ sock, m, cfg }) {
        const media = await getMedia(m);
        if (!media || !/image/.test(media.type)) return m.reply('Reply *foto* dengan caption *' + cfg.prefix[0] + 'gridfoto*');
        await m.react('🔳');
        try {
          const inp = tmp('img'); fs.writeFileSync(inp, media.buf);
          const p1 = tmp('png'), p2 = tmp('png'), p3 = tmp('png'), p4 = tmp('png');
          await execFileP('convert', [inp, '-resize', '256x256^', '-gravity', 'center', '-extent', '256x256', p1], { timeout: 60000 });
          await execFileP('convert', [inp, '-resize', '256x256^', '-gravity', 'center', '-extent', '256x256', '-sepia-tone', '70%', p2], { timeout: 60000 });
          await execFileP('convert', [inp, '-resize', '256x256^', '-gravity', 'center', '-extent', '256x256', '-colorspace', 'Gray', p3], { timeout: 60000 });
          await execFileP('convert', [inp, '-resize', '256x256^', '-gravity', 'center', '-extent', '256x256', '-negate', p4], { timeout: 60000 });
          const out2 = tmp('png');
          await execFileP('convert', [p1, p2, '+append', '-background', 'white', out2], { timeout: 60000 });
          const out3 = tmp('png');
          await execFileP('convert', [p3, p4, '+append', '-background', 'white', out3], { timeout: 60000 });
          const out4 = tmp('png');
          await execFileP('convert', [out2, out3, '-append', '-bordercolor', 'white', '-border', '8', out4], { timeout: 60000 });
          const png = fs.readFileSync(out4);
          [inp, p1, p2, p3, p4, out2, out3, out4].forEach(f => { try { fs.unlinkSync(f); } catch (e) {} });
          await keStiker(sock, m, png);
        } catch (e) { await m.reply('Gagal grid 😵 ' + e.message); }
      }
    },
  ]
};
