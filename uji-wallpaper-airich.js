/* Uji: wallpaper kartu menu — video (bawaan) / bingkai / aset / lapisan CSS.
   Jalankan: node uji-wallpaper-airich.js   (butuh ffmpeg-static di node_modules) */
const path = __dirname;
process.env.AIRICH_NATIVE = 'off';
const md = require(path + '/lib/menu-dash');
const fs = require('fs');
const hasil = [];
const cek = (n, ok, x) => { hasil.push((ok ? '✅ ' : '❌ ') + n + (x ? ' → ' + x : '')); if (!ok) process.exitCode = 1; };
const kb = (s) => Math.round(String(s || '').length / 1024) + ' KB';

(async () => {
  const kecil = fs.existsSync('/tmp/kecil.mp4') ? fs.readFileSync('/tmp/kecil.mp4') : fs.readFileSync('/home/user/contoh-wallpaper.jpg');
  const besar = fs.existsSync('/tmp/tt.mp4') ? fs.readFileSync('/tmp/tt.mp4') : kecil;

  /* ---------- 1. pemilihan media ---------- */
  const bawaan = await md.siapkanMedia({ video: besar });
  cek('bawaan: video dikompres & ditanam (BUKAN foto)', bawaan.jenis === 'video' &&
    bawaan.data.startsWith('data:video/mp4'), bawaan.sumber + ' · ' + kb(bawaan.data));
  cek('video: poster (bingkai) ikut dipasang', String(bawaan.poster || '').startsWith('data:image/jpeg'), kb(bawaan.poster));
  cek('video: ukuran tetap ringan (< 900 KB base64)', bawaan.data.length <= md.BATAS_VIDEO_B64, kb(bawaan.data));
  cek('video: bisa dimatikan (AIRICH_WALLPAPER_VIDEO=off) → bingkai', await (async () => {
    process.env.AIRICH_WALLPAPER_VIDEO = 'off';
    const r = await md.siapkanMedia({ video: besar });
    delete process.env.AIRICH_WALLPAPER_VIDEO;
    return r.jenis === 'gambar' && r.sumber === 'bingkai-video';
  })());
  const aset = await md.siapkanMedia({});
  cek('tanpa video → gambar aset bot', aset.jenis === 'gambar' && aset.sumber === 'aset', kb(aset.data));

  /* ---------- 2. HTML ---------- */
  const htmlVideo = md.halamanMenu({ judul: 'UJI BOT', sapaan: 'halo', media: bawaan.data,
    jenisMedia: 'video', poster: bawaan.poster });
  cek('kartu: <video autoplay muted loop playsinline>', /<video class="wp-media"[^>]*autoplay muted loop playsinline/.test(htmlVideo));
  cek('kartu: poster dipasang di <video>', /poster="data:image\/jpeg/.test(htmlVideo));
  cek('kartu: lapisan animasi CSS tetap ada di bawah media', /wp-live/.test(htmlVideo));
  cek('kartu: media gagal dimuat → disembunyikan (CSS tampil)', /onerror="this.style.display='none'"/.test(htmlVideo));
  const htmlKosong = md.halamanMenu({ judul: 'UJI BOT', sapaan: 'halo', total: '1', runtime: '1m' });
  cek('tanpa media sama sekali → wallpaper CSS tetap ada', /wp-live/.test(htmlKosong) && /@keyframes aurora/.test(htmlKosong));

  /* ---------- 3. tanpa ffmpeg ---------- */
  {
    const tools = require(path + '/lib/tools');
    const asli = tools.ffmpeg;
    tools.ffmpeg = null;
    delete require.cache[require.resolve(path + '/lib/menu-dash')];
    const md2 = require(path + '/lib/menu-dash');
    const r = await md2.siapkanMedia({ video: besar });
    const r2 = await md2.siapkanMedia({});
    tools.ffmpeg = asli;
    cek('tanpa ffmpeg + ada video → jatuh ke gambar aset (tidak kosong)',
      r.jenis === 'gambar' && r.data.startsWith('data:image/'), r.sumber + ' · ' + kb(r.data));
    cek('tanpa ffmpeg + tanpa video → gambar aset', r2.jenis === 'gambar', kb(r2.data));
    delete require.cache[require.resolve(path + '/lib/menu-dash')];
  }

  /* ---------- 4. ujung ke ujung: .menu ---------- */
  const reg = require(path + '/commands/index');
  async function menuHtml(mati) {
    if (mati) process.env.AIRICH_WALLPAPER = 'off'; else delete process.env.AIRICH_WALLPAPER;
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
    const m = { chat: '1@s.whatsapp.net' + (mati ? 'b' : 'a'), sender: '1@s.whatsapp.net',
      pushName: 'Eyan', isGroup: true, raw: {}, reply: async () => ({}), react: async () => {} };
    await reg.get('menu').run({ sock, m, args: [], arg: '', registry: reg });
    return html || '';
  }
  const htmlOn = await menuHtml(false);
  cek('.menu: kartu memuat VIDEO wallpaper', /<video class="wp-media"/.test(htmlOn),
    (htmlOn.match(/data:video\/mp4/) ? 'data-URI video ' + kb(htmlOn) : 'tidak ada video'));
  cek('.menu: ukuran kartu masih wajar (< 1,2 MB)', htmlOn.length < 1200 * 1024, kb(htmlOn));
  const htmlOff = await menuHtml(true);
  cek('.menu (AIRICH_WALLPAPER=off): tetap ada wallpaper gambar aset', /<img class="wp-media"/.test(htmlOff), kb(htmlOff));

  console.log(hasil.join('\n'));
  console.log(hasil.every((x) => x[0] === '✅') ? '\nSEMUA LULUS' : '\nADA YANG GAGAL');
})();
