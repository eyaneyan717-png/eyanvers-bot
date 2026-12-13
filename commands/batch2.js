'use strict';
/* ================= BATCH 2: RPG, GRUP, OWNER LENGKAP =================
 * Melengkapi fitur standar bot WA premium.
 * RPG: fishing, mining, farm, cook, battle, hunt, adventure, quest, guild, boss
 * Grup: captcha, verify, absensi, polling, antiviewonce2 (extend), nsfw
 * Owner: selfmode, publicmode, setprefix, setpublic, blacklist
 */
const cfg = require('../config');
const db = require('../lib/database');
const { isOwner, runtime } = require('../lib/utils');

const P = () => cfg.prefix[0];
const uang = n => '$' + Number(n || 0).toLocaleString('id-ID');

const sesi = new Map(); // chat -> state mini-game RPG

function ambil(chat, jenis) {
  const s = sesi.get(chat);
  if (!s || s.jenis !== jenis) return null;
  return s;
}
function simpan(chat, s) { sesi.set(chat, { ...s, at: Date.now() }); }
function hapus(chat) { sesi.delete(chat); }

/* hadiah & progres ke user */
function beri(userId, { uang: duit = 0, exp = 0 } = {}) {
  const u = db.user(userId);
  u.money = (u.money || 0) + duit;
  u.exp = (u.exp || 0) + exp;
  db.save();
  return u;
}

module.exports = {
  category: 'game',
  commands: {
    /* ================= RPG: MANCING ================= */
    fishing: {
      name: 'fishing', desc: '🎣 Mancing — lempar kail, dapat ikan & harta', usage: 'fishing',
      alias: ['mancing', 'pancing'],
      async run({ m }) {
        const u = db.user(m.sender);
        if ((u.money || 0) < 20) return m.reply('Butuh $20 untuk beli umpan!');
        const hasil = [
          ['🐟 Ikan kecil', 15], ['🐠 Ikan warna', 40], ['🦐 Udang', 25],
          ['🐡 Ikan buntal', 60], ['🦑 Cumi', 80], ['🦈 Hiu kecil', 150],
          ['💰 Peti karang', 300], ['👟 Sepatu bekas', 5]
        ];
        const [nama, nilai] = hasil[Math.floor(Math.random() * hasil.length)];
        u.money = (u.money || 0) - 20 + nilai;
        db.save();
        return m.reply(`🎣 *MANCING*\n\nKamu dapat: *${nama}*\n💰 Nilai: ${uang(nilai)}\n💵 Saldo: ${uang(u.money)}\n\n_Mancing lagi: ${P()}fishing_`);
      }
    },

    /* ================= RPG: MINING ================= */
    mining: {
      name: 'mining', desc: '⛏️ Mining — cari batu, emas & berlian', usage: 'mining',
      alias: ['nambang', 'tambangbatu'],
      async run({ m }) {
        const u = db.user(m.sender);
        if ((u.money || 0) < 30) return m.reply('Butuh $30 untuk beli pickaxe!');
        const hasil = [
          ['🪨 Batu biasa', 20], ['⛏️ Bijih besi', 60], ['🥇 Emas', 180],
          ['💎 Berlian', 500], ['🕳️ Tidak dapat apa-apa', 0], ['💥 Pickaxe patah', -30]
        ];
        const [nama, nilai] = hasil[Math.floor(Math.random() * hasil.length)];
        u.money = (u.money || 0) - 30 + nilai;
        db.save();
        return m.reply(`⛏️ *MINING*\n\nKamu menemukan: *${nama}*\n💰 Nilai: ${uang(nilai)}\n💵 Saldo: ${uang(u.money)}`);
      }
    },

    /* ================= RPG: FARM ================= */
    farm: {
      name: 'farm', desc: '🌾 Berkebun — tanam & panen', usage: 'farm / farm tanam / farm panen',
      alias: ['berkebun', 'kebun'],
      async run({ m, args }) {
        const sub = (args[0] || '').toLowerCase();
        const u = db.user(m.sender);
        u.farm = u.farm || { tanaman: 0, waktu: 0 };
        if (sub === 'tanam') {
          if ((u.money || 0) < 25) return m.reply('Butuh $25 untuk beli bibit!');
          u.money -= 25;
          u.farm.tanaman = (u.farm.tanaman || 0) + 1;
          u.farm.waktu = Date.now();
          db.save();
          return m.reply(`🌱 *MENANAM*\nBibit ditanam! (${u.farm.tanaman} tanaman)\n⏳ Panen dengan *${P()}farm panen* kerasa lebih enak, tapi bisa langsung juga`);
        }
        if (sub === 'panen') {
          if (!u.farm.tanaman) return m.reply(`Belum ada tanaman. Tanam: *${P()}farm tanam*`);
          const hasil = u.farm.tanaman * (100 + Math.floor(Math.random() * 150));
          u.money = (u.money || 0) + hasil;
          u.farm.tanaman = 0;
          db.save();
          return m.reply(`🌾 *PANEN!*\n💰 Hasil: ${uang(hasil)}\n💵 Saldo: ${uang(u.money)}`);
        }
        return m.reply(`🌾 *BERKEBUN*\n\nTanaman: ${u.farm.tanaman || 0}\nSaldo: ${uang(u.money)}\n\n${P()}farm tanam — $25/bibit\n${P()}farm panen`);
      }
    },

    /* ================= RPG: COOK ================= */
    cook: {
      name: 'cook', desc: '🍳 Masak — hasilkan makanan & jual', usage: 'cook [menu]',
      alias: ['masak', 'memasak'],
      async run({ m, args }) {
        const menu = {
          nasi: ['🍚 Nasi goreng', 80], mie: ['🍜 Mie goreng', 100],
          ayam: ['🍗 Ayam geprek', 150], sate: ['🍢 Sate', 180],
          bakso: ['🍲 Bakso', 120], sushi: ['🍣 Sushi', 250]
        };
        const pilih = (args[0] || '').toLowerCase();
        const key = pilih || Object.keys(menu)[Math.floor(Math.random() * 6)];
        if (!menu[key]) return m.reply(`Menu: ${Object.keys(menu).join(', ')}\nContoh: *${P()}cook sate*`);
        const u = db.user(m.sender);
        const biaya = 20;
        if ((u.money || 0) < biaya) return m.reply(`Butuh ${uang(biaya)} untuk bahan!`);
        const [nama, nilai] = menu[key];
        u.money = (u.money || 0) - biaya + nilai;
        db.save();
        return m.reply(`🍳 *MEMASAK*\n\nKamu memasak: *${nama}*\n💰 Terjual: ${uang(nilai)}\n💵 Saldo: ${uang(u.money)}`);
      }
    },

    /* ================= RPG: BATTLE / HUNT / ADV ================= */
    battle: {
      name: 'battle', desc: '⚔️ Battle monster — dapat exp & uang', usage: 'battle',
      alias: ['perang', 'lawan'],
      async run({ m }) {
        const u = db.user(m.sender);
        const lvl = Math.floor((u.exp || 0) / 100) + 1;
        const musuh = [
          ['👹 Goblin', 30, 20], ['🐺 Serigala', 50, 35], ['🧟 Zombie', 70, 50],
          ['🐉 Naga kecil', 150, 120], ['👾 Alien', 200, 180]
        ];
        const [nama, hp, hadiah] = musuh[Math.floor(Math.random() * musuh.length)];
        const menang = Math.random() > (hp / (hp + lvl * 20));
        if (menang) {
          beri(m.sender, { uang: hadiah, exp: 25 });
          return m.reply(`⚔️ *BATTLE*\n\nKamu melawan *${nama}* (HP ${hp})\n⚡ Level: ${lvl}\n\n✅ *MENANG!*\n💰 +${uang(hadiah)}\n✨ +25 exp`);
        }
        beri(m.sender, { exp: 5 });
        return m.reply(`⚔️ *BATTLE*\n\nKamu melawan *${nama}* (HP ${hp})\n⚡ Level: ${lvl}\n\n💀 *KALAH!*\n✨ +5 exp (jangan menyerah!)`);
      }
    },

    hunt: {
      name: 'hunt', desc: '🏹 Berburu hewan liar', usage: 'hunt',
      alias: ['buru', 'berburu'],
      async run({ m }) {
        const hewan = [
          ['🐗 Babi hutan', 90], ['🦌 Kijang', 120], ['🐇 Kelinci', 40],
          ['🦊 Rubah', 70], ['🐻 Beruang', 250], ['🦅 Elang', 150]
        ];
        const [nama, nilai] = hewan[Math.floor(Math.random() * hewan.length)];
        const dapat = Math.random() > 0.3;
        if (!dapat) return m.reply(`🏹 *BERBURU*\n\nKamu membidik *${nama}*... tapi lolos! 🍃`);
        beri(m.sender, { uang: nilai, exp: 10 });
        const u = db.user(m.sender);
        return m.reply(`🏹 *BERBURU*\n\nBerhasil! *${nama}*\n💰 +${uang(nilai)}\n✨ +10 exp\n💵 Saldo: ${uang(u.money)}`);
      }
    },

    adventure: {
      name: 'adventure', desc: '🗺️ Petualangan — random event seru', usage: 'adventure',
      alias: ['adv', 'petualangan', 'quest'],
      async run({ m }) {
        const event = [
          ['🏰 Menemukan kastil tua', 250], ['🌋 Gunung berapi', -50],
          ['💎 Gua berlian', 400], ['🏕️ Berkemah', 30], ['🐉 Bertemu naga', -100],
          ['🎁 Peti harta karun', 350], ['🌊 Badai laut', -80], ['🧙 Bertemu penyihir', 200]
        ];
        const [nama, nilai] = event[Math.floor(Math.random() * event.length)];
        beri(m.sender, { uang: Math.max(0, nilai), exp: 15 });
        const u = db.user(m.sender);
        return m.reply(`🗺️ *PETUALANGAN*\n\n${nama}\n${nilai >= 0 ? '💰 +' + uang(nilai) : '💸 ' + uang(nilai)}\n✨ +15 exp\n💵 Saldo: ${uang(u.money)}`);
      }
    },

    /* ================= RPG: GUILD ================= */
    guild: {
      name: 'guild', desc: '🏰 Guild RPG — buat & kelola', usage: 'guild / guild buat <nama> / guild info',
      alias: ['klan', 'clan'],
      async run({ m, args }) {
        const sub = (args[0] || '').toLowerCase();
        const s = db.settings();
        s.guild = s.guild || {};
        const gid = m.chat;
        if (sub === 'buat' || sub === 'create') {
          const nama = args.slice(1).join(' ').trim();
          if (!nama) return m.reply(`Contoh: *${P()}guild buat Naga Hitam*`);
          if (s.guild[gid]) return m.reply(`Guild sudah ada: *${s.guild[gid].nama}*`);
          s.guild[gid] = { nama, leader: m.sender, member: [m.sender], at: Date.now(), exp: 0 };
          db.save();
          return m.reply(`🏰 *GUILD DIBUAT*\n\nNama: *${nama}*\nLeader: @${m.sender.split('@')[0]}\n\nGabung: *${P()}guild gabung*`, { mentions: [m.sender] });
        }
        if (sub === 'gabung' || sub === 'join') {
          if (!s.guild[gid]) return m.reply(`Belum ada guild. Buat: *${P()}guild buat <nama>*`);
          if (s.guild[gid].member.includes(m.sender)) return m.reply('Kamu sudah anggota guild ini');
          s.guild[gid].member.push(m.sender);
          db.save();
          return m.reply(`✅ Bergabung dengan *${s.guild[gid].nama}* (${s.guild[gid].member.length} member)`);
        }
        const g = s.guild[gid];
        if (!g) return m.reply(`🏰 *GUILD*\n\nBelum ada guild di chat ini.\n\n${P()}guild buat <nama>\n${P()}guild gabung`);
        return m.reply(`🏰 *${g.nama}*\n\n👑 Leader: @${g.leader.split('@')[0]}\n👥 Member: ${g.member.length}\n✨ Exp: ${g.exp}\n📅 Dibuat: ${new Date(g.at).toLocaleDateString('id-ID')}\n\n${P()}guild gabung — masuk guild`);
      }
    },

    boss: {
      name: 'boss', desc: '👑 Boss raid — kalahkan boss untuk hadiah besar', usage: 'boss / boss serang',
      alias: ['raid', 'bos'],
      async run({ m, args }) {
        const sub = (args[0] || '').toLowerCase();
        let s = ambil(m.chat, 'boss');
        if (sub === 'serang' || sub === 'attack') {
          if (!s) return m.reply(`Belum ada boss. Mulai: *${P()}boss*`);
          const dmg = 30 + Math.floor(Math.random() * 70);
          s.hp -= dmg;
          if (s.hp <= 0) {
            hapus(m.chat);
            const hadiah = s.hadiah;
            s.peserta.forEach(uid => beri(uid, { uang: hadiah, exp: 100 }));
            return m.reply(`👑 *BOSS DIKALAHKAN!*\n\n${s.nama} tumbang!\n💰 Setiap peserta +${uang(hadiah)}\n✨ +100 exp\n\nPeserta: ${s.peserta.length}`);
          }
          simpan(m.chat, s);
          return m.reply(`👑 *${s.nama}*\n\nHP: ${s.hp}/${s.hpMaks}\n💥 Damage: ${dmg}\n\nSerang lagi: *${P()}boss serang*`);
        }
        if (s) return m.reply(`👑 *${s.nama}* masih hidup!\nHP: ${s.hp}/${s.hpMaks}\n\n*${P()}boss serang* untuk menyerang`);
        const boss = [
          ['🐉 Naga Purba', 500, 200], ['👹 Raja Goblin', 350, 150], ['🦑 Kraken', 600, 250],
          ['💀 Skeleton King', 400, 180], ['👾 Alien Overlord', 700, 300]
        ];
        const [nama, hp, hadiah] = boss[Math.floor(Math.random() * boss.length)];
        s = { jenis: 'boss', nama, hp, hpMaks: hp, hadiah, peserta: [m.sender] };
        simpan(m.chat, s);
        return m.reply(`👑 *BOSS MUNCUL!*\n\n${nama}\nHP: ${hp}\n💰 Hadiah: ${uang(hadiah)}/orang\n\n*${P()}boss serang* untuk menyerang!\n_Semua yang menyerang dapat hadiah_`);
      }
    },

    /* ================= GRUP: CAPTCHA / VERIFY ================= */
    captcha: {
      name: 'captcha', desc: '🔐 Kirim captcha verifikasi ke member baru', usage: 'captcha on/off | captcha <@user>',
      alias: ['verify'],   // 'verifikasi' DIHAPUS: .verifikasi harus ke cekfakta (memverifikasi klaim), bukan captcha member baru
      group: true,
      async run({ sock, m, args, isAdmin }) {
        if (!isAdmin && !(isOwner(m.sender, cfg) || m.isOwner)) return m.reply('Khusus admin grup / owner');
        const g = db.group(m.chat);
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'on' || sub === 'off') {
          g.captcha = sub === 'on';
          db.save();
          return m.reply(`🔐 Captcha verifikasi ${g.captcha ? 'AKTIF — member baru harus verifikasi' : 'NONAKTIF'}`);
        }
        // kirim captcha ke user yang disebut
        const target = m.mentionedJid?.[0] || (m.quoted && m.quoted.sender);
        if (!target) return m.reply(`Sebut member: *${P()}captcha @user*\nAtau aktifkan otomatis: *${P()}captcha on*`);
        const a = Math.floor(Math.random() * 10) + 1, b = Math.floor(Math.random() * 10) + 1;
        g.captchaSoal = g.captchaSoal || {};
        g.captchaSoal[target] = a + b;
        db.save();
        return m.reply(`🔐 *VERIFIKASI*\n\n@${target.split('@')[0]}, jawab pertanyaan ini untuk verifikasi:\n\n*${a} + ${b} = ?*\n\nKetik jawabannya langsung.`, { mentions: [target] });
      }
    },

    /* ================= GRUP: ABSENSI / POLLING ================= */
    absensi: {
      name: 'absensi', desc: '📋 Mulai absensi anggota grup', usage: 'absensi <judul>',
      alias: ['absen', 'presensi'],
      group: true,
      async run({ sock, m, args, isAdmin }) {
        if (!isAdmin && !(isOwner(m.sender, cfg) || m.isOwner)) return m.reply('Khusus admin grup / owner');
        const judul = args.join(' ').trim() || 'Absensi';
        const g = db.group(m.chat);
        g.absensi = { judul, peserta: [], at: Date.now(), oleh: m.sender };
        db.save();
        return m.reply(`📋 *ABSENSI DIBUKA*\n\n📌 ${judul}\n\nKetik *${P()}hadir* untuk absen!`);
      }
    },

    hadir: {
      name: 'hadir', desc: '✅ Tandai hadir di absensi', usage: 'hadir',
      alias: ['absenhadir'],
      async run({ m }) {
        const g = db.group(m.chat);
        if (!g.absensi) return m.reply(`Tidak ada absensi aktif. Admin: *${P()}absensi <judul>*`);
        if (g.absensi.peserta.includes(m.sender)) return m.reply('Kamu sudah absen ✅');
        g.absensi.peserta.push(m.sender);
        db.save();
        return m.reply(`✅ *${m.pushName || 'Kamu'}* tercatat hadir!\n\n📌 ${g.absensi.judul}\n👥 Total hadir: ${g.absensi.peserta.length}`);
      }
    },

    polling: {
      name: 'polling', desc: '🗳️ Buat polling vote di grup', usage: 'polling <judul> | <opsi1>,<opsi2>,... ',
      alias: ['vote', 'voting', 'poll'],
      group: true,
      async run({ sock, m, arg, isAdmin }) {
        if (!isAdmin && !(isOwner(m.sender, cfg) || m.isOwner)) return m.reply('Khusus admin grup / owner');
        if (!arg) return m.reply(`Contoh:\n${P()}polling Main apa malam ini?|ML,FF,PUBG`);
        const [judul, opsiStr] = arg.split('|');
        const opsi = (opsiStr || '').split(',').map(o => o.trim()).filter(Boolean);
        if (opsi.length < 2) return m.reply('Butuh minimal 2 opsi, pisah dengan koma.\nContoh: *.polling Makan apa?|Nasi,Mie,Ayam*');
        const g = db.group(m.chat);
        g.polling = { judul: (judul || 'Voting').trim(), opsi, suara: {}, at: Date.now() };
        db.save();
        let teks = `🗳️ *POLLING*\n\n📌 ${g.polling.judul}\n\n`;
        opsi.forEach((o, i) => { teks += `${i + 1}. ${o}\n`; });
        teks += `\nKetik: *${P()}vote <nomor>*`;
        return m.reply(teks);
      }
    },

    vote: {
      name: 'vote', desc: '✅ Beri suara di polling', usage: 'vote <nomor>',
      async run({ m, args }) {
        const g = db.group(m.chat);
        if (!g.polling) return m.reply('Tidak ada polling aktif');
        const n = parseInt(args[0], 10);
        if (!n || n < 1 || n > g.polling.opsi.length) return m.reply(`Pilih 1-${g.polling.opsi.length}`);
        g.polling.suara[m.sender] = n;
        db.save();
        const hitung = {};
        Object.values(g.polling.suara).forEach(v => { hitung[v] = (hitung[v] || 0) + 1; });
        const hasil = g.polling.opsi.map((o, i) => `${i + 1}. ${o} — ${hitung[i + 1] || 0} suara`).join('\n');
        return m.reply(`✅ Suaramu tercatat: *${g.polling.opsi[n - 1]}*\n\n🗳️ *HASIL SEMENTARA*\n${hasil}`);
      }
    },

    /* ================= GRUP: NSFW FILTER ================= */
    nsfw: {
      name: 'nsfw', desc: '🔞 Filter konten dewasa (hapus otomatis)', usage: 'nsfw on/off',
      alias: ['antinsfw', 'filterde-wasa'],
      group: true,
      async run({ m, args, isAdmin }) {
        if (!isAdmin && !(isOwner(m.sender, cfg) || m.isOwner)) return m.reply('Khusus admin grup / owner');
        const g = db.group(m.chat);
        g.nsfw = /on/i.test(args[0] || '');
        db.save();
        return m.reply(`🔞 Filter NSFW ${g.nsfw ? 'AKTIF — stiker/gambar dewasa dihapus' : 'NONAKTIF'}`);
      }
    },

    /* ================= OWNER: MODE & PREFIX ================= */
    selfmode: {
      name: 'selfmode', desc: '🔒 Bot hanya respon owner', usage: 'selfmode',
      alias: ['modeself', 'self'],
      owner: true,
      async run({ m }) {
        if (!(isOwner(m.sender, cfg) || m.isOwner)) return m.reply('Khusus owner');
        db.settings().public = false;
        db.save();
        return m.reply('🔒 *SELF MODE* aktif — bot hanya merespon owner');
      }
    },

    publicmode: {
      name: 'publicmode', desc: '🌐 Bot respon semua orang', usage: 'publicmode',
      alias: ['modepublic', 'public'],
      owner: true,
      async run({ m }) {
        if (!(isOwner(m.sender, cfg) || m.isOwner)) return m.reply('Khusus owner');
        db.settings().public = true;
        db.save();
        return m.reply('🌐 *PUBLIC MODE* aktif — bot merespon semua orang');
      }
    },

    setprefix: {
      name: 'setprefix', desc: '⚡ Ubah prefix perintah', usage: 'setprefix <simbol>',
      alias: ['prefix', 'gantiprefix'],
      owner: true,
      async run({ m, args }) {
        if (!(isOwner(m.sender, cfg) || m.isOwner)) return m.reply('Khusus owner');
        const p = (args[0] || '').trim();
        if (!p) return m.reply(`Prefix sekarang: *${cfg.prefix.join(' ')}*\n\nContoh: *${P()}setprefix .*`);
        if (p.length > 3) return m.reply('Prefix maksimal 3 karakter');
        db.settings().prefix = [p];
        db.save();
        return m.reply(`⚡ Prefix diubah ke: *${p}*\nContoh: ${p}menu`);
      }
    },

    blacklist: {
      name: 'blacklist', desc: '🚫 Blacklist nomor (tidak dilayani bot)', usage: 'blacklist add/remove <nomor> | list',
      alias: ['daftarhitam', 'bl'],
      owner: true,
      async run({ m, args }) {
        if (!(isOwner(m.sender, cfg) || m.isOwner)) return m.reply('Khusus owner');
        const s = db.settings();
        s.blacklist = s.blacklist || [];
        const sub = (args[0] || '').toLowerCase();
        const nomor = (args[1] || '').replace(/[^0-9]/g, '');
        if (sub === 'add' && nomor) {
          if (s.blacklist.includes(nomor)) return m.reply('Nomor sudah ada di blacklist');
          s.blacklist.push(nomor);
          db.save();
          return m.reply(`🚫 Nomor ${nomor} masuk blacklist`);
        }
        if (sub === 'remove' && nomor) {
          s.blacklist = s.blacklist.filter(n => n !== nomor);
          db.save();
          return m.reply(`✅ Nomor ${nomor} keluar dari blacklist`);
        }
        return m.reply(`🚫 *BLACKLIST* (${s.blacklist.length})\n\n${s.blacklist.slice(0, 20).map((n, i) => `${i + 1}. ${n}`).join('\n') || '_(kosong)_'}\n\n${P()}blacklist add <nomor>\n${P()}blacklist remove <nomor>`);
      }
    }
  }
};
