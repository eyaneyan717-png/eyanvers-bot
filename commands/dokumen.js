'use strict';
/* ============================================================================
 * DOKUMEN — pembuat teks siap pakai: kwitansi, nota, surat izin, surat kuasa,
 * undangan, lamaran kerja, ucapan, caption jualan, bio, nama usaha.
 *
 * Semua dibuat dari template lokal (tanpa AI, tanpa API) → hasilnya instan dan
 * bentuknya konsisten. Tidak ada satu pun perintah "daftar menu" di sini.
 * ========================================================================== */
const cfg = require('../config');

const P = () => (cfg.prefix && cfg.prefix[0]) || '.';
const commands = {};
const GARIS = '────────────────────';
const angka = (x) => {
  const n = parseFloat(String(x == null ? '' : x).replace(/[^0-9.,-]/g, '').replace(/\.(?=\d{3}\b)/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : NaN;
};
const rp = (n) => 'Rp' + Math.round(Number(n) || 0).toLocaleString('id-ID');
const num = (n, d = 2) => Number(Number(n).toFixed(d)).toLocaleString('id-ID');
const pakai = (m, c) => m.reply(`Pakai: *${P()}${c}*`);
const sisa = (args, n) => args.slice(n).join(' ').trim();
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const tgl = (d = new Date()) => `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
const namaUser = (m) => (m.pushName || 'Pemilik').toString().slice(0, 40);
const C = (nama, desc, usage, alias, fn, contoh) => {
  commands[nama] = { name: nama, category: 'tools', desc, usage: P() + usage, alias: alias || [], contoh: contoh || '', async run(ctx) { return fn(ctx); } };
};

/* ============================= 1. KEUANGAN USAHA ========================== */

C('notajual', '🧮 Nota penjualan (beberapa item, total otomatis)', 'notajual 2x15000 1x25000', ['notapenjualan'], ({ m, args }) => {
  const item = args.filter(a => /^\d+[x*]\d+$/i.test(a));
  if (!item.length) return pakai(m, 'notajual 2x15000 1x25000');
  let total = 0;
  const baris = item.map(a => {
    const [q, h] = a.toLowerCase().split(/[x*]/).map(Number);
    const sub = q * h;
    total += sub;
    return `• ${q} × ${rp(h)} = ${rp(sub)}`;
  });
  return m.reply(`🧮 *NOTA PENJUALAN*\n${GARIS}\n${baris.join('\n')}\n${GARIS}\n` +
    `Total : *${rp(total)}*\n\nTerima kasih 🙏\n${tgl()}`);
}, '2x15000 1x25000');



C('cicilantabel', '📋 Tabel cicilan bulanan (anuitas) 5 baris pertama', 'cicilantabel 12000000 12 6', ['tabelcicilan'], ({ m, args }) => {
  const pokok = angka(args[0]), bulan = angka(args[1]), bunga = angka(args[2]);
  if (![pokok, bulan].every(Number.isFinite) || bulan < 1) return pakai(m, 'cicilantabel 12000000 12 6');
  const b = (Number.isFinite(bunga) ? bunga : 0) / 100 / 12;
  const angsuran = b === 0 ? pokok / bulan : (pokok * b) / (1 - Math.pow(1 + b, -bulan));
  let sisaPokok = pokok;
  const baris = [];
  for (let i = 1; i <= Math.min(bulan, 5); i++) {
    const bungaRp = sisaPokok * b;
    const pokokRp = angsuran - bungaRp;
    sisaPokok -= pokokRp;
    baris.push(`${i}. ${rp(angsuran)} → pokok ${rp(pokokRp)} · bunga ${rp(bungaRp)} · sisa ${rp(Math.max(sisaPokok, 0))}`);
  }
  return m.reply(`📋 *TABEL CICILAN*\n${GARIS}\n` +
    `Pokok ${rp(pokok)} · ${num(bulan, 0)} bulan · bunga ${num(Number.isFinite(bunga) ? bunga : 0, 2)}%/tahun\n` +
    `Angsuran : *${rp(angsuran)}/bulan*\n\n${baris.join('\n')}` +
    (bulan > 5 ? `\n… total ${num(bulan, 0)} bulan` : ''));
}, '12000000 12 6');

/* =========================== 2. SURAT & KETERANGAN ======================== */
const kopSurat = (judul) => `${judul}\n${'='.repeat(28)}`;

C('suratizin', '📝 Surat izin tidak masuk kerja/sekolah', 'suratizin sakit 2', ['izinsurat'], ({ m, args }) => {
  const alasan = String(args[0] || 'sakit');
  const hari = /^\d+$/.test(String(args[1] || '')) ? Number(args[1]) : 1;
  const mulai = new Date();
  const akhir = new Date(Date.now() + (hari - 1) * 864e5);
  return m.reply(kopSurat('📝 *SURAT IZIN TIDAK MASUK*') +
    `\n\n${tgl()}\n\nKepada Yth.\nPimpinan / Wali Kelas\n\n` +
    `Dengan hormat,\nSaya yang bertanda tangan di bawah ini:\n` +
    `Nama : ${namaUser(m)}\nAlamat : ……………………\n\n` +
    `Memberitahukan bahwa saya tidak dapat hadir pada tanggal ${tgl(mulai)}` +
    (hari > 1 ? ` sampai ${tgl(akhir)}` : '') + ` (${hari} hari) dikarenakan *${alasan}*.\n\n` +
    `Demikian surat izin ini saya buat dengan sebenarnya. Atas perhatiannya saya ucapkan terima kasih.\n\n` +
    `Hormat saya,\n\n\n(${namaUser(m)})`);
}, 'sakit 2');

C('suratkuasa', '✍️ Surat kuasa sederhana', 'suratkuasa ambil bpkb motor', ['kuasa'], ({ m, args }) => {
  const keperluan = sisa(args, 0) || 'mengambil dokumen';
  return m.reply(kopSurat('✍️ *SURAT KUASA*') +
    `\n\nYang bertanda tangan di bawah ini:\n` +
    `Nama : ${namaUser(m)}\nNIK : ……………………\nAlamat : ……………………\n\n` +
    `Dengan ini memberikan kuasa kepada:\nNama : ……………………\nNIK : ……………………\n\n` +
    `Untuk keperluan: *${keperluan}*.\n\n` +
    `Demikian surat kuasa ini dibuat untuk dipergunakan sebagaimana mestinya.\n\n` +
    `${tgl()}\n\nPemberi kuasa,\n\n\n(${namaUser(m)})`);
}, 'ambil bpkb motor');

C('suratjual', '🤝 Surat pernyataan jual beli sederhana', 'suratjual motor 8000000', ['suratbeli'], ({ m, args }) => {
  const barang = String(args[0] || 'barang');
  const harga = angka(args[1]);
  if (!Number.isFinite(harga)) return pakai(m, 'suratjual motor 8000000');
  return m.reply(kopSurat('🤝 *SURAT JUAL BELI*') +
    `\n\nPada hari ini, ${tgl()}, telah terjadi jual beli:\n\n` +
    `Barang : ${barang}\nHarga : *${rp(harga)}*\n` +
    `Penjual : ……………………\nPembeli : ${namaUser(m)}\n\n` +
    `Pembeli menyatakan telah menerima barang dalam keadaan baik dan penjual telah menerima uang sejumlah tersebut di atas.\n\n` +
    `Penjual,\n\n\n(…………)\n\nPembeli,\n\n\n(${namaUser(m)})` +
    `\n\n⚠️ Untuk kendaraan: lampirkan STNK, BPKB, dan cek pajak/ban.`);
}, 'motor 8000000');

C('ketusaha', '🏪 Surat keterangan usaha (untuk pinjaman/verifikasi)', 'ketusaha warung sembako 2020', ['sku'], ({ m, args }) => {
  const usaha = sisa(args, 0).replace(/\b(19|20)\d{2}\b/, '').trim() || 'usaha dagang';
  const tahun = (sisa(args, 0).match(/\b(19|20)\d{2}\b/) || [''])[0] || '…………';
  return m.reply(kopSurat('🏪 *SURAT KETERANGAN USAHA*') +
    `\n\nYang bertanda tangan di bawah ini menerangkan bahwa:\n` +
    `Nama : ${namaUser(m)}\nAlamat : ……………………\n\n` +
    `Benar memiliki dan menjalankan usaha *${usaha}* sejak tahun ${tahun}, ` +
    `berlokasi di …………………… dan masih berjalan sampai dengan surat ini dibuat.\n\n` +
    `Surat keterangan ini dibuat untuk keperluan administrasi.\n\n` +
    `${tgl()}\n\nHormat kami,\n\n\n(${namaUser(m)})`);
}, 'warung sembako 2020');

C('cvmini', '📑 Riwayat hidup ringkas (CV teks)', 'cvmini Budi Santoso 25 lulusan smk', ['riwayathidup'], ({ m, args }) => {
  const nama = String(args[0] || namaUser(m)) + (String(args[1] || '').match(/^\d+$/) && Number(args[1]) < 80 ? '' : ' ' + (args[1] || ''));
  const umur = args.find(a => /^\d{1,2}$/.test(a)) || '…';
  const tentang = args.filter(a => !/^\d{1,2}$/.test(a)).slice(2).join(' ') || 'jelaskan keahlian utamamu di sini';
  return m.reply(`📑 *RIWAYAT HIDUP*\n${GARIS}\n` +
    `Nama : ${nama.trim()}\nUmur : ${umur} tahun\nAlamat : ……………………\n` +
    `Telepon : ……………………\nEmail : ……………………\n\n` +
    `*TENTANG*\n${tentang}\n\n` +
    `*PENDIDIKAN*\n• … (tahun–tahun)\n\n` +
    `*PENGALAMAN*\n• … (jabatan, tahun–tahun)\n\n` +
    `*KEAHLIAN*\n• …\n\n*REFERENSI*\n• …`);
}, 'Budi Santoso 25 lulusan smk');

C('lamaran', '💼 Surat lamaran kerja siap isi', 'lamaran operator produksi PT Maju', ['suratlamaran'], ({ m, args }) => {
  const posisi = sisa(args, 0) || 'posisi yang ditawarkan';
  return m.reply(kopSurat('💼 *SURAT LAMARAN KERJA*') +
    `\n\n${tgl()}\n\nKepada Yth.\nHRD / Pimpinan Perusahaan\n\n` +
    `Dengan hormat,\nBerdasarkan informasi lowongan kerja, saya:\n` +
    `Nama : ${namaUser(m)}\nUmur : … tahun\nPendidikan : …\nAlamat : …\n\n` +
    `Mengajukan lamaran untuk posisi *${posisi}*. Saya memiliki kemampuan yang relevan, ` +
    `mampu bekerja dalam tim, dan bersedia mengikuti proses seleksi.\n\n` +
    `Sebagai bahan pertimbangan, saya lampirkan CV, fotokopi KTP, ijazah, dan sertifikat pendukung.\n\n` +
    `Besar harapan saya untuk dapat bergabung. Terima kasih.\n\n` +
    `Hormat saya,\n\n\n(${namaUser(m)})`);
}, 'operator produksi PT Maju');

C('resign', '👋 Surat pengunduran diri', 'resign kesempatan karier baru 30', ['undurdir'], ({ m, args }) => {
  const alasan = sisa(args, 0).replace(/\b\d+\b/g, '').trim() || 'alasan pribadi';
  const hari = Number((sisa(args, 0).match(/\b\d{1,2}\b/) || [30])[0]) || 30;
  return m.reply(kopSurat('👋 *SURAT PENGUNDURAN DIRI*') +
    `\n\n${tgl()}\n\nKepada Yth.\nPimpinan\n\n` +
    `Dengan hormat,\nSaya yang bertanda tangan di bawah ini:\nNama : ${namaUser(m)}\nJabatan : ……………………\n\n` +
    `Menyampaikan pengunduran diri dari perusahaan efektif ${hari} hari sejak surat ini ` +
    `dikarenakan *${alasan}*. Saya akan menyelesaikan serah terima pekerjaan dan tanggung jawab dengan sebaik-baiknya.\n\n` +
    `Saya berterima kasih atas kesempatan dan pengalaman selama bekerja di sini.\n\n` +
    `Hormat saya,\n\n\n(${namaUser(m)})`);
}, 'kesempatan karier baru 30');

C('beritaacara', '📌 Berita acara serah terima', 'beritaacara serah terima kunci rumah 1', ['ba'], ({ m, args }) => {
  const isi = sisa(args, 0) || 'serah terima barang';
  return m.reply(kopSurat('📌 *BERITA ACARA*') +
    `\n\nPada hari ini, ${tgl()}, telah dilaksanakan *${isi}*.\n\n` +
    `Pihak Pertama : ${namaUser(m)}\nPihak Kedua : ……………………\n\n` +
    `Keadaan barang/pekerjaan: …………………………\n` +
    `Catatan: …………………………\n\n` +
    `Demikian berita acara ini dibuat dengan sebenarnya untuk dipergunakan sebagaimana mestinya.\n\n` +
    `Pihak Pertama,\n\n\n(${namaUser(m)})\n\nPihak Kedua,\n\n\n(…………)   `);
}, 'serah terima kunci rumah 1');

/* ============================== 3. UNDANGAN ============================== */
const undangan = (judul, acara, defaultAcara) => ({ m, args }) => {
  const nama = args[0] || 'Keluarga';
  const mata = sisa(args, 1) || defaultAcara;
  const waktu = TrackJam(args);
  return m.reply(`💌 *${judul}*\n${GARIS}\n` +
    `Assalamu'alaikum warahmatullahi wabarakatuh\n\n` +
    `Dengan memohon rahmat Allah, kami mengundang Bapak/Ibu/Saudara untuk hadir pada acara *${mata}*` +
    (nama ? ` dari keluarga *${nama}*` : '') + `.\n\n` +
    `🗓 Hari/tanggal : ${waktu.hari}, ${tgl(waktu.tanggal)}\n` +
    `🕐 Waktu : ${waktu.jam}\n📍 Tempat : …………………………\n\n` +
    `Merupakan suatu kebahagiaan bagi kami apabila Bapak/Ibu/Saudara berkenan hadir.\n\n` +
    `Wassalamu'alaikum warahmatullahi wabarakatuh\n\nHormat kami,\n${nama}`);
};
function TrackJam(args) {
  const jam = String(args.find(a => /^\d{1,2}[.:]\d{2}$/.test(a)) || '09.00');
  const tglArg = String(args.find(a => /^\d{1,2}\/\d{1,2}(\/\d{2,4})?$/.test(a)) || '');
  let tanggal = new Date(Date.now() + 7 * 864e5);
  if (tglArg) {
    const [d, bl, th] = tglArg.split('/').map(Number);
    tanggal = new Date(th ? (th < 100 ? 2000 + th : th) : new Date().getFullYear(), bl - 1, d);
  }
  const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  return { jam, tanggal, hari: HARI[tanggal.getDay()] };
}

C('undanganwalimah', '💌 Undangan walimah/pernikahan', 'undanganwalimah keluarga budi walimah 12/12/2026 09.00', ['walimah'], undangan('UNDANGAN WALIMAH', 'walimah', 'walimah pernikahan'), 'keluarga budi walimah 12/12/2026 09.00');
C('undangansyukuran', '💌 Undangan syukuran/tasyakuran', 'undangansyukuran keluarga ani syukuran 05/01/2027 10.00', ['syukuran'], undangan('UNDANGAN SYUKURAN', 'syukuran', 'acara syukuran'), 'keluarga ani syukuran 05/01/2027 10.00');
C('undangantahlil', '💌 Undangan tahlilan/yasinan', 'undangantahlil keluarga hasan tahlil 3/1/2027 19.30', [], undangan('UNDANGAN TAHLIL', 'tahlil', 'tahlilan 3 hari'), 'keluarga hasan tahlil 3/1/2027 19.30');

/* ============================== 4. UCAPAN ================================ */
const ucapan = (judul, isi) => ({ m, args }) => {
  const untuk = sisa(args, 0) || 'kamu';
  return m.reply(`${judul}\n${GARIS}\nUntuk: *${untuk}*\n\n${isi(untuk)}`);
};
C('ucapanultah', '🎂 Ucapan ulang tahun siap kirim', 'ucapanultah Budi', [], ucapan('🎂 *SELAMAT ULANG TAHUN*',
  (u) => `Selamat ulang tahun, ${u}! 🎉\nSemoga panjang umur, sehat selalu, rezekinya lancar, dan semua doa baikmu dikabulkan. Terima kasih sudah jadi teman yang menyenangkan.`), 'Budi');
C('ucapanwisuda', '🎓 Ucapan wisuda', 'ucapanwisuda Sari', ['wisuda'], ucapan('🎓 *SELAMAT WISUDA*',
  (u) => `Selamat ${u}! Perjuangan panjang akhirnya terbayar. Gelar ini bukan akhir, tapi pintu ke perjalanan berikutnya. Semoga ilmunya berkah dan bermanfaat.`), 'Sari');
C('ucapannikah', '💐 Ucapan pernikahan', 'ucapannikah Rina', ['ucapannikah'], ucapan('💐 *SELAMAT MENIKAH*',
  (u) => `Barakallahu lakuma wa baraka 'alaikuma wa jama'a bainakuma fii khair.\n\nSelamat menempuh hidup baru, ${u}! Semoga menjadi keluarga sakinah, mawaddah, warahmah sampai akhir hayat.`), 'Rina');
C('ucapansakit', '🤍 Ucapan untuk yang sedang sakit', 'ucapansakit Pak Anwar', ['cepersembuh'], ucapan('🤍 *LEKAS SEMBUH*',
  (u) => `${u}, semoga sakitnya jadi penghapus dosa dan segera diganti kesehatan. Istirahat yang cukup, jangan lupa minum obat. Kami doakan cepat pulih.`), 'Pak Anwar');
C('ucapanduka', '🕊️ Ucapan belasungkawa', 'ucapanduka keluarga Pak Ali', ['takziah'], ucapan('🕊️ *TURUT BERDUKA CITA*',
  (u) => `Innalillahi wa inna ilaihi raji'un.\n\nTurut berduka cita sedalam-dalamnya untuk ${u}. Semoga almarhum/almarhumah diampuni segala dosanya, diterima amal ibadahnya, dan keluarga diberi kesabaran.`), 'keluarga Pak Ali');

/* ========================= 5. JUALAN & BRANDING =========================== */
C('captionjualan', '🛍️ Caption jualan siap posting', 'captionjualan baju gamis 85000 diskon', ['caption'], ({ m, args }) => {
  const produk = String(args[0] || 'produk') + (args[1] && !/^\d+$/.test(args[1]) ? ' ' + args[1] : '');
  const harga = angka(args.find(a => /^\d{4,}$/.test(a)) || NaN);
  const promo = /diskon|promo|murah/i.test(sisa(args, 0));
  return m.reply(`🛍️ *CAPTION JUALAN*\n${GARIS}\n` +
    `✨ ${produk.toUpperCase()} ✨\n\n` +
    (promo ? `🔥 PROMO TERBATAS!\n` : '') +
    `✅ Kualitas premium, jahitan rapi\n✅ Ready stock, bisa COD\n✅ Cocok untuk harian & acara\n\n` +
    (Number.isFinite(harga) ? `💰 Harga: *${rp(harga)}*\n` : `💰 Harga: …\n`) +
    `📩 Order: chat/WA sekarang\n🚚 Kirim ke seluruh Indonesia\n\n` +
    `#${produk.replace(/\s+/g, '').toLowerCase()} #onlineshop #ready stock #promo`);
}, 'baju gamis 85000 diskon');

C('deskripsiproduk', '📦 Deskripsi produk e-commerce (poin + spesifikasi)', 'deskripsiproduk tumbler 500ml stainless', [], ({ m, args }) => {
  const produk = sisa(args, 0) || 'produk';
  return m.reply(`📦 *DESKRIPSI PRODUK*\n${GARIS}\n*${produk.toUpperCase()}*\n\n` +
    `Kenapa harus pilih produk ini?\n` +
    `• Bahan berkualitas, awet dipakai harian\n• Desain simpel, cocok untuk hadiah\n` +
    `• Sudah dicek sebelum dikirim (no cacat)\n• Garansi tukar bila rusak saat pengiriman\n\n` +
    `*SPESIFIKASI*\n• Ukuran : …\n• Bahan : …\n• Warna : …\n• Berat : … gram\n• Isi paket : 1 pcs\n\n` +
    `*CATATAN*\nWarna bisa sedikit berbeda karena cahaya saat foto.\n\n` +
    `📩 Pertanyaan? chat kami, dibalas cepat.`);
}, 'tumbler 500ml stainless');

C('bioig', '📸 Bio Instagram/kreator (beberapa gaya)', 'bioig kopi pekanbaru', [], ({ m, args }) => {
  const tema = sisa(args, 0) || 'kopi Pekanbaru';
  return m.reply(`📸 *BIO SIAP PAKAI* untuk “${tema}”\n${GARIS}\n` +
    `1. Profesional\n${tema} · open order\n📍 Pekanbaru\n📩 DM untuk kerja sama\n\n` +
    `2. Santai\n☕ ${tema}\nsuka ngopi, suka ngobrol\nDM aja yuk ✉️\n\n` +
    `3. Jualan\n${tema.toUpperCase()} 🛍️\n✅ ready stock · ✅ COD\n🚚 kirim seluruh Indonesia\n👇 order lewat DM\n\n` +
    `4. Kreator\n${tema} 🎬\nreview jujur tiap minggu\nkolab? kirim DM 📩`);
}, 'kopi pekanbaru');

C('namausaha', '🏷️ Ide nama usaha dari kata kunci', 'namausaha kopi', ['brand'], ({ m, args }) => {
  const dasar = String(args[0] || 'usaha').toLowerCase();
  const kap = dasar.charAt(0).toUpperCase() + dasar.slice(1);
  const ide = [
    `${kap} ${['Kita', 'Rasa', 'Asli', 'Lokal', 'Nusantara'][0]}`,
    `${kap}Hub`, `${kap} Nusa`, `Kedai ${kap}`, `${kap} ${['Jaya', 'Makmur', 'Sejahtera'][0]}`,
    `${kap}Karya`, `Rumah ${kap}`, `${kap} ${['Corner', 'Point', 'Station'][0]}`
  ];
  return m.reply(`🏷️ *IDE NAMA USAHA*\n${GARIS}\n${ide.map((n, i) => `${i + 1}. ${n}`).join('\n')}\n\n` +
    `Tips: cek ketersediaan nama di Instagram & Google dulu, ` +
    `hindari nama yang terlalu mirip brand besar.`);
}, 'kopi');

C('slogan', '📣 Slogan & tagline dari kata kunci', 'slogan kopi', ['tagline'], ({ m, args }) => {
  const tema = sisa(args, 0) || 'produk';
  return m.reply(`📣 *SLOGAN*\n${GARIS}\n` +
    `• ${tema}, rasanya beda\n• ${tema} pilihan, hati senang\n` +
    `• Sehari tanpa ${tema}, hampa rasanya\n• ${tema} asli, tanpa drama\n` +
    `• Dari kami untuk kamu: ${tema}\n\n` +
    `Pilih yang paling gampang diingat & diucapkan — itu yang menang.`);
}, 'kopi');

C('checklist', '✅ Checklist teks siap centang (dari koma)', 'checklist bawa kunci,dompet,hp', ['daftarperiksa'], ({ m, args }) => {
  const item = sisa(args, 0).split(/[,;]+/).map(s => s.trim()).filter(Boolean);
  if (!item.length) return pakai(m, 'checklist bawa kunci,dompet,hp');
  return m.reply(`✅ *CHECKLIST* (${item.length} item)\n${GARIS}\n` +
    item.map((t, i) => `⬜ ${i + 1}. ${t}`).join('\n') +
    `\n\nCopy pesan ini, ganti ⬜ jadi ✅ setelah beres.`);
}, 'bawa kunci,dompet,hp');

C('sop', '🧭 SOP singkat / langkah kerja (dari koma)', 'sop buka toko,nyalakan lampu,hitung kas', ['langkahkerja'], ({ m, args }) => {
  const langkah = sisa(args, 0).split(/[,;]+/).map(s => s.trim()).filter(Boolean);
  if (!langkah.length) return pakai(m, 'sop buka toko,nyalakan lampu,hitung kas');
  return m.reply(`🧭 *SOP / LANGKAH KERJA*\n${GARIS}\n` +
    langkah.map((t, i) => `${i + 1}. ${t}`).join('\n') +
    `\n\n💡 Tempel di tempat kerja supaya tidak ada langkah yang terlewat.`);
}, 'buka toko,nyalakan lampu,hitung kas');

C('cepatjam', '⏱️ Jam berapa setelah N menit/jam dari sekarang', 'cepatjam 90', ['tambahjam'], ({ m, args }) => {
  const n = angka(args[0]);
  const satuan = /jam|h\b/i.test(sisa(args, 0)) ? 'jam' : 'menit';
  if (!Number.isFinite(n)) return pakai(m, 'cepatjam 90');
  const ms = satuan === 'jam' ? n * 3600e3 : n * 60e3;
  const d = new Date(Date.now() + ms);
  return m.reply(`⏱️ *HITUNG JAM*\n${GARIS}\n` +
    `Sekarang : ${new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}\n` +
    `Ditambah : ${num(n, 0)} ${satuan}\n` +
    `Jadi : *${d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}* ` +
    `(${d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' })})`);
}, '90');

module.exports = { category: 'tools', commands, __jumlah: Object.keys(commands).length };
