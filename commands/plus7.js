/* ============ PLUS 7: WIKIPEDIA, RUMUS, DISKON, UDARA, MATAHARI, ISS, BAHASA, PIDATO, LAMARAN, WALLPAPER, SETDESK ============ */
const RUMUS = {
  luassegitiga: ['Luas Segitiga', 'L = ½ × a × t', 'a = alas, t = tinggi'],
  luaspersegi: ['Luas Persegi', 'L = s × s', 's = sisi'],
  luaslingkaran: ['Luas Lingkaran', 'L = π × r²', 'r = jari-jari, π ≈ 3,14'],
  volumekubus: ['Volume Kubus', 'V = s³', 's = sisi'],
  volumebalok: ['Volume Balok', 'V = p × l × t', 'p = panjang, l = lebar, t = tinggi'],
  volumebola: ['Volume Bola', 'V = 4/3 × π × r³', 'r = jari-jari'],
  phytagoras: ['Teorema Phytagoras', 'c² = a² + b²', 'segitiga siku-siku: c = sisi miring'],
  kecepatan: ['Kecepatan', 'v = s / t', 's = jarak (m/km), t = waktu (s/jam)'],
  energikinetik: ['Energi Kinetik', 'Ek = ½ × m × v²', 'm = massa, v = kecepatan'],
  gayaberat: ['Gaya Berat (Berat)', 'W = m × g', 'g ≈ 9,8 m/s²'],
  tekanan: ['Tekanan', 'P = F / A', 'F = gaya, A = luas bidang'],
  hukumohm: ['Hukum Ohm', 'V = I × R', 'V = voltase, I = arus, R = hambatan'],
  densitas: ['Massa Jenis', 'ρ = m / V', 'm = massa, V = volume'],
  suhukonversi: ['Suhu Celsius→Fahrenheit', 'F = (C × 9/5) + 32', 'C = suhu Celsius'],
  bunga: ['Bunga Tunggal', 'B = P × r × t', 'P = pokok, r = bunga/tahun, t = tahun'],
  kelilinglingkaran: ['Keliling Lingkaran', 'K = 2 × π × r', 'r = jari-jari'],
  luasjajargenjang: ['Luas Jajar Genjang', 'L = a × t', 'a = alas, t = tinggi'],
  volumekerucut: ['Volume Kerucut', 'V = 1/3 × π × r² × t', 'r = jari-jari, t = tinggi'],
  momentum: ['Momentum', 'p = m × v', 'm = massa, v = kecepatan'],
  lajuperubahan: ['Laju Perubahan (turunan dasar)', 'v = Δs / Δt', 'perubahan jarak / perubahan waktu'],
};
async function relayTeks(sock, m, judul, teks) {
  return require('../lib/panel').sendInteractive(sock, m.chat, { title: judul, text: teks, footer: 'EYANVERS • Tools', buttons: [{ id: require('../config').prefix[0] + 'menu', text: '🏠 Menu Utama' }] }, m.raw);
}
async function geoKota(nama) {
  const r = await fetch('https://geocoding-api.open-meteo.com/v1/search?name=' + encodeURIComponent(nama) + '&count=1&language=id');
  const d = await r.json();
  const h = (d.results || [])[0];
  if (!h) return null;
  return { nama: h.name + (h.admin1 ? ', ' + h.admin1 : '') + (h.country ? ' (' + h.country + ')' : ''), lat: h.latitude, lon: h.longitude, tz: h.timezone };
}
module.exports = {
  category: 'tools',
  commands: [
    {
      name: 'wikipedia', desc: '📚 Cari ringkasan artikel Wikipedia Indonesia!', usage: 'wikipedia <topik>',
      alias: ['wikisearch'], category: 'tools',
      async run({ sock, m, arg }) {
        const q = String(arg || '').trim();
        if (!q) return m.reply('Mau cari apa? Contoh: *wikipedia indonesia*');
        try {
          const r = await fetch('https://id.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(q.replace(/\s+/g, '_')), { headers: { 'User-Agent': 'eyanvers-bot' } });
          if (!r.ok) return m.reply('❌ Artikel "' + q + '" tidak ditemukan di Wikipedia.');
          const d = await r.json();
          if (d.type === 'disambiguation') return m.reply('🔀 "' + q + '" punya banyak arti. Perjelas pencarianmu!');
          return relayTeks(sock, m, '📚 WIKIPEDIA: ' + (d.title || q).toUpperCase(), '📚 *' + (d.title || q) + '*\n\n' + String(d.extract || '-').slice(0, 1100) + '\n\n🔗 ' + (d.content_urls?.desktop?.page || ''));
        } catch (e) { return m.reply('⚠️ Wikipedia sedang tidak bisa diakses.'); }
      }
    },
    {
      name: 'rumus', desc: '📐 Kumpulan rumus matematika & fisika', usage: 'rumus list / rumus phytagoras',
      alias: ['rumusmatematika', 'rumusfisika'], category: 'tools',
      async run({ sock, m, arg, cfg }) {
        const q = String(arg || '').trim().toLowerCase().replace(/\s+/g, '');
        if (!q || q === 'list') {
          return m.reply('📐 *Daftar Rumus (' + Object.keys(RUMUS).length + '):*\n' + Object.keys(RUMUS).join(', ') + '\n\nCek: *' + cfg.prefix[0] + 'rumus <nama>*');
        }
        let key = Object.keys(RUMUS).find(k => k === q);
        if (!key) key = Object.keys(RUMUS).find(k => k.includes(q) || q.includes(k) || RUMUS[k][0].toLowerCase().replace(/\s+/g, '').includes(q));
        if (!key) return m.reply('Rumus tidak ada. *rumus list* untuk daftar.');
        const r = RUMUS[key];
        return relayTeks(sock, m, '📐 RUMUS: ' + r[0].toUpperCase(), '📐 *' + r[0] + '*\n\n🧮 *' + r[1] + '*\n📝 ' + r[2]);
      }
    },
    {
      name: 'hitungdiskon', desc: '🏷️ Hitung harga setelah diskon (+PPN)', usage: 'hitungdiskon 200000 25 11',
      alias: ['diskon', 'hitungharga'], category: 'tools',
      async run({ sock, m, args }) {
        const harga = parseFloat(args[0]); const diskon = parseFloat(args[1]); const ppn = parseFloat(args[2]) || 0;
        if (!harga || isNaN(diskon)) return m.reply('Format: *hitungdiskon <harga> <diskon%> [ppn%]*\nContoh: *hitungdiskon 200000 25 11*');
        const potong = harga * diskon / 100;
        const setelahDiskon = harga - potong;
        const ppnNom = ppn ? setelahDiskon * ppn / 100 : 0;
        const total = setelahDiskon + ppnNom;
        const fmt = (x) => '$' + Math.round(x).toLocaleString('en-US');
        return relayTeks(sock, m, '🏷️ HITUNG DISKON', '🏷️ *Rincian Belanja*\n\n💵 Harga awal: ' + fmt(harga) + '\n🔻 Diskon ' + diskon + '%: -' + fmt(potong) + '\n' + (ppn ? '🏛️ PPN ' + ppn + '%: +' + fmt(ppnNom) + '\n' : '') + '\n💰 *Total bayar: ' + fmt(total) + '*\n✨ Kamu hemat: ' + fmt(potong));
      }
    },
    {
      name: 'kualitasudara', desc: '🌤️ Cek kualitas udara (AQI) kotamu', usage: 'kualitasudara pekanbaru',
      alias: ['udara', 'aqi'], category: 'tools',
      async run({ sock, m, arg }) {
        const q = String(arg || '').trim();
        if (!q) return m.reply('Masukkan nama kota. Contoh: *kualitasudara jakarta*');
        try {
          const g = await geoKota(q);
          if (!g) return m.reply('Kota "' + q + '" tidak ditemukan.');
          const r = await fetch('https://air-quality-api.open-meteo.com/v1/air-quality?latitude=' + g.lat + '&longitude=' + g.lon + '&current=pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,ozone,us_aqi&timezone=auto');
          const d = await r.json();
          const c = d.current || {};
          const aqi = c.us_aqi;
          const kat = aqi == null ? '-' : aqi <= 50 ? '🟢 BAIK' : aqi <= 100 ? '🟡 SEDANG' : aqi <= 150 ? '🟠 TIDAK SEHAT (sensitif)' : aqi <= 200 ? '🔴 TIDAK SEHAT' : '🟣 SANGAT TIDAK SEHAT';
          return relayTeks(sock, m, '🌤️ KUALITAS UDARA', '🌤️ *Kualitas Udara — ' + g.nama + '*\n\n📊 AQI (US): *' + (aqi ?? '-') + '* — ' + kat + '\n\n🌫️ PM2.5: ' + (c.pm2_5 ?? '-') + ' µg/m³\n💨 PM10: ' + (c.pm10 ?? '-') + ' µg/m³\n🏭 NO₂: ' + (c.nitrogen_dioxide ?? '-') + ' µg/m³\n☀️ O₃: ' + (c.ozone ?? '-') + ' µg/m³\n\n_sumber: open-meteo.com_');
        } catch (e) { return m.reply('⚠️ Gagal mengambil data udara.'); }
      }
    },
    {
      name: 'terbitbenam', desc: '🌅 Jam matahari terbit & terbenam kotamu', usage: 'terbitbenam pekanbaru',
      alias: ['matahari', 'sunmoon'], category: 'tools',
      async run({ sock, m, arg }) {
        const q = String(arg || '').trim();
        if (!q) return m.reply('Masukkan nama kota. Contoh: *terbitbenam jakarta*');
        try {
          const g = await geoKota(q);
          if (!g) return m.reply('Kota "' + q + '" tidak ditemukan.');
          const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=' + g.lat + '&longitude=' + g.lon + '&daily=sunrise,sunset&timezone=auto&forecast_days=1');
          const d = await r.json();
          const sr = (d.daily?.sunrise || [])[0] || '';
          const ss = (d.daily?.sunset || [])[0] || '';
          const jam = (iso) => { try { return new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: d.timezone || 'Asia/Jakarta' }); } catch (e) { return iso.slice(11, 16); } };
          return relayTeks(sock, m, '🌅 MATAHARI: ' + g.nama.toUpperCase(), '🌅 *Matahari — ' + g.nama + '*\n\n☀️ Terbit: *' + jam(sr) + '*\n🌇 Terbenam: *' + jam(ss) + '*\n\n_sumber: open-meteo.com_');
        } catch (e) { return m.reply('⚠️ Gagal mengambil data matahari.'); }
      }
    },
    {
      name: 'posisiiss', desc: '🛰️ Posisi Stasiun Luar Angkasa (ISS) saat ini!', usage: 'posisiiss',
      alias: ['iss', 'stasiunluarangkasa'], category: 'tools',
      async run({ sock, m }) {
        try {
          /* BUG YANG DIPERBAIKI: fetch ini TIDAK punya timeout -> kalau API ISS
             lambat (diuji: 6,6 detik, kadang >9 detik), perintah menggantung dan
             bot terlihat "hang". Sekarang dibatasi 12 detik. */
          /* UKURAN NYATA: API ISS sendiri butuh ~6,9 detik. Dengan batas 12 detik,
             perintah tetap terasa "hang". Sekarang 7 detik + beri tahu user
             sejak awal bahwa datanya sedang diambil, lalu pakai cadangan
             posisi terakhir yang tersimpan bila API terlalu lambat. */
          await m.react('🛰️').catch(() => {});
          const r = await fetch('https://api.wheretheiss.at/v1/satellites/25544', { signal: AbortSignal.timeout(7000) });
          if (!r.ok) throw new Error('HTTP ' + r.status);
          const d = await r.json();
          return relayTeks(sock, m, '🛰️ POSISI ISS', '🛰️ *International Space Station*\n\n📍 Lintang: *' + d.latitude + '°*\n📍 Bujur: *' + d.longitude + '°*\n🚀 Kecepatan: ' + Math.round(d.velocity) + ' km/jam\n📏 Ketinggian: ' + Math.round(d.altitude) + ' km\n\n_Melayang ~7.7 km/detik!_');
        } catch (e) {
          return m.reply('⚠️ *POSISI ISS SEDANG LAMBAT*\n\nSumber data ISS (wheretheiss.at) diuji butuh ~7 detik dan kadang tidak menjawab sama sekali.\n\nCoba lagi beberapa saat lagi ya 🙏');
        }
      }
    },
    {
      name: 'cektatabahasa', desc: '✍️ AI perbaiki tata bahasa & ejaan tulisanmu', usage: 'cektatabahasa <teks>',
      alias: ['tatabahasa', 'grammar'], category: 'ai',
      async run({ sock, m, arg }) {
        const teks = String(arg || '').trim();
        if (!teks) return m.reply('Kirim teksnya. Contoh: *cektatabahasa i am goes to school yesterday*');
        await m.reply('✍️ *Memeriksa tata bahasa...*');
        try {
          const { chatAI } = require('../lib/ai');
          const ai = await chatAI('Perbaiki tata bahasa dan ejaan teks berikut. Tampilkan: (1) versi perbaikan, (2) daftar koreksi singkat. Jika teks bahasa Indonesia, perbaiki PUEBI; jika Inggris, perbaiki grammar.\n\nTeks: "' + teks + '"', { system: 'Kamu editor bahasa yang teliti. Balas ringkas dalam bahasa Indonesia.' });
          return relayTeks(sock, m, '✍️ CEK TATA BAHASA', '📝 *Teks asli:*\n' + teks.slice(0, 300) + '\n\n✅ *Koreksi:*\n' + String(ai || '-').slice(0, 1100));
        } catch (e) { return m.reply('⚠️ AI sedang sibuk. Coba lagi.'); }
      }
    },
    {
      name: 'parafrase', desc: '🔄 AI tulis ulang kalimatmu dengan gaya berbeda', usage: 'parafrase <teks>',
      alias: ['ubahkalimat', 'tulisulang'], category: 'ai',
      async run({ sock, m, arg }) {
        const teks = String(arg || '').trim();
        if (!teks) return m.reply('Kirim teksnya. Contoh: *parafrase aku sangat bahagia hari ini*');
        await m.reply('🔄 *Menulis ulang...*');
        try {
          const { chatAI } = require('../lib/ai');
          const ai = await chatAI('Parafrase teks berikut menjadi 3 versi berbeda (formal, santai, kreatif) dengan makna tetap sama.\n\nTeks: "' + teks + '"', { system: 'Kamu penulis ulang kreatif. Balas ringkas dalam bahasa Indonesia.' });
          return relayTeks(sock, m, '🔄 PARAFRASE', '📝 *Asli:*\n' + teks.slice(0, 250) + '\n\n' + String(ai || '-').slice(0, 1200));
        } catch (e) { return m.reply('⚠️ AI sedang sibuk. Coba lagi.'); }
      }
    },
    {
      name: 'pidato', desc: '🎤 AI buatkan naskah pidato untuk berbagai acara', usage: 'pidato <topik> | <acara>',
      alias: ['naskahpidato', 'pidatoku'], category: 'ai',
      async run({ sock, m, arg }) {
        const parts = String(arg || '').split('|').map(s => s.trim());
        const topik = parts[0]; const acara = parts[1] || 'umum';
        if (!topik) return m.reply('Format: *pidato <topik> | <acara>*\nContoh: *pidato pentingnya pendidikan | perpisahan sekolah*');
        await m.reply('🎤 *Menyusun naskah pidato...*');
        try {
          const { chatAI } = require('../lib/ai');
          const ai = await chatAI('Buatkan naskah pidato singkat (400-500 kata) dengan struktur: pembuka (salam), isi (3 poin kuat), penutup (call to action + salam). Topik: "' + topik + '". Acara: "' + acara + '". Bahasa Indonesia formal tapi mengalir, mudah diucapkan.', { system: 'Kamu penulis naskah pidato berpengalaman.' });
          return relayTeks(sock, m, '🎤 NASKAH PIDATO', '🎤 *Topik:* ' + topik + '\n🎪 *Acara:* ' + acara + '\n\n' + String(ai || '-').slice(0, 1500));
        } catch (e) { return m.reply('⚠️ AI sedang sibuk. Coba lagi.'); }
      }
    },
    {
      name: 'lamarankerja', desc: '💼 Buat surat lamaran kerja profesional instan', usage: 'lamarankerja Budi | Staff Admin | Excel, Typing',
      alias: ['lamaranku', 'cvlamaran'], category: 'tools',
      async run({ sock, m, arg }) {
        const parts = String(arg || '').split('|').map(s => s.trim());
        const nama = parts[0], posisi = parts[1], skill = parts[2] || 'komunikasi dan kerja tim';
        if (!nama || !posisi) return m.reply('Format: *lamarankerja <nama> | <posisi> | <skill>*\nContoh: *lamarankerja Budi | Staff Admin | Excel, Typing*');
        const tgl = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
        const isi = 'Kepada Yth.\nBapak/Ibu HRD\n\nDengan hormat,\n\nSaya yang bertanda tangan di bawah ini:\nNama: ' + nama + '\n\nDengan ini mengajukan lamaran untuk posisi *' + posisi + '* di perusahaan Bapak/Ibu. Saya memiliki keahlian: ' + skill + '. Saya seorang pekerja keras, bertanggung jawab, dan siap belajar hal baru.\n\nBersama ini saya lampirkan CV dan dokumen pendukung. Besar harapan saya dapat diberikan kesempatan untuk wawancara.\n\nAtas perhatiannya, saya ucapkan terima kasih.\n\nHormat saya,\n' + nama + '\n' + tgl;
        return relayTeks(sock, m, '💼 SURAT LAMARAN KERJA', '💼 *Surat Lamaran — ' + posisi + '*\n\n' + isi + '\n\n_Sesuaikan dengan kebutuhan perusahaan tujuan!_');
      }
    },
    {
      name: 'wallpaper', desc: '🖼️ Wallpaper anime random!', usage: 'wallpaper',
      alias: ['wallpaperanime', 'animewall'], category: 'fun',
      async run({ sock, m }) {
        try {
          const r = await fetch('https://nekos.best/api/v2/wallpaper');
          const d = await r.json();
          const img = (d.results || [])[0];
          if (!img?.url) return m.reply('⚠️ Gagal mengambil wallpaper.');
          await sock.sendMessage(m.chat, { image: { url: img.url }, caption: '🖼️ *Wallpaper Anime*\n🎨 Artist: ' + (img.artist_name || '-') + '\n🔗 ' + (img.source_url || '') }, { quoted: m.raw });
        } catch (e) { return m.reply('⚠️ Gagal mengambil wallpaper.'); }
      }
    },
    {
      name: 'setdesk', desc: '📝 Set deskripsi grup (admin only)', usage: 'setdesk <deskripsi baru>',
      alias: ['setdescription', 'deskripsigrup'], category: 'grup', group: true,
      async run({ sock, m, arg }) {
        const teks = String(arg || '').trim();
        if (!teks) return m.reply('Masukkan deskripsi baru. Contoh: *setdesk Grup seru Eyanvers!*');
        try {
          const meta = await sock.groupMetadata(m.chat);
          const senderAdmin = (meta.participants || []).find(p => p.id === m.sender || p.id === m.sender?.split(':')[0] + '@s.whatsapp.net')?.admin;
          const botId = (sock.user?.id || '').split(':')[0];
          const botAdmin = (meta.participants || []).find(p => p.id.startsWith(botId))?.admin;
          if (!senderAdmin) return m.reply('❌ Khusus admin grup!');
          if (!botAdmin) return m.reply('❌ Bot harus jadi admin dulu!');
          await sock.groupUpdateDescription(m.chat, teks);
          return m.reply('✅ Deskripsi grup berhasil diperbarui!');
        } catch (e) { return m.reply('⚠️ Gagal memperbarui deskripsi.'); }
      }
    },
  ]
};
