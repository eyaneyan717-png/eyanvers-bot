/* ============ PLUS 5: PSIKOLOG, PENGACARA, MEDITASI, GIZI, BMI ============ */
const GIZI = {
  nasi: ['Nasi Putih (100g)', 130, 2.7, 0.3, 28, 'Sumber energi utama, GI tinggi'],
  ayam: ['Ayam Goreng (100g)', 246, 19, 15, 8, 'Protein tinggi, lemak lumayan'],
  tempe: ['Tempe (100g)', 192, 20, 11, 8, 'Protein nabati murah & lengkap'],
  tahu: ['Tahu (100g)', 76, 8, 5, 2, 'Rendah kalori, kaya protein nabati'],
  telur: ['Telur (1 butir)', 78, 6, 5, 1, 'Protein sempurna, kolin untuk otak'],
  pisang: ['Pisang (1 buah)', 105, 1.3, 0.4, 27, 'Kalium tinggi, energi cepat'],
  apel: ['Apel (1 buah)', 95, 0.5, 0.3, 25, 'Serat tinggi, rendah kalori'],
  jeruk: ['Jeruk (1 buah)', 62, 1.2, 0.2, 15, 'Vitamin C tinggi'],
  alpukat: ['Alpukat (100g)', 160, 2, 15, 9, 'Lemak sehat, potasium'],
  brokoli: ['Brokoli (100g)', 34, 2.8, 0.4, 7, 'Serat & vitamin C, antioksidan'],
  wortel: ['Wortel (100g)', 41, 0.9, 0.2, 10, 'Beta-karoten untuk mata'],
  bayam: ['Bayam (100g)', 23, 2.9, 0.4, 4, 'Zat besi & folat'],
  salmon: ['Salmon (100g)', 208, 20, 13, 0, 'Omega-3 untuk jantung & otak'],
  lele: ['Lele Goreng (100g)', 229, 19, 16, 0, 'Protein murah, B12'],
  gandum: ['Roti Gandum (1 lembar)', 82, 4, 1, 14, 'Karbo kompleks, serat'],
  susu: ['Susu Sapi (240ml)', 122, 8, 5, 12, 'Kalsium untuk tulang'],
  yoghurt: ['Yoghurt (100g)', 59, 10, 0.7, 3.6, 'Probiotik untuk pencernaan'],
  kacang: ['Kacang Almond (28g)', 164, 6, 14, 6, 'Vitamin E, lemak baik'],
  kedelai: ['Susu Kedelai (240ml)', 80, 7, 4, 4, 'Alternatif laktosa, isoflavon'],
  rendang: ['Rendang Sapi (100g)', 193, 22, 11, 3, 'Protein tinggi, lemak lumayan'],
  gado: ['Gado-gado (1 porsi)', 295, 12, 15, 30, 'Lengkap: serat, protein, karbo'],
  sate: ['Sate Ayam (10 tusuk)', 250, 22, 12, 12, 'Protein tinggi, gula dari kecap'],
  bakso: ['Bakso (5 butir)', 180, 12, 8, 15, 'Protein sedang, sodium tinggi'],
  mie: ['Mie Instan (1 bungkus)', 380, 8, 14, 52, 'Tinggi kalori & sodium, sesekali saja'],
  bubur: ['Bubur Ayam (1 mangkuk)', 220, 14, 6, 28, 'Mudah dicerna, sarapan populer'],
  rujak: ['Rujak Buah (1 porsi)', 150, 2, 1, 36, 'Vitamin C tinggi, gula dari buah & bumbu'],
  es_teh: ['Es Teh Manis (1 gelas)', 90, 0, 0, 22, 'Gula tinggi, kurangi jika diet'],
  kopi: ['Kopi Susu (1 gelas)', 120, 3, 4, 18, 'Kafein ~80mg, gula dari susu kental'],
  soto: ['Soto Ayam (1 mangkuk)', 180, 15, 7, 15, 'Hangat, protein dari ayam'],
  pecel: ['Pecel Sayur (1 porsi)', 210, 9, 11, 24, 'Sayur + bumbu kacang, sehat!'],
  oncom: ['Oncom (100g)', 155, 12, 6, 13, 'Fermentasi kedelai, protein nabati'],
  sukun: ['Sukun (100g)', 103, 1, 0.3, 27, 'Pengganti nasi, kalium'],
  salak: ['Salak (100g)', 82, 0.8, 0.4, 21, 'Serat & vitamin A'],
  semangka: ['Semangka (100g)', 30, 0.6, 0.2, 8, 'Hidrasi tinggi (92% air)'],
  edamame: ['Edamame (100g)', 122, 12, 5, 10, 'Protein nabati, serat'],
};
async function relayTeks(sock, m, judul, teks) {
  const payload = { interactiveMessage: { header: { title: judul }, body: { text: teks }, footer: { text: 'EYANVERS • Layanan' }, nativeFlowMessage: { buttons: [{ name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '🏠 Menu Utama', id: require('../config').prefix[0] + 'menu' }) }] } } };
  return sock.relayMessage(m.chat, payload, {});
}
const medState = new Map();
module.exports = {
  category: 'tools',
  commands: [
    {
      name: 'psikolog', desc: '🧠 Curhat ke Psikolog Eyan — didengarkan & dibantu', usage: 'psikolog <keluhanmu>',
      alias: ['konselor', 'terapis'],
      category: 'ai',
      async run({ sock, m, arg }) {
        const isi = String(arg || '').trim();
        if (!isi) return m.reply('Mau cerita apa hari ini? Contoh: *psikolog aku merasa cemas terus*');
        await m.reply('🧠 *Psikolog Eyan mendengarkan...*');
        try {
          const { chatAI } = require('../lib/ai');
          const ai = await chatAI(isi, { system: 'Kamu "Psikolog Eyan" — pendengar empatik, hangat, dan tenang. Validasi perasaan mereka, ajak refleksi lembut, beri 2-3 langkah kecil yang realistis (teknik CBT sederhana, pernapasan, grounding 5-4-3-2-1). Jangan menghakimi, jangan mendiagnosis. Jika ada tanda bahaya (ingin menyakiti diri/sendiri), dorong untuk menghubungi layanan darurat 119, hotline psikologi, atau orang tepercaya SEGERA di awal balasan. Bahasa Indonesia akrab, maksimal 300 kata.' });
          return relayTeks(sock, m, '🧠 PSIKOLOG EYAN', '🧠 *Sesi Curhat*\n\n' + String(ai || 'Aku di sini untukmu.').slice(0, 1400) + '\n\n❤️ _Kamu tidak sendirian._');
        } catch (e) { return m.reply('⚠️ Psikolog Eyan sedang menenangkan diri. Coba lagi ya.'); }
      }
    },
    {
      name: 'pengacara', desc: '⚖️ Konsultasi hukum umum ke Pengacara Eyan', usage: 'pengacara <masalah hukummu>',
      alias: ['hukum', 'legal'],
      category: 'ai',
      async run({ sock, m, arg }) {
        const isi = String(arg || '').trim();
        if (!isi) return m.reply('Apa masalah hukummu? Contoh: *pengacara saya ditipu saat belanja online*');
        await m.reply('⚖️ *Pengacara Eyan mempelajari kasus...*');
        try {
          const { chatAI } = require('../lib/ai');
          const ai = await chatAI(isi, { system: 'Kamu "Pengacara Eyan" — konsultan hukum umum Indonesia yang komunikatif. Jelaskan dasar hukum yang relevan (UU/KUHP/KUHPerdata secara umum), hak-hak mereka, dan langkah praktis (somasi, lapor polisi, LBH, pengadilan). Gunakan bahasa awam. Selalu akhiri dengan disclaimer: ini informasi umum, bukan nasihat hukum resmi — untuk kasus serius konsultasikan ke pengacara/LBH terdaftar. Maksimal 300 kata.' });
          return relayTeks(sock, m, '⚖️ PENGACARA EYAN', '⚖️ *Konsultasi Hukum*\n\n' + String(ai || 'Coba jelaskan lebih detail.').slice(0, 1400) + '\n\n⚖️ _Informasi umum, bukan nasihat hukum resmi._');
        } catch (e) { return m.reply('⚠️ Pengacara Eyan sedang di pengadilan. Coba lagi.'); }
      }
    },
    {
      name: 'meditasi', desc: '🧘 Meditasi napas 4-7-8 — tenangkan diri', usage: 'meditasi / meditasi lanjut',
      alias: ['tenangkan', 'relaksasi'],
      category: 'fun',
      async run({ sock, m, args, db, cfg }) {
        const sub = (args[0] || '').toLowerCase();
        let st = medState.get(m.chat);
        if (sub === 'lanjut') {
          if (!st) return m.reply('Mulai dulu: *' + cfg.prefix[0] + 'meditasi*');
          st.siklus++;
          if (st.siklus > 4) {
            medState.delete(m.chat);
            db.user(m.sender).money += 30; db.saveNow();
            return sock.sendMessage(m.chat, { text: '🌸 *SESI SELESAI*\n\nKamu menyelesaikan 4 siklus napas 4-7-8.\n💗 Detak jantung lebih tenang, pikiran lebih jernih.\n💰 +$30 (ketenangan itu berharga)\n\n_Lakukan rutin sebelum tidur._' }, { quoted: m.raw });
          }
          const teks = '🧘 *SIKLUS ' + st.siklus + '/4*\n\n🌬️ *Tarik napas* hidung — 4 detik\n🤫 *Tahan* — 7 detik\n💨 *Buang* mulut — 8 detik\n\nRasakan tubuhmu rileks...\nKetik *' + cfg.prefix[0] + 'meditasi lanjut* setelah selesai.';
          return sock.sendMessage(m.chat, { text: teks }, { quoted: m.raw });
        }
        if (sub === 'selesai') { medState.delete(m.chat); return m.reply('🌸 Sesi meditasi dihentikan. Kapan pun butuh, aku di sini.'); }
        medState.set(m.chat, { siklus: 1 });
        return sock.sendMessage(m.chat, { text: '🧘 *MEDITASI 4-7-8*\n\nDuduk nyaman, mata nyaman, bahu turun.\n\n🌬️ *SIKLUS 1/4*\nTarik napas hidung — 4 detik\nTahan — 7 detik\nBuang mulut — 8 detik\n\nKetik *' + cfg.prefix[0] + 'meditasi lanjut* untuk siklus berikutnya.' }, { quoted: m.raw });
      }
    },
    {
      name: 'gizimakanan', desc: '🥗 Cek kalori & gizi makanan Indonesia', usage: 'gizimakanan nasi / gizimakanan list',
      alias: ['cekgizi', 'kalori'],
      category: 'tools',
      async run({ sock, m, arg, cfg }) {
        const q = String(arg || '').trim().toLowerCase().replace(/\s+/g, '_');
        if (!q || q === 'list') {
          return m.reply('🥗 *Database Gizi (35 makanan):*\n' + Object.keys(GIZI).join(', ') + '\n\nCek: *' + cfg.prefix[0] + 'gizimakanan <nama>*');
        }
        let key = Object.keys(GIZI).find(k => k === q || k.includes(q) || q.includes(k));
        if (!key) return m.reply('Makanan tidak ada di database. *gizimakanan list* untuk lihat.');
        const g = GIZI[key];
        return relayTeks(sock, m, '🥗 GIZI: ' + g[0].toUpperCase(), '🥗 *' + g[0] + '*\n\n🔥 Kalori: *' + g[1] + ' kkal*\n🥩 Protein: ' + g[2] + ' g\n🧈 Lemak: ' + g[3] + ' g\n🍞 Karbohidrat: ' + g[4] + ' g\n\n📝 ' + g[5] + '\n\n_Kebutuhan harian rata-rata: 2000 kkal_');
      }
    },
    {
      name: 'bbmi', desc: '⚖️ Hitung BMI/IMT & status berat badan', usage: 'bbmi 70 170',
      alias: ['hitungbmi', 'imt'],
      category: 'tools',
      async run({ sock, m, args }) {
        const berat = parseFloat(args[0]); const tinggi = parseFloat(args[1]);
        if (!berat || !tinggi) return m.reply('Format: *bbmi <berat kg> <tinggi cm>*\nContoh: *bbmi 70 170*');
        const t = tinggi / 100; const bmi = berat / (t * t);
        let kat, saran;
        if (bmi < 18.5) { kat = 'KURUS (Underweight)'; saran = 'Perbanyak protein & kalori sehat, konsultasi gizi jika perlu.'; }
        else if (bmi < 25) { kat = 'NORMAL ✅'; saran = 'Pertahankan! Pola makan seimbang & olahraga rutin.'; }
        else if (bmi < 30) { kat = 'GEMUK (Overweight)'; saran = 'Atur porsi, kurangi gula & gorengan, jalan kaki 30 menit/hari.'; }
        else { kat = 'OBESITAS'; saran = 'Konsultasi dokter/ahli gizi untuk program sehat yang aman.'; }
        return relayTeks(sock, m, '⚖️ KALKULATOR BMI', '⚖️ *Indeks Massa Tubuh*\n\n🏋️ Berat: ' + berat + ' kg\n📏 Tinggi: ' + tinggi + ' cm\n\n📊 BMI: *' + bmi.toFixed(1) + '*\n🏷️ Status: *' + kat + '*\n💡 ' + saran + '\n\n_Rentang BMI sehat Asia: 18.5 - 22.9_');
      }
    },
  ]
};
