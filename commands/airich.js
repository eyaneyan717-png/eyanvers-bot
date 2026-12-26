'use strict';
/* ============================================================================
 * AIRICH — perintah kartu balasan gaya Meta AI.
 *
 *   .airich            → kartu contoh berisi data NYATA bot ini
 *                        (jumlah perintah + tabel kategori terbesar)
 *   .airich <teks>     → kirim teksmu sebagai kartu rich
 *   .airich status     → cek tingkat yang dipakai (native / kartu / teks)
 *
 * Tingkat 1 (AIRich asli) hanya aktif kalau library WhatsApp-nya mendukung
 * tipe protobuf rich response. Versi sekarang (@whiskeysockets/baileys 7.2.2)
 * belum, jadi yang dipakai "kartu" nativeFlow — isi & tombolnya sama.
 * ========================================================================== */
const cfg = require('../config');
const { AIRich, dukungNative, kirimWallpaper, infoWallpaper, infoWa } = require('../lib/airich');
const pengetahuan = require('../lib/pengetahuan');

const P = () => (cfg.prefix && cfg.prefix[0]) || '.';
const commands = {};
const GARIS = '────────────────────';

commands.airich = {
  name: 'airich',
  category: 'utama',
  desc: '🤖 Kartu rich gaya Meta AI (judul, tabel, kode, tip, tombol) + wallpaper live anime',
  usage: `${P()}airich [teks|status]`,
  alias: ['richcard', 'kartuai', 'aicard'],
  contoh: `${P()}airich Cek fitur bot`,
  async run({ sock, m, arg, args, registry }) {
    const masuk = String(arg || args.join(' ') || '').trim();

    /* ---------- status ---------- */
    if (/^(status|mode|info)$/i.test(masuk)) {
      const kartu = new AIRich('STATUS AIRICH');
      const wp = infoWallpaper();
      const wa = infoWa();
      kartu.text(
        `Library : ${wa.paket}${wa.versi ? ' v' + wa.versi : ''}${wa.bawaan ? ' (resmi)' : ' (kustom)'}\n` +
        `Dukungan rich native : ${wa.rich ? 'ADA ✅' : 'BELUM ADA ❌'} — uji encode ${wa.byteRich || 0} byte\n` +
        `Tingkat terpakai     : *${new AIRich('x').tingkat()}*` +
          (String(process.env.AIRICH_NATIVE || '').toLowerCase() === 'off' ? ' (dipaksa kartu: AIRICH_NATIVE=off)' : '') + '\n' +
        `Wallpaper live       : ${wp.mati ? 'mati (AIRICH_WALLPAPER=off)' : (wp.sumber ? wp.sumber + ' • ' + Math.round(wp.byte / 1024) + ' KB' : 'siap (diambil saat dipakai)')}` +
        (wp.mati ? '' : ` • jeda ${wp.jedaMenit} menit/chat`)
      );
      kartu.tip(dukungNative()
        ? 'Library mendukung AIRich asli — kartu dikirim dengan layout Meta AI (tabel, blok kode, Read more). ' +
          'Kalau di HP-mu kartu tampil kosong/tombol Download, matikan dengan AIRICH_NATIVE=off supaya kembali ke kartu tombol.'
        : 'Bot memakai kartu nativeFlow: judul + badan + footer + tombol, isi tabel/kode diformat monospace. ' +
          'Kalau library diganti ke fork yang punya rich response, bot otomatis naik ke AIRich asli.');
      kartu.aksi(`${P()}airich halo bot`, '🧪 Contoh kartu');
      kartu.aksi(`${P()}tanyamenu kamu bisa apa aja`, '🤖 Tanya fitur');
      kartu.footer('AIRICH • ' + (process.env.EDITION || 'Desember 2026'));
      return kartu.kirim(sock, m.chat, { quoted: m.raw, prefix: P() });
    }

    /* ---------- wallpaper live (GIF anime) ---------- */
    /* Dikirim tepat sebelum kartu. Gagal/jeda? lewati saja — kartu tetap kirim. */
    await kirimWallpaper(sock, m.chat, {
      quoted: m.raw,
      caption: `🌸 *${String(cfg.botName || 'EYANVERS').toUpperCase()}* • wallpaper live`,
    });

    /* ---------- kartu teks bebas ---------- */
    if (masuk) {
      const kartu = new AIRich('PESAN RICH');
      kartu.text(masuk);
      kartu.tip(`Butuh daftar fitur? Tanya langsung: balas pesan ini dengan pertanyaanmu.`);
      kartu.aksi(`${P()}menu`, '📋 Menu');
      kartu.aksi(`${P()}riwayatfitur`, '🗂️ Riwayat fitur');
      return kartu.kirim(sock, m.chat, { quoted: m.raw, prefix: P() });
    }

    /* ---------- kartu contoh dengan data nyata ---------- */
    const s = pengetahuan.statistik(registry);
    const kartu = new AIRich('ISI BOT ' + (process.env.BOT_NAME || 'EYANVERS'));
    kartu.text(
      `Total *${s.total}* perintah tampil dalam *${s.kategori.length}* kategori.\n` +
      `Registry menyimpan ${s.kunciRegistry} kunci (nama + alias).`
    );
    kartu.table([
      ['Kategori', 'Jumlah'],
      ...s.kategori.slice(0, 8).map(([k, n]) => [String(k).slice(0, 16), String(n)]),
    ]);
    kartu.code('bash', `# contoh pakai\n${P()}menu\n${P()}tanyamenu kamar bisa apa aja\n${P()}carifitur stiker`);
    kartu.tip('Balas pesan bot atau tag dia untuk bertanya soal fitur — dijawab langsung dari data bot.');
    kartu.suggest(['kamu bisa apa aja', 'fitur islami apa aja', 'cara bikin stiker']);
    kartu.aksi(`${P()}menu`, '📋 Menu Lengkap');
    kartu.aksi(`${P()}fiturkategori`, '📂 Kategori');
    kartu.footer('AIRICH • ' + GARIS + ' ' + (process.env.EDITION || 'Desember 2026'));
    return kartu.kirim(sock, m.chat, { quoted: m.raw, prefix: P() });
  }
};

module.exports = { category: 'utama', commands, __jumlah: Object.keys(commands).length };
