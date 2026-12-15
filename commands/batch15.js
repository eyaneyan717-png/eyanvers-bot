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
      // Teks yang diteruskan bisa memuat tag berupa LID -> rapikan dulu.
      const tagMod = require('../lib/tag');
      const rapi = await tagMod.rapikanTeksTag(sock, teks, m.mentionsMentah || [], m.mentions || []);
      await sock.sendMessage(m.chat, {
        text: rapi.teks,
        ...(rapi.mentions.length ? { mentions: rapi.mentions } : {}),
        contextInfo: {
          isForwarded: true,
          forwardingScore: 1,
          /* dulu newsletterJid diisi LINK (https://…) sehingga label
             "diteruskan dari saluran" tidak pernah menempel; sekarang JID asli */
          forwardedNewsletterMessageInfo: require('../lib/saluran').jid() ? {
            newsletterName: require('../lib/saluran').nama(),
            newsletterJid: require('../lib/saluran').jid(),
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
      const sal = require('../lib/saluran');
      const link = sal.link();
      return m.reply(
        `📢 *SALURAN WHATSAPP*\n━━━━━━━━━━━━━━━━\n` +
        `🏷️ *${sal.nama()}*\n` +
        `📡 Status: ${sal.siap() ? '✅ terpasang' : '⚠️ belum lengkap'}\n\n` +
        `Ikuti saluran resmi *${cfg.botName}* untuk info update & fitur baru:\n\n` +
        `🔗 ${link}\n\n` +
        `📰 Info update di chat: *${P()}changelog*\n` +
        `🃏 Kartu saluran: *${P()}infosaluran*\n\n` +
        `_Owner: *${P()}postupdate* untuk kirim update ke saluran._`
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


/* ================= 4. MENU SALURAN (tampilan lengkap) =================
 * Perintah `salurkan` di atas hanya teks polos. User minta "menu saluran".
 * Ini versi visual: banner foto anime + status saluran + tombol buka link.
 */
const saluranmenu = {
  name: 'saluranmenu', desc: '📢 Menu saluran WhatsApp (status + link + tombol)',
  usage: 'saluranmenu',
  alias: ['menusaluran', 'saluraninfo', 'channelmenu'],
  async run({ sock, m }) {
    const cfgx = config2();
    const link = cfgx.links.channel || '';
    const P = () => cfgx.prefix[0];
    const aktif = !!link;
    const teks =
      `╭─〔 📢 SALURAN RESMI 〕─⬣\n` +
      `│ Status : ${aktif ? '✅ Tersambung' : '⚠️ Belum diatur'}\n` +
      `│ Bot    : ${cfgx.botName}\n` +
      `│ Link   : ${aktif ? 'tersedia' : '—'}\n` +
      `╰────────────⬣\n\n` +
      (aktif
        ? `📌 *Ikuti saluran* untuk update fitur & info penting tanpa\nmengganggu grup.\n\n🔗 ${link}\n\n_Semua orang bisa mengikuti lewat link ini._`
        : `📌 *Belum ada link saluran.*\n\n` +
          `*Cara memasang (pilih satu):*\n` +
          `▸ Otomatis: *${P()}salurkan buat*\n` +
          `▸ Pakai link sendiri: *${P()}salurkan set <link>*\n\n` +
          `*Cara ambil link:* WhatsApp → tab *Saluran* → saluranmu →\n` +
          `Bagikan → Salin link.`) +
      `\n\n🧭 *Perintah lain*\n` +
      `• ${P()}salurkan — info singkat\n` +
      `• ${P()}salurkan buat — buat saluran otomatis\n` +
      `• ${P()}salurkan set <link> — pasang link manual`;

    // 1) kirim dengan banner foto anime (sama seperti menu lain)
    let terkirim = false;
    try {
      const fs = require('fs');
      const path = require('path');
      const foto = path.join(__dirname, '..', 'assets', 'banners-anime', 'kota-malam.jpg');
      if (fs.existsSync(foto)) {
        await sock.sendMessage(m.chat, { image: fs.readFileSync(foto), caption: teks }, { quoted: m.raw });
        terkirim = true;
      }
    } catch (_) {}
    if (!terkirim) await m.reply(teks);

    // 2) tombol: buka link saluran (kalau ada) + bantuan
    try {
      const panel = require('../lib/panel');
      const tombol = [];
      if (aktif) tombol.push({ type: 'reply', title: '🔗 BUKA SALURAN', id: `saluranlink` });
      tombol.push({ type: 'reply', title: '📖 CARA PASANG', id: `salurancara` });
      await panel.kirimTombolAsli(sock, m.chat, {
        text: `📢 *SALURAN ${String(cfgx.botName).toUpperCase()}*\n\n${aktif ? 'Ketuk untuk membuka saluran.' : 'Belum ada link. Ketuk bantuan untuk cara memasang.'}`,
        footer: `${cfgx.botName} • WhatsApp Channel`,
        buttons: tombol
      }, m.raw);
    } catch (_) {}

    // 3) kalau ada link, kirim juga sebagai pesan berisi link yang bisa di-tap
    if (aktif) {
      try {
        await sock.sendMessage(m.chat, {
          text: `🔗 *${link}*`,
          matchedText: link,
          canonicalUrl: link
        }, { quoted: m.raw });
      } catch (_) {}
    }
  }
};

/* aksi tombol: saluranlink -> kirim link, salurancara -> panduan */
const saluranlink = {
  name: 'saluranlink', hidden: true,
  desc: 'Kirim link saluran', usage: 'saluranlink',
  async run({ sock, m }) {
    const cfgx = config2();
    const link = cfgx.links.channel;
    if (!link) return m.reply(`⚠️ Link saluran belum diset.\nKetik *${cfgx.prefix[0]}salurkan set <link>*`);
    return sock.sendMessage(m.chat, {
      text: `📢 *SALURAN ${String(cfgx.botName).toUpperCase()}*\n\n🔗 ${link}`,
      matchedText: link, canonicalUrl: link
    }, { quoted: m.raw });
  }
};

const salurancara = {
  name: 'salurancara', hidden: true,
  desc: 'Panduan memasang link saluran', usage: 'salurancara',
  async run({ m }) {
    const cfgx = config2();
    const P = cfgx.prefix[0];
    return m.reply(
      `📖 *CARA MEMASANG SALURAN*\n━━━━━━━━━━━━━━━━\n\n` +
      `*A. Otomatis*\n• ${P}salurkan buat\n\n` +
      `*B. Pakai link sendiri*\n` +
      `1. WhatsApp → tab *Saluran*\n` +
      `2. Buka saluranmu → *Bagikan* → *Salin link*\n` +
      `3. Kirim: ${P}salurkan set https://whatsapp.com/channel/XXXX\n\n` +
      `_Setelah diset, ${P}saluranmenu menampilkan link + tombol._`
    );
  }
};

function config2() { return require('../config'); }

module.exports = {
  category: 'info',
  commands: {
    ceklisbiru: ceklisBiru, diteruskan, salurkan,
    saluranmenu, saluranlink, salurancara
  }
};
