'use strict';
/* ================= UTILITAS: CUACA, SHOLAT, REMINDER, EVENT ================= */
const cfg = require('../config');
const panel = require('../lib/panel');
const tools = require('../lib/tools');
const reminder = require('../lib/reminder');
const adzan = require('../lib/adzan');
const { parseDur, formatDur, tanggal, jam } = require('../lib/utils');

module.exports = {
  category: 'tools',
  commands: {
    cekid: {
      name: 'cekid', desc: '🔎 Tampilkan ID pengirim/chat yang dilihat bot (untuk cek identitas dobel)', usage: 'cekid',
      alias: ['idku', 'whoami'],
      async run({ m, db }) {
        const key = (m.raw && m.raw.key) || {};
        const db2 = db || require('../lib/database');
        const kunciDb = (() => {
          try {
            const jid = String(m.sender || '');
            return jid.split(':')[0].split('@')[0] + '@' + (jid.includes('g.us') ? 'g.us' : 's.whatsapp.net');
          } catch (_) { return '-'; }
        })();
        const u = m.sender ? db2.user(m.sender) : null;
        const rawMentions = m.mentionsMentah || [];
        const rapiMentions = m.mentions || [];
        const peringatan = [];
        if (String(m.sender) === String(m.chat)) peringatan.push('sender = chat (fallback: participant tidak ada)');
        if (String(m.sender || '').endsWith('@lid')) peringatan.push('sender masih LID (nomor asli belum dikenal bot)');
        if (String(m.sender || '').endsWith('@g.us')) peringatan.push('sender berupa ID GRUP — identitas pengirim hilang');
        return m.reply(
          `🔎 *CEK IDENTITAS*\n\n` +
          `💬 Chat: ${m.chat || '-'}\n` +
          `👤 Sender (dipakai bot): ${m.sender || '-'}\n` +
          `🗂️ Kunci database: ${kunciDb}\n` +
          `🧾 key.participant: ${key.participant || '-'}\n` +
          `🧾 key.participantAlt: ${key.participantAlt || '-'}\n` +
          `🏷️ Push name: ${m.pushName || '-'}\n\n` +
          `Mentions mentah: ${rawMentions.length ? rawMentions.join(', ') : '-'}\n` +
          `Mentions rapi: ${rapiMentions.length ? rapiMentions.join(', ') : '-'}\n\n` +
          (u ? `📊 Data akun ini: level ${u.level || 1} • ${u.chatCount || 0} chat • $${u.money || 0}\n` : '') +
          (peringatan.length ? `\n⚠️ ${peringatan.join('\n⚠️ ')}` : '\n✅ Identitas terbaca normal')
        );
      }
    },

    cuaca: {
      name: 'cuaca', desc: 'Cuaca kota saat ini', usage: 'cuaca <kota>',
      alias: ['weather', 'prakiraan'],
      async run({ m, arg }) {
        const city = arg || 'Pekanbaru';
        await m.react('🌤️');
        try {
          const w = await tools.weather(city);
          await m.reply(`🌤️ *CUACA ${w.city.toUpperCase()}*\n\n` +
            `🌡️ Suhu: *${w.temp}°C* (terasa ${w.feels}°C)\n` +
            `☁️ Kondisi: *${w.desc}*\n` +
            `💧 Kelembapan: ${w.humidity}%\n` +
            `💨 Angin: ${w.wind} km/jam\n` +
            `☁️ Awan: ${w.cloud}%\n\n_${tanggal()}_`);
        } catch (e) {
          await m.reply('Gagal mengambil cuaca 😵 ' + e.message);
        }
      }
    },

    jadwalsholat: {
      name: 'jadwalsholat', desc: 'Jadwal sholat hari ini', usage: 'jadwalsholat [kota]',
      alias: ['sholat', 'jadwal', 'solat'],
      async run({ m, arg }) {
        const city = arg || 'Pekanbaru';
        try {
          const t = await tools.prayerTimes(city);
          await m.reply(`🕌 *JADWAL SHOLAT — ${city.toUpperCase()}*\n📅 ${t.tanggal}\n\n` +
            ` imsak : ${t.imsak}\n` +
            `🌅 Subuh : ${t.subuh}\n` +
            `🌄 Terbit : ${t.terbit}\n` +
            `☀️ Dzuhur : ${t.dzuhur}\n` +
            `🌤️ Ashar : ${t.ashar}\n` +
            `🌇 Maghrib : ${t.maghrib}\n` +
            `🌙 Isya : ${t.isya}\n\n` +
            `Aktifkan pengingat otomatis: *${cfg.prefix[0]}adzan on*`);
        } catch (e) {
          await m.reply('Gagal mengambil jadwal sholat 😵 ' + e.message);
        }
      }
    },

    adzan: {
      name: 'adzan', desc: 'Pengingat adzan otomatis per grup', usage: 'adzan on/off [kota]', group: true,
      async run({ sock, m, args, arg }) {
        const action = (args[0] || '').toLowerCase();
        if (action === 'on') {
          const city = arg.replace(/on\s*/i, '').trim() || 'Pekanbaru';
          await m.react('🕌');
          const times = await adzan.enable(sock, m.chat, city);
          return m.reply(times
            ? `🕌 *PENGINGAT ADZAN AKTIF!*\n📍 Kota: ${city}\n\nSubuh ${times.subuh} • Dzuhur ${times.dzuhur} • Ashar ${times.ashar} • Maghrib ${times.maghrib} • Isya ${times.isya}\n\nBot akan mengingatkan waktu sholat di grup ini setiap hari. ✨`
            : 'Gagal mengaktifkan adzan 😵 cek nama kota!');
        }
        if (action === 'off') {
          adzan.disable(m.chat);
          return m.reply('🕌 Pengingat adzan dimatikan.');
        }
        return m.reply(`Gunakan:\n*${cfg.prefix[0]}adzan on Pekanbaru*\n*${cfg.prefix[0]}adzan off*`);
      }
    },

    remind: {
      name: 'remind', desc: 'Pengingat via chat', alias: ['reminder', 'ingatkan'], usage: 'remind <durasi> <pesan>',

      async run({ sock, m, args, arg }) {
        const dur = parseDur(args[0] || '');
        const text = arg.slice((args[0] || '').length).trim();
        if (!dur || !text) {
          return m.reply(`⏰ *REMINDER*\n\nContoh:\n*${cfg.prefix[0]}remind 30m minum air putih*\n*${cfg.prefix[0]}remind 2h tugas kuliah*\n*${cfg.prefix[0]}remind 1d bayar tagihan*\n\nDurasi: s (detik), m (menit), h (jam), d (hari)\nLihat daftar: *${cfg.prefix[0]}listremind*`);
        }
        const r = reminder.add(sock, {
          chat: m.chat, text,
          at: Date.now() + dur, setBy: m.sender
        });
        await m.reply(`⏰ *REMINDER DIBUAT!*\n\n📝 ${text}\n🕐 Dalam *${formatDur(dur)}* (${new Date(Date.now() + dur).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })})\n🆔 ID: ${r.id}`);
      }
    },

    remindrepeat: {
      name: 'remindrepeat', desc: 'Reminder berulang', usage: 'remindrepeat <durasi> <pesan>',
      alias: ['remindloop'],
      async run({ sock, m, args, arg }) {
        const dur = parseDur(args[0] || '');
        const text = arg.slice((args[0] || '').length).trim();
        if (!dur || !text) return m.reply(`Contoh: *${cfg.prefix[0]}remindrepeat 1d minum vitamin*`);
        const r = reminder.add(sock, { chat: m.chat, text, at: Date.now() + dur, setBy: m.sender, repeat: dur });
        await m.reply(`🔁 *REMINDER BERULANG!*\n📝 ${text}\n🕐 Setiap *${formatDur(dur)}*\n🆔 ${r.id}\n\nHapus: *${cfg.prefix[0]}delremind ${r.id}*`);
      }
    },

    listremind: {
      name: 'listremind', desc: 'Daftar reminder chat ini', usage: 'listremind',
      async run({ m }) {
        const list = reminder.list(m.chat);
        if (!list.length) return m.reply('📭 Tidak ada reminder aktif di chat ini.');
        await m.reply(`⏰ *REMINDER AKTIF*\n\n` + list.map((r, i) =>
          `${i + 1}. ${r.text}\n   🕐 ${new Date(r.at).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} (${formatDur(r.at - Date.now())})${r.repeat ? ' 🔁' : ''}\n   🆔 ${r.id}`
        ).join('\n\n'));
      }
    },

    delremind: {
      name: 'delremind', desc: 'Hapus reminder', usage: 'delremind <id>',
      async run({ m, args }) {
        if (!args[0]) return m.reply('Masukkan ID reminder. Lihat *listremind*');
        const ok = reminder.remove(m.chat, args[0]);
        await m.reply(ok ? '✅ Reminder dihapus.' : 'ID tidak ditemukan.');
      }
    },

    event: {
      name: 'event', desc: 'Kalender event grup', usage: 'event add <nama> | <tanggal> | <desc>',
      group: true,
      async run({ m, arg }) {
        const [action, ...rest] = arg.split(' ');
        if ((action || '').toLowerCase() === 'add') {
          const parts = rest.join(' ').split('|').map(x => x.trim());
          if (parts.length < 2) return m.reply(`Contoh: *${cfg.prefix[0]}event add Ulang Tahun Grup | 2026-12-25 | Bawa kue!*`);
          const ev = reminder.addEvent(m.chat, parts[0], parts[1], parts[2] || '');
          return m.reply(`📅 *EVENT DITAMBAHKAN!*\n📌 ${ev.name}\n🗓️ ${ev.date}\n${ev.desc ? '📝 ' + ev.desc : ''}`);
        }
        if ((action || '').toLowerCase() === 'del') {
          const ok = reminder.removeEvent(m.chat, rest[0]);
          return m.reply(ok ? '✅ Event dihapus.' : 'Event tidak ditemukan.');
        }
        const events = reminder.listEvents(m.chat);
        if (!events.length) return m.reply(`📅 Tidak ada event.\nTambah: *${cfg.prefix[0]}event add <nama> | <tanggal> | <desc>*`);
        await m.reply(`📅 *EVENT GRUP*\n\n` + events.map(e =>
          `• *${e.name}*\n  🗓️ ${e.date}${e.desc ? '\n  📝 ' + e.desc : ''}\n  🆔 ${e.id}`
        ).join('\n\n'));
      }
    },

    countdown: {
      name: 'countdown', desc: '📅 Hitung Mundur — hitung hari menuju tanggal penting!', usage: 'countdown <tgl-bulan-tahun> / countdown list',
      alias: ['hitungmundur', 'countdownhari', 'menuju'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const sub = (args[0] || '').toLowerCase();
        const thn = new Date().getFullYear();
        const PRESET = [
          ['🎆 Tahun Baru', `1-1-${thn + 1}`], ['🎄 Natal', `25-12-${thn}`],
          ['🇮🇩 HUT RI', `17-8-${thn}`], ['🌙 Idul Fitri (1448)', '20-3-2027']
        ];
        const hitung = (tglStr) => {
          const parts = tglStr.split('-').map(x => parseInt(x, 10));
          if (parts.length < 2 || parts.some(isNaN)) return null;
          const target = new Date(parts[2] || thn, parts[1] - 1, parts[0]);
          if (isNaN(target)) return null;
          return Math.ceil((target - new Date()) / 86400000);
        };
        if (!args[0] || sub === 'list') {
          return panel.sendInteractive(sock, m.chat, {
            title: '📅 HITUNG MUNDUR',
            text: PRESET.map(([n, t]) => {
              const d = hitung(t);
              return `${n}: *${d > 0 ? d + ' hari lagi' : d === 0 ? 'HARI INI! 🎉' : 'sudah lewat'}`;
            }).join('\n') + `\n\nTanggal custom: *${cfg.prefix[0]}countdown 25-12-${thn}*`,
            buttons: PRESET.map(([n, t]) => ({ id: `${cfg.prefix[0]}countdown ${t}`, text: `📅 ${n}` }))
          }, m.raw);
        }
        const sisa = hitung(args[0]);
        if (sisa === null) return m.reply(`Format: *${cfg.prefix[0]}countdown 25-12-${thn}* (tgl-bulan-tahun)`);
        return panel.sendInteractive(sock, m.chat, {
          title: sisa > 0 ? `📅 ${sisa} HARI LAGI!` : sisa === 0 ? '🎉 HARI INI!' : '📅 Sudah lewat',
          text: `Menuju *${args[0]}*\n${sisa > 0 ? `⏳ ${sisa} hari • ${sisa * 24} jam lagi` : sisa === 0 ? 'Selamat merayakan! 🎊' : `Sudah ${-sisa} hari berlalu ⏳`}`,
          buttons: [
            { id: `${cfg.prefix[0]}countdown list`, text: '📅 Tanggal Penting' },
            { id: `${cfg.prefix[0]}ultah`, text: '🎂 Ultah' }
          ]
        }, m.raw);
      }
    },

    waktudunia: {
      name: 'waktudunia', desc: '🌍 Waktu Dunia — jam sekarang di 12 kota besar dunia!', usage: 'waktudunia',
      alias: ['jamdunia', 'worldtime', 'timezone'],
      async run({ sock, m, db }) {
        const panel = require('../lib/panel');
        const KOTA = [
          ['🇮🇩 Jakarta', 'Asia/Jakarta'], ['🇯🇵 Tokyo', 'Asia/Tokyo'], ['🇨🇳 Beijing', 'Asia/Shanghai'],
          ['🇸🇦 Mekah', 'Asia/Riyadh'], ['🇮🇳 New Delhi', 'Asia/Kolkata'], ['🇬🇧 London', 'Europe/London'],
          ['🇫🇷 Paris', 'Europe/Paris'], ['🇩🇪 Berlin', 'Europe/Berlin'], ['🇪🇬 Kairo', 'Africa/Cairo'],
          ['🇺🇸 New York', 'America/New_York'], ['🇧🇷 Rio', 'America/Sao_Paulo'], ['🇦🇺 Sydney', 'Australia/Sydney']
        ];
        const jam = KOTA.map(([n, tz]) => {
          const t = new Date().toLocaleTimeString('id-ID', { timeZone: tz, hour: '2-digit', minute: '2-digit' });
          return `${n}: *${t}*`;
        }).join('\n');
        return panel.sendInteractive(sock, m.chat, {
          title: '🌍 WAKTU DUNIA',
          text: jam + `\n\n_WIB: ${new Date().toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' })}_`,
          buttons: [
            { id: `${cfg.prefix[0]}countdown`, text: '📅 Hitung Mundur' },
            { id: `${cfg.prefix[0]}fakta`, text: '💡 Fakta Unik' }
          ]
        }, m.raw);
      }
    },

    acakangka: {
      name: 'acakangka', desc: '🎲 Acak Angka — random angka dengan dramatis!', usage: 'acakangka <min> <max>',
      alias: ['randomangka', 'rollangka'],
      async run({ sock, m, args, db }) {
        const a = parseInt(args[0], 10);
        const b = parseInt(args[1], 10);
        const min = Number.isInteger(a) ? a : 1;
        const max = Number.isInteger(b) ? b : 100;
        if (min >= max) return m.reply('Format: *acakangka 1 100*');
        await m.reply(`🎲 *MENGACAK ANGKA ${min}-${max}...*\n\n._._._._._._._._._`);
        await new Promise(r => setTimeout(r, 1200));
        return m.reply(`🎉 *HASIL:*\n\n✨ *${min + Math.floor(Math.random() * (max - min + 1))}* ✨\n\n_Dari rentang ${min}-${max}_`);
      }
    },

    fancy: {
      name: 'fancy', desc: '✨ Fancy Text — ubah teks jadi gaya keren (10 gaya)!', usage: 'fancy <gaya> <teks> / fancy list',
      alias: ['textstyle', 'gaya', 'stylishtext'],
      async run({ sock, m, args, arg, db }) {
        const panel = require('../lib/panel');
        const offset = (str, base) => str.replace(/[A-Za-z]/g, c => {
          const code = c.charCodeAt(0);
          return String.fromCodePoint(base + (code >= 97 ? code - 97 : code - 65));
        });
        const GAYA = {
          bubble: t => offset(t, 0x1F150),
          circled: t => offset(t, 0x24B6),
          fullwidth: t => t.replace(/[\x21-\x7E]/g, c => String.fromCharCode(c.charCodeAt(0) + 0xFEE0)),
          bold: t => offset(t, 0x1D400),
          italic: t => offset(t, 0x1D434),
          script: t => offset(t, 0x1D49C),
          mono: t => offset(t, 0x1D670),
          smallcaps: t => t.toLowerCase().replace(/[a-z]/g, c => 'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘQʀꜱᴛᴜᴠᴡxʏᴢ'[c.charCodeAt(0) - 97] || c),
          flip: t => t.split('').reverse().join(''),
          wide: t => t.split('').join(' ')
        };
        const gaya = (args[0] || '').toLowerCase();
        const teks = args.slice(1).join(' ');
        if (!GAYA[gaya] || !teks) {
          return panel.sendInteractive(sock, m.chat, {
            title: '✨ FANCY TEXT',
            text: `Ubah teksmu jadi gaya keren! ✨\n\nContoh: *${cfg.prefix[0]}fancy bubble Halo Dunia*\nGaya: ${Object.keys(GAYA).join(', ')}`,
            buttons: [{
              type: 'select', title: '✨ Pilih Gaya',
              rows: Object.keys(GAYA).map(g => ({ id: `${cfg.prefix[0]}fancy ${g} Halo`, title: `✨ ${g}`, description: GAYA[g]('Halo Dunia') }))
            }]
          }, m.raw);
        }
        const hasil = GAYA[gaya](teks);
        return panel.sendInteractive(sock, m.chat, {
          title: `✨ GAYA: ${gaya.toUpperCase()}`,
          text: `${hasil}\n\n_Salin dan bagikan!_ ✨`,
          buttons: [
            { id: `${cfg.prefix[0]}fancy bubble ${teks}`, text: '🫧 Bubble' },
            { id: `${cfg.prefix[0]}fancy bold ${teks}`, text: '𝐁 Bold' },
            { id: `${cfg.prefix[0]}fancy wide ${teks}`, text: 'W i d e' }
          ]
        }, m.raw);
      }
    },

    bmi: {
      name: 'bmi', desc: '💪 Kalkulator BMI — cek status tubuhmu!', usage: 'bmi <tinggi> <berat>',
      alias: ['bbideal', 'kalkulatorbmi'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const t = parseFloat(args[0]);
        const b = parseFloat(args[1]);
        if (!Number.isFinite(t) || !Number.isFinite(b) || t < 50 || b < 10) {
          return panel.sendInteractive(sock, m.chat, {
            title: '💪 KALKULATOR BMI',
            text: `Masukkan tinggi (cm) dan berat (kg)!\nContoh: *${cfg.prefix[0]}bmi 170 65*`,
            buttons: [
              { id: `${cfg.prefix[0]}bmi 170 65`, text: '💪 Contoh: 170cm 65kg' },
              { id: `${cfg.prefix[0]}fitnes`, text: '🏋️ Fitnes Harian' }
            ]
          }, m.raw);
        }
        const bmi = b / Math.pow(t / 100, 2);
        const kat = bmi < 18.5 ? ['Kurus', '🍜 Perbanyak makan bergizi!']
          : bmi < 25 ? ['Normal', '🎉 Pertahankan pola hidup sehat!']
          : bmi < 30 ? ['Berlebih', '🥗 Jaga pola makan & olahraga!']
          : ['Obesitas', '💪 Konsultasi ahli gizi & rutin olahraga!'];
        return panel.sendInteractive(sock, m.chat, {
          title: `💪 BMI KAMU: ${bmi.toFixed(1)}`,
          text: `Tinggi: ${t}cm | Berat: ${b}kg\n\n📊 Status: *${kat[0]}*\n${kat[1]}\n\nSkala: <18.5 Kurus • 18.5-24.9 Normal • 25-29.9 Berlebih • >30 Obesitas`,
          buttons: [
            { id: `${cfg.prefix[0]}fitnes`, text: '💪 Mulai Fitnes' },
            { id: `${cfg.prefix[0]}konversi ${b} kg ke lb`, text: '📐 kg → lb' }
          ]
        }, m.raw);
      }
    },

    password: {
      name: 'password', desc: '🔐 Generator Kata Sandi — kuat & acak!', usage: 'password [panjang 8-32]',
      alias: ['genpassword', 'katasandi', 'pwgen'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const n = Math.min(32, Math.max(8, parseInt(args[0], 10) || 12));
        const HURUF = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*';
        let pw = '';
        for (let i = 0; i < n; i++) pw += HURUF[Math.floor(Math.random() * HURUF.length)];
        return panel.sendInteractive(sock, m.chat, {
          title: `🔐 KATA SANDI (${n} karakter)`,
          text: `*${pw}*\n\n🛡️ Tingkat keamanan: ${n >= 16 ? 'SANGAT KUAT 💎' : n >= 12 ? 'KUAT 💪' : 'SEDANG 🔒'}\n\n⚠️ Jangan bagikan ke siapa pun!`,
          buttons: [
            { id: `${cfg.prefix[0]}password 16`, text: '🔐 Buat Lagi (16)' },
            { id: `${cfg.prefix[0]}password 12`, text: '🔑 Buat Lagi (12)' }
          ]
        }, m.raw);
      }
    },

    warna: {
      name: 'warna', desc: '🎨 Info Warna — konversi HEX ke RGB + nama warna!', usage: 'warna #ff5733',
      alias: ['color', 'warnahex', 'rgb'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        let hex = (args[0] || '').replace('#', '');
        if (!/^[0-9a-fA-F]{6}$/.test(hex)) {
          return panel.sendInteractive(sock, m.chat, {
            title: '🎨 INFO WARNA',
            text: `Masukkan kode HEX!\nContoh: *${cfg.prefix[0]}warna #ff5733*`,
            buttons: [
              { id: `${cfg.prefix[0]}warna #ff5733`, text: '🔴 Merah Bata' },
              { id: `${cfg.prefix[0]}warna #3498db`, text: '🔵 Biru Langit' },
              { id: `${cfg.prefix[0]}warna #2ecc71`, text: '🟢 Hijau Zamrud' }
            ]
          }, m.raw);
        }
        const r = parseInt(hex.slice(0, 2), 16), g = parseInt(hex.slice(2, 4), 16), b = parseInt(hex.slice(4, 6), 16);
        const nama = r > 200 && g < 100 ? 'Merah' : g > 200 && r < 100 ? 'Hijau' : b > 200 && r < 100 ? 'Biru' : r > 200 && g > 200 ? 'Kuning' : r > 200 && b > 200 ? 'Magenta' : g > 200 && b > 200 ? 'Cyan' : r > 150 && g > 150 && b > 150 ? 'Terang' : r < 80 && g < 80 && b < 80 ? 'Gelap' : 'Campuran';
        return panel.sendInteractive(sock, m.chat, {
          title: `🎨 WARNA #${hex.toUpperCase()}`,
          text: `🟥 R: *${r}* | 🟩 G: *${g}* | 🟦 B: *${b}*\n🎨 Kategori: *${nama}*\n📐 RGB: rgb(${r}, ${g}, ${b})\n🔳 ${'█'.repeat(10)}\n\n_Kotak warna di atas adalah representasi teks_`,
          buttons: [
            { id: `${cfg.prefix[0]}warna #${Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0')}`, text: '🎨 Warna Acak' },
            { id: `${cfg.prefix[0]}fancy`, text: '✨ Fancy Text' }
          ]
        }, m.raw);
      }
    },

    setmention: {
      name: 'setmention', desc: '📣 Balasan Otomatis — atur balasan bot saat di-mention!', usage: 'setmention <teks> / setmention off / setmention cek',
      alias: ['mentionreply', 'balasanmention'],
      async run({ sock, m, args, arg, db }) {
        const panel = require('../lib/panel');
        const d = db.load();
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'off') {
          if (m.isGroup) {
            const gM = db.group(m.chat);
            gM.mentionReply = null;
            db.save();
            return m.reply('🔕 Balasan mention untuk grup ini dimatikan.');
          }
          d.mentionReply = null;
          db.save();
          return m.reply('🔕 Balasan mention dimatikan.');
        }
        if (sub === 'cek') {
          return m.reply(`📣 Balasan mention saat ini:\n${d.mentionReply ? `"${d.mentionReply}"` : '(belum diatur / nonaktif)'}\n\nAtur: *${cfg.prefix[0]}setmention Halo! Ada yang bisa dibantu?*`);
        }
        if (!arg) return m.reply(`Atur balasan otomatis saat bot di-mention!\nContoh: *${cfg.prefix[0]}setmention Halo! Ketik .menu ya!*\nMatikan: *${cfg.prefix[0]}setmention off*`);
        /* Kalau dijalankan DI GRUP, simpan khusus grup itu supaya tiap grup
           bisa punya balasan sendiri (dulu selalu global -> setelan satu grup
           menimpa grup lain). Di chat pribadi tetap global. */
        if (m.isGroup) {
          const gM = db.group(m.chat);
          gM.mentionReply = arg;
          db.save();
          return m.reply(`📣 Balasan mention grup ini diatur:\n"${arg}"\n\nSaat bot di-tag di grup ini, bot membalas itu.\nMatikan: *${cfg.prefix[0]}setmention off*`);
        }
        d.mentionReply = arg;
        db.save();
        return panel.sendInteractive(sock, m.chat, {
          title: '📣 BALASAN MENTION DIATUR!',
          text: `Saat di-mention, bot akan membalas:\n"${arg}"`,
          buttons: [
            { id: `${cfg.prefix[0]}setmention cek`, text: '📋 Cek Pengaturan' },
            { id: `${cfg.prefix[0]}setmention off`, text: '🔕 Matikan' }
          ]
        }, m.raw);
      }
    },

    morse: {
      name: 'morse', desc: '📡 Kode Morse — ubah teks ↔ morse!', usage: 'morse <teks> / morse decode <kode>',
      alias: ['morsecode', 'sandimorse'],
      async run({ sock, m, args, arg }) {
        const M = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..', '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-', '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.' };
        const REV = Object.fromEntries(Object.entries(M).map(([k, v]) => [v, k]));
        const mode = (args[0] || '').toLowerCase();
        const isDecode = mode === 'decode' || mode === 'balik';
        const teks = isDecode ? args.slice(1).join(' ') : arg;
        if (!teks) return m.reply(`Contoh:\n*${cfg.prefix[0]}morse SOS* → ... --- ...\n*${cfg.prefix[0]}morse decode ... --- ...* → SOS`);
        const hasil = isDecode
          ? teks.trim().split(/\s+/).map(c => REV[c] || '?').join('')
          : teks.toUpperCase().split('').map(c => c === ' ' ? '/' : (M[c] || c)).join(' ');
        return panel.sendInteractive(sock, m.chat, {
          title: isDecode ? '📡 MORSE → TEKS' : '📡 TEKS → MORSE',
          text: `*${hasil}*`,
          buttons: [
            { id: `${cfg.prefix[0]}morse ${isDecode ? teks : 'decode ' + hasil}`, text: '🔄 Balik' },
            { id: `${cfg.prefix[0]}hash ${teks}`, text: '#️⃣ Hash' }
          ]
        }, m.raw);
      }
    },

    base64: {
      name: 'base64', desc: '🔐 Base64 — encode/decode teks!', usage: 'base64 <teks> / base64 decode <kode>',
      alias: ['b64', 'encode64'],
      async run({ sock, m, args, arg }) {
        const mode = (args[0] || '').toLowerCase();
        const isDecode = mode === 'decode' || mode === 'balik';
        const teks = isDecode ? args.slice(1).join(' ') : arg;
        if (!teks) return m.reply(`Contoh:\n*${cfg.prefix[0]}base64 halo* → aGFsbw==\n*${cfg.prefix[0]}base64 decode aGFsbw==* → halo`);
        let hasil;
        try {
          hasil = isDecode ? Buffer.from(teks, 'base64').toString('utf8') : Buffer.from(teks).toString('base64');
        } catch { hasil = '(gagal diproses)'; }
        return panel.sendInteractive(sock, m.chat, {
          title: isDecode ? '🔐 BASE64 → TEKS' : '🔐 TEKS → BASE64',
          text: `*${hasil}*`,
          buttons: [
            { id: `${cfg.prefix[0]}base64 ${isDecode ? teks : 'decode ' + hasil}`, text: '🔄 Balik' },
            { id: `${cfg.prefix[0]}morse ${teks}`, text: '📡 Morse' }
          ]
        }, m.raw);
      }
    },

    koin: {
      name: 'koin', desc: '🪙 Lempar Koin — kepala atau ekor?', usage: 'koin [jumlah 1-5]',
      alias: ['lemarkoin', 'coinflip', 'lemparkoin'],
      async run({ sock, m, args, db: database }) {
        const n = Math.min(5, Math.max(1, parseInt(args[0], 10) || 1));
        const hasil = Array.from({ length: n }, () => Math.random() < 0.5 ? '👑 Kepala' : '🦅 Ekor');
        const kepala = hasil.filter(x => x.includes('Kepala')).length;
        return panel.sendInteractive(sock, m.chat, {
          title: `🪙 LEMPAR KOIN ×${n}`,
          text: `${hasil.join('\n')}\n\n📊 *${kepala} Kepala* vs *${n - kepala} Ekor*`,
          buttons: [
            { id: `${cfg.prefix[0]}koin`, text: '🪙 Lempar Lagi' },
            { id: `${cfg.prefix[0]}dadu`, text: '🎲 Lempar Dadu' },
            { id: `${cfg.prefix[0]}roulette 10 merah`, text: '🎡 Rolet' }
          ]
        }, m.raw);
      }
    },

    stopwatch: {
      name: 'stopwatch', desc: '⏱️ Stopwatch — mulai, stop, reset lewat tap!', usage: 'stopwatch mulai|stop|reset',
      alias: ['jamstop', 'kronometer'],
      async run({ sock, m, args, db: database }) {
        const d = database.load();
        const sub = (args[0] || 'cek').toLowerCase();
        d.stopwatch = d.stopwatch || { start: null, last: null };
        if (sub === 'mulai' || sub === 'start') {
          if (d.stopwatch.start) return m.reply('⏱️ Stopwatch sudah berjalan! Ketik *stopwatch stop* untuk berhenti.');
          d.stopwatch.start = Date.now();
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: '⏱️ STOPWATCH BERJALAN',
            text: 'Stopwatch dimulai! Tap *Stop* saat selesai. 🏁',
            buttons: [
              { id: `${cfg.prefix[0]}stopwatch stop`, text: '⏹️ Stop' },
              { id: `${cfg.prefix[0]}stopwatch reset`, text: '🔄 Reset' }
            ]
          }, m.raw);
        }
        if (sub === 'stop') {
          if (!d.stopwatch.start) return m.reply('⏱️ Stopwatch belum dimulai.');
          const detik = Math.floor((Date.now() - d.stopwatch.start) / 1000);
          d.stopwatch.last = detik;
          d.stopwatch.start = null;
          database.save();
          const fmt = `${String(Math.floor(detik / 3600)).padStart(2, '0')}:${String(Math.floor(detik % 3600 / 60)).padStart(2, '0')}:${String(detik % 60).padStart(2, '0')}`;
          return panel.sendInteractive(sock, m.chat, {
            title: `⏱️ HASIL: ${fmt}`,
            text: `Waktu: *${fmt}* (${detik} detik)\n\n_Mau coba lagi?_`,
            buttons: [
              { id: `${cfg.prefix[0]}stopwatch mulai`, text: '▶️ Mulai Lagi' },
              { id: `${cfg.prefix[0]}stopwatch reset`, text: '🔄 Reset' }
            ]
          }, m.raw);
        }
        if (sub === 'reset') {
          d.stopwatch = { start: null, last: null };
          database.save();
          return m.reply('🔄 Stopwatch direset.');
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '⏱️ STOPWATCH',
          text: d.stopwatch.start ? 'Sedang berjalan... ⏳' : d.stopwatch.last ? `Terakhir: *${d.stopwatch.last} detik*` : 'Siap digunakan!',
          buttons: [
            { id: `${cfg.prefix[0]}stopwatch mulai`, text: '▶️ Mulai' },
            { id: `${cfg.prefix[0]}stopwatch stop`, text: '⏹️ Stop' },
            { id: `${cfg.prefix[0]}stopwatch reset`, text: '🔄 Reset' }
          ]
        }, m.raw);
      }
    },

    gempa: {
      name: 'gempa', hidden: true, desc: '🌋 Info Gempa Terkini — data BMKG langsung!', usage: 'gempa',
      alias: ['gempaterkini', 'infogempa', 'bmkg'],
      async run({ sock, m }) {
        try {
          const r = await fetch('https://data.bmkg.go.id/DataMKG/TEWS/autogempa.json');
          const j = await r.json();
          const g = j.Infogempa && j.Infogempa.gempa;
          if (!g) throw new Error('no data');
          return panel.sendInteractive(sock, m.chat, {
            title: '🌋 GEMPA TERKINI (BMKG)',
            text: `📅 *${g.Tanggal} ${g.Jam}*\n📍 Lokasi: *${g.Wilayah}*\n📏 Magnitudo: *${g.Magnitudo}* | Kedalaman: *${g.Kedalaman}*\n🌊 Potensi: *${g.Potensi}*\n🗺️ Koordinat: *${g.Lintang} ${g.Bujur}*`,
            buttons: [
              { id: `${cfg.prefix[0]}gempa`, text: '🔄 Refresh' },
              { id: `${cfg.prefix[0]}cuaca`, text: '🌤️ Cuaca' }
            ]
          }, m.raw);
        } catch {
          return panel.sendInteractive(sock, m.chat, {
            title: '🌋 INFO GEMPA',
            text: '⚠️ Gagal mengambil data BMKG (butuh koneksi internet).\nCoba lagi nanti ya!',
            buttons: [{ id: `${cfg.prefix[0]}gempa`, text: '🔄 Coba Lagi' }]
          }, m.raw);
        }
      }
    },

    hash: {
      name: 'hash', desc: '#️⃣ Hash Generator — MD5/SHA1/SHA256 dari teks!', usage: 'hash <teks>',
      alias: ['hashcode', 'enkripsiteks'],
      async run({ sock, m, arg }) {
        if (!arg) return m.reply(`Contoh: *${cfg.prefix[0]}hash halo*`);
        const crypto = require('crypto');
        const md5 = crypto.createHash('md5').update(arg).digest('hex');
        const sha1 = crypto.createHash('sha1').update(arg).digest('hex');
        const sha256 = crypto.createHash('sha256').update(arg).digest('hex');
        return panel.sendInteractive(sock, m.chat, {
          title: '#️⃣ HASIL HASH',
          text: `*Teks:* ${arg}\n\n*MD5:*\n\`${md5}\`\n*SHA1:*\n\`${sha1}\`\n*SHA256:*\n\`${sha256}\``,
          buttons: [
            { id: `${cfg.prefix[0]}base64 ${arg}`, text: '🔐 Base64' },
            { id: `${cfg.prefix[0]}morse ${arg}`, text: '📡 Morse' }
          ]
        }, m.raw);
      }
    },

    hitungteks: {
      name: 'hitungteks', desc: '📊 Statistik Teks — hitung kata, huruf, kalimat!', usage: 'hitungteks <teks>',
      alias: ['statistikteks', 'hitungkata', 'wordcount'],
      async run({ sock, m, arg }) {
        if (!arg) return m.reply(`Contoh: *${cfg.prefix[0]}hitungteks Halo dunia yang indah*`);
        const kata = arg.trim().split(/\s+/).filter(Boolean).length;
        const huruf = arg.replace(/\s/g, '').length;
        const kalimat = arg.split(/[.!?]+/).filter(x => x.trim()).length;
        const paragraf = arg.split(/\n\n+/).filter(x => x.trim()).length;
        return panel.sendInteractive(sock, m.chat, {
          title: '📊 STATISTIK TEKS',
          text: `*Teks:* "${arg.slice(0, 50)}${arg.length > 50 ? '...' : ''}"\n\n📝 Kata: *${kata}*\n🔤 Huruf: *${huruf}*\n📄 Kalimat: *${kalimat}*\n📃 Paragraf: *${paragraf}*\n⏱️ Estimasi baca: *${Math.max(1, Math.ceil(kata / 200))} menit*`,
          buttons: [
            { id: `${cfg.prefix[0]}hitungteks ${arg}`, text: '🔄 Hitung Lagi' },
            { id: `${cfg.prefix[0]}fancy bubble ${arg}`, text: '✨ Fancy' }
          ]
        }, m.raw);
      }
    },

    acaklist: {
      name: 'acaklist', desc: '🔀 Acak List — pilih N acak dari daftarmu!', usage: 'acaklist <jumlah> item1 | item2 | item3',
      alias: ['acaklistteks', 'randomlist', 'sortasi'],
      async run({ sock, m, args, arg }) {
        const n = parseInt(args[0], 10);
        const items = arg.replace(/^\d+\s*/, '').split('|').map(x => x.trim()).filter(Boolean);
        if (!Number.isFinite(n) || items.length < 2) return m.reply(`Contoh: *${cfg.prefix[0]}acaklist 2 kopi | teh | susu | jus*`);
        const acak = [...items].sort(() => Math.random() - 0.5).slice(0, Math.min(n, items.length));
        return panel.sendInteractive(sock, m.chat, {
          title: '🔀 HASIL ACAK',
          text: `Daftar: ${items.join(', ')}\n\n🎯 *Terpilih (${acak.length}):*\n${acak.map((x, i) => `${i + 1}. ${x}`).join('\n')}`,
          buttons: [
            { id: `${cfg.prefix[0]}acaklist ${arg}`, text: '🔀 Acak Ulang' },
            { id: `${cfg.prefix[0]}acaklist 1 ${items.join(' | ')}`, text: '🎲 Pilih Satu' }
          ]
        }, m.raw);
      }
    },

    konversiuang: {
      name: 'konversiuang', desc: '💱 Konversi Mata Uang — kurs real-time!', usage: 'konversiuang <jumlah> <dari> ke <ke> | contoh: konversiuang 100 usd ke idr',
      alias: ['matauang', 'kurs', 'currency'],
      async run({ sock, m, args }) {
        const jml = parseFloat(args[0]);
        const dari = (args[1] || '').toUpperCase();
        const ke = (args[3] || '').toUpperCase();
        if (!Number.isFinite(jml) || !dari || !ke) {
          return panel.sendInteractive(sock, m.chat, {
            title: '💱 KONVERSI MATA UANG',
            text: `Contoh: *${cfg.prefix[0]}konversiuang 100 usd ke idr*\nMata uang: USD, EUR, JPY, SGD, MYR, IDR, GBP, AUD, SAR, AED`,
            buttons: [
              { id: `${cfg.prefix[0]}konversiuang 100 usd ke idr`, text: '💵 100 USD → IDR' },
              { id: `${cfg.prefix[0]}konversiuang 1 myr ke idr`, text: '💴 1 MYR → IDR' }
            ]
          }, m.raw);
        }
        try {
          const r = await fetch(`https://open.er-api.com/v6/latest/${dari}`);
          const j = await r.json();
          const rate = j.rates && j.rates[ke];
          if (!rate) throw new Error('no rate');
          const hasil = (jml * rate).toLocaleString('id-ID', { maximumFractionDigits: 2 });
          return panel.sendInteractive(sock, m.chat, {
            title: '💱 HASIL KONVERSI',
            text: `💵 *${jml.toLocaleString('id-ID')} ${dari}* = *${hasil} ${ke}*\n\n📊 Kurs: 1 ${dari} = ${rate.toLocaleString('id-ID')} ${ke}\n🔄 Update: ${j.time_last_update_utc || 'real-time'}`,
            buttons: [
              { id: `${cfg.prefix[0]}konversiuang ${jml} ${ke.toLowerCase()} ke ${dari.toLowerCase()}`, text: '🔄 Balik' },
              { id: `${cfg.prefix[0]}konversiuang 100 usd ke idr`, text: '💵 100 USD→IDR' }
            ]
          }, m.raw);
        } catch {
          return panel.sendInteractive(sock, m.chat, {
            title: '💱 KONVERSI MATA UANG',
            text: '⚠️ Gagal mengambil kurs (butuh koneksi internet). Coba lagi nanti!',
            buttons: [{ id: `${cfg.prefix[0]}konversiuang 100 usd ke idr`, text: '🔄 Coba Lagi' }]
          }, m.raw);
        }
      }
    },

    mood: {
      name: 'mood', desc: '😊 Mood Tracker — catat mood harianmu!', usage: 'mood <senang|sedih|marah|capek|biasa|excited>',
      alias: ['moodhari', 'catatmood', 'emosi'],
      async run({ sock, m, args, db: database }) {
        const MOOD = { senang: '😊', sedih: '😢', marah: '😠', capek: '😫', biasa: '😐', excited: '🤩', semangat: '💪', cemas: '😰' };
        const sub = (args[0] || '').toLowerCase();
        const u = database.user(m.sender);
        u.mood = u.mood || {};
        if (MOOD[sub]) {
          const tgl = new Date().toISOString().slice(0, 10);
          u.mood[tgl] = sub;
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: `😊 MOOD TERCATAT: ${MOOD[sub]} ${sub.toUpperCase()}`,
            text: `Mood hari ini: *${MOOD[sub]} ${sub}*\n\n_Mood bagus = produktif! Cek tips & afirmasi ya_`,
            buttons: [
              { id: `${cfg.prefix[0]}afirmasi`, text: '✨ Afirmasi' },
              { id: `${cfg.prefix[0]}lifehack`, text: '📌 Tips' },
              { id: `${cfg.prefix[0]}mood`, text: '📊 Stat Mood' }
            ]
          }, m.raw);
        }
        const entries = Object.entries(u.mood || {});
        const ringkas = entries.slice(-7).map(([t, m0]) => `${t.slice(5)}: ${MOOD[m0] || m0}`).join('\n') || 'Belum ada catatan mood.';
        return panel.sendInteractive(sock, m.chat, {
          title: '📊 MOOD TRACKER',
          text: `7 catatan terakhir:\n${ringkas}\n\nCatat moodmu hari ini! 👇`,
          buttons: [{
            type: 'select', title: '😊 Pilih Mood',
            rows: Object.entries(MOOD).map(([k, v]) => ({ id: `${cfg.prefix[0]}mood ${k}`, title: `${v} ${k}`, description: `Catat mood: ${k}` }))
          }]
        }, m.raw);
      }
    },

    habit: {
      name: 'habit', desc: '✅ Habit Tracker — checklist kebiasaan harianmu!', usage: 'habit / habit cek <nomor> / habit tambah <kebiasaan>',
      alias: ['habitku', 'kebiasaan', 'checklist'],
      async run({ sock, m, args, arg, db: database }) {
        const u = database.user(m.sender);
        u.habit = u.habit || ['Olahraga 15 menit', 'Minum 8 gelas air', 'Baca 10 menit'];
        const sub = (args[0] || '').toLowerCase();
        const tgl = new Date().toISOString().slice(0, 10);
        u.habitDone = u.habitDone || {};
        if (sub === 'tambah' && args[1]) {
          const baru = args.slice(1).join(' ');
          if (u.habit.length >= 8) return m.reply('Maksimal 8 kebiasaan!');
          u.habit.push(baru);
          database.save();
          return m.reply(`✅ Kebiasaan baru ditambahkan: *${baru}*`);
        }
        if (sub === 'cek' && args[1]) {
          const i = parseInt(args[1], 10) - 1;
          if (i < 0 || i >= u.habit.length) return m.reply('Nomor tidak valid!');
          u.habitDone[tgl] = u.habitDone[tgl] || [];
          if (u.habitDone[tgl].includes(i)) return m.reply('Sudah dicentang hari ini! ✅');
          u.habitDone[tgl].push(i);
          database.save();
          const total = u.habitDone[tgl].length;
          return panel.sendInteractive(sock, m.chat, {
            title: `✅ ${u.habit[i]}`,
            text: `Berhasil dicentang! Hari ini: *${total}/${u.habit.length}* kebiasaan ${total === u.habit.length ? '— SEMPURNA! 🎉' : ''}`,
            buttons: [
              { id: `${cfg.prefix[0]}habit`, text: '📋 Lihat Checklist' },
              { id: `${cfg.prefix[0]}targetku`, text: '🎯 Targetku' }
            ]
          }, m.raw);
        }
        const done = u.habitDone[tgl] || [];
        return panel.sendInteractive(sock, m.chat, {
          title: `✅ HABIT HARI INI (${done.length}/${u.habit.length})`,
          text: u.habit.map((h, i) => `${done.includes(i) ? '✅' : '⬜'} ${i + 1}. ${h}`).join('\n'),
          buttons: [{
            type: 'select', title: '✅ Centang Kebiasaan',
            rows: u.habit.map((h, i) => ({ id: `${cfg.prefix[0]}habit cek ${i + 1}`, title: `${done.includes(i) ? '✅' : '⬜'} ${h}`, description: done.includes(i) ? 'Sudah selesai' : 'Tap untuk centang' }))
          }]
        }, m.raw);
      }
    },

    targetku: {
      name: 'targetku', desc: '🎯 Target Mingguan — atur & pantau targetmu!', usage: 'targetku / targetku tambah <target> / targetku selesai <nomor>',
      alias: ['goalku', 'targetminggu'],
      async run({ sock, m, args, arg, db: database }) {
        const u = database.user(m.sender);
        u.target = u.target || [];
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'tambah' && args[1]) {
          if (u.target.length >= 6) return m.reply('Maksimal 6 target!');
          u.target.push({ teks: args.slice(1).join(' '), done: false });
          database.save();
          return m.reply(`🎯 Target baru: *${u.target[u.target.length - 1].teks}*`);
        }
        if (sub === 'selesai' && args[1]) {
          const i = parseInt(args[1], 10) - 1;
          if (i < 0 || i >= u.target.length) return m.reply('Nomor tidak valid!');
          u.target[i].done = true;
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: '🎉 TARGET TERCAPAI!',
            text: `*${u.target[i].teks}* — selesai! 💪\n\n_Semangat ke target berikutnya!_`,
            buttons: [{ id: `${cfg.prefix[0]}targetku`, text: '🎯 Targetku' }]
          }, m.raw);
        }
        const tampil = u.target.length ? u.target.map((t, i) => `${t.done ? '✅' : '⬜'} ${i + 1}. ${t.teks}`).join('\n') : 'Belum ada target. Tambah yuk!';
        return panel.sendInteractive(sock, m.chat, {
          title: `🎯 TARGETKU (${u.target.filter(x => x.done).length}/${u.target.length} selesai)`,
          text: tampil,
          buttons: [
            { id: `${cfg.prefix[0]}targetku tambah `, text: '➕ Tambah Target' },
            { id: `${cfg.prefix[0]}habit`, text: '✅ Habit Harian' }
          ]
        }, m.raw);
      }
    },

    catatan: {
      name: 'catatan', desc: '📋 Catatan Pribadi — simpan, lihat, hapus catatan!', usage: 'catatan <isi> / catatan list / catatan hapus <no>',
      alias: ['notes', 'notepad', 'memo'],
      async run({ sock, m, args, arg, db }) {
        const panel = require('../lib/panel');
        const u = db.user(m.sender);
        u.catatan = u.catatan || [];
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'list') {
          if (!u.catatan.length) return m.reply('Catatan kosong! Tambah: *catatan beli beras* 📋');
          return panel.sendInteractive(sock, m.chat, {
            title: `📋 CATATANMU (${u.catatan.length})`,
            text: u.catatan.map((c, i) => `${i + 1}. ${c}`).join('\\n'),
            buttons: [
              { id: `${cfg.prefix[0]}catatan hapus 1`, text: '🗑️ Hapus #1' },
              { id: `${cfg.prefix[0]}remind`, text: '⏰ Buat Pengingat' }
            ]
          }, m.raw);
        }
        if (sub === 'hapus') {
          const i = parseInt(args[1], 10) - 1;
          if (i < 0 || i >= u.catatan.length) return m.reply('Nomor tidak valid! Lihat: *catatan list*');
          const [hapus] = u.catatan.splice(i, 1);
          db.save();
          return m.reply(`🗑️ Catatan dihapus: "${hapus}"`);
        }
        if (!arg) return m.reply(`Tulis catatan!
Contoh: *${cfg.prefix[0]}catatan beli beras besok*
• *catatan list* — lihat semua
• *catatan hapus <no>* — hapus`);
        if (u.catatan.length >= 20) return m.reply('Catatan penuh (maks 20)! Hapus dulu: *catatan hapus <no>*');
        u.catatan.push(arg);
        db.save();
        return m.reply(`📋 *CATATAN DISIMPAN!* (#${u.catatan.length})
"${arg}"

Lihat semua: *${cfg.prefix[0]}catatan list*`);
      }
    },

    konversi: {
      name: 'konversi', desc: '📐 Konversi Satuan — panjang, berat, suhu, data!', usage: 'konversi <angka> <satuan> ke <satuan>',
      alias: ['convert', 'satuan', 'konverter'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const SUHU = { c: ['c', 'celcius'], f: ['f', 'fahrenheit'], k: ['k', 'kelvin'] };
        const PANJANG = { km: 1000, m: 1, cm: 0.01, mm: 0.001, mil: 1609.34, ft: 0.3048, in: 0.0254 };
        const BERAT = { kg: 1000, g: 0.001, mg: 0.000001, lb: 453.592, ons: 28.3495 };
        const DATA = { tb: 1e12, gb: 1e9, mb: 1e6, kb: 1e3, byte: 1 };
        const angka = parseFloat(args[0]);
        const dari = (args[1] || '').toLowerCase();
        const ke = (args[3] || '').toLowerCase();
        if (!Number.isFinite(angka) || !dari || !ke) {
          return panel.sendInteractive(sock, m.chat, {
            title: '📐 KONVERSI SATUAN',
            text: `Contoh: *${cfg.prefix[0]}konversi 10 km ke mil*
*${cfg.prefix[0]}konversi 30 c ke f*
*${cfg.prefix[0]}konversi 1 kg ke lb*
*${cfg.prefix[0]}konversi 1 gb ke mb*

Satuan: km/m/cm/mm/mil/ft/in • kg/g/mg/lb/ons • c/f/k • tb/gb/mb/kb`,
            buttons: [
              { id: `${cfg.prefix[0]}konversi 100 km ke mil`, text: '🚗 100 km → mil' },
              { id: `${cfg.prefix[0]}konversi 37 c ke f`, text: '🌡️ 37°C → °F' },
              { id: `${cfg.prefix[0]}kalkulator`, text: '🧮 Kalkulator' }
            ]
          }, m.raw);
        }
        let hasil;
        if (SUHU[dari] && SUHU[ke]) {
          const c = dari === 'c' ? angka : dari === 'f' ? (angka - 32) * 5 / 9 : angka - 273.15;
          hasil = ke === 'c' ? c : ke === 'f' ? c * 9 / 5 + 32 : c + 273.15;
        } else {
          const TABEL = [PANJANG, BERAT, DATA].find(t => t[dari] && t[ke]);
          if (!TABEL) return m.reply('Satuan tidak dikenal atau tidak sejenis! Lihat: *konversi*');
          hasil = angka * TABEL[dari] / TABEL[ke];
        }
        return m.reply(`📐 *KONVERSI*

${angka} ${dari} = *${hasil % 1 === 0 ? hasil : hasil.toFixed(4).replace(/0+$/, '')} ${ke}*

Tepat dan cepat! ✨`);
      }
    },

    kalkulator: {
      name: 'kalkulator', desc: 'Hitung ekspresi matematika', usage: 'kalkulator 2+2*3',
      alias: ['calc', 'hitung'],
      async run({ m, arg }) {
        if (!arg) return m.reply(`Contoh: *${cfg.prefix[0]}kalkulator (5+3)*2*`);
        try {
          if (!/^[\d\s+\-*/().%^]+$/.test(arg)) throw new Error('Ekspresi tidak valid');
          const result = Function(`"use strict"; return (${arg.replace(/\^/g, '**')})`)();
          await m.reply(`🧮 *${arg}* = *${result}*`);
        } catch (e) {
          await m.reply('Ekspresi tidak valid! 😵');
        }
      }
    },

    quran: {
      name: 'quran', desc: 'Ayat Al-Quran random / cari surah', usage: 'quran [nomor_surah]',
      alias: ['alquran'],
      async run({ m, args }) {
        try {
          const surah = args[0] ? parseInt(args[0], 10) : Math.floor(Math.random() * 114) + 1;
          const r = await tools.fetchJSON(`https://api.alquran.cloud/v1/surah/${surah}/en.asad`);
          const R = (r && (r.json || r));   // fetchJSON mengembalikan {ok,status,json,text}
          const d = r.json?.data;
          if (!d) throw new Error('not found');
          const ayah = d.ayahs[Math.floor(Math.random() * d.ayahs.length)];
          await m.reply(`🕌 *QS. ${d.englishName} (${d.name})*\nAyat ${ayah.numberInSurah}\n\n${ayah.text}\n\n_${ayah.translation || ayah.englishTranslation || ''}_`);
        } catch (e) {
          await m.reply('Gagal mengambil ayat 😵 coba lagi.');
        }
      }
    },

    ssweb: {
      name: 'ssweb', desc: 'Screenshot website (teks info)', usage: 'ssweb <url>',
      async run({ sock, m, arg }) {
        const url = arg.match(/https?:\/\/[^\s]+/)?.[0];
        if (!url) return m.reply(`Contoh: *${cfg.prefix[0]}ssweb https://google.com*`);
        await m.react('📸');
        try {
          await sock.sendMessage(m.chat, {
            image: { url: `https://image.thum.io/get/width/1280/crop/800/${url}` },
            caption: `📸 *SCREENSHOT WEB*\n🌐 ${url}`
          }, { quoted: m.raw });
        } catch (e) {
          await m.reply('Screenshot gagal 😵');
        }
      }
    }
  }
};
