process.env.AIRICH_NATIVE = 'off';
const path = '/home/user/eyanvers-bot';
const md = require(path + '/lib/menu-dash');
const fs = require('fs');
const hasil = [];
const cek = (n, ok, x) => { hasil.push((ok ? '✅ ' : '❌ ') + n + (x ? ' → ' + x : '')); if (!ok) process.exitCode = 1; };

(async () => {
  /* ---------- 1. media dipilih dengan benar ---------- */
  /* bawaan: video TIDAK ditanam (satu bingkai + gerakan CSS) */
  const bawaan = await md.siapkanMedia({ video: fs.readFileSync('/tmp/tt.mp4') });
  cek('bawaan: video dijadikan bingkai (bukan data-URI video)', bawaan.jenis === 'gambar' && bawaan.sumber === 'bingkai-video',
    bawaan.sumber + ' · ' + Math.round(bawaan.data.length / 1024) + ' KB');

  /* AIRICH_WALLPAPER_VIDEO=on → video kecil ditanam sebagai <video> */
  process.env.AIRICH_WALLPAPER_VIDEO = 'on';
  const kecil = await md.siapkanMedia({ video: fs.readFileSync('/tmp/kecil.mp4') });
  cek('AIRICH_WALLPAPER_VIDEO=on + video kecil → <video> tertanam', kecil.jenis === 'video',
    kecil.jenis + ' · ' + Math.round(kecil.data.length / 1024) + ' KB');
  delete process.env.AIRICH_WALLPAPER_VIDEO;

  /* video besar (> batas) → harus jadi bingkai diam, BUKAN kosong */
  const besar = Buffer.concat([fs.readFileSync('/tmp/tt.mp4'), Buffer.alloc(700 * 1024)]);
  const besarHasil = await md.siapkanMedia({ video: besar });
  cek('video kebesaran → jadi satu bingkai gambar', besarHasil.jenis === 'gambar' &&
    besarHasil.data.startsWith('data:image/jpeg'), besarHasil.sumber + ' · ' + Math.round(besarHasil.data.length / 1024) + ' KB');

  const dariAset = await md.siapkanMedia({});
  cek('tanpa video → pakai gambar aset bot', dariAset.jenis === 'gambar' && dariAset.sumber === 'aset',
    dariAset.sumber + ' · ' + Math.round(dariAset.data.length / 1024) + ' KB');

  const dariBuffer = await md.siapkanMedia({ gambar: fs.readFileSync(path + '/assets/banners-anime/sakura.jpg') });
  cek('gambar buffer → ditanam', dariBuffer.jenis === 'gambar' && dariBuffer.data.startsWith('data:image/jpeg'));

  /* ---------- 2. kartu tidak pernah kosong ---------- */
  const tanpaMedia = md.halamanMenu({ judul: 'UJI BOT', sapaan: 'halo', total: '1', runtime: '1m' });
  cek('tanpa media sama sekali → lapisan wallpaper CSS tetap ada',
    /wp-live/.test(tanpaMedia) && /@keyframes aurora/.test(tanpaMedia));

  const dgnVideo = md.halamanMenu({ judul: 'UJI BOT', sapaan: 'halo', media: kecil.data, jenisMedia: 'video' });
  cek('kartu dengan video: ada <video> + lapisan alas',
    /<video class="wp-media"/.test(dgnVideo) && /wp-live/.test(dgnVideo));
  cek('kartu dengan video: ada jaring kalau video gagal dimuat',
    /onerror="this.style.display='none'"/.test(dgnVideo));

  /* ---------- 3. ujung ke ujung lewat .menu ---------- */
  const reg = require(path + '/commands/index');
  async function menuHtml(envWallpaper) {
    if (envWallpaper === false) process.env.AIRICH_WALLPAPER = 'off'; else delete process.env.AIRICH_WALLPAPER;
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
    const m = { chat: '1@s.whatsapp.net' + (envWallpaper === false ? 'b' : 'a'), sender: '1@s.whatsapp.net',
      pushName: 'Eyan', isGroup: true, raw: {}, reply: async () => ({}), react: async () => {} };
    await reg.get('menu').run({ sock, m, args: [], arg: '', registry: reg });
    return html || '';
  }

  const htmlOn = await menuHtml(true);
  const adaVideo = /<video class="wp-media"/.test(htmlOn);
  const adaGambar = /<img class="wp-media"/.test(htmlOn);
  cek('.menu (wallpaper aktif): wallpaper ADA di kartu', adaVideo || adaGambar,
    adaVideo ? 'video' : (adaGambar ? 'gambar' : 'TIDAK ADA'));
  cek('.menu (wallpaper aktif): lapisan animasi tetap ada', /wp-live/.test(htmlOn));
  cek('.menu (wallpaper aktif): ukuran kartu wajar', htmlOn.length < 900 * 1024, Math.round(htmlOn.length / 1024) + ' KB');

  const htmlOff = await menuHtml(false);
  cek('.menu (wallpaper dimatikan): tetap ada gambar aset', /<img class="wp-media"/.test(htmlOff),
    Math.round(htmlOff.length / 1024) + ' KB');

  console.log(hasil.join('\n'));
  console.log(hasil.every(x => x[0] === '✅') ? '\nSEMUA LULUS' : '\nADA YANG GAGAL');
})();
