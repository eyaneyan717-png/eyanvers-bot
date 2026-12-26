/* ============================================================
 * AUDIT SEMUA FITUR — setiap perintah yang TAMPIL di menu dijalankan
 * dengan socket & pesan tiruan, lalu jawabannya diperiksa:
 *   - teks rusak: undefined / NaN / [object Object] / error JS
 *   - nomor acak (LID) yang bocor ke tampilan
 *   - diam (tidak menjawab) atau menggantung > 10 detik
 * Jalankan: node audit-semua.js
 * ============================================================ */
/* WAJIB: tanpa ini perintah .restart menjadwalkan process.exit(0) dan
 * audit mati diam-diam. Dulu audit selalu berhenti di indeks ~1051
 * (setelah .getpp), sehingga perintah 1051-1161 TIDAK PERNAH teruji. */
process.env.AUDIT_MODE = '1';
require(__dirname + '/lib/ua').pasang();
const reg = require(__dirname + '/commands');
const db = require(__dirname + '/lib/database');
const cfg = require(__dirname + '/config');
const games = require(__dirname + '/lib/games');
const tools = require(__dirname + '/lib/tools');
const ai = require(__dirname + '/lib/ai');

const unik = [...new Map([...reg.values()].map(c => [c.name, c])).values()].filter(c => !c.hidden);
const BATAS = parseInt(process.env.BATAS || '290', 10);
/* HANYA=nama1,nama2 -> uji perintah tertentu saja (untuk memeriksa ulang
   satu perintah tanpa menjalankan 1.543 perintah). */
const HANYA = (process.env.HANYA || '').split(',').map(x => x.trim()).filter(Boolean);
const TUNGGU = 10000;
const CONTOH_ARG = {
  translate: 'good morning', ss: 'https://example.com', ytinfo: 'never gonna give you up',
  gsearch: 'berita hari ini', stalk: '6281234567890', ghstalk: 'octocat',
  cuacakota: 'pekanbaru', kodepos2: '28111', wame: '081234567890', hitungpajak: '5000000',
  zakat: '8000000', kbbi: 'bahagia', resep2: 'nasi goreng', age: '2005-08-17', calc: '2+2',
};

/* catat crash agar tidak mati diam-diam */
process.on('uncaughtException', e => { console.log('UNCAUGHT:', e.message.slice(0, 120)); });
process.on('unhandledRejection', e => { console.log('REJECT:', String(e).slice(0, 120)); });

(async () => {
  const rusak = [], lidBocor = [], diam = [], gantung = [], gagalPesan = [];
  const perKategori = {};
  let dijalankan = 0;

  const MULAI = parseInt(process.env.MULAI || '0', 10);
  const daftarUji = HANYA.length
    ? unik.filter(c => HANYA.includes(c.name))
    : unik.slice(MULAI, MULAI + BATAS);
  for (const c of daftarUji) {
    const log = [];
    let dikirim = 0;
    const arg = CONTOH_ARG[c.name] || '';
    const m = {
      chat: '120363428912345678@g.us', sender: '6281234567890@s.whatsapp.net',
      isOwner: true, isGroup: true, arg, args: arg ? arg.split(' ') : [], text: '.' + c.name + (arg ? ' ' + arg : ''),
      pushName: 'Audit', mentions: [], quoted: null, isPremium: true,
      /* Balasan berupa MEDIA (image/document/video/audio) dulu diubah jadi
         "[object Object]" -> audit menuduh perintah itu RUSAK padahal sehat
         (contoh: groups, simpcard, wallq, kucing, avatar). Sekarang dicatat
         sebagai [media:...] supaya tidak jadi alarm palsu. */
      reply: async (t) => {
        const jenisMedia = t && typeof t === 'object'
          ? ['image', 'document', 'video', 'audio', 'sticker'].find(k => t[k])
          : null;
        log.push(jenisMedia ? `[media:${jenisMedia}]` : String(t));
        dikirim++;
      },
      reply2: async () => {}, react: async () => {}, download: async () => Buffer.alloc(0),
      msg: { message: {} }, raw: { key: {} }, key: {},
    };
    /* Fungsionalitas sock LENGKAP seperti Baileys sungguhan. Sebelumnya audit
       ini melaporkan "sock.groupMetadata is not a function" padahal di
       produksi fungsi itu ADA — alarm palsu yang menyembunyikan masalah nyata. */
    const peserta = [
      { id: '6281234567890@s.whatsapp.net', admin: 'admin' },
      { id: '6287778889999@s.whatsapp.net', admin: 'superadmin' },
    ];
    const sock = {
      sendMessage: async () => { dikirim++; log.push('[kirim]'); return {}; },
      updateMediaMessage: async () => ({}),
      /* relayMessage = jalur kartu rich (AIRich asli) & tombol nativeFlow.
         Dulu tidak dihitung, akibatnya .menu dilaporkan "DIAM" padahal
         balasannya justru lewat jalur ini. Sekarang ikut dihitung. */
      relayMessage: async (j, msg) => {
        const jenisRich = msg && msg.botForwardedMessage ? 'rich'
          : msg && msg.viewOnceMessage ? 'interaktif' : 'lain';
        log.push(`[${jenisRich}]`);
        dikirim++;
        return {};
      },
      groupMetadata: async () => ({ participants: peserta, subject: 'Grup Audit', owner: peserta[0].id, size: 2, desc: 'uji' }),
      groupParticipantsUpdate: async () => [],
      groupSettingUpdate: async () => ({}),
      groupUpdateSubject: async () => ({}),
      groupUpdateDescription: async () => ({}),
      groupInviteCode: async () => 'KODE123',
      groupRevokeInvite: async () => 'KODE456',
      groupLeave: async () => ({}),
      profilePictureUrl: async () => 'https://example.com/foto.jpg',
      fetchStatus: async () => ({ status: 'uji' }),
      updateProfileStatus: async () => ({}),
      updateProfilePicture: async () => ({}),
      sendPresenceUpdate: async () => ({}),
      readMessages: async () => ({}),
      presenceSubscribe: async () => ({}),
      onWhatsApp: async (n) => [{ jid: n + '@s.whatsapp.net', exists: true }],
      groupFetchAllParticipating: async () => ({ '120363428912345678@g.us': { id: '120363428912345678@g.us', subject: 'Grup Audit', participants: peserta } }),
      getBusinessProfile: async () => ({}),
      signalRepository: { lidMapping: { getPNForLID: async () => null } },
    };

    /* Setiap perintah diuji di chat yang BERSIH: sesi game/kuis yang ditinggal
       perintah sebelumnya (mis. .tebaknegara) membuat perintah lain (mis. .uno)
       menjawab "masih ada sesi" — itu bukan kerusakan, hanya sisa sesi uji. */
    try { games.stop('120363428912345678@g.us'); } catch (_) {}

    let hasil = null;
    try {
      hasil = await Promise.race([
        c.run({ sock, m, arg, args: m.args, db, cfg, registry: reg, games, tools, ai }),
        new Promise((_, rej) => setTimeout(() => rej(new Error('TIMEOUT')), TUNGGU)),
      ]);
    } catch (e) {
      if (e.message === 'TIMEOUT') gantung.push(c.name);
      else rusak.push(c.name + ': ' + e.message.slice(0, 40));
    }
    const isi = log.join(' ');
    if (/undefined|NaN|\[object Object\]|Cannot read|is not a function|TypeError/.test(isi)) rusak.push(c.name + ': teks');
    /* Deteksi LID dengan BENAR.
       SALAH (versi lama): /@\d{13,}/ -> menuduh 6281234567890 (nomor telepon
       asli, 13 digit) sebagai LID. Itu membuat audit melaporkan masalah palsu.
       BENAR: hanya penanda @lid, ATAU angka panjang yang TIDAK diawali kode
       negara 62 / awalan 0. */
    const idAcak = isi.match(/@?\d{12,}@lid|@(\d{13,})(?!\d)/g) || [];
    const adaLid = idAcak.some(x => {
      const angka = x.replace(/[@lid]/g, '');
      return /@lid/.test(x) || !(angka.startsWith('62') || angka.startsWith('0'));
    });
    if (adaLid) lidBocor.push(c.name);
    /* "DIAM" hanya jika benar-benar tidak ada apa pun yang keluar.
       Banyak perintah (help, toko, pet, dompet, ...) mengirim lewat
       panel.sendInteractive dan mengembalikan objek pesan TANPA memanggil
       m.reply — versi audit lama menuduh mereka diam padahal berfungsi. */
    const adaReturn = hasil && typeof hasil === 'object';
    if (!log.length && !adaReturn && !gantung.includes(c.name) && !rusak.some(r => r.startsWith(c.name))) diam.push(c.name);
    /* Dulu polanya cuma /Gagal/i sehingga teks aturan yang memuat kata
       "gagal" (mis. penjelasan UNO: "gagal tangkis = ambil semua") dilaporkan
       sebagai kegagalan palsu. Sekarang hanya frasa kegagalan sungguhan. */
    if (/gagal (mengambil|memuat|menghubungi|mengirim|membaca|menyimpan)|layanan .* tidak|rate limit/i.test(isi)) gagalPesan.push(c.name);
    dijalankan++;
    if (dijalankan % 25 === 0) console.log(`  ... ${dijalankan + (HANYA.length ? 0 : MULAI)}/${daftarUji.length} | terakhir: ${c.name} (rusak ${rusak.length})`);
    const k = c.category || '?';
    perKategori[k] = perKategori[k] || { total: 0, masalah: 0 };
    perKategori[k].total++;
    if (rusak.some(r => r.startsWith(c.name)) || gantung.includes(c.name)) perKategori[k].masalah++;
  }

  console.log('════════ HASIL AUDIT SEMUA FITUR ════════');
  console.log('perintah dijalankan :', dijalankan);
  console.log('RUSAK               :', rusak.length, rusak.length ? '\n   ' + rusak.slice(0, 12).join('\n   ') : '');
  console.log('NOMOR ACAK BOCOR    :', lidBocor.length, lidBocor.length ? '\n   ' + lidBocor.slice(0, 12).join(', ') : '');
  console.log('GANTUNG >10s        :', gantung.length, gantung.join(', '));
  console.log('DIAM                :', diam.length, diam.slice(0, 12).join(', '));
  console.log('pesan "gagal"       :', gagalPesan.length, gagalPesan.slice(0, 14).join(', '));
  console.log('\n── per kategori ──');
  Object.entries(perKategori).sort((a, b) => b[1].total - a[1].total)
    .forEach(([k, v]) => console.log('  ' + k.padEnd(20), String(v.total).padStart(4), 'perintah,', v.masalah, 'masalah'));
})();
