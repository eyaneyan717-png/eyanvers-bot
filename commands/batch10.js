'use strict';
/* ================= BATCH 10: LANGGANAN & PEMBAYARAN (inti bot premium) =================
 * ceklangganan / myvip  -> status langganan + limit hari ini
 * paket                 -> daftar harga
 * upgrade               -> cara beli (order) / kirim bukti
 * order                 -> buat pesanan paket
 * pesanan               -> daftar pesanan (owner)
 * setujui / tolak       -> konfirmasi pembayaran (owner)
 * perpanjang            -> perpanjang langganan (owner)
 * cabutpremium          -> cabut (owner)
 * listsewa / ceksewa / aktifkan -> admin sewa
 * limit                 -> cek limit pemakaian
 */
const cfg = require('../config');
const db = require('../lib/database');
const prem = require('../lib/premium');
const { isOwner } = require('../lib/utils');

const P = () => cfg.prefix[0];
const rp = n => 'Rp' + Number(n || 0).toLocaleString('id-ID');
const OWNER = m => m.isOwner || isOwner(m.sender, cfg);

module.exports = {
  category: 'info',
  commands: {
    /* ============ STATUS LANGGANAN ============ */
    ceklangganan: {
      name: 'ceklangganan', desc: '👑 Status langganan & sisa limit hari ini', usage: 'ceklangganan',
      alias: ['myvip', 'langgananku', 'statuspremium', 'cekpremium', 'masaaktif'],
      async run({ m }) {
        await m.react('👑');
        const i = prem.info(m.sender);
        const sisa = i.premium
          ? `┃ 📅 Aktif sampai : ${i.sampai.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}\n┃ ⏳ Sisa         : *${i.sisaHari} hari*`
          : `┃ 📅 Status       : _belum berlangganan_`;
        const limit = Object.entries(i.pakai).map(([k, v]) => `┃ • ${k.padEnd(9)}: ${v}`).join('\n');
        return m.reply(`👑 *LANGGANAN KAMU*

┃ 🎖️ Tier : *${i.namaTier}*
${sisa}

📊 *Pemakaian hari ini*
${limit}

${i.tier === 'free'
  ? `💡 Upgrade biar limit naik 10-16×:\n*${P()}paket* → lihat harga\n*${P()}upgrade* → cara beli`
  : `✅ Kamu dapat akses semua fitur premium.\n💰 Perpanjang: *${P()}paket*`}`);
      }
    },

    /* ============ DAFTAR PAKET ============ */
    paket: {
      name: 'paket', desc: '💰 Daftar paket & harga langganan', usage: 'paket',
      alias: ['harga', 'pricelist', 'listharga', 'daftarharga'],   // 'beli' DIHAPUS: paket hanya MENAMPILKAN harga, tidak membeli. .beli harus ke toko RPG (.buy)
      async run({ m }) {
        await m.react('💰');
        return m.reply(`💰 *PAKET ${cfg.botName.toUpperCase()}*

${prem.teksPaket()}

━━━━━━━━━━━━━━
🎯 *Bandingkan limit harian*
┃ 🆓 FREE    : AI 30 • Download 20 • Stalk 10
┃ ⭐ PREMIUM : AI 500 • Download 300 • Stalk 200
┃ 💎 VIP     : ♾️ *TANPA BATAS* semua

━━━━━━━━━━━━━━
💳 *Cara beli:*
1. Ketik *${P()}order premium30* (ganti dengan id paket)
2. Bot kirim nomor DANA/Gopay
3. Transfer sesuai nominal
4. Kirim bukti → owner konfirmasi
5. Akses langsung aktif ✅

💡 Cek dulu: *${P()}ceklangganan*`);
      }
    },

    /* ============ ORDER / BELI PAKET ============ */
    order: {
      name: 'order', desc: '🛒 Buat pesanan paket langganan', usage: 'order <id-paket>',
      alias: ['belipaket', 'pesanpaket', 'upgrade'],
      async run({ sock, m, arg }) {
        const id = (arg || '').toLowerCase().trim();
        const p = prem.PAKET.find(x => x.id === id);
        if (!p) {
          return m.reply(`🛒 *PILIH PAKET DULU*\n\n${prem.teksPaket()}\n\nContoh: *${P()}order premium30*`);
        }
        const d = db.load();
        d.pesanan = d.pesanan || [];
        // cegah dobel order paket sama yang masih pending
        const pending = d.pesanan.find(x => x.jid === m.sender && x.paket === p.id && x.status === 'pending');
        if (pending) {
          return m.reply(`🛒 Kamu sudah punya pesanan yang **menunggu konfirmasi**:\nID: \`${pending.id}\`\nPaket: ${p.nama}\nNominal: ${rp(p.harga)}\n\nSudah transfer? Kirim bukti ke owner, atau batalkan dengan *${P()}batalorder ${pending.id}*`);
        }
        const idOrder = 'ORD' + Date.now().toString(36).toUpperCase().slice(-6);
        d.pesanan.push({
          id: idOrder, jid: m.sender, nama: m.pushName || '-', paket: p.id, namaPaket: p.nama,
          hari: p.hari, tier: p.tier, harga: p.harga, status: 'pending', dibuat: Date.now()
        });
        db.save();

        await m.reply(`🛒 *PESANAN DIBUAT* ✅\n\n` +
          `┃ 🆔 ID Order : *${idOrder}*\n` +
          `┃ 📦 Paket    : ${p.emoji} ${p.nama}\n` +
          `┃ ⏱️ Durasi   : ${p.hari} hari\n` +
          `┃ 💰 Nominal  : *${rp(p.harga)}*\n\n` +
          `━━━━━━━━━━━━━━\n💳 *Transfer ke:*\n` +
          `┃ DANA  : ${cfg.donasi.dana}\n` +
          `┃ Gopay : ${cfg.donasi.gopay}\n\n` +
          `📸 Setelah transfer, kirim *bukti ke owner* (${cfg.ownerName})\n` +
          `Owner akan konfirmasi → akses aktif otomatis ✅\n\n` +
          `❌ Batal: *${P()}batalorder ${idOrder}*`);

        // notifikasi owner
        try {
          const oJid = cfg.ownerNumber + '@s.whatsapp.net';
          // FIX REQ-85: dulu m.sock?.sendMessage?.() -- m.sock tidak pernah ada,
          // jadi notifikasi pesanan ke owner DIAM-DIAM tidak pernah terkirim.
          await sock.sendMessage(oJid, {
            text: `💰 *PESANAN BARU*\n\nID: ${idOrder}\nDari: ${m.pushName || '-'} (@${m.sender.split('@')[0]})\nPaket: ${p.nama}\nNominal: ${rp(p.harga)}\n\nKonfirmasi:\n✅ *${P()}setujui ${idOrder}*\n❌ *${P()}tolak ${idOrder}*`,
            mentions: [m.sender]
          });
        } catch (_) {}
      }
    },

    /* ============ BATAL ORDER ============ */
    batalorder: {
      name: 'batalorder', desc: 'Batalkan pesanan yang belum dibayar', usage: 'batalorder <id>',
      alias: ['cancelorder', 'batalkanpesanan'],
      async run({ m, arg }) {
        const id = (arg || '').trim().toUpperCase();
        if (!id) return m.reply(`Contoh: *${P()}batalorder ORD123ABC*`);
        const d = db.load();
        d.pesanan = d.pesanan || [];
        const o = d.pesanan.find(x => x.id === id && x.jid === m.sender && x.status === 'pending');
        if (!o) return m.reply('❌ Pesanan tidak ditemukan atau sudah diproses');
        o.status = 'batal';
        db.save();
        return m.reply(`✅ Pesanan *${id}* dibatalkan.`);
      }
    },

    /* ============ DAFTAR PESANAN (OWNER) ============ */
    pesanan: {
      name: 'pesanan', desc: '📋 Daftar pesanan masuk (owner)', usage: 'pesanan [pending|lunas]',
      alias: ['daftarpesanan', 'orders', 'cekorder'],
      owner: true,
      async run({ m, arg }) {
        if (!OWNER(m)) return m.reply('Khusus owner');
        const d = db.load();
        const semua = (d.pesanan || []).slice().reverse();
        const filter = (arg || '').toLowerCase();
        const list = filter ? semua.filter(x => x.status === filter) : semua.filter(x => x.status === 'pending');
        if (!list.length) {
          const total = semua.length;
          return m.reply(`📋 Tidak ada pesanan *${filter || 'pending'}*.\n\nTotal pesanan tercatat: ${total}\nLihat lunas: *${P()}pesanan lunas*`);
        }
        const isi = list.slice(0, 10).map(x =>
          `🆔 *${x.id}* — ${x.namaPaket}\n` +
          `┃ 👤 @${String(x.jid).split('@')[0]} (${x.nama || '-'})\n` +
          `┃ 💰 ${rp(x.harga)} • 🗓️ ${new Date(x.dibuat).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })}\n` +
          `┃ ${x.status === 'pending' ? `✅ *${P()}setujui ${x.id}* ❌ *${P()}tolak ${x.id}*` : 'status: ' + x.status}`
        ).join('\n\n');
        return m.reply(`📋 *PESANAN (${filter || 'pending'})* — ${list.length} item\n\n${isi}`);
      }
    },

    /* ============ SETUJUI ============ */
    setujui: {
      name: 'setujui', desc: '✅ Konfirmasi pembayaran → aktifkan langganan (owner)', usage: 'setujui <id>',
      alias: ['konfirmasi', 'accorder', 'approve'],
      owner: true,
      async run({ sock, m, arg }) {
        if (!OWNER(m)) return m.reply('Khusus owner');
        const id = (arg || '').trim().toUpperCase();
        const d = db.load();
        d.pesanan = d.pesanan || [];
        const o = d.pesanan.find(x => x.id === id);
        if (!o) return m.reply(`❌ Pesanan *${id}* tidak ditemukan.\nLihat: *${P()}pesanan*`);
        if (o.status !== 'pending') return m.reply(`Pesanan *${id}* sudah berstatus *${o.status}*`);

        o.status = 'lunas';
        o.dikonfirmasi = Date.now();
        db.save();

        const u = prem.beri(o.jid, o.hari, o.tier);
        const sisa = prem.sisaHari(o.jid);

        await m.reply(`✅ *PESANAN ${id} DISETUJUI*\n\nPembeli: @${o.jid.split('@')[0]}\nPaket: ${o.namaPaket}\nAktif: ${sisa} hari (${prem.NAMA_TIER[o.tier]})`, { mentions: [o.jid] });

        try {
          await sock.sendMessage(o.jid, {
            text: `🎉 *PEMBAYARAN BERHASIL!*\n\n` +
              `┃ 🆔 Order : ${id}\n` +
              `┃ 📦 Paket : ${o.namaPaket}\n` +
              `┃ 🎖️ Tier  : ${prem.NAMA_TIER[o.tier]}\n` +
              `┃ ⏳ Aktif : *${sisa} hari lagi*\n\n` +
              `Sampai: ${u.premiumUntil ? new Date(u.premiumUntil).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '-'}\n\n` +
              `Semua fitur premium sudah terbuka ✅\nCek: *${P()}ceklangganan*`
          });
        } catch (_) {}
      }
    },

    /* ============ TOLAK ============ */
    tolak: {
      name: 'tolak', desc: '❌ Tolak pesanan (owner)', usage: 'tolak <id> [alasan]',
      alias: ['rejectorder', 'tolakpesanan'],
      owner: true,
      async run({ sock, m, arg }) {
        if (!OWNER(m)) return m.reply('Khusus owner');
        const [idRaw, ...sisa] = (arg || '').trim().split(/\s+/);
        const id = (idRaw || '').toUpperCase();
        const alasan = sisa.join(' ') || 'tidak ada keterangan';
        const d = db.load();
        d.pesanan = d.pesanan || [];
        const o = d.pesanan.find(x => x.id === id);
        if (!o) return m.reply(`❌ Pesanan *${id}* tidak ditemukan`);
        if (o.status !== 'pending') return m.reply(`Pesanan *${id}* sudah *${o.status}*`);
        o.status = 'tolak';
        o.alasan = alasan;
        db.save();
        await m.reply(`❌ Pesanan *${id}* ditolak. Alasan: ${alasan}`);
        try {
          await sock.sendMessage(o.jid, {
            text: `❌ *PESANAN ${id} DITOLAK*\n\nPaket: ${o.namaPaket}\nAlasan: ${alasan}\n\nHubungi owner: *${P()}owner*`
          });
        } catch (_) {}
      }
    },

    /* ============ PERPANJANG (OWNER) ============ */
    perpanjang: {
      name: 'perpanjang', desc: '⏳ Perpanjang langganan user (owner)', usage: 'perpanjang @user <hari>',
      alias: ['addmasa', 'tambahmasa'],
      owner: true,
      async run({ m, arg }) {
        if (!OWNER(m)) return m.reply('Khusus owner');
        const target = (m.mentions && (m.mentions || [])[0]) || (m.quoted && m.quoted.sender);
        if (!target) return m.reply(`Tag atau balas orangnya.\nContoh: *${P()}perpanjang @628xxx 30*`);
        const num = String(arg || '').match(/\d+/);
        const hari = num ? parseInt(num[0], 10) : 30;
        if (hari < 1 || hari > 3650) return m.reply('Hari harus 1–3650');
        prem.beri(target, hari, 'premium');
        return m.reply(`✅ @${target.split('@')[0]} diperpanjang *${hari} hari*\nSisa: *${prem.sisaHari(target)} hari* (${prem.NAMA_TIER.premium})`, { mentions: [target] });
      }
    },

    /* ============ CABUT (OWNER) ============ */
    cabutpremium: {
      name: 'cabutpremium', desc: '🚫 Cabut langganan user (owner)', usage: 'cabutpremium @user',
      alias: ['hapuspremium', 'revokepremium'],
      owner: true,
      async run({ m }) {
        if (!OWNER(m)) return m.reply('Khusus owner');
        const target = (m.mentions && (m.mentions || [])[0]) || (m.quoted && m.quoted.sender);
        if (!target) return m.reply(`Tag atau balas orangnya.\nContoh: *${P()}cabutpremium @628xxx*`);
        prem.cabut(target);
        return m.reply(`🚫 Langganan @${target.split('@')[0]} dicabut.\nKembali ke 🆓 FREE.`, { mentions: [target] });
      }
    },

    /* ============ DAFTAR LANGGANAN ============ */
    listsewa: {
      name: 'listsewa', desc: '📋 Daftar semua pelanggan aktif (owner)', usage: 'listsewa',
      alias: ['daftarpremium', 'pelanggan', 'langganan'],
      owner: true,
      async run({ m }) {
        if (!OWNER(m)) return m.reply('Khusus owner');
        const d = prem.daftar();
        if (!d.length) return m.reply('📋 Belum ada pelanggan aktif.\n\nJual paket: *' + P() + 'paket*');
        const isi = d.slice(0, 25).map((x, i) =>
          `${i + 1}. ${x.tier === 'vip' ? '💎' : '⭐'} @${x.jid.split('@')[0]}\n   ⏳ ${x.sisaHari} hari • sampai ${x.sampai.toLocaleDateString('id-ID')}`
        ).join('\n');
        return m.reply(`📋 *PELANGGAN AKTIF (${d.length})*\n\n${isi}`);
      }
    },

    /* ============ CEK STATUS USER (OWNER/ADMIN) ============ */
    ceksewa: {
      name: 'ceksewa', desc: '🔍 Cek status langganan seseorang', usage: 'ceksewa @user',
      alias: ['cekuser', 'statususer'],
      async run({ m }) {
        const target = (m.mentions && (m.mentions || [])[0]) || (m.quoted && m.quoted.sender) || m.sender;
        const i = prem.info(target);
        return m.reply(`🔍 *STATUS @${target.split('@')[0]}*\n\n` +
          `🎖️ Tier: ${i.namaTier}\n` +
          `📅 ${i.premium ? 'Aktif sampai ' + i.sampai.toLocaleDateString('id-ID') + ' (' + i.sisaHari + ' hari)' : 'Tidak berlangganan'}\n\n` +
          `📊 Limit hari ini:\n${Object.entries(i.pakai).map(([k, v]) => `┃ ${k}: ${v}`).join('\n')}`);
      }
    }
  }
};
