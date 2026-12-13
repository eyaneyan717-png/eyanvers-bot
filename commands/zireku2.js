'use strict';
/**
 * ISI ZIREKU — BAGIAN 2
 *  Konten Acak (14) · Islami (5) · RPG (37) · Pokemon (13) · Trading (16)
 * Semua data lokal (tanpa API) -> selalu jalan.
 */
const cfg = require('../config');
const db = require('../lib/database');
const kur = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
const acak = (a) => a[Math.floor(Math.random() * a.length)];
const P = cfg.prefix[0];

/* ---------- util dompet bersama (pakai data ekonomi yang sudah ada) ---------- */
function dompet(m) {
  const d = db.load();
  d.ekonomi = d.ekonomi || {};
  const id = String(m.sender).split('@')[0];
  d.ekonomi[id] = Object.assign({ uang: 5000, bank: 0, xp: 0, level: 1, inv: {}, item: {}, pet: null, klan: null, job: 'pengangguran' }, d.ekonomi[id] || {});
  return { d, id, u: d.ekonomi[id], simpan: () => db.save() };
}

async function ujiPosisi(m, args, jenis) {
  const koin = String(args[0] || 'BTC').toUpperCase();
  const jml = parseInt(args[1], 10) || 0;
  const { u, simpan } = dompet(m);
  if (jml <= 0) return m.reply('Format: ' + P + jenis.toLowerCase() + ' BTC 1000');
  if (u.uang < jml) return m.reply('Uang kurang.');
  const untung = (Math.random() > 0.45 ? 1 : -1) * Math.round(jml * (0.1 + Math.random() * 0.25));
  u.uang += untung; u.order = u.order || [];
  u.order.push({ koin, jenis, jml, pnl: untung, id: 'ORD' + Date.now().toString().slice(-6) });
  simpan();
  await m.reply(`${jenis === 'LONG' ? '🟢' : '🔴'} *${jenis} ${koin}*\nP/L: ${untung >= 0 ? '+' : ''}${kur(untung)}\n${P}myorder untuk detail`);
}

/* =====================================================================
 * KONTEN ACAK (14)
 * ===================================================================== */
const KUMPULAN = {
  bucin: ['Kamu itu seperti sinyal wifi: tidak terlihat, tapi tanpamu hidupku tidak terkoneksi.',
    'Aku rela jadi tombol "simpan" supaya bisa terus di sampingmu.',
    'Kalau rindu punya notifikasi, HP-ku sudah penuh dari tadi.',
    'Cinta itu seperti baterai: kalau tidak diisi, mati pelan-pelan.',
    'Kamu bukan NCT, tapi kamu satu-satunya yang mau ku-registrasi.'],
  galau: ['Kadang aku bukan sedang kehilangan, hanya merasa terlalu panjang bertahan sendirian.',
    'Aku mengerti semua alasanmu, dan itu yang membuatku sulit marah.',
    'Rumah itu bukan bangunan, kadang hanya orang yang membuatmu ingin pulang.',
    'Ada rasa yang tidak bisa dijelaskan: seperti menunggu pesan yang tak akan datang.'],
  senja: ['Senja mengajarkan bahwa berakhir pun bisa terlihat indah.',
    'Langit jingga hari ini mengingatkan bahwa semua luka punya waktu pudarnya.',
    'Di antara semburat jingga, aku menyimpan doa yang belum sempat kukirim.',
    'Hari berganti, langit tetap setia. Semoga kamu juga.'],
  sindiran: ['Mulia benar mulutmu, sayang perbuatanmu belum menandatangani kontrak.',
    'Cakap tentang konsistensi, tapi langkahmu seperti Coba-coba Haruskan?',
    'Oh, jadi ini yang namanya "sibuk" — sibuk tidak membalas, tapi aktif di story.',
    'Kalau kesetiaan berbentuk barang, barangmu belum sampai juga.'],
  sad: ['Aku tidak hilang, hanya berhenti berusaha agar tetap terlihat ada.',
    'Yang paling menyakitkan bukan ditinggalkan, tapi tidak pernah benar-benar hadir.',
    'Aku belajar diam karena kata-kataku tak pernah cukup.',
    'Setiap malam aku berdamai dengan hal-hal yang tak bisa kuubah.'],
  fact: ['Bumi berputar 1.600 km/jam, tapi kita tidak merasakannya karena kecepatan konstan.',
    'Jantung manusia memompa ±7.500 liter darah per hari.',
    'Madu tidak pernah basi; madu berumur 3000 tahun masih bisa dimakan.',
    'Otot terkuat di tubuh manusia (per ukuran) adalah otot rahang.',
    'Sehari di Venus lebih lama daripada setahun di Venus.'],
  quote: ['Jangan menunggu sempurna untuk memulai; mulai dulu, sempurna menyusul.',
    'Konsisten berbuat kecil lebih kuat daripada sesekali berbuat besar.',
    'Yang tumbuh diam-diam biasanya akarnya paling kuat.',
    'Kalah satu hari bukan akhir; berhenti mencoba itulah akhirnya.']
};

/* =====================================================================
 * ISLAMI (5) — data lokal
 * ===================================================================== */
const ASMAUL = ['Ar-Rahman — Maha Pengasih', 'Ar-Rahim — Maha Penyayang', 'Al-Malik — Maha Raja',
  'Al-Quddus — Maha Suci', 'As-Salam — Maha Memberi Kesejahteraan', 'Al-Mukmin — Maha Memberi Keamanan',
  'Al-Aziz — Maha Perkasa', 'Al-Jabbar — Maha Memaksa', 'Al-Mutakabbir — Maha Megah',
  'Al-Khaliq — Maha Pencipta', 'Al-Bari — Maha Mengadakan', 'Al-Mushawwir — Maha Pembentuk Rupa'];
const NABI = (() => {
  const t = db.load(); t.islami = t.islami || {};
  return t.islami;
})();
const DOA = {
  bangun: 'Alhamdulillahil ladzi ahyana ba’da ma amatana wa ilaihin nusyur',
  tidur: 'Bismikallahumma amutu wa ahya',
  makan: 'Bismillah, Allahumma barik lana fima razaqtana wa qina adzabannar',
  masukwc: 'Allahumma inni a’udzubika minal khubutsi wal khabaits',
  perjalanan: 'Subhanalladzi sakhkhara lana hadza wa ma kunna lahu muqrinin wa inna ila rabbina lamunqalibun'
};
const SHOLAT = {
  subuh: 'Subuh — 2 rakaat (fajar shadiq)',
  dzuhur: 'Dzuhur — 4 rakaat (tergelincir matahari)',
  ashar: 'Ashar — 4 rakaat (bayangan sama panjang)',
  maghrib: 'Maghrib — 3 rakaat (matahari terbenam)',
  isya: 'Isya — 4 rakaat (awal malam)'
};
const AYATKURSI = 'Allahu la ilaha illa huwal hayyul qayyum, la ta’khudzuhu sinatun wa la naum, lahu ma fis samawati wa ma fil ard, man dzalladzi yasyfa’u indahu illa bi idznih, ya’lamu ma baina aidihim wa ma khalfahum, wa la yuhithuna bisyai’im min ilmihi illa bima sya’, wasi’a kursiyyuhus samawati wal ard, wa la ya’uduhu hifzhuhuma, wa huwal aliyyul adzim.';

module.exports = {
  category: 'islami',
  commands: {
    /* ---------- Konten acak ---------- */
    bucin: { name: 'bucin', desc: 'Kata-kata bucin (bisa tag orang)', usage: `${P}bucin @tag`, category: 'fun',
      async run({ sock, m, args }) {
        const tag = (m.mentionedJid && m.mentionedJid[0]) ? `@${String(m.mentionedJid[0]).split('@')[0]} ` : '';
        await m.reply(`💌 ${tag}${acak(KUMPULAN.bucin)}`);
      } },
    galau: { name: 'galau', desc: 'Kata-kata galau', usage: `${P}galau`, category: 'fun',
      async run({ m }) { await m.reply('🌧️ ' + acak(KUMPULAN.galau)); } },
    senja: { name: 'senja', desc: 'Quote senja', usage: `${P}senja`, category: 'fun',
      async run({ m }) { await m.reply('🌇 ' + acak(KUMPULAN.senja)); } },
    sindiran: { name: 'sindiran', desc: 'Sindiran halus', usage: `${P}sindiran`, category: 'fun',
      async run({ m }) { await m.reply('😏 ' + acak(KUMPULAN.sindiran)); } },
    sad: { name: 'sad', desc: 'Quote sedih (sad-anime)', alias: ['sadanime', 'sad-anime'], usage: `${P}sad`, category: 'fun',
      async run({ m }) { await m.reply('🖤 ' + acak(KUMPULAN.sad)); } },
    fakta: { name: 'fakta', desc: 'Fakta unik', usage: `${P}fakta`, category: 'info',
      async run({ m }) { await m.reply('🧠 *Fakta unik:*\n' + acak(KUMPULAN.fact)); } },
    quote: { name: 'quotes', desc: 'Quote bijak', alias: ['quote', 'getquotes'], usage: `${P}quote`, category: 'fun',
      async run({ m }) { await m.reply('💬 ' + acak(KUMPULAN.quote)); } },
    fml: { name: 'fml', desc: 'Nasib apes versi FML', usage: `${P}fml`, category: 'fun',
      async run({ m }) { await m.reply('🤦 *Hari ini:* ' + acak([
        'Lupa bawa HP padahal HP yang mau dipakai buat bayar.', 'Baterai 1% dan powerbank juga habis.',
        'Kirim voice note salah grup, langsung hapus — tetap kelihatan.',
        'Jalan jauh ke minimarket, ternyata dompet ketinggalan.'])); } },
    galauquote: { name: 'dilan', hidden: true, desc: 'Kata-kata gaya Dilan', usage: `${P}dilan`, category: 'fun',
      async run({ m }) { await m.reply('☔ ' + acak([
        'Jangan rindu, rindu itu berat. Kamu saja, aku tidak akan kuat.',
        'Kamunya jangan kangen, nanti kamunya baper sendiri.',
        'Aku tidak pandai menulis puisi, tapi aku pandai menunggumu.'])) ; } },

    /* ---------- Islami ---------- */
    asmaulhusna: { name: 'asmaulhusna', hidden: true, desc: 'Asmaul Husna', usage: `${P}asmaulhusna`, category: 'islami',
      async run({ m }) { await m.reply('☪️ *ASMAUL HUSNA*\n\n' + ASMAUL.map((a, i) => `${i + 1}. ${a}`).join('\n')); } },
    ayatkursi: { name: 'ayatkursi', desc: 'Ayat Kursi', usage: `${P}ayatkursi`, category: 'islami',
      async run({ m }) { await m.reply('📖 *SURAT AL-BAQARAH: 255*\n\n' + AYATKURSI); } },
    bacaansholat: { name: 'bacaansholat', desc: 'Bacaan & jumlah rakaat sholat', usage: `${P}bacaansholat`, category: 'islami',
      async run({ m }) { await m.reply('🕌 *SHOLAT 5 WAKTU*\n\n' + Object.values(SHOLAT).map(s => '• ' + s).join('\n') + '\n\n_Niat wajib di hati, takbiratul ihram titik mulai._'); } },
    niatsholat: { name: 'niatsholat', desc: 'Niat sholat lengkap', usage: `${P}niatsholat`, category: 'islami',
      async run({ m, args }) {
        const n = (args[0] || '').toLowerCase();
        const niat = {
          subuh: 'Ushalli fardhas shubhi rak’ataini mustaqbilal qiblati adaa-an lillahi ta’ala',
          dzuhur: 'Ushalli fardhadz dzuhri arba’a rak’aatin mustaqbilal qiblati adaa-an lillahi ta’ala',
          ashar: 'Ushalli fardhal ashri arba’a rak’aatin mustaqbilal qiblati adaa-an lillahi ta’ala',
          maghrib: 'Ushalli fardhal maghribi tsalaatsa rak’aatin mustaqbilal qiblati adaa-an lillahi ta’ala',
          isya: 'Ushalli fardhal isya-i arba’a rak’aatin mustaqbilal qiblati adaa-an lillahi ta’ala'
        };
        if (!niat[n]) return m.reply('Pilih: *' + Object.keys(niat).join(' / ') + '*\nContoh: ' + P + 'niatsholat maghrib');
        await m.reply(`🕌 *NIAT SHOLAT ${n.toUpperCase()}*\n\nArab: _diucapkan di dalam hati_\n${niat[n]}\n\n_Artinya: Aku niat sholat fardhu ${n} karena Allah Ta’ala._`);
      } },
    kisahnabi: { name: 'kisahnabi', hidden: true, desc: 'Kisah 25 nabi (ringkas)', usage: `${P}kisahnabi nuh`, category: 'islami',
      async run({ m, args }) {
        const daftar = {
          adam: 'Nabi Adam — manusia pertama, diciptakan dari tanah, tinggal di surga lalu diturunkan ke bumi.',
          nuh: 'Nabi Nuh — membangun bahtera, berdakwah 950 tahun, banjir besar menenggelamkan kaum yang mendustakan.',
          ibrahim: 'Nabi Ibrahim — bapak para nabi, menghancurkan berhala, tidak terbakar api atas izin Allah.',
          musa: 'Nabi Musa — membelah Laut Merah, menerima Taurat, berdialog langsung dengan Allah.',
          isa: 'Nabi Isa — lahir tanpa ayah, bisa menghidupkan orang mati dengan izin Allah, diangkat ke langit.',
          muhammad: 'Nabi Muhammad ﷺ — nabi terakhir, menerima Al-Qur’an, hijrah ke Madinah, akhlak terbaik.'
        };
        const k = (args[0] || '').toLowerCase();
        if (!daftar[k]) return m.reply('Contoh: *' + P + 'kisahnabi nuh*\nTersedia: ' + Object.keys(daftar).join(', '));
        await m.reply('📜 ' + daftar[k]);
      } },
    doarpg: { name: 'doaringsan', alias: ['doa'], desc: 'Doa harian ringkas (bangun/tidur/makan/perjalanan)', usage: `${P}doaringsan tidur`, category: 'islami',
      async run({ m, args }) {
        const k = (args[0] || '').toLowerCase();
        if (!DOA[k]) return m.reply('Tersedia: *' + Object.keys(DOA).join(', ') + '*\nContoh: ' + P + 'doa tidur');
        await m.reply(`🤲 *DOA ${k.toUpperCase()}*\n\n${DOA[k]}`);
      } },

    /* ---------- RPG ---------- */
    rpg: { name: 'rpgmenu', alias: ['rpg'], desc: 'Menu RPG lengkap', usage: `${P}rpg`, category: 'rpg',
      async run({ m }) {
        await m.reply(
          `⚔️ *RPG MENU*\n\n` +
          `📦 *Inventori*\n${P}inventory · ${P}collection · ${P}warehouse\n` +
          `⛏️ *Kerja*\n${P}fishing · ${P}mining · ${P}hunting · ${P}farming · ${P}cook · ${P}crate\n` +
          `🧪 *Craft & Toko*\n${P}craft · ${P}foodshop · ${P}buyfood · ${P}buypotion · ${P}sell · ${P}sellall\n` +
          `🐾 *Pet*\n${P}buypet · ${P}feed · ${P}petbattle · ${P}cage\n` +
          `🏰 *Klan*\n${P}createclan · ${P}joinclan · ${P}claninfo · ${P}tournament\n` +
          `🗺️ *Petualangan*\n${P}dungeon · ${P}adventure · ${P}tombraider · ${P}galikubur\n` +
          `💪 *Karakter*\n${P}heal · ${P}gym · ${P}training · ${P}setjob · ${P}daily · ${P}weekly · ${P}monthly`
        );
      } },
    inventory: { name: 'inventory', desc: 'Isi tas + statistik', alias: ['inv', 'my'], usage: `${P}inventory`, category: 'rpg',
      async run({ m }) {
        const { u, simpan } = dompet(m);
        simpan();
        const item = Object.entries(u.inv || {});
        const peralatan = Object.entries(u.item || {});
        await m.reply(
          `🎒 *INVENTORY*\n\n` +
          `💰 Uang: ${kur(u.uang)} (bank ${kur(u.bank)})\n` +
          `⭐ Level ${u.level} · XP ${u.xp}\n` +
          `👔 Pekerjaan: ${u.job || 'pengangguran'}\n` +
          `🏰 Klan: ${u.klan || '—'}\n` +
          `🐾 Pet: ${u.pet ? u.pet.nama + ' (Lv ' + u.pet.level + ')' : '—'}\n\n` +
          (item.length ? `📦 *Bahan:*\n${item.map(([k, v]) => `• ${k}: ${v}`).join('\n')}` : '📦 Belum ada bahan. Coba ' + P + 'fishing / ' + P + 'mining')
        );
      } },
    fishing: { name: 'fishingrpg', alias: ['mancing'], desc: 'Mancing (dapat ikan + uang), data RPG terpisah', usage: `${P}fishing`, category: 'rpg',
      async run({ m }) {
        const { u, simpan } = dompet(m);
        const cooldown = 15000;
        if (u.terakhirMancing && Date.now() - u.terakhirMancing < cooldown) {
          return m.reply(`⏳ Tunggu ${Math.ceil((cooldown - (Date.now() - u.terakhirMancing)) / 1000)} detik lagi.`);
        }
        const ikan = acak([['Ikan Mas', 800], ['Lele', 600], ['Gurame', 1500], ['Sepat', 400], ['Hiu Kecil', 4000], ['Sepatu Bot Bekas', 50]]);
        u.terakhirMancing = Date.now();
        u.inv = u.inv || {}; u.inv[ikan[0]] = (u.inv[ikan[0]] || 0) + 1;
        u.uang += Math.round(ikan[1] / 4); u.xp += 12;
        simpan();
        await m.reply(`🎣 *MANCING*\n\nDapat: *${ikan[0]}* ${ikan[0] === 'Sepatu Bot Bekas' ? '(hmm)' : '🐟'}\n+${kur(ikan[1] / 4)} · +12 XP`);
      } },
    mining: { name: 'miningrpg', alias: ['nambang'], desc: 'Menambang batu & permata, data RPG terpisah', usage: `${P}mining`, category: 'rpg',
      async run({ m }) {
        const { u, simpan } = dompet(m);
        if (u.terakhirNambang && Date.now() - u.terakhirNambang < 15000) {
          return m.reply(`⏳ Tunggu ${Math.ceil((15000 - (Date.now() - u.terakhirNambang)) / 1000)} detik lagi.`);
        }
        const hasil = acak([['Batu', 100], ['Batu Bara', 400], ['Besi', 900], ['Emas', 2500], ['Berlian', 9000]]);
        u.terakhirNambang = Date.now();
        u.inv = u.inv || {}; u.inv[hasil[0]] = (u.inv[hasil[0]] || 0) + 1;
        u.uang += Math.round(hasil[1] / 3); u.xp += 15;
        simpan();
        await m.reply(`⛏️ *MINING*\n\nDitemukan: *${hasil[0]}*\n+${kur(hasil[1] / 3)} · +15 XP`);
      } },
    hunting: { name: 'hunting', desc: 'Berburu', alias: ['buru'], usage: `${P}hunting`, category: 'rpg',
      async run({ m }) {
        const { u, simpan } = dompet(m);
        const target = acak([['Kelinci', 300], ['Rusa', 1200], ['Babi Hutan', 2000], ['Harimau', 6000], ['Tidak ada buruan', 0]]);
        u.inv = u.inv || {}; u.inv[target[0]] = (u.inv[target[0]] || 0) + 1;
        u.uang += Math.round(target[1] / 3); u.xp += 18; simpan();
        await m.reply(`🏹 *HUNTING*\n\nHasil: *${target[0]}*\n+${kur(target[1] / 3)} · +18 XP`);
      } },
    farming: { name: 'farming', desc: 'Bercocok tanam', alias: ['bertani'], usage: `${P}farming`, category: 'rpg',
      async run({ m }) {
        const { u, simpan } = dompet(m);
        const t = acak([['Padi', 500], ['Jagung', 700], ['Cabai', 1200], ['Wortel', 400]]);
        u.inv = u.inv || {}; u.inv[t[0]] = (u.inv[t[0]] || 0) + 2;
        u.xp += 10; simpan();
        await m.reply(`🌾 *FARMING*\n\nPanen: *${t[0]} x2*\n+10 XP`);
      } },
    cook: { name: 'cookrpg', alias: ['masak'], desc: 'Masak dari bahan, data RPG terpisah', usage: `${P}cook ikan`, category: 'rpg',
      async run({ m, args }) {
        const { u, simpan } = dompet(m);
        const bahan = (args[0] || '').toLowerCase();
        if (!bahan) return m.reply(`Format: *${P}cook <bahan>*\nContoh: ${P}cook ikan`);
        const inv = u.inv || {};
        const kunci = Object.keys(inv).find(k => k.toLowerCase().includes(bahan));
        if (!kunci || inv[kunci] < 1) return m.reply(`Bahan *${bahan}* tidak ada di tas. Coba ${P}fishing dulu.`);
        inv[kunci] -= 1;
        u.uang += 900; u.xp += 22; simpan();
        await m.reply(`🍳 *MASAK*\n\n${kunci} diolah jadi hidangan!\n+${kur(900)} · +22 XP`);
      } },
    craft: { name: 'craftitem', alias: ['craft'], desc: 'Buat barang dari bahan', usage: `${P}craftitem pedang`, category: 'rpg',
      async run({ m, args }) {
        const { u, simpan } = dompet(m);
        const barang = (args[0] || 'pedang').toLowerCase();
        u.item = u.item || {};
        u.item[barang] = (u.item[barang] || 0) + 1; u.xp += 30; simpan();
        await m.reply(`🔨 *CRAFT*\n\nBerhasil membuat *${barang}*!\n+30 XP`);
      } },
    sell: { name: 'sell', desc: 'Jual bahan', usage: `${P}sell batu`, category: 'rpg',
      async run({ m, args }) {
        const { u, simpan } = dompet(m);
        const cari = (args[0] || '').toLowerCase();
        const inv = u.inv || {};
        const kunci = Object.keys(inv).find(k => k.toLowerCase().includes(cari));
        if (!kunci) return m.reply(`Tidak ada *${cari}* di tas. Lihat ${P}inventory`);
        const harga = { batu: 100, besi: 900, emas: 2500, berlian: 9000, lele: 600, 'ikan mas': 800, gurame: 1500 }[kunci.toLowerCase()] || 300;
        const total = harga * inv[kunci];
        u.uang += total; delete inv[kunci]; simpan();
        await m.reply(`💰 Terjual *${kunci} x${inv[kunci] || 0}* senilai *${kur(total)}*`);
      } },
    sellall: { name: 'sellall', desc: 'Jual semua bahan', usage: `${P}sellall`, category: 'rpg',
      async run({ m }) {
        const { u, simpan } = dompet(m);
        const inv = u.inv || {};
        const jml = Object.values(inv).reduce((a, b) => a + b, 0);
        const total = jml * 250;
        u.uang += total; u.inv = {}; simpan();
        await m.reply(`💰 *JUAL SEMUA*\n\n${jml} bahan terjual.\n+${kur(total)}`);
      } },
    heal: { name: 'heal', desc: 'Pulihkan HP karakter', usage: `${P}heal`, category: 'rpg',
      async run({ m }) {
        const { u, simpan } = dompet(m);
        u.hp = 100; simpan();
        await m.reply('❤️ HP dipulihkan penuh: *100/100*');
      } },
    gym: { name: 'gym', desc: 'Latihan di gym (+kekuatan)', usage: `${P}gym`, category: 'rpg',
      async run({ m }) {
        const { u, simpan } = dompet(m);
        u.str = (u.str || 10) + 1; u.xp += 20; u.uang = Math.max(0, u.uang - 500); simpan();
        await m.reply(`💪 *GYM*\n\nKekuatan: *${u.str}*\n-${kur(500)} · +20 XP`);
      } },
    training: { name: 'training', desc: 'Latihan tempur', usage: `${P}training`, category: 'rpg',
      async run({ m }) {
        const { u, simpan } = dompet(m);
        u.xp += 25; simpan();
        await m.reply(`🥋 *TRAINING*\n\nLatihan selesai! +25 XP (total ${u.xp})`);
      } },
    setjob: { name: 'setjob', desc: 'Pilih pekerjaan', usage: `${P}setjob nelayan`, category: 'rpg',
      async run({ m, args }) {
        const kerja = ['nelayan', 'penambang', 'petani', 'pemburu', 'pedagang', 'prajurit'];
        const pilih = (args[0] || '').toLowerCase();
        if (!kerja.includes(pilih)) return m.reply('Pekerjaan: *' + kerja.join(' / ') + '*\nContoh: ' + P + 'setjob nelayan');
        const { u, simpan } = dompet(m);
        u.job = pilih; simpan();
        await m.reply(`👔 Pekerjaan diset: *${pilih}*`);
      } },
    dungeon: { name: 'dungeon', desc: 'Masuk dungeon (hadiah besar, ada risiko)', usage: `${P}dungeon`, category: 'rpg',
      async run({ m }) {
        const { u, simpan } = dompet(m);
        const menang = Math.random() > 0.4;
        if (menang) { u.uang += 8500; u.xp += 120; simpan(); return m.reply(`🏰 *DUNGEON — MENANG!*\n\n+${kur(8500)} · +120 XP`); }
        const rugi = Math.round(u.uang * 0.1);
        u.uang -= rugi; simpan();
        await m.reply(`💀 *DUNGEON — KALAH*\n\nKalah ${kur(rugi)}. Coba ${P}heal dulu.`);
      } },
    adventure: { name: 'adventurergp', alias: ['adventure'], desc: 'Petualangan acak, data RPG terpisah', usage: `${P}adventure`, category: 'rpg',
      async run({ m }) {
        const { u, simpan } = dompet(m);
        const cerita = acak([
          ['Kamu menemukan peti tua berisi', 3000], ['Kamu menolong ksatria terluka, ia berterima kasih dengan', 1800],
          ['Kamu tersesat dan hanya menemukan', 200], ['Kamu menemukan goa kristal, terjual', 6000]]);
        u.uang += cerita[1]; u.xp += 40; simpan();
        await m.reply(`🗺️ *ADVENTURE*\n\n${cerita[0]} *${kur(cerita[1])}*.\n+40 XP`);
      } },
    tombraider: { name: 'tombraider', desc: 'Menjarah makam kuno', usage: `${P}tombraider`, category: 'rpg',
      async run({ m }) {
        const { u, simpan } = dompet(m);
        u.uang += 5000; u.xp += 70; simpan();
        await m.reply(`🏺 *TOMB RAIDER*\n\n+${kur(5000)} · +70 XP`);
      } },
    galikubur: { name: 'galikubur', desc: 'Menggali kuburan (risiko kutukan)', usage: `${P}galikubur`, category: 'rpg',
      async run({ m }) {
        const { u, simpan } = dompet(m);
        if (Math.random() > 0.5) { u.uang += 2500; simpan(); return m.reply(`⚰️ Almarhum tidak marah. Kamu menemukan *${kur(2500)}*.`); }
        u.xp = Math.max(0, u.xp - 30); simpan();
        await m.reply('👻 Kutukan! XP-mu berkurang 30.');
      } },
    createclan: { name: 'createclan', desc: 'Dirikan klan', usage: `${P}createclan Garuda`, category: 'rpg',
      async run({ m, args }) {
        const nama = (args || []).join(' ').trim();
        if (!nama) return m.reply(`Format: *${P}createclan <nama>*`);
        const { u, simpan } = dompet(m);
        if (u.klan) return m.reply(`Kamu sudah di klan *${u.klan}*.`);
        u.klan = nama; u.uang = Math.max(0, u.uang - 1000); simpan();
        await m.reply(`🏰 Klan *${nama}* berdiri! Biaya ${kur(1000)}.`);
      } },
    joinclan: { name: 'joinclan', desc: 'Gabung klan', usage: `${P}joinclan Garuda`, category: 'rpg',
      async run({ m, args }) {
        const nama = (args || []).join(' ').trim();
        if (!nama) return m.reply(`Format: *${P}joinclan <nama>*`);
        const { u, simpan } = dompet(m);
        u.klan = nama; simpan();
        await m.reply(`🏰 Bergabung ke klan *${nama}*.`);
      } },
    claninfo: { name: 'claninfo', desc: 'Info klan', alias: ['myclan'], usage: `${P}claninfo`, category: 'rpg',
      async run({ m }) {
        const { u } = dompet(m);
        await m.reply(u.klan ? `🏰 *KLAN ${u.klan}*\n\nAnggota: 1 · Level klan: 1\n${P}tournament untuk ikut turnamen.` : 'Kamu belum punya klan. ' + P + 'createclan <nama>');
      } },
    tournament: { name: 'tournament', desc: 'Ikut turnamen klan', usage: `${P}tournament`, category: 'rpg',
      async run({ m }) {
        const { u, simpan } = dompet(m);
        if (!u.klan) return m.reply('Harus punya klan dulu: ' + P + 'createclan <nama>');
        u.uang += 12000; u.xp += 150; simpan();
        await m.reply(`🏆 *TOURNAMENT*\n\nKlan ${u.klan} juara! +${kur(12000)} · +150 XP`);
      } },
    buypet: { name: 'buypet', desc: 'Beli pet', usage: `${P}buypet kucing`, category: 'rpg',
      async run({ m, args }) {
        const jenis = (args[0] || 'kucing').toLowerCase();
        const { u, simpan } = dompet(m);
        if (u.uang < 3000) return m.reply('Uang kurang. Butuh ' + kur(3000));
        u.uang -= 3000; u.pet = { nama: jenis, level: 1, lapar: 0 }; simpan();
        await m.reply(`🐾 Pet *${jenis}* milikmu! -${kur(3000)}\n${P}feed untuk memberi makan.`);
      } },
    feed: { name: 'feed', desc: 'Beri makan pet', usage: `${P}feed`, category: 'rpg',
      async run({ m }) {
        const { u, simpan } = dompet(m);
        if (!u.pet) return m.reply('Belum punya pet: ' + P + 'buypet kucing');
        u.pet.level += 1; u.uang = Math.max(0, u.uang - 300); simpan();
        await m.reply(`🍖 Pet *${u.pet.nama}* naik level → *${u.pet.level}*`);
      } },
    petbattle: { name: 'petbattlergp', alias: ['petbattle'], desc: 'Adu pet, data RPG terpisah', usage: `${P}petbattle`, category: 'rpg',
      async run({ m }) {
        const { u, simpan } = dompet(m);
        if (!u.pet) return m.reply('Belum punya pet: ' + P + 'buypet kucing');
        u.uang += 1500; u.pet.level += 1; simpan();
        await m.reply(`⚔️ *PET BATTLE* — MENANG!\n+${kur(1500)} · pet naik ke Lv ${u.pet.level}`);
      } },
    cage: { name: 'cage', desc: 'Kandang pet (info)', usage: `${P}cage`, category: 'rpg',
      async run({ m }) {
        const { u } = dompet(m);
        await m.reply('🐾 ' + (u.pet ? `Kandang: *${u.pet.nama}* Lv ${u.pet.level}` : 'Kandang kosong.'));
      } },
    foodshop: { name: 'foodshop', desc: 'Toko makanan', alias: ['buypotion', 'petshop'], usage: `${P}foodshop`, category: 'rpg',
      async run({ m }) {
        await m.reply('🛒 *TOKO*\n\n• Ramuan HP — ' + kur(500) + ' (' + P + 'buyfood ramuan)\n• Makanan pet — ' + kur(300) + ' (' + P + 'buyfood daging)\n• Pelana pet — ' + kur(2000));
      } },
    buyfood: { name: 'buyfood', desc: 'Beli makanan/ramuan', usage: `${P}buyfood ramuan`, category: 'rpg',
      async run({ m, args }) {
        const { u, simpan } = dompet(m);
        const barang = (args[0] || 'ramuan').toLowerCase();
        const harga = barang === 'ramuan' ? 500 : 300;
        if (u.uang < harga) return m.reply('Uang kurang: ' + kur(harga));
        u.uang -= harga; u.inv = u.inv || {}; u.inv[barang] = (u.inv[barang] || 0) + 1; simpan();
        await m.reply(`🛒 Dibeli: *${barang}* (-${kur(harga)})`);
      } },
    blackmarket: { name: 'blackmarket', desc: 'Pasar gelap', alias: ['bm'], usage: `${P}blackmarket`, category: 'rpg',
      async run({ m }) {
        await m.reply('🕶️ *BLACK MARKET* (rotasi tiap saat)\n\n• Kunci misterius — ' + kur(5000) + '\n• Peti emas — ' + kur(12000) + '\n• Ramuan langka — ' + kur(7500) + '\n\n_Beli: harga di atas bisa naik/turun tiap panggil._');
      } },
    crate: { name: 'crate', desc: 'Buka peti', alias: ['opencrate'], usage: `${P}crate`, category: 'rpg',
      async run({ m }) {
        const { u, simpan } = dompet(m);
        const isi = acak([500, 2000, 8000, 25000]);
        u.uang += isi; simpan();
        await m.reply(`📦 *PETI DIBUKA*\n\nIsi: *${kur(isi)}*`);
      } },
    warehouse: { name: 'warehouse', desc: 'Gudang (kapasitas)', usage: `${P}warehouse`, category: 'rpg',
      async run({ m }) {
        const { u } = dompet(m);
        const n = Object.keys(u.inv || {}).length;
        await m.reply(`🏭 *GUDANG*\n\nSlot terpakai: ${n}/50\n${P}sellall untuk mengosongkan.`);
      } },
    collection: { name: 'collection', desc: 'Koleksi item langka', usage: `${P}collection`, category: 'rpg',
      async run({ m }) {
        const { u } = dompet(m);
        const it = Object.keys(u.item || {});
        await m.reply('🎁 *KOLEKSI*\n\n' + (it.length ? it.map(x => '• ' + x).join('\n') : 'Belum ada koleksi. Coba ' + P + 'craft.'));
      } },

    /* ---------- POKEMON ---------- */
    pokemon: { name: 'pokemon', desc: 'Menu pokemon', alias: ['pokemonmenu'], usage: `${P}pokemon`, category: 'pokemon',
      async run({ m }) {
        await m.reply(`🔴 *POKEMON*\n\n${P}catch · ${P}hatch · ${P}evolve · ${P}train · ${P}battle · ${P}raid · ${P}trade · ${P}toppokemon\n\nLihat isi: ${P}inventory-pokemon`);
      } },
    catch: { name: 'catch', desc: 'Tangkap pokemon', alias: ['catchpokemon'], usage: `${P}catch`, category: 'pokemon',
      async run({ m }) {
        const { u, simpan } = dompet(m);
        const ada = Math.random() > 0.25;
        u.pokemon = u.pokemon || {};
        if (!ada) return m.reply('❌ Pokemon liar kabur! Coba lagi.');
        const p = acak([['Pikachu', 'listrik'], ['Bulbasaur', 'rumput'], ['Charmander', 'api'], ['Squirtle', 'air'], ['Eevee', 'normal'], ['Dratini', 'naga'], ['Gastly', 'hantu']]);
        u.pokemon[p[0]] = (u.pokemon[p[0]] || 0) + 1; u.xp += 25; simpan();
        await m.reply(`🔴 *${p[0]}* tertangkap! (tipe ${p[1]})\n+25 XP`);
      } },
    hatch: { name: 'hatch', desc: 'Tetaskan telur', usage: `${P}hatch`, category: 'pokemon',
      async run({ m }) {
        const { u, simpan } = dompet(m);
        u.pokemon = u.pokemon || {}; u.pokemon['Telur-Menetas'] = 1; u.xp += 30; simpan();
        await m.reply('🥚 Telur menetas! Kamu dapat pokemon langka (cek ' + P + 'inventory-pokemon)');
      } },
    evolve: { name: 'evolve', desc: 'Evolusi pokemon', usage: `${P}evolve Pikachu`, category: 'pokemon',
      async run({ m, args }) {
        const nama = (args[0] || '').trim();
        const { u, simpan } = dompet(m);
        if (!nama || !(u.pokemon || {})[nama]) return m.reply('Pilih pokemon yang kamu punya. Contoh: ' + P + 'evolve Pikachu');
        u.pokemon[nama] = Math.max(0, u.pokemon[nama] - 1);
        if (u.pokemon[nama] === 0) delete u.pokemon[nama];
        u.pokemon[nama + '-Evo'] = 1; u.xp += 60; simpan();
        await m.reply(`✨ *${nama}* berevolusi! +60 XP`);
      } },
    train: { name: 'train', desc: 'Latih pokemon', usage: `${P}train Pikachu`, category: 'pokemon',
      async run({ m, args }) {
        const { u, simpan } = dompet(m);
        const nama = (args[0] || Object.keys(u.pokemon || {})[0] || '').trim();
        if (!nama || !(u.pokemon || {})[nama]) return m.reply('Belum punya pokemon. ' + P + 'catch dulu.');
        u.xp += 20; simpan();
        await m.reply(`🎯 *${nama}* dilatih! +20 XP`);
      } },
    battle: { name: 'battle-pokemon', alias: ['battle'], desc: 'Adu pokemon', usage: `${P}battle`, category: 'pokemon',
      async run({ m }) {
        const { u, simpan } = dompet(m);
        if (!Object.keys(u.pokemon || {}).length) return m.reply('Belum punya pokemon. ' + P + 'catch dulu.');
        const menang = Math.random() > 0.35;
        u.uang += menang ? 2500 : 0; u.xp += menang ? 50 : 10; simpan();
        await m.reply(menang ? `⚔️ MENANG! +${kur(2500)} · +50 XP` : '😵 Kalah. +10 XP, jangan menyerah!');
      } },
    raid: { name: 'raid', desc: 'Raid bersama', alias: ['joinraid'], usage: `${P}raid`, category: 'pokemon',
      async run({ m }) {
        const { u, simpan } = dompet(m);
        u.uang += 7000; u.xp += 90; simpan();
        await m.reply(`🐉 *RAID* selesai! +${kur(7000)} · +90 XP`);
      } },
    trade: { name: 'trade', desc: 'Tukar pokemon', usage: `${P}trade Pikachu`, category: 'pokemon',
      async run({ m, args }) {
        const { u, simpan } = dompet(m);
        const nama = (args[0] || '').trim();
        if (nama && (u.pokemon || {})[nama]) { delete u.pokemon[nama]; u.uang += 3000; simpan(); return m.reply(`🔄 *${nama}* ditukar. +${kur(3000)}`); }
        await m.reply('Contoh: ' + P + 'trade Pikachu');
      } },
    toppokemon: { name: 'toppokemon', desc: 'Pokemon paling langka hari ini', usage: `${P}toppokemon`, category: 'pokemon',
      async run({ m }) { await m.reply('🏆 *TOP POKEMON HARI INI*\n\n1. Mewtwo\n2. Rayquaza\n3. Gengar\n4. Dragonite\n5. Pikachu'); } },
    'inventory-pokemon': { name: 'inventory-pokemon', desc: 'Isi koleksi pokemon', alias: ['invpokemon'], usage: `${P}inventory-pokemon`, category: 'pokemon',
      async run({ m }) {
        const { u } = dompet(m);
        const p = Object.entries(u.pokemon || {});
        await m.reply('📕 *POKEDEX*\n\n' + (p.length ? p.map(([k, v]) => `• ${k} x${v}`).join('\n') : 'Kosong. Coba ' + P + 'catch'));
      } },
    'daily-pokemon': { name: 'daily-pokemon', desc: 'Hadiah pokemon harian', alias: ['event-pokemon'], usage: `${P}daily-pokemon`, category: 'pokemon',
      async run({ m }) {
        const { u, simpan } = dompet(m);
        if (u.terakhirPokemon && new Date(u.terakhirPokemon).toDateString() === new Date().toDateString()) return m.reply('Sudah klaim hari ini.');
        u.terakhirPokemon = Date.now(); u.uang += 1500; u.hatch = (u.hatch || 0) + 1; simpan();
        await m.reply(`🎁 Hadiah pokemon: +${kur(1500)} dan 1 telur! (${P}hatch)`);
      } },

    /* ---------- TRADING & CRYPTO ---------- */
    trading: { name: 'trading', desc: 'Menu trading kripto', alias: ['market'], usage: `${P}trading`, category: 'ekonomi',
      async run({ m }) {
        await m.reply(
          `📈 *TRADING & CRYPTO* (simulasi)\n\n` +
          `• ${P}signal — sinyal pasar hari ini\n` +
          `• ${P}spotbuy / ${P}spotsell <koin> <jumlah>\n` +
          `• ${P}long / ${P}short <koin> <jumlah>\n` +
          `• ${P}portfolio — saldo & posisi\n` +
          `• ${P}myorder · ${P}cancelorder · ${P}logs · ${P}stake · ${P}mystake · ${P}toptrader\n\n` +
          `_Harga simulasi, bukan uang sungguhan._`
        );
      } },
    signal: { name: 'signal', desc: 'Sinyal trading hari ini', usage: `${P}signal`, category: 'ekonomi',
      async run({ m }) {
        const k = ['BTC', 'ETH', 'SOL', 'BNB', 'DOGE'];
        await m.reply('📊 *SINYAL HARI INI*\n\n' + k.map(x => `• ${x}: ${acak(['BUY', 'WAIT', 'SELL'])} (${(Math.random() * 5 + 1).toFixed(1)}%)`).join('\n') + '\n\n_Simulasi, bukan saran investasi._');
      } },
    spotbuy: { name: 'spotbuy', desc: 'Beli koin (spot)', usage: `${P}spotbuy BTC 1000`, category: 'ekonomi',
      async run({ m, args }) {
        const [koin, jml] = [String(args[0] || 'BTC').toUpperCase(), parseInt(args[1], 10) || 0];
        const { u, simpan } = dompet(m);
        if (jml <= 0) return m.reply('Format: ' + P + 'spotbuy BTC 1000');
        if (u.uang < jml) return m.reply('Uang kurang: ' + kur(u.uang));
        u.uang -= jml; u.portfolio = u.portfolio || {}; u.portfolio[koin] = (u.portfolio[koin] || 0) + jml; simpan();
        await m.reply(`📈 Beli *${koin}* senilai ${kur(jml)} (spot)`);
      } },
    spotsell: { name: 'spotsell', desc: 'Jual koin (spot)', usage: `${P}spotsell BTC 1000`, category: 'ekonomi',
      async run({ m, args }) {
        const [koin, jml] = [String(args[0] || 'BTC').toUpperCase(), parseInt(args[1], 10) || 0];
        const { u, simpan } = dompet(m);
        const punya = (u.portfolio || {})[koin] || 0;
        if (!punya) return m.reply('Kamu tidak punya ' + koin);
        const jual = Math.min(jml || punya, punya), untung = Math.round(jual * (0.95 + Math.random() * 0.2));
        u.portfolio[koin] = punya - jual; if (!u.portfolio[koin]) delete u.portfolio[koin];
        u.uang += untung; simpan();
        await m.reply(`📉 Jual *${koin}* → +${kur(untung)}`);
      } },
    long: { name: 'long', desc: 'Posisi long', usage: `${P}long BTC 1000`, category: 'ekonomi', async run({ m, args }) { await ujiPosisi(m, args, 'LONG'); } },
    short: { name: 'short', desc: 'Posisi short', usage: `${P}short BTC 1000`, category: 'ekonomi', async run({ m, args }) { await ujiPosisi(m, args, 'SHORT'); } },
    portfolio: { name: 'portfolio', desc: 'Portofolio kripto', usage: `${P}portfolio`, category: 'ekonomi',
      async run({ m }) {
        const { u } = dompet(m);
        const p = Object.entries(u.portfolio || {});
        await m.reply(`💼 *PORTFOLIO*\n\n💰 Saldo: ${kur(u.uang)}\n\n` + (p.length ? p.map(([k, v]) => `• ${k}: ${kur(v)}`).join('\n') : 'Belum ada aset kripto.'));
      } },
    myorder: { name: 'myorder', desc: 'Riwayat order', usage: `${P}myorder`, category: 'ekonomi',
      async run({ m }) {
        const { u } = dompet(m);
        const o = u.order || [];
        await m.reply('🧾 *ORDER*\n\n' + (o.length ? o.slice(-8).map(x => `• ${x.id} ${x.jenis} ${x.koin} → ${x.pnl >= 0 ? '+' : ''}${kur(x.pnl)}`).join('\n') : 'Belum ada order.'));
      } },
    cancelorder: { name: 'cancelorder', desc: 'Batalkan semua order', usage: `${P}cancelorder`, category: 'ekonomi',
      async run({ m }) { const { u, simpan } = dompet(m); u.order = []; simpan(); await m.reply('🧾 Semua order dibatalkan.'); } },
    logs: { name: 'logs', desc: 'Log aktivitas trading', usage: `${P}logs`, category: 'ekonomi',
      async run({ m }) { const { u } = dompet(m); const o = (u.order || []).slice(-5); await m.reply('📜 *LOG*\n\n' + (o.length ? o.map(x => `• ${x.id} ${x.jenis} ${x.koin} ${x.pnl >= 0 ? '+' : ''}${kur(x.pnl)}`).join('\n') : 'Kosong.')); } },
    stake: { name: 'stake', desc: 'Staking koin', usage: `${P}stake BTC 500`, category: 'ekonomi',
      async run({ m, args }) {
        const koin = String(args[0] || 'BTC').toUpperCase(); const jml = parseInt(args[1], 10) || 0;
        const { u, simpan } = dompet(m);
        if (!jml) return m.reply('Format: ' + P + 'stake BTC 500');
        u.stake = u.stake || {}; u.stake[koin] = (u.stake[koin] || 0) + jml; simpan();
        await m.reply(`🥩 Stake ${koin} ${kur(jml)} (APY 12% simulasi)`);
      } },
    mystake: { name: 'mystake', desc: 'Lihat staking', usage: `${P}mystake`, category: 'ekonomi',
      async run({ m }) { const { u } = dompet(m); const s = Object.entries(u.stake || {}); await m.reply('🥩 *STAKING*\n\n' + (s.length ? s.map(([k, v]) => `• ${k}: ${kur(v)}`).join('\n') : 'Belum ada stake.')); } },
    toptrader: { name: 'toptrader', desc: 'Top trader', usage: `${P}toptrader`, category: 'ekonomi',
      async run({ m }) { await m.reply('🏆 *TOP TRADER*\n\n1. whale_eth\n2. moon_boy\n3. satsetking\n4. holderkuat\n5. kamu? (' + P + 'portfolio)'); } },
    exit: { name: 'exit-trading', alias: ['exittrade'], desc: 'Keluar dari posisi (tutup semua)', usage: `${P}exit-trading`, category: 'ekonomi',
      async run({ m }) { const { u, simpan } = dompet(m); const n = (u.order || []).length; u.order = []; simpan(); await m.reply(`🚪 ${n} posisi ditutup.`); } },
    /* FIX REQ-85: dulu memanggil `commands.spotbuy` -- variabel `commands` tidak
       ada di file ini -> ReferenceError. Sekarang memakai registry. */
    order: { name: 'order', hidden: true, desc: 'Order beli cepat (saham kripto)', usage: `${P}order BTC 1000`, category: 'ekonomi',
      async run({ sock, m, args, registry }) {
        const spotbuy = registry && registry.get ? registry.get('spotbuy') : null;
        if (!spotbuy) return m.reply('⚠️ Fitur order saham sedang tidak tersedia.');
        return spotbuy.run({ sock, m, args, registry });
      } },
    deposit: { name: 'deposit', desc: 'Deposit ke dompet bot', alias: ['deposit-help'], usage: `${P}deposit`, category: 'ekonomi',
      async run({ m }) { await m.reply(`💳 *DEPOSIT*\n\nHubungi owner untuk deposit uang bot.\nOwner: ${cfg.ownerName}\n\nSaldo saat ini bisa dicek ${P}balance.`); } },
    withdraw: { name: 'withdraw', desc: 'Tarik saldo', alias: ['tarik'], usage: `${P}withdraw 5000`, category: 'ekonomi',
      async run({ m, args }) {
        const jml = parseInt(args[0], 10) || 0;
        const { u, simpan } = dompet(m);
        if (!jml || jml > u.uang) return m.reply('Jumlah tidak valid atau saldo kurang.');
        u.uang -= jml; simpan();
        await m.reply(`💸 Penarikan *${kur(jml)}* diajukan ke owner.`);
      } },
    convert: { name: 'convert', desc: 'Konversi ke bank', usage: `${P}convert 1000`, category: 'ekonomi',
      async run({ m, args }) {
        const jml = parseInt(args[0], 10) || 0;
        const { u, simpan } = dompet(m);
        if (!jml || jml > u.uang) return m.reply('Jumlah tidak valid atau saldo kurang.');
        u.uang -= jml; u.bank += jml; simpan();
        await m.reply(`🏦 ${kur(jml)} dipindah ke bank.`);
      } },
    redeem: { name: 'redeem', hidden: true, desc: 'Tukar kode', alias: ['redeemcode'], usage: `${P}redeem KODE`, category: 'ekonomi',
      async run({ m, args }) {
        const kode = String(args[0] || '').toUpperCase();
        if (!kode) return m.reply('Format: ' + P + 'redeem <kode>');
        const d = db.load(); d.redeem = d.redeem || {};
        if (d.redeem[kode]) return m.reply('Kode sudah dipakai.');
        d.redeem[kode] = 1; const { u, simpan } = dompet(m);
        u.uang += 10000; simpan();
        await m.reply(`🎟️ Kode *${kode}* berhasil! +${kur(10000)}`);
      } },
    claim: { name: 'claim', desc: 'Klaim hadiah', usage: `${P}claim`, category: 'ekonomi',
      async run({ m }) {
        const { u, simpan } = dompet(m);
        if (u.klaimHarian && new Date(u.klaimHarian).toDateString() === new Date().toDateString()) return m.reply('Sudah klaim hari ini.');
        u.klaimHarian = Date.now(); u.uang += 2500; simpan();
        await m.reply(`🎁 Hadiah diklaim: +${kur(2500)}`);
      } },
    bio: { name: 'bio', desc: 'Atur bio profil bot', usage: `${P}bio <teks>`, category: 'user',
      async run({ m, args }) {
        const t = (args || []).join(' ').trim();
        if (!t) return m.reply('Format: ' + P + 'bio <teks>');
        const d = db.load(); d.bio = d.bio || {}; d.bio[String(m.sender).split('@')[0]] = t.slice(0, 120); db.save();
        await m.reply('📝 Bio disimpan.');
      } },
    saving: { name: 'saving', desc: 'Tabungan', usage: `${P}saving 1000`, category: 'ekonomi',
      async run({ m, args }) {
        const jml = parseInt(args[0], 10) || 0;
        const { u, simpan } = dompet(m);
        if (!jml || jml > u.uang) return m.reply('Format: ' + P + 'saving 1000 (saldo cukup)');
        u.uang -= jml; u.saving = (u.saving || 0) + jml; simpan();
        await m.reply(`🏦 Ditabung ${kur(jml)}. Total tabungan ${kur(u.saving)}`);
      } },
    point: { name: 'point', desc: 'Cek poin', category: 'user', usage: `${P}point`,
      async run({ m }) { const { u } = dompet(m); await m.reply(`⭐ Poin: *${u.xp}* (level ${u.level})`); } },
    referral: { name: 'referral', desc: 'Kode referral', category: 'user', usage: `${P}referral`,
      async run({ m }) { await m.reply(`🔗 Kode referral kamu: *${String(m.sender).split('@')[0]}*\nBagikan ke teman, kamu dapat bonus saat mereka ${cfg.prefix[0]}daftar.`); } },
    banding: { name: 'banding', desc: 'Ajukan banding (ban)', category: 'user', usage: `${P}banding alasan`,
      async run({ m, args }) { await m.reply('📨 Banding diajukan ke owner: ' + ((args || []).join(' ').slice(0, 100) || '-')); } },
    'buy-premium': { name: 'buyprem', alias: ['buy-premium'], desc: 'Beli premium', category: 'user', usage: `${P}buyprem`,
      async run({ m }) { await m.reply(`👑 *PREMIUM*\n\n1 hari — ${kur(2000)}\n7 hari — ${kur(10000)}\n30 hari — ${kur(25000)}\n\nHubungi owner: ${cfg.ownerName}`); } }
  }
};
