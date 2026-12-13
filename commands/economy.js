'use strict';
/* ================= EKONOMI, XP, ANGPAO, LEADERBOARD ================= */
const cfg = require('../config');
const db = require('../lib/database');
const level = require('../lib/level');
const { num, randomInt, parseDur, formatDur, tanggal } = require('../lib/utils');

/** catat transaksi dompet riil (maks 100 entri terakhir) */
function logTx(d, type, from, to, amount, note) {
  d.tx = d.tx || [];
  d.tx.push({ t: Date.now(), type, from, to, amount, note });
  if (d.tx.length > 100) d.tx.splice(0, d.tx.length - 100);
}

module.exports = {
  category: 'ekonomi',
  commands: {
    balance: {
      name: 'balance', desc: 'Cek saldo uangmu', usage: 'balance',
      alias: ['saldo', 'atm', 'money', 'uang'],
      async run({ sock, m }) {
        const u = db.user(m.sender);
        await m.reply(`💳 *SALDO KAMU*\n\n💰 Uang: *$${num(u.money)}*\n🏦 Bank: *$${num(u.bank)}*\n💎 Total: *$${num(u.money + u.bank)}*\n\n💡 Cara dapat uang: main game, *.daily*, *.angpao*, naik level!`);
      }
    },

    daily: {
      name: 'daily', desc: 'Klaim hadiah harian', usage: 'daily',
      alias: ['claim', 'harian'],
      async run({ m, db: database }) {
        const u = database.user(m.sender);
        const cooldown = 24 * 60 * 60 * 1000;
        const last = u.lastDaily || 0;
        if (Date.now() - last < cooldown) {
          return m.reply(`⏳ Kamu sudah klaim hari ini!\nTunggu *${formatDur(last + cooldown - Date.now())}* lagi.`);
        }
        const kemarin = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
        u.streakDaily = (u.lastDaily && new Date(u.lastDaily).toISOString().slice(0, 10) === kemarin) ? (u.streakDaily || 0) + 1 : 1;
        const reward = 500 + Math.min(u.streakDaily, 7) * 150;
        u.money += reward;
        u.lastDaily = Date.now();
        database.save();
        await m.reply(`🎁 *DAILY CLAIM!* 🔥\n\n+*$${num(reward)}* 💰\n🔥 Streak: *${u.streakDaily} hari* — makin lama makin besar (maks hari ke-7)!\nSaldo: $${num(u.money)}\n\nBesok klaim lagi ya! ✨`);
      }
    },

    monthly: {
      name: 'monthly', desc: 'Klaim hadiah bulanan', usage: 'monthly',
      async run({ m, db: database }) {
        const u = database.user(m.sender);
        const cooldown = 30 * 24 * 60 * 60 * 1000;
        if (Date.now() - (u.lastMonthly || 0) < cooldown) {
          return m.reply(`⏳ Bulan depan baru bisa klaim lagi!\nTunggu *${formatDur((u.lastMonthly || 0) + cooldown - Date.now())}*`);
        }
        const reward = randomInt(15000, 30000);
        u.money += reward;
        u.lastMonthly = Date.now();
        database.save();
        await m.reply(`🎊 *MONTHLY CLAIM!*\n\nJackpot bulanan: *$${num(reward)}* 💰\nSaldo: $${num(u.money)}`);
      }
    },

    transfer: {
      name: 'transfer', desc: 'Transfer uang ke teman', usage: 'transfer @user <jumlah>',
      alias: ['tf', 'kirim'],
      async run({ m, args, db: database }) {
        const target = (m.mentions || [])[0] || (m.quoted && m.quoted.sender);
        const amount = parseInt(args.find(a => /^\d+$/.test(a)), 10);
        if (!target || !amount) return m.reply(`Contoh: *${cfg.prefix[0]}transfer @user 500*`);
        const from = database.user(m.sender);
        const to = database.user(target);
        if (from.money < amount) return m.reply('Uangmu tidak cukup!');
        from.money -= amount;
        to.money += amount;
        database.save();
        await m.reply(`✅ *TRANSFER BERHASIL*\n💸 $${num(amount)} → @${target.split('@')[0]}\nSaldo kamu: $${num(from.money)}`, { mentions: [target] });
      }
    },

    bank: {
      name: 'bank', desc: 'Nabung / tarik uang di bank', usage: 'bank save|withdraw <jumlah>',
      alias: ['nabung'],
      async run({ m, args, db: database }) {
        const action = (args[0] || '').toLowerCase();
        const amount = parseInt(args[1], 10);
        const u = database.user(m.sender);
        if (!Number.isInteger(amount) || amount <= 0) return m.reply('Jumlah harus angka positif! *bank save 1000*');
        if (action === 'save' || action === 'nabung') {
          if (u.money < amount) return m.reply('Uang tidak cukup! *bank save 1000*');
          u.money -= amount; u.bank += amount;
          database.save();
          return m.reply(`🏦 *NABUNG BERHASIL*\n💵 +$${num(amount)} ke bank\nBank: $${num(u.bank)} | Cash: $${num(u.money)}`);
        }
        if (action === 'withdraw' || action === 'tarik' || action === 'wd') {
          if (u.bank < amount) return m.reply('Saldo bank tidak cukup! *bank withdraw 1000*');
          u.bank -= amount; u.money += amount;
          database.save();
          return m.reply(`🏦 *TARIK BERHASIL*\n💵 +$${num(amount)} ke cash\nBank: $${num(u.bank)} | Cash: $${num(u.money)}`);
        }
        return m.reply(`🏦 *BANK EYANVERS*\n\nSaldo bank: *$${num(u.bank)}*\nCash: *$${num(u.money)}*\n\n*bank save <jumlah>* — nabung\n*bank withdraw <jumlah>* — tarik`);
      }
    },

    dompet: {
      name: 'dompet', desc: '💳 Dompet Rupiah (uang beneran) — saldo & aksi cepat', usage: 'dompet',
      alias: ['wallet', 'dompetriil'],
      async run({ sock, m, db: database }) {
        const panel = require('../lib/panel');
        const d = database.load();
        d.wallet = d.wallet || {};
        d.angpao = d.angpao || {};
        const saldo = d.wallet[m.sender] || 0;
        const aktif = Object.values(d.angpao).filter(a => a.chat === m.chat && a.packets.some(p => !p.taken) && Date.now() - a.at < 600000).length;
        return panel.sendInteractive(sock, m.chat, {
          title: '💳 DOMPET RIIL (RUPIAH)',
          text: `👤 ${m.pushName || 'Kamu'}\n💰 Saldo: *Rp${num(saldo)}*\n🧧 Angpao aktif di chat ini: *${aktif}*\n\nTop up / tarik ke DANA-Gopay / kirim angpao 👇`,
          buttons: [
            { id: `${cfg.prefix[0]}angpao`, text: '🧧 Kirim Angpao' },
            { id: `${cfg.prefix[0]}topup`, text: '💳 Top Up' },
            { id: `${cfg.prefix[0]}tarikdana`, text: '🏦 Tarik Dana' },
            { id: `${cfg.prefix[0]}riwayattx`, text: '📜 Riwayat' }
          ]
        }, m.raw);
      }
    },

    topup: {
      name: 'topup', desc: '💳 Top up saldo Rupiah via DANA/Gopay (dikonfirmasi owner)', usage: 'topup <jumlah>',
      alias: ['topupsaldo', 'deposit'],
      async run({ sock, m, args, db: database }) {
        const panel = require('../lib/panel');
        const d = database.load();
        d.pending = d.pending || [];
        const amount = parseInt(args[0], 10);
        if (!Number.isInteger(amount) || amount < 5000) {
          return panel.sendInteractive(sock, m.chat, {
            title: '💳 TOP UP SALDO RIIL',
            text: '1️⃣ Transfer ke:\n💳 *DANA / Gopay: 6285783678277* (a.n. Eyan)\n\n2️⃣ Ketik: *topup <jumlah>*\nContoh: *topup 50000*\n\n3️⃣ Owner cek mutasi & konfirmasi (kamu dapat notifikasi)\n\n💰 Minimal top up: Rp5.000',
            buttons: [
              { id: `${cfg.prefix[0]}topup 50000`, text: '💳 Top Up Rp50.000' },
              { id: `${cfg.prefix[0]}topup 100000`, text: '💳 Top Up Rp100.000' },
              { id: `${cfg.prefix[0]}owner`, text: '📞 Hubungi Owner' },
              { id: `${cfg.prefix[0]}dompet`, text: '👛 Dompet Saya' }
            ]
          }, m.raw);
        }
        const id = 'TU' + Date.now().toString(36).slice(-5).toUpperCase();
        d.pending.push({ id, type: 'topup', jid: m.sender, amount, at: Date.now(), status: null });
        database.save();
        await m.reply(`📝 *PERMINTAAN TOP UP*\nID: *${id}*\nJumlah: *Rp${num(amount)}*\n\nTransfer dulu ke *DANA/Gopay: 6285783678277* (a.n. Eyan), lalu tunggu konfirmasi owner. 🙏`);
        sock.sendMessage(cfg.ownerNumber + '@s.whatsapp.net', {
          text: `💳 *TOP UP BARU*\nID: ${id}\nDari: @${m.sender.split('@')[0]}\nJumlah: Rp${num(amount)}\n\nSetelah cek mutasi DANA/Gopay:\n✅ *.topupok ${id}*\n❌ *.topuptolak ${id}*`,
          mentions: [m.sender]
        }).catch(() => {});
      }
    },

    topupok: {
      name: 'topupok', desc: '✅ Konfirmasi top up user (owner)', usage: 'topupok <id>', owner: true,
      alias: ['konfirmtopup'],
      async run({ sock, m, args, db: database }) {
        const d = database.load();
        d.pending = d.pending || []; d.wallet = d.wallet || {};
        const p = d.pending.find(x => x.id === args[0] && x.type === 'topup');
        if (!p || p.status) return m.reply('📥 *PROSES PERMINTAAN*\n\n⚠️ Permintaan *' + String((args && args[0]) || '-') + '* tidak ditemukan atau sudah diproses.\n\n*Cara pakai:* *.proses <ID>* (khusus owner)\nLihat daftar menunggu: *.daftarpermintaan*');
        p.status = 'ok';
        d.wallet[p.jid] = (d.wallet[p.jid] || 0) + p.amount;
        logTx(d, 'topup', 'OWNER', p.jid, p.amount, `Top up ${p.id} dikonfirmasi`);
        database.save();
        await sock.sendMessage(p.jid, { text: `✅ *TOP UP BERHASIL!*\n+Rp${num(p.amount)} masuk ke dompetmu 💳\nSaldo: Rp${num(d.wallet[p.jid])}\n\nCek: *dompet*` }).catch(() => {});
        await m.reply(`✅ Top up *Rp${num(p.amount)}* untuk @${p.jid.split('@')[0]} dikonfirmasi.`, { mentions: [p.jid] });
      }
    },

    topuptolak: {
      name: 'topuptolak', desc: '❌ Tolak permintaan top up (owner)', usage: 'topuptolak <id>', owner: true,
      async run({ sock, m, args, db: database }) {
        const d = database.load();
        d.pending = d.pending || [];
        const p = d.pending.find(x => x.id === args[0] && x.type === 'topup');
        if (!p || p.status) return m.reply('📋 *PERMINTAAN*\n\n⚠️ Permintaan *' + String((args && args[0]) || '-') + '* tidak ditemukan atau sudah diproses.\n\n*Cara pakai:* *.' + String(m.command || 'perintah') + ' <ID>*\nContoh: *.' + String(m.command || 'perintah') + ' #1*\n\nLihat daftar: *.daftarpermintaan*');
        p.status = 'tolak';
        database.save();
        await sock.sendMessage(p.jid, { text: `❌ Top up Rp${num(p.amount)}-mu ditolak. Info: *${cfg.prefix[0]}owner*` }).catch(() => {});
        await m.reply('❌ Top up ditolak.');
      }
    },

    tarikdana: {
      name: 'tarikdana', desc: '🏦 Tarik saldo ke DANA/Gopay (uang beneran, dikirim owner)', usage: 'tarikdana <jumlah> <nomor_dana/gopay>',
      alias: ['cairkan', 'withdraw', 'payout'],
      async run({ sock, m, args, db: database }) {
        const d = database.load();
        d.pending = d.pending || []; d.wallet = d.wallet || {};
        const sub = (args[0] || '').toLowerCase();
        const isOwner = String(m.sender).includes(cfg.ownerNumber);
        if (sub === 'setuju' || sub === 'tolak') {
          if (!isOwner) return m.reply('👑 Khusus owner!');
          const p = d.pending.find(x => x.id === args[1] && x.type === 'tarik');
          if (!p || p.status) return m.reply('📋 *PERMINTAAN*\n\n⚠️ Permintaan *' + String((args && args[0]) || '-') + '* tidak ditemukan atau sudah diproses.\n\n*Cara pakai:* *.' + String(m.command || 'perintah') + ' <ID>*\nContoh: *.' + String(m.command || 'perintah') + ' #1*\n\nLihat daftar: *.daftarpermintaan*');
          if (sub === 'setuju') {
            p.status = 'ok';
            database.save();
            await sock.sendMessage(p.jid, { text: `✅ *TARIK DANA TERKIRIM!*\n*Rp${num(p.amount)}* sudah dikirim ke *${p.dest}* (DANA/Gopay).\n\nTerima kasih sudah pakai layanan kami! 🙏` }).catch(() => {});
            return m.reply(`✅ Rp${num(p.amount)} → ${p.dest} ditandai terkirim.`);
          }
          p.status = 'tolak';
          d.wallet[p.jid] = (d.wallet[p.jid] || 0) + p.amount;
          logTx(d, 'refund', 'SISTEM', p.jid, p.amount, `Tarik dana ${p.id} ditolak — dikembalikan`);
          database.save();
          await sock.sendMessage(p.jid, { text: `❌ Tarik dana Rp${num(p.amount)} ditolak — dana sudah dikembalikan ke dompetmu.` }).catch(() => {});
          return m.reply('❌ Ditolak, dana dikembalikan ke user.');
        }
        const amount = parseInt(args[0], 10);
        const dest = (args[1] || '').replace(/[^0-9]/g, '');
        const saldo = d.wallet[m.sender] || 0;
        if (!Number.isInteger(amount) || amount < 10000) return m.reply(`Minimal penarikan *Rp10.000*.\nContoh: *${cfg.prefix[0]}tarikdana 50000 085783678277*`);
        if (!dest || dest.length < 9) return m.reply('Masukkan nomor DANA/Gopay tujuan!\nContoh: *tarikdana 50000 0812xxxxxxx*');
        if (saldo < amount) return m.reply(`Saldo tidak cukup! Dompetmu: *Rp${num(saldo)}*\nTop up: *${cfg.prefix[0]}topup*`);
        d.wallet[m.sender] = saldo - amount;
        const id = 'TD' + Date.now().toString(36).slice(-5).toUpperCase();
        d.pending.push({ id, type: 'tarik', jid: m.sender, amount, dest, at: Date.now(), status: null });
        logTx(d, 'tarik', m.sender, 'PENDING-' + dest, amount, `Pengajuan tarik dana ${id}`);
        database.save();
        await m.reply(`🏦 *PERMINTAAN TARIK DANA*\nID: *${id}*\nJumlah: *Rp${num(amount)}*\nTujuan: *${dest}*\n\nDana ditahan sementara — owner akan kirim manual ke DANA/Gopay-mu. ⏳`);
        sock.sendMessage(cfg.ownerNumber + '@s.whatsapp.net', {
          text: `🏦 *TARIK DANA BARU*\nID: ${id}\nDari: @${m.sender.split('@')[0]}\nJumlah: Rp${num(amount)}\nKe: ${dest}\n\nSetelah kirim manual via DANA/Gopay:\n✅ *.tarikdana setuju ${id}*\n❌ *.tarikdana tolak ${id}* (dana dikembalikan)`,
          mentions: [m.sender]
        }).catch(() => {});
      }
    },

    angpao: {
      name: 'angpao', desc: '🧧 Angpao UANG BENERAN (Rupiah) — rebutan tap!', usage: 'angpao <jumlah> [paket] / angpao buka <id>',
      alias: ['hongbao', 'angpaoriil'],
      group: true,
      async run({ sock, m, args, db: database }) {
        const panel = require('../lib/panel');
        const d = database.load();
        d.angpao = d.angpao || {}; d.wallet = d.wallet || {};
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'buka') {
          const a = d.angpao[args[1]];
          if (!a) return m.reply('Angpao tidak ditemukan / sudah kedaluwarsa.');
          if (Date.now() - a.at > 600000) return m.reply('⏰ Angpao sudah kedaluwarsa!');
          if (a.taken[m.sender]) return m.reply('Kamu sudah ambil angpao ini! Biar yang lain kebagian 😄');
          const sisa = a.packets.filter(p => !p.taken);
          if (!sisa.length) return m.reply('💨 Angpao sudah habis diborong!');
          const pkt = sisa[Math.floor(Math.random() * sisa.length)];
          pkt.taken = true; pkt.by = m.sender;
          a.taken[m.sender] = true;
          d.wallet[m.sender] = (d.wallet[m.sender] || 0) + pkt.amount;
          logTx(d, 'angpao', a.from, m.sender, pkt.amount, `Angpao ${a.id}`);
          database.save();
          const sisaN = a.packets.filter(x => !x.taken).length;
          await m.reply(`🧧 *ANGPAO DAPET!* 🎉\nKamu dapat: *Rp${num(pkt.amount)}*\n💳 Saldo: Rp${num(d.wallet[m.sender])}\n\nSisa paket: ${sisaN}/${a.packets.length}`);
          if (sisaN > 0) {
            return panel.sendInteractive(sock, m.chat, {
              title: '🧧 ANGPAO MASIH ADA!',
              text: `Masih ada *${sisaN} paket*! Ajak yang lain rebutan 👇`,
              buttons: [
                { id: `${cfg.prefix[0]}angpao buka ${a.id}`, text: '🧧 Buka Angpao' },
                { id: `${cfg.prefix[0]}dompet`, text: '💳 Dompet' }
              ]
            }, m.raw);
          }
          return sock.sendMessage(m.chat, {
            text: `🎊 Angpao *Rp${num(a.total)}* dari @${a.from.split('@')[0]} sudah habis diborong!`,
            mentions: [a.from]
          }).catch(() => {});
        }
        const amount = parseInt(args[0], 10);
        const nPaket = Math.min(Math.max(parseInt(args[1], 10) || 5, 1), 10);
        if (!Number.isInteger(amount) || amount < 1000) {
          return panel.sendInteractive(sock, m.chat, {
            title: '🧧 ANGPAO UANG BENERAN',
            text: 'Kirim angpao *Rupiah* untuk direbut member grup!\n💰 Minimal Rp1.000 • 1-10 paket • rebutan 10 menit\n\nContoh: *angpao 20000 5*',
            buttons: [
              { id: `${cfg.prefix[0]}angpao 5000 5`, text: '🧧 Rp5.000 (5 paket)' },
              { id: `${cfg.prefix[0]}angpao 10000 5`, text: '🧧 Rp10.000 (5 paket)' },
              { id: `${cfg.prefix[0]}angpao 50000 10`, text: '🧧 Rp50.000 (10 paket)' },
              { id: `${cfg.prefix[0]}topup`, text: '💳 Top Up Dulu' }
            ]
          }, m.raw);
        }
        const saldo = d.wallet[m.sender] || 0;
        if (saldo < amount) return m.reply(`Saldo dompet tidak cukup! Butuh *Rp${num(amount)}*, saldomu *Rp${num(saldo)}*.\n\nTop up: *${cfg.prefix[0]}topup* 💳`);
        // pecah jadi paket acak
        const packets = [];
        let sisaU = amount;
        for (let i = 0; i < nPaket; i++) {
          const remaining = nPaket - i;
          const v = i === nPaket - 1
            ? sisaU
            : Math.max(100, Math.floor(Math.random() * Math.max(100, Math.floor(sisaU / remaining * 2) - 100)) + 100);
          packets.push({ amount: Math.min(v, sisaU), taken: false, by: null });
          sisaU -= Math.min(v, sisaU);
        }
        d.wallet[m.sender] = saldo - amount;
        const id = 'AP' + Date.now().toString(36).slice(-5).toUpperCase();
        d.angpao[id] = { id, chat: m.chat, from: m.sender, total: amount, packets, taken: {}, at: Date.now() };
        logTx(d, 'angpao-kirim', m.sender, 'GRUP', amount, `Kirim angpao ${id} (${nPaket} paket)`);
        database.save();
        await sock.sendMessage(m.chat, {
          text: `🧧 *ANGPAO DARI @${m.sender.split('@')[0]}!* 🧧\n\n💵 Total: *Rp${num(amount)}* (${nPaket} paket)\n⚡ *REBUTAN!* Siapa cepat dia dapat!\n⏰ Berlaku 10 menit`,
          mentions: [m.sender]
        }, { quoted: m.raw });
        return panel.sendInteractive(sock, m.chat, {
          title: '🧧 ANGPAO REAL — REBUTAN!',
          text: 'Ketuk untuk buka angpao sekarang! 👇',
          buttons: [
            { id: `${cfg.prefix[0]}angpao buka ${id}`, text: '🧧 Buka Angpao!' },
            { id: `${cfg.prefix[0]}dompet`, text: '💳 Dompet Saya' }
          ]
        }, m.raw);
      }
    },

    riwayattx: {
      name: 'riwayattx', desc: '📜 Riwayat transaksi dompet Rupiahmu', usage: 'riwayattx',
      alias: ['mutasi', 'riwayat'],
      async run({ sock, m, db: database }) {
        const d = database.load();
        const tx = (d.tx || []).filter(t => t.from === m.sender || t.to === m.sender).slice(-10).reverse();
        if (!tx.length) return m.reply('Belum ada transaksi.\nMulai: *topup* / *angpao* / *misi*');
        const list = tx.map(t => {
          const arah = t.to === m.sender ? 'MASUK ➕' : 'KELUAR ➖';
          return `• ${arah} Rp${num(t.amount)} — ${t.note}\n   ${new Date(t.t).toLocaleString('id-ID')}`;
        }).join('\n');
        await m.reply(`📜 *RIWAYAT TRANSAKSI*\n\n${list}\n\n💳 Saldo: *dompet*`);
      }
    },

    giveaway: {
      name: 'giveaway', desc: '🎁 Giveaway UANG BENERAN — tap ikut, pemenang diundi!', usage: 'giveaway <jumlah> [detik]',
      alias: ['undian', 'gv'],
      group: true,
      async run({ sock, m, args, db: database }) {
        const panel = require('../lib/panel');
        const d = database.load();
        d.wallet = d.wallet || {}; d.giveaway = d.giveaway || {};
        const isOwner = String(m.sender).includes(cfg.ownerNumber);
        const meta = await sock.groupMetadata(m.chat).catch(() => null);
        const isAdmin = !!meta?.participants?.find(x => x.id === m.sender)?.admin;
        const sub = (args[0] || '').toLowerCase();
        // bersihkan sesi basi (mis. setelah bot restart) — kembalikan dana penyelenggara
        for (const [gid, g] of Object.entries(d.giveaway)) {
          if (Date.now() - g.at > (g.dur * 1000 + 300000)) {
            if (g.owner && !g.done) {
              d.wallet[g.owner] = (d.wallet[g.owner] || 0) + g.amount;
              logTx(d, 'refund', 'POOL', g.owner, g.amount, `Giveaway ${gid} kedaluwarsa (recovery)`);
            }
            delete d.giveaway[gid];
            database.save();
          }
        }
        if (sub === 'ikut') {
          const g = d.giveaway[args[1]];
          if (!g) return m.reply('Giveaway tidak ditemukan / sudah berakhir.');
          if (Date.now() - g.at > g.dur * 1000) return m.reply('⏰ Giveaway sudah berakhir!');
          if (g.joined[m.sender]) return m.reply('Kamu sudah ikut! Sabar ya 😄');
          g.joined[m.sender] = m.pushName || m.sender.split('@')[0];
          database.save();
          return m.reply(`✅ *IKUT GIVEAWAY!* 🎁 (${Object.keys(g.joined).length} peserta)\nTunggu pengundian... 🤞`);
        }
        const amount = parseInt(args[0], 10);
        const dur = Math.min(Math.max(parseInt(args[1], 10) || 60, 15), 600);
        if (!isOwner && !isAdmin) return m.reply('🎁 Hanya owner/admin grup yang bisa membuat giveaway!');
        if (!Number.isInteger(amount) || amount < 1000) return m.reply(`Contoh: *${cfg.prefix[0]}giveaway 20000 60*\n(jumlah Rupiah & durasi detik)`);
        const ownerJid = isOwner ? m.sender : cfg.ownerNumber + '@s.whatsapp.net';
        const saldo = d.wallet[ownerJid] || 0;
        if (saldo < amount) return m.reply(`Saldo hadiah tidak cukup! (Rp${num(saldo)} / butuh Rp${num(amount)})\nOwner top up: *${cfg.prefix[0]}topup*`);
        d.wallet[ownerJid] = saldo - amount;
        const id = 'GW' + Date.now().toString(36).slice(-5).toUpperCase();
        d.giveaway[id] = { id, chat: m.chat, amount, dur, joined: {}, at: Date.now(), owner: ownerJid, done: false };
        logTx(d, 'giveaway', ownerJid, 'POOL', amount, `Pool giveaway ${id}`);
        database.save();
        await sock.sendMessage(m.chat, {
          text: `🎁 *GIVEAWAY Rp${num(amount)}!* 🎁\nDari: @${m.sender.split('@')[0]}\n⏳ Durasi: ${dur} detik\n\nKetuk *IKUT* — pemenang diundi acak, hadiah masuk dompet! 🎲`,
          mentions: [m.sender]
        }, { quoted: m.raw });
        await panel.sendInteractive(sock, m.chat, {
          title: '🎁 GIVEAWAY — TAP UNTUK IKUT!',
          text: `Hadiah: *Rp${num(amount)}* masuk ke dompet pemenang!\nKetuk sekarang 👇`,
          buttons: [
            { id: `${cfg.prefix[0]}giveaway ikut ${id}`, text: '🎉 IKUT GIVEAWAY' },
            { id: `${cfg.prefix[0]}dompet`, text: '💳 Dompet' }
          ]
        }, m.raw);
        setTimeout(async () => {
          try {
            const g = d.giveaway[id];
            if (!g) return;
            g.done = true;
            const peserta = Object.keys(g.joined);
            delete d.giveaway[id];
            if (!peserta.length) {
              d.wallet[ownerJid] = (d.wallet[ownerJid] || 0) + amount;
              logTx(d, 'refund', 'POOL', ownerJid, amount, `Giveaway ${id} tanpa peserta`);
              database.save();
              return sock.sendMessage(m.chat, { text: `🎁 Giveaway Rp${num(amount)} batal — tidak ada peserta. Dana kembali ke penyelenggara.` }).catch(() => {});
            }
            const win = peserta[Math.floor(Math.random() * peserta.length)];
            d.wallet[win] = (d.wallet[win] || 0) + amount;
            logTx(d, 'giveaway-menang', 'POOL', win, amount, `Menang giveaway ${id}`);
            database.save();
            sock.sendMessage(m.chat, {
              text: `🎊 *PEMENANG GIVEAWAY!* 🎊\n\n🏆 @${win.split('@')[0]}\n💰 Hadiah: *Rp${num(amount)}* langsung masuk dompet!\n\n💳 Cek: *dompet*`,
              mentions: [win]
            }).catch(() => {});
          } catch (e) { /* diamkan */ }
        }, dur * 1000);
      }
    },

    daftar: {
      name: 'daftar', desc: '📝 Daftar member bot (tap) — bonus $500 + kartu member!', usage: 'daftar [pria|wanita] [umur]',
      alias: ['register', 'signup', 'gabung'],
      async run({ sock, m, args, db: database }) {
        const panel = require('../lib/panel');
        const u = database.user(m.sender);
        if (u.registered) {
          return panel.sendInteractive(sock, m.chat, {
            title: `🎫 KARTU MEMBER — ${m.pushName || 'Member'}`,
            text: `✅ Terdaftar sebagai member ${cfg.botName}!\n👤 Gender: ${u.gender || '-'} | 🎂 Umur: ${u.age || '-'}\n⭐ Level: ${u.level || 1} | 💳 Saldo: $${num(u.money)}\n🎁 Bonus pendaftaran sudah diklaim.`,
            buttons: [
              { id: `${cfg.prefix[0]}profil`, text: '👤 Profil Lengkap' },
              { id: `${cfg.prefix[0]}bonus`, text: '🎁 Bonus Harian' },
              { id: `${cfg.prefix[0]}referral`, text: '🔗 Undang Teman' }
            ]
          }, m.raw);
        }
        const g = (args[0] || '').toLowerCase();
        const umur = parseInt(args[1], 10);
        if (!['pria', 'wanita'].includes(g) || !umur) {
          return panel.sendInteractive(sock, m.chat, {
            title: '📝 DAFTAR MEMBER',
            text: `Bergabung jadi member ${cfg.botName} dan dapat *bonus $500!* 🎁\n\nPilih gender & rentang umurmu 👇`,
            buttons: [
              {
                type: 'select', title: '👤 Pilih Profil',
                rows: [
                  { id: `${cfg.prefix[0]}daftar pria 15`, title: '🧑 Pria — Remaja (13-17)', description: 'Ketuk untuk mendaftar' },
                  { id: `${cfg.prefix[0]}daftar pria 21`, title: '🧑 Pria — Dewasa Muda (18-24)', description: 'Ketuk untuk mendaftar' },
                  { id: `${cfg.prefix[0]}daftar pria 30`, title: '🧑 Pria — Dewasa (25-34)', description: 'Ketuk untuk mendaftar' },
                  { id: `${cfg.prefix[0]}daftar pria 40`, title: '🧑 Pria — Senior (35+)', description: 'Ketuk untuk mendaftar' },
                  { id: `${cfg.prefix[0]}daftar wanita 15`, title: '👩 Wanita — Remaja (13-17)', description: 'Ketuk untuk mendaftar' },
                  { id: `${cfg.prefix[0]}daftar wanita 21`, title: '👩 Wanita — Dewasa Muda (18-24)', description: 'Ketuk untuk mendaftar' },
                  { id: `${cfg.prefix[0]}daftar wanita 30`, title: '👩 Wanita — Dewasa (25-34)', description: 'Ketuk untuk mendaftar' },
                  { id: `${cfg.prefix[0]}daftar wanita 40`, title: '👩 Wanita — Senior (35+)', description: 'Ketuk untuk mendaftar' }
                ]
              },
              { id: `${cfg.prefix[0]}rules`, text: '📜 Aturan' }
            ]
          }, m.raw);
        }
        u.registered = true;
        u.gender = g === 'pria' ? 'Pria' : 'Wanita';
        u.age = umur;
        u.money += 500;
        database.save();
        await m.reply(`🎉 *PENDAFTARAN BERHASIL!*\n\n🎫 Selamat datang di *${cfg.botName}*!\n👤 ${u.gender} | 🎂 ${umur} tahun\n🎁 Bonus: *+$500* 💰\n💳 Saldo: $${num(u.money)}\n\nAyo jelajahi botnya! ✨`);
        return panel.sendInteractive(sock, m.chat, {
          title: '🎉 SELAMAT DATANG!',
          text: 'Mulai petualanganmu di sini 👇',
          buttons: [
            { id: `${cfg.prefix[0]}bonus`, text: '🎁 Ambil Bonus Harian' },
            { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Main Game' },
            { id: `${cfg.prefix[0]}tutorial`, text: '📖 Tutorial' },
            { id: `${cfg.prefix[0]}referral`, text: '🔗 Undang Teman (+bonus)' }
          ]
        }, m.raw);
      }
    },

    referral: {
      name: 'referral', hidden: true, desc: '🔗 Undang teman — kalian berdua dapat bonus!', usage: 'referral / referral claim <nomor_teman>',
      alias: ['undang', 'ref'],
      async run({ sock, m, args, db: database }) {
        const panel = require('../lib/panel');
        const u = database.user(m.sender);
        u.referral = u.referral || { count: 0, code: String(m.sender).split('@')[0].slice(-5) };
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'claim') {
          const nomor = (args[1] || '').replace(/[^0-9]/g, '');
          if (!nomor || nomor.length < 9) return m.reply(`Masukkan nomor teman yang mengundangmu!\nContoh: *${cfg.prefix[0]}referral claim 62812xxxxxxx*`);
          const jidTeman = nomor + '@s.whatsapp.net';
          if (jidTeman === m.sender) return m.reply('Tidak bisa pakai kode sendiri 😅');
          if (u.referred) return m.reply('Kamu sudah pernah memakai kode referral!');
          const teman = database.user(jidTeman);
          u.referred = true;
          u.money += 500;
          teman.referral = teman.referral || { count: 0, code: nomor.slice(-5) };
          teman.referral.count++;
          teman.money += 1000;
          database.save();
          await m.reply(`🎁 *REFERRAL BERHASIL!*\n\nKamu dapat: *+$500* 💰\nTemanmu dapat: *+$1.000* 💰\n\nTerima kasih sudah bergabung! ✨`);
          sock.sendMessage(jidTeman, { text: `🎉 *TEMAN BARU LEWAT REFERRALMU!*\n+*$1.000* 💰 masuk ke saldo!\nTotal undangan: *${teman.referral.count}*\n\nTerus ajak temanmu! 🔥` }).catch(() => {});
          return;
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '🔗 UNDANG TEMAN',
          text: `Kode referral-mu: *${u.referral.code}*\n👥 Teman diundang: *${u.referral.count}*\n\n💰 Kamu dapat *$1.000* per teman yang daftar lewat kodemu!\nTemanmu juga dapat *$500* saat pakai kodemu.\n\nCara: teman ketik *${cfg.prefix[0]}referral claim <nomormu>*`,
          buttons: [
            { id: `${cfg.prefix[0]}daftar`, text: '📝 Daftar Member' },
            { id: `${cfg.prefix[0]}dompet`, text: '💳 Dompet' },
            { id: `${cfg.prefix[0]}menu`, text: '📋 Menu' }
          ]
        }, m.raw);
      }
    },

    redeem: {
      name: 'redeem', desc: '🎁 Tukar kode hadiah — dapat saldo gratis!', usage: 'redeem <kode>',
      alias: ['tukarkode', 'giftcode', 'klaimkode'],
      async run({ sock, m, args, db: database }) {
        const panel = require('../lib/panel');
        const kode = (args[0] || '').toUpperCase();
        if (!kode) return m.reply(`Masukkan kode hadiah!\nContoh: *${cfg.prefix[0]}redeem EYAN2026*\n\nKode bisa didapat dari event & owner! 🎁`);
        const d = database.load();
        d.redeemCodes = d.redeemCodes || {};
        const k = d.redeemCodes[kode];
        if (!k) return m.reply('❌ Kode tidak ditemukan atau sudah kedaluwarsa!');
        if (k.used.includes(m.sender)) return m.reply('Kamu sudah pernah menukar kode ini!');
        if (k.max && k.used.length >= k.max) return m.reply('Kode sudah ditukar habis oleh orang lain!');
        const u = database.user(m.sender);
        k.used.push(m.sender);
        u.money += k.value;
        database.save();
        await m.reply(`🎁 *KODE BERHASIL DITUKAR!*\n\nKode: ${kode}\n💰 Saldo: *+$${num(k.value)}*\n💳 Total: $${num(u.money)}\n\nTerima kasih! ✨`);
        return panel.sendInteractive(sock, m.chat, {
          title: '🎁 KODE DITUKAR!',
          text: 'Mau coba peruntungan lain? 👇',
          buttons: [
            { id: `${cfg.prefix[0]}rodahoki`, text: '🎡 Roda Hoki' },
            { id: `${cfg.prefix[0]}bonus`, text: '🎁 Bonus Harian' },
            { id: `${cfg.prefix[0]}dompet`, text: '💳 Dompet' }
          ]
        }, m.raw);
      }
    },

    inventaris: {
      name: 'inventaris', desc: '🎒 Inventaris — lihat semua item & gunakan langsung!', usage: 'inventaris',
      alias: ['inventory', 'inv', 'tas'],
      async run({ sock, m, db: database }) {
        const panel = require('../lib/panel');
        const u = database.user(m.sender);
        u.items = u.items || {};
        u.koleksi = u.koleksi || {};
        const items = Object.entries(u.items).filter(([, v]) => v > 0);
        const totalKartu = Object.values(u.koleksi).reduce((a, b) => a + b, 0);
        return panel.sendInteractive(sock, m.chat, {
          title: `🎒 INVENTARIS — ${m.pushName || 'Kamu'}`,
          text: (items.length ? items.map(([k, v]) => `• ${k === 'umpan' ? '🪱' : k === 'potion' ? '🧪' : k === 'baju' ? '👕' : '📦'} ${k}: *${v}*`).join('\n') : 'Tidak ada item.') +
            `\n${totalKartu ? `• 🎴 Kartu koleksi: *${totalKartu}*` : ''}\n• 💳 Saldo: *$${num(u.money)}*` +
            `\n• 🏦 Bank: *$${num(u.bank)}*`,
          buttons: [
            { id: `${cfg.prefix[0]}mancing`, text: '🎣 Pakai Umpan (Mancing)' },
            { id: `${cfg.prefix[0]}pet`, text: '🐾 Rawat Pet' },
            { id: `${cfg.prefix[0]}kartu koleksi`, text: '🎴 Koleksi Kartu' },
            {
              type: 'select', title: '🛒 Belanja & Lainnya',
              rows: [
                { id: `${cfg.prefix[0]}toko`, title: '🛒 Toko Item', description: 'Beli umpan & potion' },
                { id: `${cfg.prefix[0]}dompet`, title: '💳 Dompet Uang Asli', description: 'Top up & tarik dana' },
                { id: `${cfg.prefix[0]}riwayattx`, title: '📜 Riwayat Transaksi', description: 'Lihat transaksi terakhir' },
                { id: `${cfg.prefix[0]}bonus`, title: '🎁 Bonus Harian', description: 'Klaim semua bonus' }
              ]
            }
          ]
        }, m.raw);
      }
    },

    craft: {
      name: 'craft', desc: '🔨 Crafting — gabungkan item jadi barang lebih hebat!', usage: 'craft / craft <1-3>',
      alias: ['racik', 'gabungitem', 'crafting'],
      async run({ sock, m, args, db: database }) {
        const panel = require('../lib/panel');
        const u = database.user(m.sender);
        u.items = u.items || {};
        const RESEP = [
          { id: 1, nama: '🧪 Potion Penyembuh', butuh: { umpan: 2 }, biaya: 50, hasil: { potion: 1 }, desc: '2 🪱 Umpan + $50 → 1 🧪 Potion' },
          { id: 2, nama: '🪱 Umpan Super', butuh: { potion: 1 }, biaya: 100, hasil: { umpan: 5 }, desc: '1 🧪 Potion + $100 → 5 🪱 Umpan Super' },
          { id: 3, nama: '💎 Paket Berlian', butuh: { potion: 3, umpan: 5 }, biaya: 300, hasil: { potion: 1, umpan: 10 }, desc: '3 🧪 + 5 🪱 + $300 → 1 🧪 + 10 🪱 + bonus keberuntungan!' }
        ];
        const sub = parseInt(args[0], 10);
        if (sub >= 1 && sub <= 3) {
          const r = RESEP[sub - 1];
          const kurang = Object.entries(r.butuh).filter(([k, v]) => (u.items[k] || 0) < v);
          if (kurang.length) return m.reply(`Item kurang! Butuh: ${r.desc}\nCek: *inventaris*`);
          if (u.money < r.biaya) return m.reply(`Uang kurang! Butuh $${r.biaya} 💸`);
          Object.entries(r.butuh).forEach(([k, v]) => u.items[k] -= v);
          u.money -= r.biaya;
          Object.entries(r.hasil).forEach(([k, v]) => u.items[k] = (u.items[k] || 0) + v);
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: `🔨 CRAFTING BERHASIL!`,
            text: `${r.nama} dibuat! ✨\nResep: ${r.desc}\n📦 Item-mu sekarang:\n${Object.entries(u.items).filter(([, v]) => v > 0).map(([k, v]) => `• ${k}: ${v}`).join('\n')}`,
            buttons: [
              { id: `${cfg.prefix[0]}craft`, text: '🔨 Craft Lagi' },
              { id: `${cfg.prefix[0]}inventaris`, text: '🎒 Inventaris' },
              { id: `${cfg.prefix[0]}mancing`, text: '🎣 Pakai Umpan' }
            ]
          }, m.raw);
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '🔨 CRAFTING',
          text: `Item-mu:\n${Object.entries(u.items).filter(([, v]) => v > 0).map(([k, v]) => `• ${k}: ${v}`).join('\n') || 'Kosong'}\n\nPilih resep 👇`,
          buttons: [
            { id: `${cfg.prefix[0]}craft 1`, text: `🧪 Potion (${u.items.umpan || 0}/2 umpan)` },
            { id: `${cfg.prefix[0]}craft 2`, text: `🪱 Umpan x5 (${u.items.potion || 0}/1 potion)` },
            { id: `${cfg.prefix[0]}craft 3`, text: '💎 Paket Berlian' },
            { id: `${cfg.prefix[0]}toko`, text: '🛒 Beli Item' }
          ]
        }, m.raw);
      }
    },

    investasi: {
      name: 'investasi', desc: '📈 Investasi Tap — tanam uang, panen untung (atau rugi!)!', usage: 'investasi / investasi tanam <jumlah> / investasi panen',
      alias: ['saham', 'invest', 'trading'],
      async run({ sock, m, args, db: database }) {
        const panel = require('../lib/panel');
        const u = database.user(m.sender);
        const sub = (args[0] || '').toLowerCase();
        u.investasi = u.investasi || null;
        const JEDA = 6 * 60 * 60 * 1000; // 6 jam
        const nilaiSekarang = () => {
          if (!u.investasi) return 0;
          const blok = Math.floor((Date.now() - u.investasi.at) / (30 * 60 * 1000)); // drift tiap 30 menit
          const seed = (parseInt(String(m.sender).replace(/\D/g, '').slice(-6), 10) || 1) + Math.floor(u.investasi.at / 1800000) + blok * 13;
          const drift = 0.85 + ((seed * 9301 + 49297) % 233280) / 233280 * 0.5; // 0.85 - 1.35
          return Math.floor(u.investasi.amount * drift);
        };
        if (sub === 'tanam') {
          const jml = parseInt(args[1], 10);
          if (u.investasi) return m.reply('Kamu masih punya investasi aktif! Panen dulu: *investasi panen*');
          if (!Number.isInteger(jml) || jml < 100) return m.reply('Minimal investasi $100!');
          if (u.money < jml) return m.reply('Saldo tidak cukup! 💸');
          u.money -= jml;
          u.investasi = { amount: jml, at: Date.now() };
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: `📈 INVESTASI DITANAM! ($${jml})`,
            text: `Uangmu ditanam di pasar! 📊\n⏳ Bisa dipanen dalam *6 jam*\n⚠️ Nilai bisa naik TURUN (drift tiap 30 menit)\n\nCek berkala: *investasi cek*`,
            buttons: [
              { id: `${cfg.prefix[0]}investasi cek`, text: '📈 Cek Nilai' },
              { id: `${cfg.prefix[0]}dompet`, text: '💳 Dompet' }
            ]
          }, m.raw);
        }
        if (sub === 'panen') {
          if (!u.investasi) return m.reply('Tidak ada investasi aktif! Tanam: *investasi tanam <jumlah>*');
          const sisa = (u.investasi.at + JEDA) - Date.now();
          if (sisa > 0) return m.reply(`Belum waktunya panen! ⏳ Tunggu ${Math.ceil(sisa / 3600000)} jam lagi.\nNilai sekarang: $${nilaiSekarang()}`);
          const nilai = nilaiSekarang();
          const modal = u.investasi.amount;
          const untung = nilai - modal;
          u.money += nilai;
          u.investasi = null;
          if (untung > 0) u.menang = (u.menang || 0) + 1;
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: untung >= 0 ? `📈 PANEN UNTUNG +$${untung}!` : `📉 PANEN RUGI ${untung}`,
            text: `Modal: $${modal}\nHasil panen: *$${nilai}*\n${untung >= 0 ? 'Selamat, cuan! 🎉' : 'Pasar sedang turun, tetap semangat! 💪'}\n💳 Saldo: $${num(u.money)}`,
            buttons: [
              { id: `${cfg.prefix[0]}investasi tanam ${nilai}`, text: '📈 Investasi Lagi' },
              { id: `${cfg.prefix[0]}bank`, text: '🏦 Bank' }
            ]
          }, m.raw);
        }
        if (sub === 'cek') {
          if (!u.investasi) return m.reply('Tidak ada investasi aktif!');
          const nilai = nilaiSekarang();
          const selisih = nilai - u.investasi.amount;
          return m.reply(`📈 *INVESTASI AKTIF*\nModal: $${u.investasi.amount}\nNilai sekarang: *$${nilai}* (${selisih >= 0 ? '+' : ''}${selisih})\nPanen dalam: ${Math.max(0, Math.ceil((u.investasi.at + JEDA - Date.now()) / 3600000))} jam`);
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '📈 INVESTASI',
          text: `Tanam uangmu di pasar! 📊\n💰 Modal minimum: $100\n⏳ Panen setelah 6 jam\n⚠️ Risiko: nilai bisa NAIK atau TURUN\n\nStatus: ${u.investasi ? `AKTIF ($${u.investasi.amount})` : 'Tidak ada investasi'}`,
          buttons: [
            { id: `${cfg.prefix[0]}investasi tanam 500`, text: '💰 Tanam $500' },
            { id: `${cfg.prefix[0]}investasi cek`, text: '📈 Cek Nilai' },
            { id: `${cfg.prefix[0]}investasi panen`, text: '🌾 Panen' },
            { id: `${cfg.prefix[0]}bank`, text: '🏦 Bank' }
          ]
        }, m.raw);
      }
    },

    kerja: {
      name: 'kerja', desc: '💼 Kerja Tap — pilih profesi, dapat gaji + kejutan!', usage: 'kerja / kerja <pekerjaan>',
      alias: ['work', 'cariuang', 'job'],
      async run({ sock, m, args, db: database }) {
        const panel = require('../lib/panel');
        const u = database.user(m.sender);
        const JOBS = {
          karyawan: { nama: '💼 Karyawan Kantor', gaji: [200, 400], kejutan: ['📊 Presentasi bagus, bonus! +50%', '⏰ Lembur! +30%', '📅 Hari biasa saja.'] },
          driver: { nama: '🚗 Driver Online', gaji: [150, 350], kejutan: ['⭐ Penumpang bintang 5, tip! +50%', '🚦 Macet parah, order sedikit -20%', '📦 Hari normal.'] },
          koki: { nama: '👨‍🍳 Juru Masak', gaji: [180, 380], kejutan: ['🍽️ Hidangan jadi viral! +60%', '🧂 Gagal masak, rugi bahan -20%', '🍴 Hari biasa.'] },
          kreator: { nama: '🎥 Content Creator', gaji: [100, 500], kejutan: ['🔥 Video viral 1M views! +100%', '📉 Views sepi -30%', '🎬 Hari normal.'] },
          dokter: { nama: '👨‍⚕️ Dokter', gaji: [300, 500], kejutan: ['🏆 Operasi sukses! +40%', '😪 Shift 24 jam, kelelahan.', '🩺 Hari biasa.'] },
          nelayan: { nama: '🎣 Nelayan', gaji: [120, 420], kejutan: ['🐳 Tangkapan melimpah! +70%', '🌊 Badai, pulang kosong -30%', '🐟 Hari normal.'] }
        };
        const sub = (args[0] || '').toLowerCase();
        const COOLDOWN = 30 * 60 * 1000;
        const sisa = (u.lastKerja || 0) + COOLDOWN - Date.now();
        if (sisa > 0 && JOBS[sub]) return m.reply(`Masih capek! ⏳ Istirahat ${Math.ceil(sisa / 60000)} menit lagi.`);
        if (JOBS[sub]) {
          const j = JOBS[sub];
          const gaji = j.gaji[0] + Math.floor(Math.random() * (j.gaji[1] - j.gaji[0] + 1));
          const ev = Math.random();
          const kejutan = ev < 0.25 ? j.kejutan[0] : ev < 0.45 ? j.kejutan[1] : j.kejutan[2];
          let final = gaji;
          if (kejutan.includes('+50%')) final = Math.floor(gaji * 1.5);
          else if (kejutan.includes('+30%')) final = Math.floor(gaji * 1.3);
          else if (kejutan.includes('+60%')) final = Math.floor(gaji * 1.6);
          else if (kejutan.includes('+100%')) final = gaji * 2;
          else if (kejutan.includes('+40%')) final = Math.floor(gaji * 1.4);
          else if (kejutan.includes('+70%')) final = Math.floor(gaji * 1.7);
          else if (kejutan.includes('-20%')) final = Math.floor(gaji * 0.8);
          else if (kejutan.includes('-30%')) final = Math.floor(gaji * 0.7);
          // efek event otomatis: Hari Produktif = gaji x1.5!
          try {
            const evHariIni = require('../lib/updater').getTodayEvent();
            if (evHariIni && evHariIni.id === 'produktif') final = Math.floor(final * 1.5);
          } catch (_) {}
          u.money += final;
          u.lastKerja = Date.now();
          u.menang = (u.menang || 0) + 1;
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: `💼 HASIL KERJA: +$${final}`,
            text: `${j.nama}\n📋 Kejutan: ${kejutan}\n💰 Gaji diterima: *$${final}*\n💳 Saldo: $${num(u.money)}\n\nBisa kerja lagi dalam 30 menit! ⏰`,
            buttons: [
              { id: `${cfg.prefix[0]}kerja`, text: '💼 Ganti Pekerjaan' },
              { id: `${cfg.prefix[0]}investasi`, text: '📈 Investasi' },
              { id: `${cfg.prefix[0]}bonus`, text: '🎁 Bonus' }
            ]
          }, m.raw);
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '💼 KERJA — PILIH PROFESI',
          text: `Status: ${sisa <= 0 ? '✅ SIAP KERJA!' : `⏳ Istirahat ${Math.ceil(sisa / 60000)} menit`}\n\nPilih pekerjaanmu 👇 (gaji + kejutan acak!)`,
          buttons: [
            {
              type: 'select', title: '💼 Pilih Pekerjaan',
              rows: Object.entries(JOBS).map(([k, j]) => ({ id: `${cfg.prefix[0]}kerja ${k}`, title: j.nama, description: `Gaji $${j.gaji[0]}-$${j.gaji[1]}` }))
            }
          ]
        }, m.raw);
      }
    },

    properti: {
      name: 'properti', desc: '🏠 Properti — beli aset, klaim sewa harian!', usage: 'properti / properti beli <no> / properti sewa',
      alias: ['aset', 'property', 'rumah'],
      async run({ sock, m, args, db: database }) {
        const panel = require('../lib/panel');
        const u = database.user(m.sender);
        u.properti = u.properti || {};
        const ASET = [
          { nama: '🏠 Rumah Subsidi', harga: 2000, sewa: 80 },
          { nama: '🚗 Mobil Keluarga', harga: 5000, sewa: 180 },
          { nama: '🏍️ Motor Sport', harga: 3000, sewa: 110 },
          { nama: '🚤 Kapal Pancing', harga: 8000, sewa: 300 },
          { nama: '🏖️ Villa Pantai', harga: 15000, sewa: 600 },
          { nama: '✈️ Jet Pribadi', harga: 50000, sewa: 2000 }
        ];
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'beli') {
          const i = parseInt(args[1], 10) - 1;
          const a = ASET[i];
          if (!a) return m.reply('Nomor properti tidak valid! Lihat: *properti*');
          if (u.money < a.harga) return m.reply(`Uang kurang! Butuh $${num(a.harga)} 💸`);
          u.money -= a.harga;
          u.properti[i] = (u.properti[i] || 0) + 1;
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: `🎉 PROPERTI DIBELI! ${a.nama}`,
            text: `Harga: $${num(a.harga)}\nSewa/hari: $${a.sewa}\nTotal asetmu: ${Object.values(u.properti).reduce((x, y) => x + y, 0)} properti\n💳 Saldo: $${num(u.money)}\n\nKlaim sewa: *properti sewa* (1x/hari)`,
            buttons: [
              { id: `${cfg.prefix[0]}properti sewa`, text: '💰 Klaim Sewa!' },
              { id: `${cfg.prefix[0]}properti`, text: '🏠 Beli Lagi' }
            ]
          }, m.raw);
        }
        if (sub === 'sewa') {
          const total = Object.entries(u.properti).reduce((a2, [i, c]) => a2 + ASET[i].sewa * c, 0);
          if (!total) return m.reply('Belum punya properti! Beli: *properti*');
          if (u.lastSewa === tanggal()) return m.reply('Sewa sudah diklaim hari ini! Besok lagi ⏰');
          u.money += total;
          u.lastSewa = tanggal();
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: `💰 SEWA DITERIMA! +$${total}`,
            text: `Penghasilan sewa hari ini: *$${total}*\n💳 Saldo: $${num(u.money)}\n\nKlaim lagi besok! 📅`,
            buttons: [{ id: `${cfg.prefix[0]}properti`, text: '🏠 Properti' }, { id: `${cfg.prefix[0]}dompet`, text: '💳 Dompet' }]
          }, m.raw);
        }
        const punya = Object.entries(u.properti).filter(([, c]) => c > 0);
        return panel.sendInteractive(sock, m.chat, {
          title: '🏠 PROPERTI & ASET',
          text: `💳 Saldo: $${num(u.money)}\n` + (punya.length ? `Asetmu:\n${punya.map(([i, c]) => `• ${ASET[i].nama} ${c > 1 ? 'x' + c : ''} (sewa $${ASET[i].sewa}/hari)`).join('\n')}\nTotal sewa/hari: *$${punya.reduce((a2, [i, c]) => a2 + ASET[i].sewa * c, 0)}*` : 'Belum punya properti.') + '\n\nBeli aset untuk pendapatan pasif! 📈',
          buttons: [
            ...ASET.slice(0, 4).map((a2, i) => ({ id: `${cfg.prefix[0]}properti beli ${i + 1}`, text: `${a2.nama} ($${num(a2.harga)})` })),
            {
              type: 'select', title: '🏠 Semua Properti',
              rows: ASET.map((a2, i) => ({ id: `${cfg.prefix[0]}properti beli ${i + 1}`, title: a2.nama, description: `Beli $${num(a2.harga)} • Sewa $${a2.sewa}/hari` }))
            }
          ]
        }, m.raw);
      }
    },

    bunga: {
      name: 'bunga', desc: '🏦 Bunga Bank — klaim bunga 1% dari saldo bank tiap hari!', usage: 'bunga',
      alias: ['bungabank', 'interest'],
      async run({ sock, m, db: database }) {
        const panel = require('../lib/panel');
        const u = database.user(m.sender);
        if (u.lastBunga === tanggal()) {
          return panel.sendInteractive(sock, m.chat, {
            title: '🏦 BUNGA SUDAH DIKLAIM',
            text: 'Bunga hari ini sudah masuk! Kembali besok 📅',
            buttons: [{ id: `${cfg.prefix[0]}bank`, text: '🏦 Ke Bank' }, { id: `${cfg.prefix[0]}dompet`, text: '💳 Dompet' }]
          }, m.raw);
        }
        if (u.bank < 500) return m.reply('Minimal saldo bank $500 untuk dapat bunga! 🏦');
        const bunga = Math.floor(u.bank * 0.01);
        u.bank += bunga;
        u.lastBunga = tanggal();
        database.save();
        return panel.sendInteractive(sock, m.chat, {
          title: `🏦 BUNGA MASUK! +$${bunga}`,
          text: `Bunga 1% dari saldo bank: *$${bunga}*\n🏦 Saldo bank: $${num(u.bank)}\n\nNabung makin banyak = bunga makin besar! 📈`,
          buttons: [
            { id: `${cfg.prefix[0]}bank`, text: '🏦 Kelola Bank' },
            { id: `${cfg.prefix[0]}investasi`, text: '📈 Investasi' }
          ]
        }, m.raw);
      }
    },

    splitbill: {
      name: 'splitbill', desc: '🧾 Bagi Tagihan — hitung patungan & tagih teman!', usage: 'splitbill <total> <jumlah_orang>',
      alias: ['patungan', 'bagitagihan', 'split'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const total = parseFloat(args[0]);
        const orang = parseInt(args[1], 10);
        if (!Number.isFinite(total) || total <= 0 || !Number.isInteger(orang) || orang < 2) {
          return panel.sendInteractive(sock, m.chat, {
            title: '🧾 BAGI TAGIHAN',
            text: 'Hitung patungan dengan mudah!\nContoh: *splitbill 250000 5*\n→ masing-masing $50.000',
            buttons: [
              { id: `${cfg.prefix[0]}splitbill 150000 3`, text: '🧾 Contoh: 150rb / 3 orang' },
              { id: `${cfg.prefix[0]}kalkulator`, text: '🧮 Kalkulator' }
            ]
          }, m.raw);
        }
        const perOrang = Math.ceil(total / orang);
        return panel.sendInteractive(sock, m.chat, {
          title: '🧾 HASIL BAGI TAGIHAN',
          text: `💰 Total: *$${num(total)}*\n👥 Jumlah orang: *${orang}*\n\n💵 Masing-masing: *$${num(perOrang)}*\n${perOrang * orang > total ? `(dibulatkan ke atas, sisa $${num(perOrang * orang - total)} untuk kas)` : ''}\n\nTagih temanmu lewat tombol 👇`,
          buttons: [
            {
              type: 'select', title: '📣 Tagih Teman',
              rows: [
                { id: `${cfg.prefix[0]}splitbill ${total} ${orang}`, title: '🔄 Hitung Ulang', description: 'Ubah jumlah' },
                { id: `${cfg.prefix[0]}gift ${perOrang}`, title: '🎁 Kirim Bagianmu', description: `Kirim $${num(perOrang)}` }
              ]
            },
            { id: `${cfg.prefix[0]}kalkulator`, text: '🧮 Kalkulator' }
          ]
        }, m.raw);
      }
    },

    gift: {
      name: 'gift', desc: '🎁 Kirim Hadiah — kirim uang atau item ke teman dengan kartu ucapan!', usage: 'gift <jumlah> @user / gift umpan <jumlah> @user',
      alias: ['kirimhadiah', 'pemberian'],
      async run({ sock, m, args, db: database }) {
        const panel = require('../lib/panel');
        const men = m.mentions && (m.mentions || [])[0];
        if (!men) return m.reply(`Kirim hadiah ke teman!\nContoh: *${cfg.prefix[0]}gift 500 @teman*\nAtau item: *${cfg.prefix[0]}gift umpan 3 @teman* 🎁`);
        if (men === m.sender) return m.reply('Kirim ke diri sendiri? 😅');
        const u = database.user(m.sender);
        const t = database.user(men);
        const nama = men.split('@')[0];
        const first = (args[0] || '').toLowerCase();
        if (['umpan', 'potion'].includes(first)) {
          const jml = parseInt(args[1], 10) || 1;
          u.items = u.items || {};
          t.items = t.items || {};
          if ((u.items[first] || 0) < jml) return m.reply(`Item ${first} tidak cukup! Punya: ${u.items[first] || 0}`);
          u.items[first] -= jml;
          t.items[first] = (t.items[first] || 0) + jml;
          database.save();
          await m.reply(`🎁 *HADIAH TERKIRIM!*\n${first} x${jml} untuk @${nama} 🎀`, { mentions: [men] }).catch(() => m.reply(`🎁 Hadiah terkirim untuk ${nama}!`));
          sock.sendMessage(men, { text: `🎁 *KAMU MENERIMA HADIAH!*\n\n${first} x${jml} dari seseorang yang baik hati! 🎀\n\nBalas kebaikan dengan *${cfg.prefix[0]}gift*! ✨` }).catch(() => {});
          return;
        }
        const jml = parseInt(first, 10);
        if (!Number.isInteger(jml) || jml <= 0) return m.reply(`Format: *${cfg.prefix[0]}gift <jumlah> @teman*\nAtau item: *${cfg.prefix[0]}gift umpan 3 @teman*`);
        if (u.money < jml) return m.reply('Saldo tidak cukup! 💸');
        u.money -= jml;
        t.money += jml;
        database.save();
        await m.reply(`🎁 *HADIAH TERKIRIM!*\n\n💸 $${num(jml)} untuk @${nama}\nKartu ucapan menyusul ke DM mereka! 💌`);
        sock.sendMessage(men, {
          text: `🎁 *KAMU MENERIMA HADIAH!*\n\n╭━━━━━━━━━━━╮\n┃ 💸 *$${num(jml)}*\n┃ Dari: ${m.pushName || 'Seorang Teman'}\n┃ _"Hadiah kecil, persahabatan besar!"_ 🎀\n╰━━━━━━━━━━━╯\n\n💳 Saldo: $${num(t.money)}\n\nBalas kebaikan: *${cfg.prefix[0]}gift* ✨`
        }).catch(() => {});
        return panel.sendInteractive(sock, m.chat, {
          title: '🎁 HADIAH TERKIRIM!',
          text: `$${num(jml)} untuk @${nama} + kartu ucapan 💌\n💳 Saldo: $${num(u.money)}`,
          buttons: [
            { id: `${cfg.prefix[0]}surat`, text: '💌 Surat Anonim' },
            { id: `${cfg.prefix[0]}piagam`, text: '📜 Piagam' },
            { id: `${cfg.prefix[0]}dompet`, text: '💳 Dompet' }
          ],
          mentions: [men]
        }, m.raw);
      }
    },

    tokoanku: {
      name: 'tokoanku', desc: '🏪 Toko Pribadi — jual itemmu ke player lain dengan harga sendiri!', usage: 'tokoanku jual <item> <harga> <jumlah> / tokoanku beli <id> / tokoanku batal <id>',
      alias: ['tokopribadi', 'warunganku', 'myshop'],
      async run({ sock, m, args, db: database }) {
        const panel = require('../lib/panel');
        const d = database.load();
        d.tokoList = d.tokoList || [];
        const sub = (args[0] || '').toLowerCase();
        const u = database.user(m.sender);
        const nama = j => j.split('@')[0];
        if (sub === 'jual') {
          const item = (args[1] || '').toLowerCase();
          const harga = parseInt(args[2], 10);
          const jumlah = parseInt(args[3], 10) || 1;
          if (!['umpan', 'potion'].includes(item)) return m.reply('Item yang bisa dijual: umpan, potion');
          if (!Number.isInteger(harga) || harga < 10 || harga > 10000) return m.reply('Harga: $10 - $10.000');
          u.items = u.items || {};
          if ((u.items[item] || 0) < jumlah) return m.reply(`Item ${item} tidak cukup! Punya: ${u.items[item] || 0}`);
          u.items[item] -= jumlah;
          const id = d.tokoList.length;
          d.tokoList.push({ id, jid: m.sender, item, harga, jumlah, chat: m.chat, at: Date.now() });
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: `🏪 BARANG DIPAJANG! (#${id})`,
            text: `${item} x${jumlah} — *$${harga}/item*\nPenjual: @${nama(m.sender)}\n\nBeli: *${cfg.prefix[0]}tokoanku beli ${id}*`,
            buttons: [
              { id: `${cfg.prefix[0]}tokoanku beli ${id}`, text: `🛒 Beli (${jumlah}x $${harga})` },
              { id: `${cfg.prefix[0]}tokoanku`, text: '🏪 Lihat Toko' }
            ],
            mentions: [m.sender]
          }, m.raw);
        }
        if (sub === 'beli') {
          const id = parseInt(args[1], 10);
          const l = d.tokoList.find(x => x.id === id);
          if (!l) return m.reply('Barang tidak ditemukan!');
          if (l.jid === m.sender) return m.reply('Tidak bisa beli barang sendiri! 😅');
          const jumlah = Math.min(parseInt(args[2], 10) || l.jumlah, l.jumlah);
          const total = l.harga * jumlah;
          if (u.money < total) return m.reply(`Butuh $${total}! 💸`);
          u.money -= total;
          const penjual = database.user(l.jid);
          penjual.money += total;
          u.items = u.items || {};
          u.items[l.item] = (u.items[l.item] || 0) + jumlah;
          l.jumlah -= jumlah;
          if (l.jumlah <= 0) d.tokoList = d.tokoList.filter(x => x.id !== id);
          database.save();
          await m.reply(`🛒 *PEMBELIAN BERHASIL!*\n${l.item} x${jumlah} dari @${nama(l.jid)} — *$${total}*\n💳 Saldo: $${num(u.money)}`, { mentions: [l.jid] }).catch(() => m.reply(`🛒 Pembelian berhasil! $${total}`));
          sock.sendMessage(l.jid, { text: `🏪 *BARANGMU LAKU!* ${l.item} x${jumlah} — *$${total}* masuk ke saldo! 💰` }).catch(() => {});
          return;
        }
        if (sub === 'batal') {
          const id = parseInt(args[1], 10);
          const l = d.tokoList.find(x => x.id === id);
          if (!l || l.jid !== m.sender) return m.reply('Barang tidak ditemukan atau bukan milikmu!');
          u.items = u.items || {};
          u.items[l.item] = (u.items[l.item] || 0) + l.jumlah;
          d.tokoList = d.tokoList.filter(x => x.id !== id);
          database.save();
          return m.reply(`🗑️ Pajangan dibatalkan, ${l.item} x${l.jumlah} kembali ke inventaris.`);
        }
        const list = (d.tokoList || []).filter(x => x.jumlah > 0);
        return panel.sendInteractive(sock, m.chat, {
          title: '🏪 TOKO PLAYER',
          text: list.length
            ? list.map(l => `*#${l.id}* ${l.item} x${l.jumlah} — $${l.harga}/item (oleh ${nama(l.jid)})`).join('\n')
            : 'Belum ada barang dijual! Pajang daganganmu 🏪\n\n*'+ cfg.prefix[0] +'tokoanku jual umpan 50 3*',
          buttons: [
            ...list.slice(0, 4).map(l => ({ id: `${cfg.prefix[0]}tokoanku beli ${l.id}`, text: `🛒 Beli #${l.id} (${l.item})` })),
            { id: `${cfg.prefix[0]}inventaris`, text: '🎒 Inventarismu' }
          ]
        }, m.raw);
      }
    },

    hourly: {
      name: 'hourly', desc: '⏰ Bonus Per Jam — klaim kecil tiap jam!', usage: 'hourly',
      alias: ['perjam', 'bonusjam', 'claimjam'],
      async run({ sock, m, db: database }) {
        const panel = require('../lib/panel');
        const u = database.user(m.sender);
        const COOLDOWN = 60 * 60 * 1000;
        const sisa = (u.lastHourly || 0) + COOLDOWN - Date.now();
        if (sisa > 0) {
          return panel.sendInteractive(sock, m.chat, {
            title: '⏰ BONUS PER JAM',
            text: `Masih menunggu *${Math.ceil(sisa / 60000)} menit* lagi! ⏳\n\nKlaim juga: daily, bunga, event!`,
            buttons: [
              { id: `${cfg.prefix[0]}bonus`, text: '🎁 Semua Bonus' },
              { id: `${cfg.prefix[0]}eventhari`, text: '🎊 Event Hari Ini' }
            ]
          }, m.raw);
        }
        const hadiah = 25 + Math.floor(Math.random() * 51);
        u.money += hadiah;
        u.lastHourly = Date.now();
        database.save();
        return panel.sendInteractive(sock, m.chat, {
          title: `⏰ BONUS JAM INI! +$${hadiah}`,
          text: `💰 Dapat: *$${hadiah}*\n💳 Saldo: $${num(u.money)}\n\nKlaim lagi dalam 1 jam! ⏰`,
          buttons: [
            { id: `${cfg.prefix[0]}daily`, text: '🎁 Daily' },
            { id: `${cfg.prefix[0]}kerja`, text: '💼 Kerja' },
            { id: `${cfg.prefix[0]}eventhari`, text: '🎊 Event' }
          ]
        }, m.raw);
      }
    },

    lotre: {
      name: 'lotre', desc: '🎟️ Lotre Harian — beli tiket $100, menang sampai $3000!', usage: 'lotre / lotre beli',
      alias: ['undianhari', 'tiketlotre'],
      async run({ sock, m, args, db: database }) {
        const panel = require('../lib/panel');
        const u = database.user(m.sender);
        const sub = (args[0] || 'beli').toLowerCase();
        const tgl = new Date().toISOString().slice(0, 10);
        u.lotre = u.lotre || {};
        if (u.lotre[tgl]) {
          return panel.sendInteractive(sock, m.chat, {
            title: '🎟️ LOTRE HARI INI',
            text: `Kamu sudah membeli tiket hari ini!\nHasil undian: *${u.lotre[tgl] >= 0 ? 'MENANG $' + u.lotre[tgl] : 'Belum beruntung 😢'}*\n\nBeli lagi besok ya!`,
            buttons: [{ id: `${cfg.prefix[0]}roulette 50 merah`, text: '🎡 Rolet' }]
          }, m.raw);
        }
        if (u.money < 100) return m.reply('❌ Tiket lotre $100. Saldomu tidak cukup! Cari duit dulu ya.');
        const r = Math.random();
        const menang = r < 0.12 ? 3000 : r < 0.25 ? 500 : r < 0.45 ? 150 : r < 0.65 ? 50 : -100;
        u.money += menang;
        u.lotre[tgl] = menang;
        database.save();
        return panel.sendInteractive(sock, m.chat, {
          title: menang > 0 ? `🎉 LOTRE: MENANG $${menang}!` : '🎟️ LOTRE: BELUM BERUNTUNG',
          text: menang > 0
            ? `Selamat! Tiketmu memenangkan *$${menang}*! 🎊\n💵 Saldo: $${num(u.money)}\n\n_Jackpot terbesar $3000 — coba lagi besok!_`
            : `Tiketmu tidak beruntung hari ini... 😢\n💵 Saldo: $${num(u.money)}\n\n_Coba lagi besok! Jackpot $3000 menanti!_`,
          buttons: [
            { id: `${cfg.prefix[0]}lotre`, text: '🎟️ Info Lotre' },
            { id: `${cfg.prefix[0]}kotamisteri`, text: '🗺️ Cari Harta' },
            { id: `${cfg.prefix[0]}bonusgrup`, text: '🎁 Bonus Grup' }
          ]
        }, m.raw);
      }
    },

    bonusgrup: {
      name: 'bonusgrup', desc: '🎁 Bonus Grup — klaim bonus harian khusus member grup!', usage: 'bonusgrup',
      alias: ['bonusgrupku', 'bonusgrupan'],
      async run({ sock, m, db: database }) {
        const panel = require('../lib/panel');
        const u = database.user(m.sender);
        const tgl = new Date().toISOString().slice(0, 10);
        u.bonusGrup = u.bonusGrup || {};
        const sisa = (u.bonusGrup[tgl] || 0) + 3 * 3600 * 1000 - Date.now();
        if (u.bonusGrup[tgl] && sisa > 0) {
          return panel.sendInteractive(sock, m.chat, {
            title: '🎁 BONUS GRUP',
            text: `Bonus sudah diklaim! Klaim lagi dalam *${Math.ceil(sisa / 60000)} menit*.\n\n_Klaim juga: daily, hourly, event!_`,
            buttons: [
              { id: `${cfg.prefix[0]}hourly`, text: '⏰ Hourly' },
              { id: `${cfg.prefix[0]}eventhari`, text: '🎊 Event' }
            ]
          }, m.raw);
        }
        const hadiah = 80 + Math.floor(Math.random() * 121);
        u.money += hadiah;
        u.bonusGrup[tgl] = Date.now();
        database.save();
        return panel.sendInteractive(sock, m.chat, {
          title: `🎁 BONUS GRUP +$${hadiah}`,
          text: `Bonus member grup: *$${hadiah}*\n💵 Saldo: $${num(u.money)}\n\nKlaim lagi 3 jam lagi! ⏰`,
          buttons: [
            { id: `${cfg.prefix[0]}daily`, text: '🎁 Daily' },
            { id: `${cfg.prefix[0]}hourly`, text: '⏰ Hourly' },
            { id: `${cfg.prefix[0]}bonus`, text: '💎 Semua Bonus' }
          ]
        }, m.raw);
      }
    },

    rank: {
      name: 'rank', desc: 'Kartu level & XP kamu', usage: 'rank',
      alias: ['level', 'rankku'],
      async run({ sock, m }) {
        const card = level.rankCard(m.sender, m.pushName);
        await m.reply(card);
      }
    },

    shop: {
      name: 'shop', desc: 'Toko item virtual', usage: 'shop [buy <item>]',
      async run({ m, args, db: database }) {
        const items = {
          'umpan': { price: 200, desc: '🐟 Umpan mancing' },
          'pedang': { price: 1500, desc: '⚔️ Pedang buat petualangan' },
          'potion': { price: 800, desc: '🧪 Potion heal' },
          'pet': { price: 5000, desc: '🐕 Peliharaan lucu' },
          'vip': { price: 20000, desc: '👑 Status VIP 7 hari' }
        };
        const action = (args[0] || '').toLowerCase();
        if (action === 'buy') {
          const item = (args[1] || '').toLowerCase();
          if (!items[item]) return m.reply('Item tidak ada! Lihat *shop*');
          const u = database.user(m.sender);
          if (u.money < items[item].price) return m.reply('Uang tidak cukup!');
          u.money -= items[item].price;
          if (item === 'vip') { u.premium = true; u.premiumUntil = Date.now() + 7 * 864e5; }
          else { u.items = u.items || {}; u.items[item] = (u.items[item] || 0) + 1; }
          database.save();
          return m.reply(`✅ *PEMBELIAN BERHASIL!*\n${items[item].desc}\nSisa uang: $${num(u.money)}`);
        }
        const u2 = database.user(m.sender);
        u2.items = u2.items || {};
        await m.reply(`🏪 *SHOP EYANVERS*\n━━━━━━━━━━━━\n` +
          Object.entries(items).map(([k, v]) => `• *${k}* — $${num(v.price)} (punya: ${u2.items[k] || 0})\n  ${v.desc}`).join('\n') +
          `\n━━━━━━━━━━━━\nBeli: *shop buy <item>* | Pakai umpan: *mancing*`);
      }
    },

  }
};
