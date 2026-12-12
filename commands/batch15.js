'use strict';
/**
 * BATCH 15 — CEKLIS BIRU + DITERUSKAN + LINK SALURAN OTOMATIS
 *
 * ⚠️ JUJUR SOAL BATASAN:
 *  - Ceklis BIRU asli (verified business) hanya diberikan WhatsApp kepada akun
 *    Business API yang terverifikasi. Akun Baileys TIDAK BISA mendapatkannya.
 *  - CENTANG DUA BIRU (pesan dibaca) BISA: itu fitur "read receipts" — lihat .autoread.
 *  - Label "Diteruskan" BISA: Baileys punya contextInfo.isForwarded.
 *  - Link saluran otomatis BISA: buat link undangan saluran lewat API WhatsApp.
 */
const db = require('../lib/database');
const cfg = require('../config');
const P = () => cfg.prefix[0];

/* ================= 1. CEKLIS BIRU (READ RECEIPT) ================= */
const ceklisBiru = {
  name: 'ceklisbiru', desc: '✓✓ Buat bot menandai semua pesan dibaca (centang biru)', usage: 'ceklisbiru on/off',
  alias: ['biru', 'centangbiru', 'readreceipt'],
  async run({ m, args }) {
    const d = db.load();
    d.settings = d.settings || {};
    const on = /on|1|aktif|nyala/i.test(args[0] || '');
    const off = /off|0|mati/i.test(args[0] || '');
    if (!on && !off) {
      const st = d.settings.autoRead ? 'ON ✓✓' : 'OFF';
      return m.reply(
        `✓✓ *CEKLIS BIRU (PESAN DIBACA)* — ${st}\n\n` +
        `Saat ON, setiap pesan yang masuk otomatis ditandai *sudah dibaca*\n` +
        `(centang dua biru muncul di HP pengirim).\n\n` +
        `Pakai: *${P()}ceklisbiru on* / *${P()}ceklisbiru off*\n\n` +
        `📌 _Catatan: centang biru "pesan dibaca" BISA. Ceklis biru "akun terverifikasi"\n` +
        `hanya untuk WhatsApp Business API resmi — tidak bisa di akun bot biasa._`
      );
    }
    d.settings.autoRead = on;
    db.save();
    return m.reply(`✓✓ Ceklis biru (auto-baca) ${on ? '*DIAKTIFKAN* — semua pesan langsung dibaca' : '*DIMATIKAN*'}.`);
  }
};

/* ================= 2. DITERUSKAN (FORWARDED) ================= */
const diteruskan = {
  name: 'diteruskan', desc: '↪️ Kirim pesan dengan label "Diteruskan"', usage: 'diteruskan <teks>',
  alias: ['forward', 'teruskan'],
  async run({ sock, m, arg }) {
    const teks = (arg || '').trim();
    if (!teks) {
      return m.reply(
        `↪️ *KIRIM SEBAGAI "DITERUSKAN"*\n\n` +
        `Pakai: *${P()}diteruskan Teks yang mau dikirim*\n\n` +
        `Pesan akan tampil dengan label *"Diteruskan"* di atasnya —\n` +
        `persis seperti kamu meneruskan pesan dari orang lain.`
      );
    }
    try {
      await sock.sendMessage(m.chat, {
        text: teks,
        contextInfo: {
          isForwarded: true,
          forwardingScore: 1,
          forwardedNewsletterMessageInfo: cfg.links.channel ? {
            newsletterName: cfg.botName || 'EYANVERS',
            newsletterJid: cfg.links.channel,
            serverMessageId: -1
          } : undefined
        }
      }, { quoted: m.raw });
      return null;
    } catch (e) {
      return m.reply('⚠️ Gagal: ' + e.message.slice(0, 80));
    }
  }
};

/* ================= 3. LINK SALURAN OTOMATIS ================= */
const salurkan = {
  name: 'salurkan', desc: '📢 Buat & bagikan link saluran WhatsApp channel', usage: 'salurkan | salurkan buat',
  alias: ['saluran', 'channel', 'linkchannel'],
  async run({ sock, m, args, db: dbx }) {
    const aksi = (args[0] || '').toLowerCase();

    // simpan link manual
    if (config2().links.channel && aksi !== 'buat') {
      const link = config2().links.channel;
      return m.reply(
        `📢 *SALURAN WHATSAPP*\n━━━━━━━━━━━━━━━━\n` +
        `Ikuti saluran resmi *${cfg.botName}* untuk info update & fitur baru:\n\n` +
        `🔗 ${link}\n\n` +
        `_Ketik *${P()}salurkan buat* untuk membuat saluran baru otomatis._`
      );
    }

    if (aksi === 'buat') {
      try {
        // WhatsApp Channel dibuat lewat API internal; Baileys mendukung newsletterCreate
        const nama = `${cfg.botName || 'EYANVERS'} Official`;
        const desk = `Saluran resmi bot ${cfg.botName} — info fitur, update & tips. ${cfg.edition || ''}`;
        const ch = await sock.newsletterCreate(nama, desk);
        const jid = ch?.id;
        let link = '';
        // buat kode undangan (link t.me-nya WhatsApp: whatsapp.com/channel/...)
        try {
          const inv = await sock.newsletterInvite(jid);
          link = `https://whatsapp.com/channel/${inv?.code || inv?.inviteCode || ''}`;
        } catch (_) {
          link = `https://whatsapp.com/channel/${String(jid).split('@')[0]}`;
        }
        // simpan ke .env supaya dipakai menu
        if (link) {
          try {
            const fs = require('fs');
            const path = require('path');
            const p = path.join(__dirname, '..', '.env');
            let isi = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
            if (/^CHANNEL_LINK=/m.test(isi)) isi = isi.replace(/^CHANNEL_LINK=.*$/m, 'CHANNEL_LINK=' + link);
            else isi += (isi.endsWith('\n') || !isi ? '' : '\n') + 'CHANNEL_LINK=' + link + '\n';
            fs.writeFileSync(p, isi);
            config2().links.channel = link;
          } catch (_) {}
        }
        return m.reply(
          `✅ *SALURAN DIBUAT*\n\n` +
          `📢 Nama: *${nama}*\n` +
          `🔗 Link: ${link || '(gagal membuat link)'}\n\n` +
          `📌 Link disimpan ke .env (CHANNEL_LINK).\n` +
          `Restart bot agar menu menampilkan tombol saluran.\n\n` +
          `_Bagikan link ini — semua orang bisa mengikuti saluranmu._`
        );
      } catch (e) {
        return m.reply(
          `⚠️ *GAGAL MEMBUAT SALURAN*\n\n${e.message.slice(0, 120)}\n\n` +
          `📌 *Cara manual (lebih aman):*\n` +
          `1. WhatsApp → tab *Saluran* → ikon *+* → *Buat saluran*\n` +
          `2. Beri nama *${cfg.botName || 'EYANVERS'} Official*\n` +
          `3. Salurkan → *Bagikan link saluran* → salin link\n` +
          `4. Kirim ke bot: *${P()}salurkan set <link>*\n\n` +
          `_Akun baru kadang belum diizinkan membuat saluran lewat API._`
        );
      }
    }

    if (aksi === 'set') {
      const link = (args[1] || '').trim();
      if (!/^https?:\/\/(www\.)?whatsapp\.com\/channel\//i.test(link)) {
        return m.reply(`❌ Link tidak valid. Contoh:\n*${P()}salurkan set https://whatsapp.com/channel/XXXXX*`);
      }
      try {
        const fs = require('fs');
        const path = require('path');
        const p = path.join(__dirname, '..', '.env');
        let isi = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
        if (/^CHANNEL_LINK=/m.test(isi)) isi = isi.replace(/^CHANNEL_LINK=.*$/m, 'CHANNEL_LINK=' + link);
        else isi += (isi.endsWith('\n') || !isi ? '' : '\n') + 'CHANNEL_LINK=' + link + '\n';
        fs.writeFileSync(p, isi);
        config2().links.channel = link;
        return m.reply(`✅ Link saluran disimpan:\n🔗 ${link}\n\n_Restart bot agar muncul di menu._`);
      } catch (e) {
        return m.reply('⚠️ Gagal menyimpan: ' + e.message.slice(0, 80));
      }
    }

    // tampilan awal / panduan
    return m.reply(
      `📢 *SALURAN OTOMATIS*\n━━━━━━━━━━━━━━━━\n\n` +
      `Bot bisa membuat & membagikan link saluran WhatsApp-mu.\n\n` +
      `📌 *Perintah:*\n` +
      `• *${P()}salurkan buat* — buat saluran otomatis\n` +
      `• *${P()}salurkan set <link>* — pakai link saluran yang sudah ada\n` +
      `• *${P()}salurkan* — lihat link aktif\n\n` +
      `💡 Saluran berguna untuk broadcast update tanpa mengganggu grup.`
    );
  }
};

function config2() { return require('../config'); }

module.exports = {
  category: 'info',
  commands: {
    ceklisbiru: ceklisBiru, diteruskan, salurkan
  }
};
