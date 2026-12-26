'use strict';
/* ============================================================================
 * FITURWA — daftar LENGKAP fitur WhatsApp 2026 → 2027 beserta status jujur.
 *
 *   .fiturwa                  ringkasan + tombol
 *   .fiturwa 2027              khusus 2027
 *   .fiturwa siap|sebagian|tidak
 *   .fiturwa <kata kunci>     cari (mis. .fiturwa tema / .fiturwa status)
 *   .fiturwa <id>             penjelasan satu fitur
 *
 * Status:
 *   ✅ siap     = sudah jadi perintah bot (ada uji)
 *   🟡 sebagian = pesan bisa dikirim, tampilan bergantung versi WhatsApp / butuh kunci server
 *   ⛔ tidak    = di luar jangkauan bot (antarmuka aplikasi / VoIP / server)
 * ========================================================================== */
const P = () => (require('../config').prefix || ['.'])[0];

function barisFitur(f, denganIkon = true) {
  const p = P();
  const tanda = require('../lib/fitur-wa').ikonStatus(f.status);
  const perintah = f.perintah ? ` → *${p}${f.perintah}*` : '';
  return `${denganIkon ? tanda + ' ' : ''}*${f.nama}*${perintah}`;
}

function teksDaftar(daftar, judul) {
  if (!daftar.length) return 'Tidak ada fitur yang cocok.';
  const per = {};
  for (const f of daftar) (per[f.bidang] = per[f.bidang] || []).push(f);
  let out = `📋 *${judul}* — ${daftar.length} fitur\n`;
  for (const [bidang, isi] of Object.entries(per)) {
    out += `\n*${bidang.toUpperCase()}*\n` + isi.map((f) => `• ${barisFitur(f)}`).join('\n');
  }
  return out;
}

module.exports = {
  category: 'beta',
  commands: [
    {
      name: 'fiturwa',
      category: 'beta',
      desc: '📋 Daftar lengkap fitur WhatsApp 2026–2027 + status jujur',
      usage: `${P()}fiturwa [2026|2027|siap|sebagian|tidak|<kata>|<id>]`,
      alias: ['fiturwa2027', 'daftarfiturwa', 'wafitur'],
      async run({ sock, m, args, arg }) {
        const p = P();
        const fw = require('../lib/fitur-wa');
        const kunci = String(arg || '').trim().toLowerCase();
        const r = fw.ringkas();

        /* tanpa argumen → KARTU (satu keluarga dengan kartu menu) + tombol */
        if (!kunci) {
          const nm = String(m.pushName || 'kak').split(' ')[0];
          try {
            const md = require('../lib/menu-dash');
            const hg = require('../lib/htmlgame');
            const html = md.halamanMenu({
              judul: 'KATALOG WA 2026-2027',
              sapaan: `Halo ${nm}! Ini status jujur ${r.total} fitur WhatsApp 2026 sampai 2027.`,
              kotak: [
                { label: 'Siap', nilai: String(r.siap) },
                { label: 'Sebagian', nilai: String(r.sebagian) },
                { label: 'Tidak', nilai: String(r.tidak) },
                { label: 'Total', nilai: String(r.total) },
              ],
              cuaca: '',
              katalog: `Per tahun · 2026: ${r.tahun['2026']} fitur · 2027: ${r.tahun['2027']} fitur`,
              tips: `Rinci: ${p}fiturwa siap · ${p}fiturwa 2027 · ${p}fiturwa <id>`,
              kaki: `by ${require('../config').ownerName || 'Owner'} · ${require('../config').botName || 'Eyanvers'} · katalog fitur`,
              petunjuk: `Tap tombol di bawah: ✅ siap · 🟡 sebagian · ⛔ tidak`, 
              prefix: p,
              uptimeDetik: Math.round(process.uptime()),
            });
            const inline = await hg.kirimHtmlDiChat(sock, m.chat, html, {
              title: '📋 KATALOG WA 2026-2027', quoted: m.raw,
            });
            if (inline.ok) {
              /* kartu terkirim → tombol ringkas menyusul (bukan teks dobel) */
              try {
                await require('../lib/interaktif-2027').kirimTombol(sock, m.chat, {
                  judul: '📋 KATALOG WA 2026-2027',
                  teks: `Pilih daftar yang mau dibuka.\n\n✅ siap ${r.siap} · 🟡 sebagian ${r.sebagian} · ⛔ tidak ${r.tidak}`,
                  kaki: `total ${r.total} fitur`,
                  tombol: [
                    { label: '✅ Yang siap', id: `${p}fiturwa siap` },
                    { label: '🟡 Sebagian', id: `${p}fiturwa sebagian` },
                    { label: '⛔ Tak bisa', id: `${p}fiturwa tidak` },
                  ],
                });
              } catch (_) {}
              return;
            }
          } catch (_) {}
          const teks =
            `📋 *FITUR WHATSAPP 2026 → 2027*\n\n` +
            `Total *${r.total}* fitur dilacak:\n` +
            `✅ siap dipakai bot: *${r.siap}*\n` +
            `🟡 sebagian (tergantung versi WA): *${r.sebagian}*\n` +
            `⛔ di luar jangkauan bot: *${r.tidak}*\n\n` +
            `Per tahun: 2026 = ${r.tahun['2026']} · 2027 = ${r.tahun['2027']}\n\n` +
            `Bidang: ${Object.entries(r.bidang).map(([b, n]) => `${b} (${n})`).join(' · ')}\n\n` +
            `Buka: *${p}fiturwa siap* · *${p}fiturwa 2027* · *${p}fiturwa tema* · *${p}fiturwa reaksistiker*`;
          try {
            const hasil = await require('../lib/interaktif-2027').kirimTombol(sock, m.chat, {
              judul: '📋 FITUR WA 2026–2027',
              teks,
              kaki: `siap ${r.siap} · sebagian ${r.sebagian} · tidak ${r.tidak}`,
              tombol: [
                { label: '✅ Yang siap', id: `${p}fiturwa siap` },
                { label: '🟡 Sebagian', id: `${p}fiturwa sebagian` },
                { label: '⛔ Tak bisa', id: `${p}fiturwa tidak` },
              ],
            });
            if (hasil.ok) return;
          } catch (_) {}
          return m.reply(teks);
        }

        /* satu fitur (id) */
        const satu = fw.DAFTAR.find((f) => f.id === kunci);
        if (satu) {
          return m.reply(
            `${fw.ikonStatus(satu.status)} *${satu.nama}*\n\n` +
            `📅 Tahun: ${satu.tahun} · bidang: ${satu.bidang}\n` +
            `📌 Status: *${satu.status}*\n` +
            (satu.perintah ? `⌨️ Perintah bot: *${p}${satu.perintah}*\n` : '⌨️ Perintah bot: —\n') +
            `🔧 Teknis: ${satu.catatan}\n\n` +
            (satu.status === 'siap'
              ? `Coba sekarang: *${p}${satu.perintah}*`
              : satu.status === 'sebagian'
                ? `Bisa dicoba, tapi tampilannya bergantung versi WhatsApp penerima.`
                : `Yang bisa didekati bot: lihat *${p}fiturwa siap* untuk daftar yang benar-benar jalan.`)
          );
        }

        /* penyaring */
        let daftar = fw.DAFTAR;
        let judul = 'SEMUA FITUR';
        if (/^20(26|27)$/.test(kunci)) { daftar = fw.cari({ tahun: kunci }); judul = `FITUR ${kunci}`; }
        else if (fw.STATUS_SAH.includes(kunci)) { daftar = fw.cari({ status: kunci }); judul = `STATUS ${kunci.toUpperCase()}`; }
        else { daftar = fw.cari({ kata: kunci }); judul = `HASIL "${kunci}"`; }

        const teks = teksDaftar(daftar, judul) +
          `\n\n_Sebut id untuk detail: ${p}fiturwa <id>_\n_Contoh: ${p}fiturwa reaksistiker_`;
        if (teks.length > 3800) {
          return m.reply(teks.slice(0, 3700) + `\n\n…dipotong. Persempit: *${p}fiturwa 2027* atau *${p}fiturwa siap*`);
        }
        return m.reply(teks);
      },
    },
  ],
};
