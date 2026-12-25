'use strict';
/* ================= KUSTOMISASI BOT & GRUP (ref: zxcoderid) =================
 * Kategori OWNER: setmenu, setheader, setfooter, setsticker, setlink
 * Kategori GRUP : setwelcome, autorespon, cmdmanager, statgrup
 */
const cfg = require('../config');
const st = require('../lib/pengaturan');
const db = require('../lib/database');
const { isOwner, runtime } = require('../lib/utils');

const P = () => cfg.prefix[0];

module.exports = {
  category: 'owner',
  commands: {
    /* ---------- GANTI TAMPILAN MENU (setmenu) ---------- */
    setmenu: {
      name: 'setmenu', desc: 'Ganti tampilan menu: zireku / bot / kartu / teks', usage: 'setmenu zireku|bot|kartu|teks',
      alias: ['gantimenu', 'menustyle'],
      owner: true,
      async run({ sock, m, args }) {
        if (!(isOwner(m.sender, cfg) || m.isOwner)) return m.reply('Khusus owner');
        const style = (args[0] || '').toLowerCase();
        const s = db.settings();
        s.menuStyle = s.menuStyle || 'zireku';
        const daftar = {
          zireku: 'ZIREKU — kartu chat WA + banner anime + kotak ╭─〔 〕 + poll kategori (DEFAULT)',
          bot: 'GAYA 4 BOT — kartu statistik + teks bernomor + tombol',
          kartu: 'KARTU GAMBAR (profil bot + daftar kategori) + poll',
          live: 'LIVE VIDEO (banner bergerak + teks)',
          teks: 'TEKS SAJA (ringan, hemat kuota)'
        };
        if (!style || !daftar[style]) {
          return m.reply(`Tampilan menu sekarang: *${String(s.menuStyle).toUpperCase()}*\n_${daftar[s.menuStyle] || ''}_\n\nGanti:\n${P()}setmenu zireku\n${P()}setmenu bot\n${P()}setmenu kartu\n${P()}setmenu live\n${P()}setmenu teks`);
        }
        s.menuStyle = style;
        db.save();
        return m.reply(`Tampilan menu diubah ke *${style.toUpperCase()}*\n_${daftar[style]}_`);
      }
    },

    /* ---------- BANNER KARAKTER ANIME UNTUK GAMBAR MENU ---------- */
    banner: {
      name: 'banner', desc: '🖼️ Pilih karakter anime untuk banner gambar menu (owner)', usage: 'banner | banner <nomor> | banner trio <a> <b> <c> | banner harian',
      alias: ['setbanner', 'bannermenu', 'banneranime'],
      owner: true,
      async run({ sock, m, args }) {
        if (!(isOwner(m.sender, cfg) || m.isOwner)) return m.reply('Khusus owner');
        const mz = require('../lib/menu-zireku');
        const path = require('node:path');
        const karakter = mz.daftarKarakterAnime();
        const s = db.settings();
        const mode = String(args[0] || '').toLowerCase();
        const daftar = karakter.map((k, i) => {
          const pakai = (Array.isArray(s.menuBanner) && s.menuBanner.includes(k.file)) || s.menuBanner === k.file;
          return `${i + 1}. ${k.judul} — ${path.basename(k.file)}${pakai ? ' ✅' : ''}`;
        }).join('\n');

        if (mode === 'harian' || mode === 'reset' || mode === 'auto') {
          s.menuBanner = null; db.save();
          const hariIni = mz.karakterHarian().map(k => k.judul).join(' · ');
          return m.reply(`🖼️ Banner kembali ke mode *HARIAN*\nHari ini: *${hariIni}*\n_Ganti otomatis tiap hari, jadi tidak itu-itu saja._`);
        }
        if (mode === 'trio') {
          const pilih = args.slice(1).map(x => parseInt(x, 10)).filter(n => Number.isFinite(n));
          if (pilih.length !== 3 || pilih.some(n => !karakter[n - 1])) {
            return m.reply(`🖼️ Pakai: *${P()}banner trio 1 4 7* (3 nomor, lihat daftar: *${P()}banner*)`);
          }
          s.menuBanner = pilih.map(n => karakter[n - 1].file);
          db.save();
          return m.reply(`🖼️ Banner 3 panel dipasang:\n${pilih.map(n => '• ' + karakter[n - 1].judul).join('\n')}\n\nCek: *${P()}menu*`);
        }
        const pilihSatu = parseInt(mode, 10);
        if (Number.isFinite(pilihSatu)) {
          if (!karakter[pilihSatu - 1]) return m.reply(`Nomor ${pilihSatu} tidak ada. Daftar: *${P()}banner*`);
          s.menuBanner = karakter[pilihSatu - 1].file;
          db.save();
          return m.reply(`🖼️ Banner menu diganti ke *${karakter[pilihSatu - 1].judul}*\nCek: *${P()}menu*`);
        }
        const sekarang = Array.isArray(s.menuBanner)
          ? s.menuBanner.map(f => path.basename(f, '.jpg')).join(' + ')
          : s.menuBanner ? path.basename(s.menuBanner) : `harian (${mz.karakterHarian().map(k => k.judul).join(' · ')})`;
        return m.reply(`🖼️ *BANNER KARAKTER ANIME*\n────────────────────\n${daftar}\n\n` +
          `Sekarang: *${sekarang}*\n` +
          `• Satu karakter: *${P()}banner 3*\n` +
          `• Tiga panel: *${P()}banner trio 1 5 9*\n` +
          `• Balik ke harian: *${P()}banner harian*\n\n` +
          `_Gambar diambil dari folder assets/anime-src — karakter anime asli, bukan gambar AI._`);
      }
    },

    /* ---------- HEADER & FOOTER PESAN ---------- */
    setheader: {
      name: 'setheader', desc: 'Atur header di setiap pesan (kosongkan = hapus)', usage: 'setheader <teks> | setheader off',
      alias: ['headerpesan'],
      owner: true,
      async run({ sock, m, arg }) {
        if (!(isOwner(m.sender, cfg) || m.isOwner)) return m.reply('Khusus owner');
        if (!arg) return m.reply(`Header sekarang: _${st.getHeader() || '(kosong)'}_\n\n${P()}setheader <teks>\n${P()}setheader off`);
        if (arg.toLowerCase() === 'off') { st.setHeader(''); return m.reply('Header dihapus'); }
        const h = st.setHeader(arg);
        return m.reply(`Header diset:\n${h}`);
      }
    },

    setfooter: {
      name: 'setfooter', desc: 'Atur footer di setiap pesan (kosongkan = hapus)', usage: 'setfooter <teks> | setfooter off',
      alias: ['footerpesan'],
      owner: true,
      async run({ sock, m, arg }) {
        if (!(isOwner(m.sender, cfg) || m.isOwner)) return m.reply('Khusus owner');
        if (!arg) return m.reply(`Footer sekarang: _${st.getFooter() || '(kosong)'}_\n\n${P()}setfooter <teks>\n${P()}setfooter off`);
        if (arg.toLowerCase() === 'off') { st.setFooter(''); return m.reply('Footer dihapus'); }
        const f = st.setFooter(arg);
        return m.reply(`Footer diset:\n${f}`);
      }
    },

    /* ---------- NAMA STICKER PACK & AUTHOR ---------- */
    setsticker: {
      name: 'setsticker', desc: 'Atur nama pack & author stiker', usage: 'setsticker pack <nama> | setsticker author <nama> | setsticker status',
      alias: ['setstiker', 'stikermeta', 'setpack'],
      owner: true,
      async run({ sock, m, args, arg }) {
        if (!(isOwner(m.sender, cfg) || m.isOwner)) return m.reply('Khusus owner');
        const sub = (args[0] || '').toLowerCase();
        const meta = st.getStickerMeta();
        if (sub === 'pack') {
          const v = arg.replace(/^pack\s*/i, '').trim();
          st.setStickerMeta(v, undefined);
          return m.reply(`Nama pack stiker: *${v}*`);
        }
        if (sub === 'author') {
          const v = arg.replace(/^author\s*/i, '').trim();
          st.setStickerMeta(undefined, v);
          return m.reply(`Author stiker: *${v}*`);
        }
        if (sub === 'reset') { st.setStickerMeta('', ''); return m.reply('Nama pack & author direset ke default'); }
        return m.reply(`Nama pack: *${meta.pack || '(default: ' + cfg.botName + ')'}*\nAuthor: *${meta.author || '(default: ' + cfg.ownerName + ')'}*\n\n${P()}setsticker pack <nama>\n${P()}setsticker author <nama>\n${P()}setsticker reset`);
      }
    },

    /* ---------- LINK GRUP / SALURAN / WEBSITE ---------- */
    setlink: {
      name: 'setlink', desc: 'Atur link grup, saluran, atau website bot', usage: 'setlink grup|saluran|website <url>',
      alias: ['setgrouplink', 'setchannel', 'setsaluran'],
      owner: true,
      async run({ sock, m, args }) {
        if (!(isOwner(m.sender, cfg) || m.isOwner)) return m.reply('Khusus owner');
        const jenis = (args[0] || '').toLowerCase();
        const url = args[1] || '';
        const links = st.getLinks();
        if (!jenis) {
          return m.reply(`╭━〔 LINK BOT 〕━⊷\n┃ 📢 Saluran : ${links.saluran || '-'}\n┃ 👥 Grup    : ${links.grup || '-'}\n┃ 🌐 Website : ${links.website || '-'}\n┗━━━━━━━━━━━⊷\n\nAtur:\n${P()}setlink saluran <url>\n${P()}setlink grup <url>\n${P()}setlink website <url>`);
        }
        const hasil = st.setLink(jenis, url);
        if (!hasil.ok) return m.reply(hasil.pesan);
        return m.reply(`Link *${jenis}* disimpan:\n${hasil.links[jenis]}`);
      }
    },

    /* ---------- TEMPLATE WELCOME / GOODBYE ---------- */
    setwelcome: {
      name: 'setwelcome', desc: 'Atur template pesan sambutan (4 desain + kustom)', usage: 'setwelcome 1-4 | setwelcome kustom <teks> | setwelcome status',
      alias: ['templatewelcome', 'setpantunwelcome'],
      async run({ sock, m, args, arg, isAdmin }) {
        if (!isAdmin && !(isOwner(m.sender, cfg) || m.isOwner)) return m.reply('Khusus admin grup / owner');
        const sub = (args[0] || '').toLowerCase();
        const tpl = {
          1: '🌸 Selamat datang {nama} di {grup}!\nSemoga betah ya~',
          2: '👋 Hai {nama}! Kamu member ke-{jumlah} di {grup}.\nJangan lupa baca peraturan!',
          3: '✨ {nama} baru saja bergabung ke {grup}.\nSapa dia dulu biar akrab!',
          4: '🎉 Welcome {nama}! Bot {bot} siap bantu kamu di {grup}.'
        };
        const skrg = st.getTemplateWelcome('welcome');
        if (sub === 'kustom') {
          const v = arg.replace(/^kustom\s*/i, '').trim();
          if (!v) return m.reply(`Contoh:\n${P()}setwelcome kustom Selamat datang {nama} di {grup}!`);
          st.setTemplateWelcome('welcome', v);
          return m.reply(`Template welcome disimpan:\n_${v}_`);
        }
        if (['1', '2', '3', '4'].includes(sub)) {
          st.setTemplateWelcome('welcome', tpl[sub]);
          return m.reply(`Template ${sub} dipilih:\n_${tpl[sub]}_`);
        }
        if (sub === 'off') { st.setTemplateWelcome('welcome', ''); return m.reply('Template welcome dihapus (pakai default)'); }
        const contoh = st.isiTemplate(skrg || tpl['1'], { nama: 'Budi', grup: 'Grup Keren', jumlah: '42', bot: cfg.botName, owner: cfg.ownerName });
        return m.reply(`╭━〔 TEMPLATE WELCOME 〕━⊷\n` +
          `1. ${tpl['1'].split('\n')[0]}\n2. ${tpl['2'].split('\n')[0]}\n3. ${tpl['3'].split('\n')[0]}\n4. ${tpl['4'].split('\n')[0]}\n` +
          `┗━━━━━━━━━━━━⊷\n\nAktif sekarang: _${(skrg || '(default)').slice(0, 60)}_\n\nPratinjau:\n${contoh}\n\n` +
          `${P()}setwelcome 1-4 · ${P()}setwelcome kustom <teks>`);
      }
    },

    /* ---------- AUTO-RESPON KATA KUNCI ---------- */
    autorespon: {
      name: 'autorespon', desc: 'Balasan otomatis berdasarkan kata kunci (+ gambar)', usage: 'autorespon tambah <kata> <balasan> | hapus <kata> | list',
      alias: ['autokata', 'keyword', 'kataotomatis'],
      async run({ sock, m, args, arg, isAdmin }) {
        if (!isAdmin && !(isOwner(m.sender, cfg) || m.isOwner)) return m.reply('Khusus admin grup / owner');
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'tambah' || sub === 'add') {
          const sisa = arg.replace(/^(tambah|add)\s*/i, '').trim();
          const [kata, ...lain] = sisa.split(/\s+/);
          let balasan = lain.join(' ');
          let media = '';
          const mUrl = balasan.match(/(https?:\/\/\S+\.(?:jpg|jpeg|png|webp|gif))/i);
          if (mUrl) { media = mUrl[1]; balasan = balasan.replace(mUrl[1], '').trim(); }
          if (!kata) return m.reply(`Contoh:\n${P()}autorespon tambah harga Daftar harga ada di pinned`);
          const r = st.tambahKata(kata, balasan, media);
          if (!r.ok) return m.reply(r.pesan);
          return m.reply(`Auto-respon *${kata}* disimpan${media ? '\n(sertai gambar)' : ''}`);
        }
        if (sub === 'hapus' || sub === 'del') {
          const kata = (args[1] || '').toLowerCase();
          if (!kata) return m.reply(`Contoh: ${P()}autorespon hapus harga`);
          return m.reply(st.hapusKata(kata) ? `Auto-respon *${kata}* dihapus` : `Kata *${kata}* tidak ada`);
        }
        const list = st.daftarKata();
        const keys = Object.keys(list);
        if (!keys.length) return m.reply(`Belum ada auto-respon.\n\nTambah:\n${P()}autorespon tambah <kata> <balasan>\nBisa juga dengan gambar: <balasan> https://link/gambar.jpg`);
        return m.reply(`╭━〔 AUTO-RESPON (${keys.length}) 〕━⊷\n` +
          keys.slice(0, 25).map((k, i) => `${i + 1}. *${k}* → ${(list[k].balasan || '(gambar saja)').slice(0, 40)}${list[k].media ? ' 🖼️' : ''}`).join('\n') +
          `\n┗━━━━━━━━━━━━⊷\n\n${P()}autorespon tambah <kata> <balasan>\n${P()}autorespon hapus <kata>`);
      }
    },

    /* ---------- COMMAND MANAGER (aktif/nonaktif) ---------- */
    cmdmanager: {
      name: 'cmdmanager', desc: 'Matikan/nyalakan perintah tertentu (Command Manager)', usage: 'cmdmanager off <cmd> | on <cmd> | list',
      alias: ['cmdlimit', 'kelolacmd', 'matikancmd'],
      owner: true,
      async run(x) {
        let { sock, m, args } = x; const registry = x.registry || (() => { try { return require('./index'); } catch (_) { return null; } })();
        if (!registry) { try { registry = require('./index'); } catch (_) {} }
        if (!(isOwner(m.sender, cfg) || m.isOwner)) return m.reply('Khusus owner');
        const sub = (args[0] || '').toLowerCase();
        const nama = (args[1] || '').toLowerCase();
        if (sub === 'off' || sub === 'on') {
          if (!nama) return m.reply(`Contoh: ${P()}cmdmanager off viral`);
          const cmd = registry && registry.get ? registry.get(nama) : null;
          if (!cmd) return m.reply(`Perintah *${nama}* tidak ditemukan`);
          const jadi = st.setCommandAktif(nama, sub === 'on');
          return m.reply(`Perintah *${nama}* sekarang *${jadi ? 'AKTIF' : 'NONAKTIF'}*`);
        }
        const off = Object.keys(st.commandNonaktif());
        return m.reply(`╭━〔 COMMAND MANAGER 〕━⊷\n` +
          `Total perintah: ${registry ? registry.size : '-'}\n` +
          `Nonaktif: ${off.length}\n${off.length ? off.slice(0, 20).map(x => '• ' + x).join('\n') : '_(semua aktif)_'}\n` +
          `┗━━━━━━━━━━━━⊷\n\n${P()}cmdmanager off <cmd>\n${P()}cmdmanager on <cmd>`);
      }
    },

    /* ---------- ANTI-KUDETA (owner: lindungi admin grup) ---------- */
    antikudeta: {
      name: 'antikudeta', desc: 'Lindungi admin dari diturunkan tanpa izin owner', usage: 'antikudeta on/off', group: true,
      alias: ['antikudetaadmin', 'kudeta'],
      async run({ m, args, isAdmin }) {
        if (!isAdmin && !(isOwner(m.sender, cfg) || m.isOwner)) return m.reply('Khusus admin grup / owner');
        const g = db.group(m.chat);
        const on = /on/i.test(args[0] || '');
        g.antikudeta = on;
        db.save();
        return m.reply(`👑 Anti-kudeta ${on ? 'AKTIF — admin tidak bisa diturunkan tanpa owner' : 'NONAKTIF'}`);
      }
    },

    /* ---------- ANTI-TOXIC ---------- */
    antitoxic: {
      name: 'antitoxic', desc: 'Hapus otomatis pesan kasar/toxik', usage: 'antitoxic on/off', group: true,
      alias: ['antikasar', 'antitoksik'],
      async run({ m, args, isAdmin }) {
        if (!isAdmin && !(isOwner(m.sender, cfg) || m.isOwner)) return m.reply('Khusus admin grup / owner');
        const g = db.group(m.chat);
        const on = /on/i.test(args[0] || '');
        g.antitoxic = on;
        db.save();
        return m.reply(`🚫 Anti-toxic ${on ? 'diaktifkan — pesan kasar akan dihapus' : 'dinonaktifkan'}`);
      }
    },

    /* ---------- ANTI-VIRUS (file mencurigakan) ---------- */
    antivirus: {
      name: 'antivirus', desc: 'Hapus file/dokumen berbahaya otomatis', usage: 'antivirus on/off', group: true,
      alias: ['antifile', 'antifirus'],
      async run({ m, args, isAdmin }) {
        if (!isAdmin && !(isOwner(m.sender, cfg) || m.isOwner)) return m.reply('Khusus admin grup / owner');
        const g = db.group(m.chat);
        const on = /on/i.test(args[0] || '');
        g.antivirus = on;
        db.save();
        return m.reply(`🛡️ Anti-virus ${on ? 'diaktifkan — file .apk/.exe/.scr akan dihapus' : 'dinonaktifkan'}`);
      }
    },

    /* ---------- PESAN KELUAR (left/goodbye) ---------- */
    left: {
      name: 'left', desc: 'ON/OFF pesan perpisahan saat member keluar', usage: 'left on/off', group: true,
      alias: ['goodbye', 'selamatjalan'],
      async run({ m, args, isAdmin }) {
        if (!isAdmin && !(isOwner(m.sender, cfg) || m.isOwner)) return m.reply('Khusus admin grup / owner');
        const g = db.group(m.chat);
        const on = /on/i.test(args[0] || '');
        g.left = on;
        db.save();
        return m.reply(`👋 Pesan perpisahan ${on ? 'diaktifkan' : 'dimatikan'}`);
      }
    },

    /* ---------- PROMOSI / BROADCAST PROMO (owner) ---------- */
    promosi: {
      name: 'promosi', desc: 'Kirim promo bot ke chat ini (paket sewa & fitur)', usage: 'promosi',
      alias: ['promo', 'iklanbot'],
      owner: true,
      async run({ sock, m }) {
        if (!(isOwner(m.sender, cfg) || m.isOwner)) return m.reply('Khusus owner');
        const links = st.getLinks();
        const teks = `🔥 *${cfg.botName.toUpperCase()} — PROMO* 🔥\n\n` +
          `Bot WhatsApp serba bisa, aktif 24 jam!\n\n` +
          `╭━〔 ✨ FITUR 〕━⊷\n` +
          `┃ 🤖 AI cerdas + voice chat\n` +
          `┃ 🎮 350+ game (papan & arcade)\n` +
          `┃ 🎨 Stiker lab 17 fitur\n` +
          `┃ ⬇️ Downloader TikTok/IG/YT/Spotify\n` +
          `┃ 🛡️ Keamanan grup lengkap\n` +
          `┗━━━━━━━━━━━⊷\n\n` +
          `╭━〔 💎 SEWA 〕━⊷\n` +
          `┃ 7 hari Rp 5.000\n┃ 30 hari Rp 15.000\n┃ 365 hari Rp 100.000\n` +
          `┗━━━━━━━━━━━⊷\n\n` +
          `📱 Order: wa.me/${cfg.ownerNumber}\n` +
          (links.saluran ? `📢 Saluran: ${links.saluran}\n` : '') +
          `_${cfg.botName} • ${cfg.edition}_`;
        try {
          await sock.sendMessage(m.chat, {
            image: require('fs').readFileSync(require('path').join(cfg.paths.banners, 'info.jpg')),
            caption: teks
          }, { quoted: m.raw });
        } catch (_) { await m.reply(teks); }
      }
    },

    /* ---------- KUOTA AI PER GRUP ---------- */
    kuotai: {
      name: 'kuotai', desc: 'Cek & atur plafon kuota AI harian per grup', usage: 'kuotai | kuotai <jumlah>',
      alias: ['limitai', 'aiquta'],
      owner: true,
      async run({ m, args }) {
        if (!(isOwner(m.sender, cfg) || m.isOwner)) return m.reply('Khusus owner');
        const s = db.settings();
        s.aiKuota = s.aiKuota || {};
        const jumlah = parseInt(args[0], 10);
        if (jumlah > 0) {
          s.aiKuota[m.chat] = jumlah;
          db.save();
          return m.reply(`Kuota AI harian grup ini diset: *${jumlah} pesan*`);
        }
        const batas = s.aiKuota[m.chat] || 500;
        const pakai = (s.aiPakai || {})[m.chat] || 0;
        return m.reply(`🤖 *KUOTA AI GRUP*\n\nPlafon : ${batas} pesan/hari\nTerpakai: ${pakai}\nSisa   : ${Math.max(0, batas - pakai)}\n\nUbah: *${cfg.prefix[0]}kuotai <jumlah>*`);
      }
    },

    /* ---------- STATISTIK GRUP & JAM RAMAI ---------- */
    statgrup: {
      name: 'statgrup', desc: 'Statistik aktivitas grup & jam paling ramai', usage: 'statgrup',
      alias: ['statsgrup', 'statistikgrup'],
      async run({ sock, m }) {
        const a = st.statGrup(m.chat);
        const jamArr = Object.entries(a.jam || {}).sort((x, y) => y[1] - x[1]).slice(0, 5);
        const member = Object.entries(a.member || {}).sort((x, y) => y[1] - x[1]).slice(0, 5);
        const ramai = jamArr.length ? `${jamArr[0][0]}:00 (${jamArr[0][1]} pesan)` : '-';
        return m.reply(`╭━〔 STATISTIK GRUP 〕━⊷\n` +
          `📊 Total pesan : ${a.pesan || 0}\n` +
          `⚡ Perintah     : ${a.perintah || 0}\n` +
          `🕐 Jam terakhir : ${a.terakhir ? new Date(a.terakhir).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) : '-'}\n` +
          `🔥 Jam teramai  : ${ramai}\n` +
          `┗━━━━━━━━━━━━⊷\n\n` +
          `👑 *TOP MEMBER:*\n${member.length ? member.map(([id, n], i) => `${i + 1}. +${String(id).split('@')[0]} — ${n} pesan`).join('\n') : '_belum ada data_'}\n\n` +
          `⏱️ Bot aktif: ${runtime(process.uptime())}`);
      }
    }
  }
};
