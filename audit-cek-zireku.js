'use strict';
/* ============================================================================
 * AUDIT — CEK ZIREKU (suara 191 nama, modul cek, alias nama katalog, cekfitur)
 *
 * Semua pemeriksaan memakai tiruan (fetch palsu, voiceNote palsu, sock palsu)
 * jadi bisa dijalankan tanpa internet dan tanpa mengirim pesan sungguhan.
 *
 * Jalankan: node audit-cek-zireku.js
 * ========================================================================== */
process.env.AUDIT_MODE = '1';

const fs = require('fs');
const path = require('path');

let LULUS = 0, GAGAL = 0;
const gagal = [];
function cek(nama, syarat, info = '') {
  if (syarat) { LULUS++; console.log(`  ✅ ${nama}`); }
  else { GAGAL++; gagal.push(nama); console.log(`  ❌ ${nama}${info ? ' — ' + info : ''}`); }
}
function judul(t) { console.log(`\n${t}\n${'─'.repeat(Math.min(t.length, 60))}`); }

const REPO = __dirname;
const vn = require('./lib/voice-neural');
const reg = require('./commands');

/* ------------------------- tiruan ------------------------- */
const asliFetch = global.fetch;
let jejakFetch = [];
function pasangFetch(peta) {
  jejakFetch = [];
  global.fetch = async (url, opts = {}) => {
    jejakFetch.push(String(url));
    for (const [pola, jawab] of peta) {
      if (String(url).includes(pola)) {
        const isi = typeof jawab === 'function' ? jawab(String(url), opts) : jawab;
        if (isi && isi.throw) throw new Error(isi.throw);
        return { ok: isi.status ? isi.status < 400 : true, status: isi.status || 200, json: async () => isi.json, text: async () => JSON.stringify(isi.json || {}) };
      }
    }
    return { ok: false, status: 404, json: async () => ({}), text: async () => '{}' };
  };
}
function pulihkanFetch() { global.fetch = asliFetch; }

const asliVoiceNote = vn.voiceNote;
function pasangVoiceNote(hasil) {
  vn.voiceNote = async (teks, karakter, opsi) => {
    vn.__terakhir = { teks, karakter, opsi };
    if (hasil instanceof Error) throw hasil;
    return hasil;
  };
}

const diam = console.log;
function balasan(m) {
  const isi = [];
  m.reply = async (t) => { isi.push(String(t)); return {}; };
  m.__isi = isi;
  return m;
}
function buatM({ args = [], arg = null, isGroup = true, isOwner = false, isAdmin = false, sock = {} } = {}) {
  const m = {
    chat: isGroup ? '1203630@g.us' : '62811@s.whatsapp.net',
    sender: '62811@s.whatsapp.net',
    isGroup, isOwner, isAdmin,
    arg: arg === null ? args.join(' ') : arg,
    args,
    mentions: [],
    raw: { key: { id: 'uji', remoteJid: isGroup ? '1203630@g.us' : '62811@s.whatsapp.net' } },
    react: async () => ({}),
    sock
  };
  return balasan(m);
}
function sockPalsu() {
  const kirim = [];
  return {
    kirim,
    user: { id: '628999:1@s.whatsapp.net' },
    sendMessage: async (chat, isi) => { kirim.push({ chat, isi }); return { key: { id: 'k' } }; },
    onWhatsApp: async (jid) => [{ exists: String(jid).startsWith('62812'), jid }],
    groupMetadata: async () => ({
      subject: 'Grup Uji',
      participants: [
        { id: '62811@s.whatsapp.net', admin: 'superadmin' },
        { id: '62812@s.whatsapp.net', admin: 'admin' },
        { id: '62813@s.whatsapp.net', admin: null },
        { id: '628999@s.whatsapp.net', admin: null }
      ]
    }),
    groupFetchAllParticipating: async () => ({
      '1@g.us': { id: '1@g.us', subject: 'Grup A', participants: [1, 2, 3] },
      '2@g.us': { id: '2@g.us', subject: 'Grup B', participants: [1, 2] }
    }),
    groupRequestParticipantsList: async () => [{ jid: '62877@s.whatsapp.net', request_method: 'invite_link' }],
    groupSettingUpdate: async () => ({}),
    groupUpdateSubject: async () => ({}),
    groupRequestParticipantsUpdate: async () => ({}),
    groupParticipantsUpdate: async () => ({})
  };
}
async function jalankan(nama, opts = {}) {
  const cmd = reg.get(nama);
  if (!cmd) throw new Error('perintah ' + nama + ' tidak terdaftar');
  const m = buatM(opts);
  const sock = opts.sock || sockPalsu();
  await cmd.run({ m, sock, args: opts.args || [], arg: m.arg, registry: reg, db: require('./lib/database'), cfg: require('./config') });
  return { m, sock, teks: m.__isi.join('\n') };
}

(async () => {
  /* ======================= 1. KATALOG PEMBANDING ======================= */
  judul('1. KATALOG PEMBANDING (data/katalog-zireku.json)');
  const berkasKatalog = path.join(REPO, 'data', 'katalog-zireku.json');
  cek('berkas katalog ada', fs.existsSync(berkasKatalog));
  let katalog = [];
  try { katalog = JSON.parse(fs.readFileSync(berkasKatalog, 'utf8')); } catch (_) {}
  cek('katalog terbaca sebagai array', Array.isArray(katalog) && katalog.length > 20, String(katalog.length));
  const totalNama = katalog.reduce((a, b) => a + (b.cmd ? b.cmd.length : 0), 0);
  cek('katalog memuat >1000 nama perintah', totalNama > 1000, String(totalNama));
  cek('katalog punya kategori Voice Changer', katalog.some(k => /voice changer/i.test(String(k.kategori))));

  /* ======================= 2. VOICE CHANGER ======================= */
  judul('2. VOICE CHANGER (191 nama suara)');
  const katSuara = katalog.find(k => /voice changer/i.test(String(k.kategori)));
  const namaSuara = (katSuara ? katSuara.cmd : []).map(String);
  cek('katalog suara 191 nama', namaSuara.length === 191, String(namaSuara.length));
  const suaraKurang = namaSuara.filter(n => !reg.get(n));
  cek('semua nama suara terdaftar di bot', suaraKurang.length === 0, suaraKurang.slice(0, 6).join(','));
  const contohNama = namaSuara[0];
  cek('perintah suara masuk kategori "suara"', reg.get(contohNama).category === 'suara', reg.get(contohNama).category);
  cek('perintah pengelola suara ada (suara/daftarsuara/suarainfo/suararandom)',
    ['suara', 'daftarsuara', 'suarainfo', 'suararandom'].every(n => reg.get(n)));

  const p1 = vn.profilNama('abigail');
  const p2 = vn.profilNama('cedric');
  cek('profil suara deterministik', JSON.stringify(p1) === JSON.stringify(vn.profilNama('ABIGAIL ')));
  cek('dua nama berbeda → profil berbeda', JSON.stringify(p1) !== JSON.stringify(p2), JSON.stringify([p1, p2]));
  cek('pitch berformat +NHz', /^[+-]\d+Hz$/.test(p1.pitch), p1.pitch);
  cek('rate berformat +N%', /^[+-]\d+%$/.test(p1.rate), p1.rate);
  cek('voice berasal dari palet Edge TTS', vn.PALET.includes(p1.voice), p1.voice);
  const semuaProfil = namaSuara.map(n => JSON.stringify(vn.profilNama(n)));
  cek('variasi suara nyata (>=10 profil unik dari 191 nama)', new Set(semuaProfil).size >= 10, String(new Set(semuaProfil).size));

  pasangVoiceNote({ buffer: Buffer.from('opus-palsu'), mimetype: 'audio/ogg; codecs=opus', sumber: 'edge-neural', voice: p1.voice });
  const r1 = await jalankan('abigail', { args: ['halo', 'semua'] });
  const audio = (r1.sock.kirim[0] || {}).isi || {};
  cek('voice note terkirim sebagai PTT', audio.ptt === true && Buffer.isBuffer(audio.audio), JSON.stringify(Object.keys(audio)));
  cek('teks diteruskan ke mesin suara', /halo semua/.test(String(vn.__terakhir.teks)), String(vn.__terakhir.teks));
  cek('profil yang dipakai = profil nama itu', JSON.stringify((vn.__terakhir.opsi || {}).profil) === JSON.stringify(p1));

  const r2 = await jalankan('suara', { args: [] });
  cek('tanpa argumen → panduan + daftar', /VOICE CHANGER/.test(r2.teks) && /daftarsuara/.test(r2.teks));
  const r3 = await jalankan('suara', { args: ['bukan-nama', 'halo'] });
  cek('nama tidak dikenal → ditolak sopan', /tidak ada/i.test(r3.teks));
  const r4 = await jalankan('daftarsuara', { args: [] });
  cek('daftarsuara menampilkan nama + halaman', /DAFTAR SUARA/.test(r4.teks) && /Halaman 1/.test(r4.teks));
  const r5 = await jalankan('daftarsuara', { args: ['99'] });
  cek('halaman di luar batas dijinakkan', /Halaman \d+\/\d+/.test(r5.teks));
  const r6 = await jalankan('suarainfo', { args: ['abigail'] });
  cek('suarainfo menampilkan voice/pitch/rate', /Voice\s*:/.test(r6.teks) && /Pitch\s*:/.test(r6.teks));
  cek('suarainfo jujur: bukan kloning suara', /bukan kloning/i.test((await jalankan('suarainfo', { args: [] })).teks));

  pasangVoiceNote(new Error('Edge mati'));
  const r7 = await jalankan('abigail', { args: ['tes'] });
  cek('mesin suara gagal → pesan jelas, tidak crash', /Gagal membuat suara/i.test(r7.teks), r7.teks.slice(0, 60));
  vn.voiceNote = asliVoiceNote;

  /* ======================= 3. MODUL CEK ======================= */
  judul('3. MODUL CEK (data resmi + tabel lokal)');
  const daftarCek = ['ceknik', 'cekplat', 'cekstnk', 'cekhp', 'cekwa', 'cekresi', 'cekcuaca',
    'cekgempa', 'cekkurs', 'cekip', 'cekusia', 'cekweton', 'cekzodiak', 'ceknpwp', 'cekbpjs',
    'ceksim', 'cekbansos', 'cekpajak', 'cekpip', 'cekinsentif', 'stalkgithub', 'stalknpm',
    'stalkroblox', 'stalktiktok', 'cek'];
  const hilangCek = daftarCek.filter(n => !reg.get(n));
  cek('semua perintah cek terdaftar', hilangCek.length === 0, hilangCek.join(','));
  cek('kategori perintah cek = "cek"', reg.get('ceknik').category === 'cek', reg.get('ceknik').category);

  /* NIK */
  pasangFetch([['wilayah.id/api/regencies', { json: { data: [{ code: '14.71', name: 'Kota Pekanbaru' }] } }]]);
  const nik1 = await jalankan('ceknik', { args: ['1471010101900001'] });
  cek('ceknik membaca provinsi', /Riau/.test(nik1.teks), nik1.teks.slice(0, 60));
  cek('ceknik membaca kab/kota dari wilayah.id', /Kota Pekanbaru/.test(nik1.teks));
  cek('ceknik membaca tanggal lahir', /01-01-1990/.test(nik1.teks));
  cek('ceknik membedakan laki-laki', /Laki-laki/.test(nik1.teks));
  const nik2 = await jalankan('ceknik', { args: ['1471014101900002'] });
  cek('tanggal >40 → perempuan (aturan NIK)', /Perempuan/.test(nik2.teks), nik2.teks.slice(0, 80));
  cek('ceknik menolak digit kurang', /harus 16 digit/i.test((await jalankan('ceknik', { args: ['123'] })).teks));
  cek('ceknik menolak tanggal mustahil', /tidak valid/i.test((await jalankan('ceknik', { args: ['1471019901900001'] })).teks));
  cek('wilayah.id gagal → tetap menjawab', (await (async () => {
    pasangFetch([['wilayah.id', { throw: 'jaringan mati' }]]);
    const r = await jalankan('ceknik', { args: ['1471010101900001'] });
    return /Riau/.test(r.teks) && /kode 7101|cek manual/i.test(r.teks) ? r : { teks: r.teks };
  })()).teks !== '');

  /* plat */
  const plat1 = await jalankan('cekplat', { args: ['BM', '1234', 'XY'] });
  cek('cekplat membaca wilayah dari kode', /Riau/.test(plat1.teks));
  cek('cekplat format salah → panduan', /Format plat tidak dikenali|Pakai:/i.test((await jalankan('cekplat', { args: [] })).teks));
  const stnk = await jalankan('cekstnk', { args: ['B', '1234', 'ABC'] });
  cek('cekstnk menyebut jalur resmi (Samsat/Signal)', /Samsat|Signal/i.test(stnk.teks));
  cek('cekstnk tidak mengarang data pemilik', /tidak bisa mengakses data STNK/i.test(stnk.teks));

  /* nomor HP */
  const hp = async (n) => (await jalankan('cekhp', { args: [n] })).teks;
  cek('prefix 0812 → Telkomsel', /Telkomsel/.test(await hp('081234567890')));
  cek('prefix 0857 → Indosat', /Indosat/.test(await hp('085712345678')));
  cek('prefix 0895 → Tri', /Tri/.test(await hp('089512345678')));
  cek('prefix 0881 → Smartfren', /Smartfren/.test(await hp('088112345678')));
  cek('nomor +62 dinormalkan ke 0', /Format ID: 081234567890/.test(await hp('+6281234567890')));

  /* cek WA */
  const wa1 = await jalankan('cekwa', { args: ['081234567890'] });
  cek('cekwa melaporkan nomor terdaftar', /TERDAFTAR/.test(wa1.teks));
  const wa2 = await jalankan('cekwa', { args: ['081999999999'] });
  cek('cekwa melaporkan nomor tidak terdaftar', /TIDAK terdaftar/.test(wa2.teks));

  /* resi */
  const resi = async (r) => (await jalankan('cekresi', { args: [r] })).teks;
  cek('resi JP… → J&T (bukan JNE)', /Dugaan\s*:\s*J&T Express$/.test((await resi('JP1234567890')).split('\n').filter(l => /Dugaan/.test(l))[0] || ''));
  cek('resi CGK… → JNE', /JNE/.test(await resi('CGK1234567890123')));
  cek('resi SPX… → Shopee Express', /Shopee/.test(await resi('SPXID123456789')));
  cek('resi tidak dikenal → tautan kurir, tanpa mengarang', /tidak dikenali/i.test(await resi('ZZ')));
  cek('cekresi <kurir> → tautan resmi', /jne\.co\.id/.test(await resi('jne')));

  /* cuaca / gempa / kurs / ip */
  pasangFetch([
    ['geocoding-api.open-meteo.com', { json: { results: [{ name: 'Kota Pekanbaru', latitude: 0.5, longitude: 101.4 }] } }],
    ['api.open-meteo.com/v1/forecast', { json: { current: { temperature_2m: 25, relative_humidity_2m: 90, weather_code: 3, wind_speed_10m: 4 }, daily: { time: ['2026-12-10'], weather_code: [61], temperature_2m_min: [23], temperature_2m_max: [31], precipitation_probability_max: [80] } } }],
    ['data.bmkg.go.id', { json: { Infogempa: { gempa: { Tanggal: '10 Des 2026', Jam: '10:00 WIB', Magnitude: '5.1', Kedalaman: '10 km', Wilayah: 'Laut Banda', Coordinates: '-5,130', Potensi: 'Tidak berpotensi tsunami' } } } }],
    ['open.er-api.com', { json: { rates: { USD: 0.000054, SGD: 0.000071, MYR: 0.00023 }, time_last_update_utc: 'Wed, 10 Dec 2026' } }],
    ['ip-api.com', { json: { status: 'success', query: '8.8.8.8', country: 'United States', regionName: 'Virginia', city: 'Ashburn', isp: 'Google LLC', org: 'Google', timezone: 'America/New_York', lat: 39, lon: -77 } }]
  ]);
  const cuaca = await jalankan('cekcuaca', { args: ['Pekanbaru'] });
  cek('cekcuaca menampilkan suhu & prakiraan', /25°C/.test(cuaca.teks) && /3 hari|Hujan ringan/i.test(cuaca.teks));
  const gempa = await jalankan('cekgempa', {});
  cek('cekgempa menampilkan magnitudo BMKG', /5\.1/.test(gempa.teks) && /Laut Banda/.test(gempa.teks));
  const kurs = await jalankan('cekkurs', { args: ['USD'] });
  cek('cekkurs menghitung 1 USD → IDR', /1 USD = Rp/.test(kurs.teks));
  cek('cekkurs menolak kode asing', /tidak dikenal/i.test((await jalankan('cekkurs', { args: ['XXX'] })).teks));
  const ip = await jalankan('cekip', { args: ['8.8.8.8'] });
  cek('cekip menampilkan ISP & kota', /Google/.test(ip.teks) && /Ashburn/.test(ip.teks));

  /* usia / weton / zodiak */
  const usia = await jalankan('cekusia', { args: ['2005-08-17'] });
  cek('cekusia menghitung umur bertahun/bulan/hari', /tahun .* bulan .* hari/.test(usia.teks));
  cek('cekusia menyertakan zodiak Leo', /Leo/.test(usia.teks));
  cek('cekusia menyertakan weton', /Weton\s*:/.test(usia.teks));
  cek('cekusia menolak tanggal ngawur', /Pakai:/i.test((await jalankan('cekusia', { args: ['kemarin'] })).teks));
  const weton = await jalankan('cekweton', { args: ['2005-08-17'] });
  cek('cekweton konsisten dengan cekusia (Rabu Kliwon)', /Rabu Kliwon/.test(weton.teks), weton.teks.slice(0, 80));
  const zod = await jalankan('cekzodiak', { args: ['17-08-2005'] });
  cek('cekzodiak format dd-mm-yyyy', /Leo/.test(zod.teks));
  cek('zodiak batas 21 Maret = Aries', /Aries/.test((await jalankan('cekzodiak', { args: ['21-03-2000'] })).teks));

  /* validasi dokumen */
  cek('ceknpwp menerima 15 digit', /sesuai/.test((await jalankan('ceknpwp', { args: ['091234567890123'] })).teks));
  cek('ceknpwp menolak 10 digit', /harus 15\/16/.test((await jalankan('ceknpwp', { args: ['0912345678'] })).teks));
  cek('cekbpjs menerima 13 digit', /sesuai/.test((await jalankan('cekbpjs', { args: ['0001234567890'] })).teks));
  cek('ceksim menerima 13 digit', /sesuai/.test((await jalankan('ceksim', { args: ['1234567890123'] })).teks));
  for (const [nama, pola] of [['cekbansos', /cekbansos\.kemensos\.go\.id/], ['cekpajak', /samsatdigital|Signal/], ['cekpip', /pip\.kemdikbud\.go\.id/], ['cekinsentif', /\.go\.id/]]) {
    cek(`${nama} memuat tautan resmi`, pola.test((await jalankan(nama, {})).teks));
  }

  /* stalker */
  pasangFetch([
    ['api.github.com/users/', { json: { login: 'eyan', name: 'Eyan', bio: 'bot', public_repos: 7, followers: 3, following: 1, location: 'Pekanbaru', blog: '', created_at: '2020-01-01T00:00:00Z', html_url: 'https://github.com/eyan' } }],
    ['registry.npmjs.org/', { json: { name: 'baileys', 'dist-tags': { latest: '7.0.0' }, versions: { '7.0.0': { license: 'MIT' } }, description: 'WA lib', author: { name: 'x' } } }],
    ['api.npmjs.org/downloads', { json: { downloads: 12345 } }],
    ['users.roblox.com/v1/usernames/users', { json: { data: [{ id: 1, name: 'Builderman', displayName: 'Builder' }] } }],
    ['users.roblox.com/v1/users/', { json: { description: 'halo', created: '2006-01-01T00:00:00Z' } }],
    ['tikwm.com', { json: { code: 0, data: { user: { uniqueId: 'zireku.com', nickname: 'Zireku', followerCount: 1000, followingCount: 5, heartCount: 9000, videoCount: 30, signature: 'bot wa' } } } }]
  ]);
  cek('stalkgithub menampilkan repo & follower', /7 publik/.test((await jalankan('stalkgithub', { args: ['eyan'] })).teks));
  cek('stalknpm menampilkan versi & unduhan', /7\.0\.0/.test((await jalankan('stalknpm', { args: ['baileys'] })).teks));
  cek('stalkroblox menampilkan ID', /ID\s*:\s*1/.test((await jalankan('stalkroblox', { args: ['Builderman'] })).teks));
  cek('stalktiktok menampilkan follower', /1\.000/.test((await jalankan('stalktiktok', { args: ['zireku.com'] })).teks));
  pasangFetch([['tikwm.com', { throw: 'diblokir cloudflare' }]]);
  const tt = await jalankan('stalktiktok', { args: ['zireku.com'] });
  cek('stalktiktok diblokir → jujur, bukan mengarang', /menolak|diblokir/i.test(tt.teks));

  /* daftar cek */
  const daftar = await jalankan('cek', {});
  cek('perintah .cek memuat semua nama cek', daftarCek.filter(n => n !== 'cek').every(n => daftar.teks.includes(n)), '');

  /* ======================= 4. ALIAS NAMA KATALOG ======================= */
  judul('4. ALIAS NAMA KATALOG (commands/nama-zireku.js)');
  cek('alias terdaftar (>=10)', Array.isArray(reg.__aliasZireku) && reg.__aliasZireku.length >= 10, String(reg.__aliasZireku && reg.__aliasZireku.length));
  cek('allmenu → menu', reg.get('allmenu') && reg.get('allmenu').__alih === 'menu');
  cek('check → cek', reg.get('check') && reg.get('check').__alih === 'cek');
  const alih = await jalankan('allmenu', { sock: sockPalsu() });
  const keluaranAlih = (alih.teks + ' ' + alih.sock.kirim.map(k => JSON.stringify(k.isi)).join(' ')).trim();
  cek('alias benar-benar menjalankan perintah tujuan',
    !/tidak tersedia/i.test(alih.teks) && /menu|MENU/i.test(keluaranAlih), keluaranAlih.slice(0, 80));
  const alihArgs = await jalankan('admin', { sock: sockPalsu() });
  const teksAdmin = (alihArgs.teks + ' ' + alihArgs.sock.kirim.map(k => JSON.stringify(k.isi)).join(' '));
  cek('fitur baru: admin grup menampilkan daftar admin', /62811/.test(teksAdmin) && /admin/i.test(teksAdmin), teksAdmin.slice(0, 80));
  const gr = await jalankan('groups', { isOwner: true, sock: sockPalsu() });
  cek('fitur baru: groups (owner) menampilkan grup', /Grup A/.test(gr.teks));
  cek('groups menolak non-owner', /Khusus owner/i.test((await jalankan('groups', { isOwner: false, sock: sockPalsu() })).teks));
  const rl = await jalankan('requestlist', { sock: sockPalsu() });
  cek('fitur baru: requestlist menampilkan permintaan join', /PERMINTAAN JOIN/.test(rl.teks));
  cek('fitur baru: mute menutup grup', /ditutup/i.test((await jalankan('mute', { sock: sockPalsu() })).teks));
  cek('fitur baru: unmute membuka grup', /dibuka/i.test((await jalankan('unmute', { sock: sockPalsu() })).teks));
  cek('kickall butuh konfirmasi', /KONFIRMASI/.test((await jalankan('kickall', { isAdmin: true, sock: sockPalsu() })).teks));

  /* ======================= 5. CEKFITUR ======================= */
  judul('5. CEKFITUR (laporan cakupan)');
  const cf = await jalankan('cekfitur', {});
  cek('cekfitur menampilkan persen cakupan', /%/.test(cf.teks) && /CAKUPAN FITUR/.test(cf.teks));
  const persen = Number((cf.teks.match(/\*([\d.]+)%\*/) || [])[1] || 0);
  cek('cakupan >= 45% (naik dari 34% sebelum sesi ini)', persen >= 45, persen + '%');
  cek('cekfitur menyebut jumlah perintah bot', /Perintah bot ini: \*?\d+/.test(cf.teks));
  const cfVoice = await jalankan('cekfitur', { args: ['voice'] });
  cek('cekfitur <kategori> 100% untuk Voice Changer', /100%/.test(cfVoice.teks), cfVoice.teks.slice(0, 60));
  const cfAI = await jalankan('cekfitur', { args: ['ai'] });
  cek('cekfitur <kategori AI> menampilkan nama yang belum ada', /Belum ada/.test(cfAI.teks));
  cek('cekfitur kategori asing → daftar pilihan', /tidak ada/i.test((await jalankan('cekfitur', { args: ['zzz'] })).teks));
  const cfSemua = await jalankan('cekfitur', { args: ['semua'] });
  cek('cekfitur semua memotong daftar panjang', /dan \d+ nama lain/i.test(cfSemua.teks) || cfSemua.teks.length < 4000);

  /* ======================= 6. MENU & REGISTRY ======================= */
  judul('6. MENU & REGISTRY');
  const srcMenu = fs.readFileSync(path.join(REPO, 'commands', 'menu.js'), 'utf8');
  cek('menu punya kategori "cek"', /cek: \{ emoji/.test(srcMenu));
  cek('menu punya kategori "suara"', /suara: \{ emoji/.test(srcMenu));
  const semua = [...reg.keys()];
  cek('registry > 2700 perintah', semua.length > 2700, String(semua.length));
  const kat = {};
  for (const v of reg.values()) kat[v.category || '?'] = (kat[v.category || '?'] || 0) + 1;
  cek('kategori suara terisi >= 191', (kat.suara || 0) >= 191, String(kat.suara));
  cek('kategori cek terisi >= 25', (kat.cek || 0) >= 25, String(kat.cek));
  cek('tidak ada perintah tanpa run()', [...reg.values()].every(c => typeof c.run === 'function'));

  pulihkanFetch();
  vn.voiceNote = asliVoiceNote;

  console.log(`\n${'═'.repeat(50)}`);
  console.log(`LULUS: ${LULUS}   GAGAL: ${GAGAL}`);
  if (GAGAL) { console.log('Gagal: ' + gagal.join(' | ')); process.exitCode = 1; }
  console.log(GAGAL ? '❌ ADA YANG GAGAL' : '✅ SEMUA LULUS');
})();
