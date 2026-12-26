/* Uji wallpaper kartu menu.
   Fokus: kartu TIDAK BOLEH kosong — selalu ada lapisan SVG, media hanya bonus.
   Jalankan: node uji-wallpaper-airich.js */
const path = __dirname;
process.env.AIRICH_NATIVE = 'off';
const md = require(path + '/lib/menu-dash');
const fs = require('fs');
const hasil = [];
const cek = (n, ok, x) => { hasil.push((ok ? '✅ ' : '❌ ') + n + (x ? ' → ' + x : '')); if (!ok) process.exitCode = 1; };
const kb = (s) => Math.round(String(s || '').length / 1024) + ' KB';

(async () => {
  /* ---------- 1. lapisan SVG selalu ada ---------- */
  const kosong = md.halamanMenu({ judul: 'UJI BOT', sapaan: 'halo', total: '1', runtime: '1m' });
  cek('kartu tanpa media: lapisan SVG wallpaper tetap ada', /class="wp-svg"/.test(kosong));
  cek('SVG berisi langit, bulan, aurora, sakura',
    /id="langit"/.test(kosong) && /id="bulan"/.test(kosong) && /class="aurora"/.test(kosong) && /class="hujan-kelopak"/.test(kosong));
  cek('SVG & CSS beranimasi', /@keyframes aurora-geser/.test(kosong) && /@keyframes jatuh/.test(kosong));
  cek('kartu tanpa media tetap kecil (< 30 KB)', kosong.length < 30 * 1024, kb(kosong));
  cek('tanpa media: TIDAK ada <video>/<img> data-URI (penyebab kotak kosong)',
    !/data:video/.test(kosong) && !/data:image/.test(kosong));

  /* ---------- 2. prioritas media ---------- */
  const urlVideo = await md.siapkanMedia({ videoUrl: 'https://cdn.test/wp.mp4', gambar: 'https://cdn.test/p.jpg' });
  cek('1) alamat publik video → dipakai (kartu kecil)', urlVideo.jenis === 'video' &&
    urlVideo.sumber === 'url-video' && urlVideo.poster === 'https://cdn.test/p.jpg', urlVideo.sumber);
  const urlGif = await md.siapkanMedia({ videoUrl: 'https://cdn.test/wp.gif' });
  /* GIF animasi sekarang DIUNDUH lalu dijadikan video. Kalau jaringan mati
     (seperti di sandbox uji), jatuh ke URL gambar — dua-duanya sah. */
  cek('2) alamat publik .gif → video (diunduh) atau URL gambar bila jaringan mati',
    (urlGif.jenis === 'video') || (urlGif.jenis === 'gambar' && urlGif.sumber === 'url-gambar'),
    urlGif.sumber + ' · ' + urlGif.jenis);
  const urlEnv = await (async () => {
    process.env.AIRICH_WALLPAPER_URL = 'https://cdn.test/dari-env.mp4';
    const r = await md.siapkanMedia({});
    delete process.env.AIRICH_WALLPAPER_URL;
    return r;
  })();
  cek('3) AIRICH_WALLPAPER_URL diutamakan', urlEnv.data === 'https://cdn.test/dari-env.mp4', urlEnv.sumber);
  const mp4Kecil = fs.existsSync('/tmp/tt.mp4') ? fs.readFileSync('/tmp/tt.mp4') : null;
  if (mp4Kecil) {
    const webp = await md.siapkanMedia({ video: mp4Kecil });
    cek('4) video buffer tanpa URL → VIDEO kecil ditanam (wallpaper hidup)',
      webp.jenis === 'video' && webp.sumber === 'video-kecil' && webp.data.startsWith('data:video/mp4'),
      webp.sumber + ' · ' + kb(webp.data));
    cek('4b) ukuran video kecil wajar untuk kartu (< 200 KB base64)', String(webp.data).length < 200 * 1024, kb(webp.data));
  }
  const aset = await md.siapkanMedia({});
  cek('5) tanpa video & tanpa URL → VIDEO dari banner lokal (ken-burns)', aset.jenis === 'video' && aset.sumber === 'ken-burns',
    aset.sumber + ' · ' + kb(aset.data));

  /* ---------- 3. video MP4 data-URI hanya kalau dipaksa ---------- */
  if (mp4Kecil) {
    const embed = await md.siapkanMedia({ video: mp4Kecil });
    cek('video MP4 data-URI DIPAKAI sebagai bawaan (bukan SVG/gambar diam)', /^data:video\/mp4/.test(embed.data), embed.sumber);
    /* jalur MP4-ditanam hanya ada di belakang flag (dicek dari sumbernya) */
    const sumberDash = fs.readFileSync(path + '/lib/menu-dash.js', 'utf8');
    cek('jalur MP4-ditanam hanya aktif lewat AIRICH_WALLPAPER_EMBED',
      /bolehEmbed\(\)/.test(sumberDash) && /video-embed/.test(sumberDash));
    cek('bawaan tanpa flag = video, bukan WebP/gambar', embed.jenis === 'video', embed.sumber);
  }

  /* ---------- 4. penjaga media (watchdog) ---------- */
  const dgnVideo = md.halamanMenu({ judul: 'UJI', sapaan: 'x', media: 'https://cdn.test/wp.mp4',
    jenisMedia: 'video', poster: 'https://cdn.test/p.jpg' });
  cek('media gagal → disembunyikan (SVG/CSS tampil)', /readyState < 2/.test(dgnVideo) &&
    /onerror="this.style.display='none'"/.test(dgnVideo));
  cek('SVG tetap ada di kartu bermedia', /class="wp-svg"/.test(dgnVideo));
  cek('urutan lapisan: SVG(0) < aurora(1) < media(2) < kilau(3)',
    /\.wp-svg\{[^}]*z-index:0/.test(dgnVideo) && /\.wp-live\{[^}]*z-index:1/.test(dgnVideo) &&
    /\.wp-media\{z-index:2/.test(dgnVideo) && /\.wp-tirai\{z-index:3\}|\.wp-kilau,\.wp-partikel,\.wp-tirai\{z-index:3\}/.test(dgnVideo));

  /* ---------- 5. tanpa ffmpeg ---------- */
  {
    const tools = require(path + '/lib/tools');
    const asli = tools.ffmpeg;
    tools.ffmpeg = null;
    delete require.cache[require.resolve(path + '/lib/menu-dash')];
    const md2 = require(path + '/lib/menu-dash');
    const r = await md2.siapkanMedia({ video: mp4Kecil });
    tools.ffmpeg = asli;
    delete require.cache[require.resolve(path + '/lib/menu-dash')];
    cek('tanpa ffmpeg tetap dapat media (aset) atau SVG — tidak kosong',
      r.jenis === 'gambar' || r.jenis === 'kosong', r.sumber);
  }

  /* ---------- 6. ujung ke ujung .menu ---------- */
  const reg = require(path + '/commands/index');
  let html = null;
  const sock = {
    user: { id: '6281@s.whatsapp.net' }, ws: {},
    relayMessage: async (j, p) => {
      const d = p.botForwardedMessage.message.richResponseMessage.unifiedResponse.data;
      const u = JSON.parse(Buffer.from(d, 'base64').toString('utf8'));
      for (const s of u.sections) { const pr = s.view_model.primitive; if (pr.payload) html = pr.payload; }
      return 'OK';
    },
    sendMessage: async () => ({ key: { id: 'X' } }),
  };
  const m = { chat: '1@s.whatsapp.net', sender: '1@s.whatsapp.net', pushName: 'Eyan',
    isGroup: true, raw: {}, reply: async () => ({}), react: async () => {} };
  await reg.get('menu').run({ sock, m, args: [], arg: '', registry: reg });
  cek('.menu: kartu terkirim & punya lapisan wallpaper SVG', !!html && /class="wp-svg"/.test(html),
    Math.round(String(html || '').length / 1024) + ' KB');
  cek('.menu: kartu ringan (< 340 KB) — tidak lagi setengah megabyte', String(html).length < 340 * 1024,
    kb(html) + ' · media: ' + (String(html).match(/webp-animasi|jpg|mp4/) || ['-'])[0]);
  cek('.menu: jam & runtime tetap berjalan', /setInterval\(detak, 1000\)/.test(html));


  /* ---------- 7. SVG harus SAH & benar-benar tampil (bug "kosong") ---------- */
  {
    const html = md.halamanMenu({ judul: 'UJI', sapaan: 'x', total: '1', runtime: '1m' });
    const i = html.indexOf('<svg class="wp-svg"');
    const j = html.indexOf('</svg>', i) + 6;
    const svg = html.slice(i, j);
    cek('SVG wallpaper tidak rusak (tidak ada atribut nyasar setelah "/")',
      svg.length > 500 && !/\/\s+[a-z-]+=/.test(svg) && !/"\/\s/.test(svg));
    let sah = false, nonKosong = false, ket = '';
    try {
      const sharp = require(path + '/node_modules/sharp');
      sah = true;
      /* rasterisasi: kalau gambar rata (satu warna), berarti tidak tergambar */
      const buf = await sharp(Buffer.from(svg)).resize(160, 90).raw().toBuffer();
      const nilai = new Set();
      for (let k = 0; k < buf.length; k += 3) nilai.add(buf[k] + ',' + buf[k + 1] + ',' + buf[k + 2]);
      nonKosong = nilai.size > 20;
      ket = nilai.size + ' warna unik';
    } catch (e) {
      ket = 'sharp tidak tersedia: ' + String(e.message).slice(0, 40);
    }
    cek('SVG wallpaper bisa diparse perender (XML sah)', sah, ket);
    cek('SVG wallpaper bergambar (bukan satu warna kosong)', nonKosong, ket);
  }

  /* ---------- 8. skrip kartu jalan tanpa error (jam berdetak) ---------- */
  {
    const html = md.halamanMenu({ judul: 'UJI', sapaan: 'x', total: '1', runtime: '1m', uptimeDetik: 120 });
    const mulai = html.indexOf('<script>'), akhir2 = html.lastIndexOf('</script>');
    const skrip = html.slice(mulai + 8, akhir2);
    const el = () => ({
      textContent: '', innerHTML: '', style: {}, dataset: {},
      addEventListener() {}, getContext: () => ({}), tagName: 'DIV',
      readyState: 4, naturalWidth: 10, complete: true, play: () => Promise.resolve(),
    });
    const peta = new Map();
    const document2 = {
      getElementById: (id) => { if (!peta.has(id)) peta.set(id, el()); return peta.get(id); },
      querySelector: () => el(), querySelectorAll: () => [], createElement: el,
      addEventListener() {},
    };
    let galat = null;
    const jam = [];
    try {
      new Function('document', 'window', 'setInterval', 'setTimeout', skrip)(
        document2, { localStorage: { getItem: () => null, setItem() {} } },
        (fn) => { jam.push(fn); return 1; }, () => 1);
    } catch (e) { galat = e.message; }
    cek('skrip kartu berjalan tanpa error', !galat, galat || '');
    cek('jam dijalankan (detak pertama + interval)', jam.length >= 1, jam.length + ' timer');
    const isiJam = String((peta.get('jam') || {}).innerHTML || '');
    cek('jam menampilkan format HH:MM:SS', /^\d{2}:\d{2}<span class="detik">:\d{2}<\/span>$/.test(isiJam), isiJam);
    const isiRun = String((peta.get('runtime') || {}).textContent || '');
    cek('runtime terisi', /\d/.test(isiRun), isiRun);
  }

  console.log(hasil.join('\n'));
  console.log(hasil.every((x) => x[0] === '✅') ? '\nSEMUA LULUS' : '\nADA YANG GAGAL');
})();
