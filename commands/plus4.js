/* ============ PLUS 4: 10 TOOLS BARU ============ */
const OBAT = {
  parasetamol: { gol: 'Analgesik-antipiretik', guna: 'Menurunkan demam, meredakan nyeri ringan', dosis: 'Dewasa 500-1000 mg tiap 6-8 jam (maks 4 g/hari)', efek: 'Jarang; mual ringan', ingat: 'Hindari alkohol. Batasi pada gangguan hati.' },
  amoksisilin: { gol: 'Antibiotik (penisilin)', guna: 'Infeksi bakteri: tenggorokan, telinga, saluran napas', dosis: 'Dewasa 500 mg tiap 8 jam, 5-7 hari', efek: 'Diare, ruam, alergi', ingat: 'HARUS resep dokter. Habiskan dosisnya!' },
  ibuprofen: { gol: 'NSAID (antiinflamasi)', guna: 'Nyeri, peradangan, demam', dosis: 'Dewasa 200-400 mg tiap 6-8 jam sesudah makan', efek: 'Iritasi lambung, pusing', ingat: 'Jangan pada maag aktif / gagal ginjal. Hindari jangka panjang.' },
  omeprazol: { gol: 'Penghambat pompa proton', guna: 'Maag, asam lambung naik, tukak lambung', dosis: 'Dewasa 20 mg sebelum sarapan', efek: 'Sakit kepala, perut kembung', ingat: 'Konsultasi dokter jika >14 hari.' },
  ctm: { gol: 'Antihistamin', guna: 'Alergi, gatal, biduran, pilek alergi', dosis: 'Dewasa 4 mg tiap 8 jam', efek: 'Mengantuk berat', ingat: 'Jangan nyetir/operasi mesin setelah minum.' },
  loratadin: { gol: 'Antihistamin non-mengantuk', guna: 'Alergi, urtikaria, rhinitis', dosis: 'Dewasa 10 mg 1x sehari', efek: 'Mulut kering ringan', ingat: 'Aman untuk aktivitas; konsultasi pada hamil.' },
  metformin: { gol: 'Antidiabetes (biguanida)', guna: 'Menurunkan gula darah tipe 2', dosis: 'Dosis awal 500 mg 2x sehari sesudah makan', efek: 'Mual, diare, kembung', ingat: 'WAJIB resep & kontrol dokter. Hindari alkohol.' },
  amlodipin: { gol: 'Penghambat kalsium (antihipertensi)', guna: 'Tekanan darah tinggi', dosis: '5 mg 1x sehari (maks 10 mg)', efek: 'Bengkak kaki, wajah merah, pusing', ingat: 'Jangan berhenti mendadak tanpa dokter.' },
  salbutamol: { gol: 'Bronkodilator', guna: 'Sesak asma, PPOK', dosis: 'Inhalasi 1-2 semprot saat sesak', efek: 'Jantung berdebar, gemetar', ingat: 'Segera ke dokter jika sesak memburuk.' },
  azitromisin: { gol: 'Antibiotik (makrolida)', guna: 'Infeksi saluran napas, kulit, kelamin', dosis: '500 mg 1x sehari, 3 hari (sesuai dokter)', efek: 'Mual, diare, nyeri perut', ingat: 'Resep dokter. Jangan digabung antasida berdekatan.' },
  ranitidin: { gol: 'Antihistamin H2', guna: 'Maag, asam lambung (banyak sudah ditarik, pakai omeprazol)', dosis: '—', efek: 'Pusing, sembelit', ingat: 'Banyak negara menarik ranitidin — utamakan omeprazol.' },
  antangin: { gol: 'Herbal kombinasi', guna: 'Masuk angin, mual, kembung', dosis: 'Sesuai kemasan', efek: 'Mengantuk (ada CTM)', ingat: 'Baca komposisi; hindari jika alergi.' },
  oralit: { gol: 'Rehidrasi oral (ORS)', guna: 'Diare, dehidrasi ringan', dosis: '1 sachet dilarutkan 200 ml air matang', efek: 'Muntah jika terlalu cepat minum', ingat: 'Segera ke dokter jika diare berdarah / bayi.' },
  vitaminC: { gol: 'Vitamin', guna: 'Daya tahan tubuh, cegah sariawan', dosis: '250-1000 mg/hari', efek: 'Diare dosis tinggi, batu ginjal', ingat: 'Kebutuhan harian 75-90 mg; sisanya dibuang.' },
  obatcacing: { gol: 'Antihelmintik', guna: 'Cacingan (askaris, tambang)', dosis: 'Albendazol 400 mg sekali minum', efek: 'Sakit kepala, mual', ingat: 'Konsultasi dokter untuk anak & hamil.' },
};
const P3K = {
  luka_bakar: '🔥 *LUKA BAKAR*\n1. Siram air mengalir 10-20 menit\n2. Lepas perhiasan/jam di area\n3. Tutup kain bersih lembap\n4. JANGAN: odol, mentega, pecah gelembung\n5. Ke IGD jika melepuh luas / wajah / tangan',
  tersedak: '🫁 *TERSEDAK*\n1. Batukkan keras sendiri\n2. Jika tidak keluar: berdiri, tekuk tubuh, pukul punggung 5x\n3. Heimlich: tangan di atas pusar, tarik ke dalam-atas\n4. Hubungi 119 / segera ke IGD',
  pingsan: '😮 *PINGSAN*\n1. Baringkan, kaki lebih tinggi 30 cm\n2. Longgarkan pakaian\n3. Cek napas & denyut\n4. Jangan dikasih minum sadar setengah\n5. Segera sadar >1 menit? Hubungi 119',
  gigitan_ular: '🐍 *GIGITAN ULAR*\n1. Tenang, kurangi gerak\n2. Lepas cincin/jam sebelum bengkak\n3. Balut longgar, jangan dihisap/ditiriskan\n4. Ingat bentuk ularnya\n5. Langsung ke RS (antivenom)',
  keram: '💪 *KERAM OTOT*\n1. Hentikan aktivitas\n2. Regangkan otot perlahan\n3. Kompres hangat\n4. Minum air elektrolit\n5. Pijat lembut, istirahat',
  mimisan: '👃 *MIMISAN*\n1. Duduk tegak, condong ke depan\n2. Jepit hidung 10-15 menit\n3. Kompres dingin batang hidung\n4. JANGAN mendongak / mengorek\n5. Ke dokter jika >20 menit',
  jantung: '❤️ *SERANGAN JANTUNG*\n1. Hubungi 119 SEGERA\n2. Rebahkan, longgarkan pakaian\n3. Kunyah aspirin 300 mg jika ada & tidak alergi\n4. Siapkan CPR jika tidak sadar\n5. Jangan biarkan sendirian',
  luka_terbuka: '🩸 *LUKA TERBUKA*\n1. Cuci tangan, tekan kain bersih untuk hentikan darah\n2. Cuci luka air mengalir\n3. Tutup kasa steril\n4. Jangan cabut benda tertancap\n5. Suntik tetanus jika perlu',
  keracunan: '☠️ *KERACUNAN*\n1. Hubungi pusat informasi keracunan / 119\n2. Jangan paksa muntah (kecuali arahan medis)\n3. Simpan sisa bahan/pembungkus\n4. Jika terhirup: ke udara segar\n5. Cek napas, siapkan CPR',
  sengatan: '🐝 *SENGATAN LEBAH/TAWON*\n1. Keluarkan sengat dengan kartu (geser)\n2. Kompres dingin\n3. Minum antihistamin jika ada\n4. Pantau tanda alergi berat (sesak, bengkak wajah)\n5. Alergi berat? Ke IGD segera',
  mata: '👁️ *MATA KEMASUKAN BENDA*\n1. Kedipkan mata berulang\n2. Bilas air bersih mengalir 15 menit\n3. JANGAN digosok / diambil paksa\n4. Benda tajam? Tutup gelas, langsung ke IGD',
  patah: '🦴 *PATAH TULANG*\n1. Jangan gerakkan bagian cedera\n2. Bidai dengan benda kaku (ganjal)\n3. Kompres dingin bengkak\n4. Hubungi 119 / ke IGD\n5. Jangan meluruskan sendiri',
  demam: '🤒 *DEMAM TINGGI (>39°C)*\n1. Kompres hangat lipatan tubuh\n2. Minum parasetamol sesuai dosis\n3. Cukup cairan, pakaian tipis\n4. Ke dokter jika >3 hari / kejang / lemas\n5. Anak <3 bulan demam = langsung ke dokter',
  kejang: '⚡ *KEJANG*\n1. Jauhkan benda tajam\n2. Posisikan miring (recovery)\n3. JANGAN masukkan apapun ke mulut\n4. Catat lamanya kejang\n5. >5 menit / tidak sadar? Hubungi 119',
  hipotermia: '❄️ *HIPOTERMIA (Kedinginan Berat)*\n1. Masukkan ke tempat hangat\n2. Lepas pakaian basah, balut selimut\n3. Minuman hangat manis jika sadar\n4. Kompres hangat dada/leher/pangkal paha\n5. Hubungi 119',
};
async function relayTeks(sock, m, judul, teks) {
  return require('../lib/panel').sendInteractive(sock, m.chat, { title: judul, text: teks, footer: 'EYANVERS • Tools', buttons: [{ id: require('../config').prefix[0] + 'menu', text: '🏠 Menu Utama' }] }, m.raw);
}
module.exports = {
  category: 'tools',
  commands: [
    {
      name: 'gitclone', desc: '📦 Download repo GitHub (zip)!', usage: 'gitclone https://github.com/user/repo',
      alias: ['clonerepo', 'clonegit'],
      async run({ sock, m, arg }) {
        const mm = String(arg || '').match(/github\.com\/([\w.-]+)\/([\w.-]+)/i);
        if (!mm) return m.reply('Format: *gitclone https://github.com/user/repo*');
        const [, user, repoRaw] = mm; const repo = repoRaw.replace(/\.git$/, '');
        try {
          const r = await fetch('https://api.github.com/repos/' + user + '/' + repo, { headers: { 'User-Agent': 'eyanvers' } });
          if (!r.ok) return m.reply('❌ Repo tidak ditemukan / private.');
          const d = await r.json();
          const zip = 'https://codeload.github.com/' + user + '/' + repo + '/zip/refs/heads/' + (d.default_branch || 'main');
          return relayTeks(sock, m, '📦 GITCLONE: ' + repo, '📦 *' + d.full_name + '*\n\n⭐ ' + d.stargazers_count + ' | 🍴 ' + d.forks_count + '\n📏 ' + Math.round((d.size || 0) / 1024) + ' MB | 🌿 ' + d.default_branch + '\n\n📝 ' + (d.description || '-') + '\n\n⬇️ *Download ZIP:*\n' + zip + '\n\n_atau: git clone ' + d.clone_url + '_');
        } catch (e) { return m.reply('⚠️ Gagal menghubungi GitHub.'); }
      }
    },
    {
      name: 'kbbi', desc: '📖 Cari arti kata di KBBI!', usage: 'kbbi <kata>',
      alias: ['kbbiku', 'artikata'],
      async run({ sock, m, arg }) {
        const kata = String(arg || '').trim().toLowerCase();
        if (!kata) return m.reply('Mau cari apa? Contoh: *kbbi bahagia*');
        try {
          /* BUG: kbbi.kemdikbud.go.id TIDAK BISA DIHUBUNGI SAMA SEKALI
             (DNS gagal, diuji berulang) -> .kbbi selalu error tak jelas.
             Sekarang: kalau situs resmi mati, arti diambil dari AI bot
             (sudah hidup & cepat), dengan penanda sumber yang jujur. */
          let r = null;
          try {
            r = await fetch('https://kbbi.kemdikbud.go.id/entri/' + encodeURIComponent(kata), { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(12000) });
          } catch (_) { r = null; }
          if (!r || !r.ok) {
            const ai = require('../lib/ai');
            const artiAi = await ai.chatAI(
              `Jelaskan arti kata "${kata}" dalam bahasa Indonesia seperti kamus (KBBI). ` +
              `Balas singkat: arti + 1 contoh kalimat. Tanpa basa-basi.`, { maxTokens: 300 });
            if (artiAi && String(artiAi).trim()) {
              return m.reply('📖 *' + kata.toUpperCase() + '*\n\n' + String(artiAi).trim() +
                '\n\n_kamus resmi sedang tidak bisa dihubungi — arti disusun AI_');
            }
            return m.reply('⚠️ Kamus KBBI resmi sedang tidak bisa dihubungi dan AI juga belum bisa menjawab. Coba lagi nanti.');
          }
          const html = await r.text();
          const ol = html.match(/<ol[^>]*>([\s\S]*?)<\/ol>/);
          if (!ol) {
            const alt = html.match(/<h2[^>]*>([\s\S]*?)<\/h2>/);
            return m.reply('📖 *' + kata + '*\n' + (alt ? alt[1].replace(/<[^>]+>/g, '').trim() : 'Kata tidak ditemukan di KBBI. Cek ejaannya!'));
          }
          const arti = ol[1].match(/<li[^>]*>([\s\S]*?)<\/li>/g).slice(0, 6)
            .map((li, i) => (i + 1) + '. ' + li.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()).join('\n');
          return relayTeks(sock, m, '📖 KBBI: ' + kata.toUpperCase(), '📖 *' + kata + '* (KBBI)\n\n' + arti + '\n\n_sumber: kbbi.kemdikbud.go.id_');
        } catch (e) { return m.reply('⚠️ KBBI sedang tidak bisa diakses. Coba lagi nanti.'); }
      }
    },
    {
      name: 'zakat', desc: '🧮 Hitung zakat fitrah, mal & penghasilan', usage: 'zakat fitrah 4 / zakat mal 100000000 / zakat penghasilan 12000000',
      alias: ['hitungzakat', 'zakatku'],
      async run({ sock, m, args, arg }) {
        const jenis = (args[0] || '').toLowerCase();
        const n = parseFloat(String(args[1] || '').replace(/[^\d.]/g, ''));
        const fmt = (x) => '$' + Math.round(x).toLocaleString('en-US');
        if (jenis === 'fitrah') {
          const jiwa = n || 1; const beras = parseFloat(args[2]) || 15000;
          return relayTeks(sock, m, '🌙 ZAKAT FITRAH', '🌙 *Zakat Fitrah*\n\n👥 Jiwa: ' + jiwa + '\n🍚 2,5 kg beras × ' + fmt(beras) + '/kg\n\n💰 *Total: ' + fmt(jiwa * 2.5 * beras) + '*\n\nDitunaikan sebelum shalat Idulfitri. Disalurkan ke 8 asnaf (fakir, miskin, dll).');
        }
        if (jenis === 'mal') {
          if (!n) return m.reply('Format: *zakat mal <total harta>*\nContoh: *zakat mal 100000000*');
          const emas = parseFloat(args[2]) || 1200000; const nisab = 85 * emas;
          const wajib = n >= nisab; const bayar = wajib ? n * 0.025 : 0;
          return relayTeks(sock, m, '💎 ZAKAT MAL', '💎 *Zakat Maal (Harta)*\n\n🏦 Harta: ' + fmt(n) + '\n⚖️ Nisab (85g emas): ' + fmt(nisab) + '\n' + (wajib ? '✅ *WAJIB* zakat 2,5%\n\n💰 *Zakat: ' + fmt(bayar) + '*' : '⬜ Belum wajib (di bawah nisab)') + '\n\n_Haul 1 tahun qamariyah. Untuk emas/perak/uang/dagangan._');
        }
        if (jenis === 'penghasilan') {
          if (!n) return m.reply('Format: *zakat penghasilan <gaji per bulan>*\nContoh: *zakat penghasilan 1000000*');
          const tahun = n * 12; const nisab = 85 * 1200000;
          const wajib = tahun >= nisab;
          return relayTeks(sock, m, '💼 ZAKAT PENGHASILAN', '💼 *Zakat Penghasilan*\n\n💵 Gaji/bulan: ' + fmt(n) + '\n📅 Setahun: ' + fmt(tahun) + '\n⚖️ Nisab setahun: ' + fmt(nisab) + '\n' + (wajib ? '✅ *WAJIB* — zakat 2,5%\n\n💰 *Zakat/tahun: ' + fmt(tahun * 0.025) + '*\n(bisa dibayar bulanan: ' + fmt(tahun * 0.025 / 12) + ')' : '⬜ Belum mencapai nisab') + '\n\n_Bisa dibayar tiap gajian (2,5% × gaji)._');
        }
        return m.reply('🕌 *Zakat Calculator*\n\n• *zakat fitrah <jiwa> [hargaBeras]*\n• *zakat mal <harta> [hargaEmas]*\n• *zakat penghasilan <gajiBulanan>*');
      }
    },
    {
      name: 'cekfakta', desc: '🔍 AI memverifikasi klaim/fakta — benar atau hoax?', usage: 'cekfakta <klaim>',
      alias: ['factcheck', 'verifikasi'],
      async run({ sock, m, arg, db, cfg }) {
        const klaim = String(arg || '').trim();
        if (!klaim) return m.reply('Masukkan klaimnya. Contoh: *cekfakta minum air es bikin gemuk*');
        await m.reply('🔍 *Memeriksa fakta...*');
        try {
          const { chatAI } = require('../lib/ai');
          const ai = await chatAI('Klaim yang harus diverifikasi: "' + klaim + '"\n\nJelaskan apakah BENAR, SALAH, atau MERAGUKAN berdasarkan pengetahuan umum yang kredibel. Mulai dengan verdict: "[BENAR]", "[SALAH]", atau "[MERAGUKAN]" lalu penjelasan singkat 3-5 kalimat dan saran sumber kredibel untuk cek lebih lanjut.', { system: 'Kamu fact-checker jujur dan hati-hati. Tidak pernah mengarang. Jika tidak yakin, katakan MERAGUKAN. Bahasa Indonesia.' });
          return relayTeks(sock, m, '🔍 CEK FAKTA', '📢 *Klaim:* ' + klaim + '\n\n' + String(ai || 'Tidak bisa memverifikasi.').slice(0, 1200) + '\n\n_Tetap kritis — verifikasi ke sumber resmi!_');
        } catch (e) { return m.reply('⚠️ AI sedang sibuk memeriksa. Coba lagi.'); }
      }
    },
    {
      name: 'carilirik', desc: '🎵 Cari lirik lagu asli!', usage: 'carilirik <judul> - <penyanyi>',
      alias: ['lyrics', 'liriklagu'],
      async run({ sock, m, arg }) {
        const parts = String(arg || '').split('-').map(s => s.trim()).filter(Boolean);
        if (parts.length < 2) return m.reply('Format: *carilirik judul - penyanyi*\nContoh: *carilirik bohemian rhapsody - queen*');
        const coba = [parts, [parts[1], parts[0]]];
        for (const [artist, title] of coba) {
          try {
            const r = await fetch('https://api.lyrics.ovh/v1/' + encodeURIComponent(artist) + '/' + encodeURIComponent(title));
            if (r.ok) {
              const d = await r.json();
              const lirik = String(d.lyrics || '').trim().slice(0, 1100);
              if (lirik) return relayTeks(sock, m, '🎵 LIRIK: ' + title.toUpperCase(), '🎵 *' + title + ' — ' + artist + '*\n\n' + lirik + (String(d.lyrics).length > 1100 ? '\n\n_[potong, tampilkan sebagian]_' : '') + '\n\n_sumber: lyrics.ovh_');
            }
          } catch (e) {}
        }
        return m.reply('❌ Lirik tidak ditemukan. Cek ejaan judul & penyanyi.');
      }
    },
    {
      name: 'sejarah', desc: '📜 Peristiwa penting hari ini dalam sejarah!', usage: 'sejarah',
      alias: ['onthisday', 'sejarahhariini'],
      async run({ sock, m }) {
        try {
          const d = new Date();
          const mm = String(d.getMonth() + 1).padStart(2, '0');
          const dd = String(d.getDate()).padStart(2, '0');
          const r = await fetch('https://en.wikipedia.org/api/rest_v1/feed/onthisday/selected/' + mm + '/' + dd, { headers: { 'User-Agent': 'eyanvers-bot' } });
          const data = await r.json();
          const evs = (data.selected || data.events || []).sort(() => Math.random() - 0.5).slice(0, 5);
          if (!evs.length) return m.reply('Tidak ada data sejarah hari ini.');
          let teks = '📜 *SEJARAH HARI INI — ' + dd + '/' + mm + '*\n';
          for (const e of evs) {
            teks += '\n🗓️ *' + (e.year || '?') + '* — ' + (e.text || '').slice(0, 220) + '\n';
          }
          return relayTeks(sock, m, '📜 SEJARAH HARI INI', teks + '\n_sumber: Wikipedia On This Day_');
        } catch (e) { return m.reply('⚠️ Gagal mengambil data sejarah.'); }
      }
    },
    {
      name: 'kalkulatorcicilan', desc: '💳 Hitung angsuran kredit (bunga flat)', usage: 'kalkulatorcicilan 10000000 1.5 24',
      alias: ['cicilan', 'angsuran'],
      async run({ sock, m, args }) {
        const pokok = parseFloat(args[0]); const bunga = parseFloat(args[1]); const bulan = parseInt(args[2]);
        if (!pokok || !bulan || isNaN(bunga)) return m.reply('Format: *kalkulatorcicilan <pokok> <bunga% per tahun> <bulan>*\nContoh: *kalkulatorcicilan 10000000 1.5 24*');
        const bungaTahun = pokok * (bunga / 100); const totalBunga = bungaTahun * (bulan / 12);
        const total = pokok + totalBunga; const perBulan = total / bulan;
        const fmt = (x) => '$' + Math.round(x).toLocaleString('en-US');
        return relayTeks(sock, m, '💳 KALKULATOR CICILAN', '💳 *Simulasi Kredit (bunga flat)*\n\n🏦 Pokok: ' + fmt(pokok) + '\n📈 Bunga: ' + bunga + '%/tahun\n📅 Tenor: ' + bulan + ' bulan\n\n💸 Angsuran/bulan: *' + fmt(perBulan) + '*\n📊 Total bunga: ' + fmt(totalBunga) + '\n💰 Total bayar: ' + fmt(total) + '\n\n_Contoh estimasi. Bunga bank bisa flat/menurun — konfirmasi ke pemberi pinjaman._');
      }
    },
    {
      name: 'iplookup', desc: '🌍 Cek lokasi & ISP dari sebuah IP', usage: 'iplookup 8.8.8.8',
      alias: ['cekip', 'ipinfo'],
      async run({ sock, m, arg }) {
        const ip = String(arg || '').trim();
        try {
          const r = await fetch('https://ipapi.co/' + (ip ? ip + '/' : '') + 'json/');
          const d = await r.json();
          if (d.error) return m.reply('❌ IP tidak valid atau dibatasi.');
          return relayTeks(sock, m, '🌍 IP LOOKUP', '🌍 *IP: ' + (d.ip || ip) + '*\n\n🏙️ Kota: ' + (d.city || '-') + ', ' + (d.region || '-') + '\n🏳️ Negara: ' + (d.country_name || '-') + ' (' + (d.country_code || '-') + ')\n📡 ISP: ' + (d.org || '-') + '\n🕐 Zona: ' + (d.timezone || '-') + '\n📍 Koordinat: ' + (d.latitude || '-') + ', ' + (d.longitude || '-') + '\n\n_sumber: ipapi.co_');
        } catch (e) { return m.reply('⚠️ Gagal cek IP.'); }
      }
    },
    {
      name: 'infoobat', desc: '💊 Info obat: guna, dosis & peringatan', usage: 'infoobat parasetamol / infoobat list',
      alias: ['obat', 'obatku'],
      async run({ sock, m, args, arg, cfg }) {
        const q = String(arg || '').trim().toLowerCase();
        if (!q || q === 'list') {
          return m.reply('💊 *Daftar Obat:* ' + Object.keys(OBAT).join(', ') + '\n\nCek: *' + cfg.prefix[0] + 'infoobat <nama>*\n⚕️ _Info umum, bukan pengganti resep dokter!_');
        }
        let key = Object.keys(OBAT).find(k => k === q);
        if (!key) key = Object.keys(OBAT).find(k => k.includes(q) || q.includes(k));
        if (!key) return m.reply('Obat tidak ada di database. *infoobat list* untuk lihat daftar.');
        const o = OBAT[key];
        return relayTeks(sock, m, '💊 INFO OBAT: ' + key.toUpperCase(), '💊 *' + key.toUpperCase() + '*\n\n🗂️ Golongan: ' + o.gol + '\n✅ Guna: ' + o.guna + '\n💉 Dosis umum: ' + o.dosis + '\n⚠️ Efek samping: ' + o.efek + '\n🚨 Peringatan: ' + o.ingat + '\n\n⚕️ _Info edukasi — selalu ikuti anjuran dokter & kemasan._');
      }
    },
    {
      name: 'p3k', desc: '🚨 Panduan pertolongan pertama darurat', usage: 'p3k luka_bakar / p3k list',
      alias: ['pertolonganpertama', 'darurat'],
      async run({ sock, m, args, arg, cfg }) {
        const q = String(arg || '').trim().toLowerCase().replace(/\s+/g, '_');
        if (!q || q === 'list') {
          return m.reply('🚨 *Panduan P3K tersedia:*\n' + Object.keys(P3K).map(k => '• ' + k).join('\n') + '\n\nCek: *' + cfg.prefix[0] + 'p3k <topik>*\n☎️ Darurat medis: *119*');
        }
        let key = Object.keys(P3K).find(k => k === q || k.includes(q) || q.includes(k));
        if (!key) return m.reply('Topik tidak ada. *p3k list* untuk lihat daftar.');
        return relayTeks(sock, m, '🚨 P3K: ' + key.toUpperCase(), P3K[key] + '\n\n☎️ *Darurat medis: 119*');
      }
    },
  ]
};
