'use strict';
/* ================= FITUR UPDATE OTOMATIS =================
 * Menu interaktif yang terus update SENDIRI: rotasi fitur mingguan,
 * kuis harian otomatis, tantangan harian, event harian.
 */
const updater = require('../lib/updater');
const panel = require('../lib/panel');

const updateCommands = {
  fiturbaru: {
    name: 'fiturbaru', desc: '🆕 Fitur Baru Minggu Ini — otomatis diperbarui tiap minggu!', usage: 'fiturbaru',
    alias: ['updatefitur', 'apayangbaru', 'update'],
    async run({ sock, m, db }) {
      const cfg = require('../config');
      const fitur = updater.getWeeklyFeatures();
      const e = updater.getTodayEvent();
      return panel.sendInteractive(sock, m.chat, {
        title: '🆕 FITUR MINGGU INI (OTOMATIS!)',
        text: `Bot ini update fitur menu SECARA OTOMATIS! 🤖\n\n*Minggu ini (${fitur.length} fitur pilihan):*\n${fitur.map((f, i) => `${i + 1}. ${f.emoji} *${f.nama}* — ${f.desc}`).join('\n')}\n\n${updater.eventLine()}\n\n_Konten berubah otomatis tiap hari & minggu!_ 🔄`,
        buttons: [
          ...fitur.slice(0, 4).map(f => ({ id: `${cfg.prefix[0]}minifitur ${f.id}`, text: `${f.emoji} Main ${f.nama}` })),
          {
            type: 'select', title: '🎮 Semua Fitur Minggu Ini',
            rows: fitur.map(f => ({ id: `${cfg.prefix[0]}minifitur ${f.id}`, title: `${f.emoji} ${f.nama}`, description: f.desc }))
          }
        ]
      }, m.raw);
    }
  },

  minifitur: {
    name: 'minifitur', desc: '🎮 Mini Fitur — mainkan fitur mingguan yang dipilih otomatis!', usage: 'minifitur <id> / minifitur jawab A',
    alias: ['mainfitur', 'fiturmini'],
    async run({ sock, m, args, db }) {
      const cfg = require('../config');
      const sub = (args[0] || '').toLowerCase();
      const letter = sub === 'jawab' ? (args[1] || '').toLowerCase() : '';
      const d = db.load();
      d.miniSesi = d.miniSesi || {};
      const sesi = d.miniSesi[m.chat];

      if (['a', 'b', 'c', 'd'].includes(letter) && sesi) {
        const soal = sesi.fitur.soal[sesi.idx];
        const benar = 'abcd'.indexOf(letter) === soal.a;
        const u = db.user(m.sender);
        if (benar) { sesi.skor++; u.money += 75; db.save(); }
        sesi.idx++;
        if (sesi.idx >= sesi.fitur.soal.length) {
          const total = sesi.skor * 75 + (sesi.skor === sesi.fitur.soal.length ? 200 : 0);
          u.money += sesi.skor === sesi.fitur.soal.length ? 200 : 0;
          db.save();
          delete d.miniSesi[m.chat];
          db.save();
          return panel.sendInteractive(sock, m.chat, {
            title: `${sesi.fitur.emoji} SELESAI! Skor ${sesi.skor}/${sesi.fitur.soal.length}`,
            text: `${benar ? '✅' : '❌'} Soal terakhir!\n💰 Total hadiah: *$${total}*\n💳 Saldo: $${u.money.toLocaleString('id-ID')}\n\nFitur ini pilihan OTOMATIS minggu ini! 🤖`,
            buttons: [
              { id: `${cfg.prefix[0]}fiturbaru`, text: '🆕 Fitur Lain' },
              { id: `${cfg.prefix[0]}kuishari`, text: '📅 Kuis Harian' }
            ]
          }, m.raw);
        }
        const next = sesi.fitur.soal[sesi.idx];
        db.save();
        return panel.sendInteractive(sock, m.chat, {
          title: `${sesi.fitur.emoji} ${sesi.fitur.nama} — ${sesi.idx + 1}/${sesi.fitur.soal.length}`,
          text: `${benar ? '✅ Benar! +$75' : '❌ Salah!'}\nSkor: ${sesi.skor}\n\n*${next.q}*\n\n${next.o.map((o, i) => `*${'ABCD'[i]}.* ${o}`).join('\n')}`,
          buttons: next.o.map((o, i) => ({ id: `${cfg.prefix[0]}minifitur jawab ${'abcd'[i]}`, text: `${'ABCD'[i]}. ${o.slice(0, 18)}` }))
        }, m.raw);
      }

      const fitur = updater.getMicroFeature(sub);
      if (!fitur) {
        const mingguan = updater.getWeeklyFeatures();
        return panel.sendInteractive(sock, m.chat, {
          title: '🎮 MINI FITUR',
          text: 'Pilih mini fitur minggu ini 👇',
          buttons: [{
            type: 'select', title: '🎮 Main Mini Fitur',
            rows: mingguan.map(f => ({ id: `${cfg.prefix[0]}minifitur ${f.id}`, title: `${f.emoji} ${f.nama}`, description: f.desc }))
          }]
        }, m.raw);
      }
      const soal0 = fitur.soal[0];
      d.miniSesi[m.chat] = { fitur, idx: 0, skor: 0 };
      db.save();
      return panel.sendInteractive(sock, m.chat, {
        title: `${fitur.emoji} ${fitur.nama} — 1/${fitur.soal.length}`,
        text: `${fitur.desc}\n\n*${soal0.q}*\n\n${soal0.o.map((o, i) => `*${'ABCD'[i]}.* ${o}`).join('\n')}\n💰 +$75/benar!`,
        buttons: soal0.o.map((o, i) => ({ id: `${cfg.prefix[0]}minifitur jawab ${'abcd'[i]}`, text: `${'ABCD'[i]}. ${o.slice(0, 18)}` }))
      }, m.raw);
    }
  },

  kuishari: {
    name: 'kuishari', desc: '📅 Kuis Harian Otomatis — 5 soal baru SETIAP HARI, otomatis!', usage: 'kuishari / kuishari jawab A',
    alias: ['kuisotomatis', 'dailyquiz', 'kuisharian'],
    async run({ sock, m, args, db }) {
      const cfg = require('../config');
      const sub = (args[0] || '').toLowerCase();
      const letter = sub === 'jawab' ? (args[1] || '').toLowerCase() : '';
      const d = db.load();
      d.kuisSesi = d.kuisSesi || {};
      const sesi = d.kuisSesi[m.chat];

      if (['a', 'b', 'c', 'd'].includes(letter) && sesi) {
        const soal = sesi.soal[sesi.idx];
        const benar = 'abcd'.indexOf(letter) === soal.a;
        const u = db.user(m.sender);
        if (benar) { sesi.skor++; u.money += 100; db.save(); }
        sesi.idx++;
        if (sesi.idx >= 5) {
          const total = sesi.skor * 100 + (sesi.skor === 5 ? 500 : 0);
          u.money += sesi.skor === 5 ? 500 : 0;
          if (sesi.skor >= 4) u.menang = (u.menang || 0) + 1;
          db.save();
          delete d.kuisSesi[m.chat];
          db.save();
          return panel.sendInteractive(sock, m.chat, {
            title: `📅 KUIS HARIAN SELESAI — ${sesi.skor}/5!`,
            text: `${benar ? '✅' : '❌'} Skor akhir: *${sesi.skor}/5*\n💰 Hadiah: *$${total}*\n${sesi.skor === 5 ? '🏆 SEMPURNA! Bonus $500!' : ''}\n💳 Saldo: $${u.money.toLocaleString('id-ID')}\n\n_Besok ada 5 soal BARU yang otomatis diganti!_ 🤖`,
            buttons: [
              { id: `${cfg.prefix[0]}tantanganhari`, text: '🎯 Tantangan Hari Ini' },
              { id: `${cfg.prefix[0]}fiturbaru`, text: '🆕 Fitur Baru' }
            ]
          }, m.raw);
        }
        const next = sesi.soal[sesi.idx];
        return panel.sendInteractive(sock, m.chat, {
          title: `📅 KUIS HARIAN — ${sesi.idx + 1}/5 (Skor ${sesi.skor})`,
          text: `${benar ? '✅ Benar! +$100' : '❌ Salah!'}\n\n*${next.q}*\n\n${next.o.map((o, i) => `*${'ABCD'[i]}.* ${o}`).join('\n')}`,
          buttons: next.o.map((o, i) => ({ id: `${cfg.prefix[0]}kuishari jawab ${'abcd'[i]}`, text: `${'ABCD'[i]}. ${o.slice(0, 18)}` }))
        }, m.raw);
      }

      const soal = updater.getDailyQuiz(5);
      d.kuisSesi[m.chat] = { soal, idx: 0, skor: 0 };
      db.save();
      const q0 = soal[0];
      return panel.sendInteractive(sock, m.chat, {
        title: '📅 KUIS HARIAN (OTOMATIS!) — 1/5',
        text: `5 soal baru SETIAP HARI, dipilih otomatis oleh sistem! 🤖\n\n*${q0.q}*\n\n${q0.o.map((o, i) => `*${'ABCD'[i]}.* ${o}`).join('\n')}\n💰 +$100/benar • 5/5 = bonus $500!`,
        buttons: q0.o.map((o, i) => ({ id: `${cfg.prefix[0]}kuishari jawab ${'abcd'[i]}`, text: `${'ABCD'[i]}. ${q0.o[i].slice(0, 18)}` }))
      }, m.raw);
    }
  },

  tantanganhari: {
    name: 'tantanganhari', desc: '🎯 Tantangan Harian Otomatis — 3 misi baru tiap hari!', usage: 'tantanganhari / tantanganhari klaim <no>',
    alias: ['tantangan', 'dailychallenge', 'misiotomatis'],
    async run({ sock, m, args, db }) {
      const cfg = require('../config');
      const sub = (args[0] || '').toLowerCase();
      const u = db.user(m.sender);
      const tantangan = updater.getTodayChallenges();
      u.tantangan = u.tantangan || {};
      const hariIni = require('./../lib/utils').tanggal();

      if (sub === 'klaim') {
        const i = parseInt(args[1], 10) - 1;
        const t = tantangan[i];
        if (!t) return m.reply('Nomor tantangan tidak valid!');
        if (u.tantangan[hariIni] && u.tantangan[hariIni].includes(i)) return m.reply('Tantangan ini sudah diklaim hari ini!');
        u.tantangan[hariIni] = u.tantangan[hariIni] || [];
        u.tantangan[hariIni].push(i);
        u.money += t.hadiah;
        db.save();
        return panel.sendInteractive(sock, m.chat, {
          title: `🎯 TANTANGAN SELESAI! +$${t.hadiah}`,
          text: `${t.nama}\n${t.desc}\n\n✅ Hadiah: *$${t.hadiah}*\n💳 Saldo: $${u.money.toLocaleString('id-ID')}\n\nTantangan baru lagi BESOK otomatis! 🤖`,
          buttons: [
            { id: `${cfg.prefix[0]}tantanganhari`, text: '🎯 Tantangan Lain' },
            { id: `${cfg.prefix[0]}eventhari`, text: '🎊 Event Hari Ini' }
          ]
        }, m.raw);
      }

      const sudah = (u.tantangan[hariIni] || []);
      return panel.sendInteractive(sock, m.chat, {
        title: '🎯 TANTANGAN HARI INI (OTOMATIS!)',
        text: `3 misi baru SETIAP HARI, diganti otomatis! 🤖\n\n${tantangan.map((t, i) => `${sudah.includes(i) ? '✅' : '⬜'} *${i + 1}. ${t.nama}* — ${t.desc}\n   💰 +$${t.hadiah}`).join('\n')}\n\nKlaim: *${cfg.prefix[0]}tantanganhari klaim <no>*`,
        buttons: [
          ...tantangan.map((t, i) => ({ id: `${cfg.prefix[0]}tantanganhari klaim ${i + 1}`, text: `${sudah.includes(i) ? '✅' : '🎯'} Klaim #${i + 1} (+$${t.hadiah})` })),
          { id: `${cfg.prefix[0]}kuishari`, text: '📅 Kuis Harian' }
        ]
      }, m.raw);
    }
  },

  eventhari: {
    name: 'eventhari', desc: '🎊 Event Harian Otomatis — event baru tiap hari + bonus!', usage: 'eventhari',
    alias: ['eventotomatis', 'eventhariini', 'eventbaru'],
    async run({ sock, m, db }) {
      const cfg = require('../config');
      const e = updater.getTodayEvent();
      const u = db.user(m.sender);
      const hariIni = require('./../lib/utils').tanggal();
      u.eventKlaim = u.eventKlaim || {};
      const sudah = u.eventKlaim[hariIni];
      return panel.sendInteractive(sock, m.chat, {
        title: `${e.emoji} ${e.nama.toUpperCase()} — EVENT HARI INI`,
        text: `${e.desc}\n\n📅 Event dipilih OTOMATIS oleh sistem setiap hari!\n🎁 Bonus klaim: *$${e.bonus}* ${sudah ? '(✅ sudah diklaim)' : '(siap diklaim!)'}\n\n${e.id === 'produktif' ? '⚡ Efek NYATA: gaji `.kerja` hari ini x1.5!' : '✨ Nikmati suasana hari ini!'}`,
        buttons: sudah ? [
          { id: `${cfg.prefix[0]}fiturbaru`, text: '🆕 Fitur Baru' },
          { id: `${cfg.prefix[0]}tantanganhari`, text: '🎯 Tantangan' }
        ] : [
          { id: `${cfg.prefix[0]}eventhari klaim`, text: `🎁 Klaim Bonus $${e.bonus}` },
          { id: `${cfg.prefix[0]}fiturbaru`, text: '🆕 Fitur Baru' }
        ]
      }, m.raw);
    }
  },

  updategrup: {
    name: 'updategrup', desc: '🔔 Pengumuman Update Otomatis — grup dapat info fitur/konten baru otomatis!', usage: 'updategrup on/off',
    alias: ['updateinfo', 'infoupdate'],
    async run({ sock, m, args, db }) {
      const cfg = require('../config');
      const sub = (args[0] || '').toLowerCase();
      const d = db.load();
      d.groups = d.groups || {};
      d.groups[m.chat] = d.groups[m.chat] || {};
      if (sub === 'on') {
        d.groups[m.chat].updateNews = true;
        db.save();
        return m.reply(`🔔 *UPDATE OTOMATIS AKTIF!*\n\nGrup ini akan menerima:\n🆕 Info fitur baru (rotasi mingguan)\n📅 Konten harian baru\n🎊 Event hari ini\n\nSemua OTOMATIS dari sistem bot! 🤖`);
      }
      if (sub === 'off') {
        d.groups[m.chat].updateNews = false;
        db.save();
        return m.reply('🔕 Pengumuman update otomatis dimatikan untuk grup ini.');
      }
      return panel.sendInteractive(sock, m.chat, {
        title: '🔔 PENGUMUMAN UPDATE OTOMATIS',
        text: `Status: ${d.groups[m.chat].updateNews ? '🔔 AKTIF' : '🔕 NONAKTIF'}\n\nBot mengirim info fitur & konten baru ke grup ini SECARA OTOMATIS!\n\n• 🆕 Rotasi fitur mingguan\n• 📅 Konten harian baru\n• 🎊 Event hari ini`,
        buttons: [
          { id: `${cfg.prefix[0]}updategrup on`, text: '🔔 Aktifkan' },
          { id: `${cfg.prefix[0]}updategrup off`, text: '🔕 Matikan' },
          { id: `${cfg.prefix[0]}jadwalupdate`, text: '📅 Jadwal Update' }
        ]
      }, m.raw);
    }
  },

  jadwalupdate: {
    name: 'jadwalupdate', desc: '📅 Jadwal Update Otomatis — kapan konten & fitur diperbarui sistem!', usage: 'jadwalupdate',
    alias: ['updatejadwal', 'jadwalrotasi'],
    async run({ sock, m, db }) {
      const cfg = require('../config');
      const e = updater.getTodayEvent();
      return panel.sendInteractive(sock, m.chat, {
        title: '📅 JADWAL UPDATE OTOMATIS',
        text: `Bot memperbarui dirinya SENDIRI dengan jadwal: 🤖\n\n📅 *Setiap hari (00.00):*\n→ Kuis harian baru (5 soal)\n→ 3 tantangan baru\n→ Event baru\n\n🆕 *Setiap minggu:*\n→ 5 fitur mini baru dipilih otomatis\n\n⚙️ *Saat ini:*\n${updater.eventLine()}\n\nAktifkan notifikasi: *${cfg.prefix[0]}updategrup on*`,
        buttons: [
          { id: `${cfg.prefix[0]}updategrup on`, text: '🔔 Notifikasi ON' },
          { id: `${cfg.prefix[0]}fiturbaru`, text: '🆕 Fitur Minggu Ini' },
          { id: `${cfg.prefix[0]}kuishari`, text: '📅 Kuis Hari Ini' }
        ]
      }, m.raw);
    }
  }
};

// eventhari klaim — subcommand kecil
const eventAsli = updateCommands.eventhari.run;
updateCommands.eventhari.run = async (ctx) => {
  const { args, db, m } = ctx;
  if ((args[0] || '').toLowerCase() === 'klaim') {
    const updater2 = require('../lib/updater');
    const e = updater2.getTodayEvent();
    const u = db.user(m.sender);
    const hariIni = require('../lib/utils').tanggal();
    u.eventKlaim = u.eventKlaim || {};
    if (u.eventKlaim[hariIni]) return m.reply('Bonus event hari ini sudah diklaim! Besok lagi 🎊');
    u.eventKlaim[hariIni] = true;
    u.money += e.bonus;
    db.save();
    return m.reply(`🎁 *BONUS EVENT DIKLAIM!*\n${e.emoji} ${e.nama}\n💰 +$${e.bonus}\n💳 Saldo: $${u.money.toLocaleString('id-ID')}\n\nSampai jumpa di event besok! 🤖`);
  }
  return eventAsli(ctx);
};

module.exports = { category: 'utama', commands: updateCommands };
