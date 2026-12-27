'use strict';
/**
 * MAKER SUITE ala Zireku (isi, bukan cuma desain).
 * Semua kartu dirender engine zireku-canvas (MIT) via lib/ios-mockup:
 *   IQC/IQS = screenshot chat/status iOS, FakeGC/FakeCH = layar info iOS,
 *   IQontact = Info Kontak, Testi/QRIS/StokAkun/ClubQuote/SetupGaming = poster.
 * Pemilihan memakai TOMBOL nativeFlow (single_select) — BUKAN poll.
 */
const cfg = require('../config');
const ios = require('../lib/ios-mockup');
const panel = require('../lib/panel');

const P = cfg.prefix[0];
const jamSekarang = () => {
  try {
    return new Date().toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hour12: false }).replace(':', '.');
  } catch (_) {
    const d = new Date();
    return String(d.getHours()).padStart(2, '0') + '.' + String(d.getMinutes()).padStart(2, '0');
  }
};
/* nomor WA & @sosmed untuk slot kontak di template (QRIS, StokAkun, Testi, dst) */
const nomorWA = () => {
  const n = String(cfg.ownerNumber || '').replace(/\D/g, '');
  if (n.length < 10) return '';
  return n.startsWith('62') ? `+62 ${n.slice(2, 5)}-${n.slice(5, 9)}-${n.slice(9)}` : '+' + n;
};
const sosmedBot = () => cfg.sosmed || process.env.SOSMED || ('@' + String(cfg.botName || 'eyanvers').toLowerCase());

const DAFTAR = [
  { id: 'iqc', ket: 'chat iOS palsu', label: '💬 IQC — Chat Quote iOS' },
  { id: 'iqs', ket: 'status quote', label: '📸 IQS — Quote Status' },
  { id: 'fakegc', ket: 'chat grup', label: '👥 FakeGC — Chat Grup' },
  { id: 'testi', ket: 'bukti pembeli', label: '✅ Testi — Testimoni' },
  { id: 'qris', ket: 'QRIS bayar', label: '💳 QRIS — QR Pembayaran' },
  { id: 'stokakun', ket: 'katalog stok', label: '📦 StokAkun — Katalog' },
  { id: 'clubquote', ket: 'kutipan 4:5', label: '🏆 ClubQuote — Kutipan' },
  { id: 'setupgaming', ket: 'spek setup', label: '🖥️ SetupGaming — Spek' },
  { id: 'kontak', ket: 'profil kontak', label: '📇 Kontak — Profil iOS' },
  { id: 'menuios', ket: 'menu bergaya iOS', label: '🌐 MenuIOS — Menu Profil' },
  { id: 'bantuan', ket: 'panduan', label: '❓ Bantuan — Cara pakai' }
];

/** kirim gambar + caption */
async function kirim(sock, m, buf, caption) {
  try {
    await sock.sendMessage(m.chat, { image: buf, caption }, { quoted: m.raw });
    return true;
  } catch (e) {
    console.warn('[MAKER] kirim image gagal:', e.message.slice(0, 60));
    return false;
  }
}

/** ambil teks dari argumen atau kutipan */
function ambilTeks(m, args) {
  const dariArg = (args || []).join(' ').trim();
  if (dariArg) return dariArg;
  const q = m.quoted;
  if (q) {
    const t = q.text || q.content?.text || q.content?.caption || '';
    if (t) return String(t).trim();
  }
  return '';
}

module.exports = {
  category: 'tools',
  commands: {
    maker: {
      name: 'maker',
      desc: 'Maker suite: IQC, IQS, FakeGC, Testi, QRIS, StokAkun, ClubQuote, SetupGaming',
      usage: `${P}maker`,
      alias: ['buat'],   // 'zireku' DIHAPUS: nama bot lain tak boleh bisa dipanggil user
      async run({ sock, m, args }) {
        // langsung ke sub-maker kalau ada argumen
        const sub = (args[0] || '').toLowerCase();
        if (sub && (this._sub || {})[sub]) {
          return this._sub[sub].call(this, { sock, m, args: args.slice(1) });
        }
        await m.react('🎨');
        await m.reply(
          `🎨 *MAKER SUITE* — ${DAFTAR.length} alat gambar siap pakai\n\n` +
          `Semua dibuat langsung di WhatsApp, tanpa web.\n` +
          `Pilih alatnya lewat tombol daftar di bawah 👇\n\n` +
          `_atau ketik_ \`${P}iqc\` \`${P}iqs\` \`${P}fakegc\` \`${P}testi\` \`${P}qris\` \`${P}stokakun\` \`${P}clubquote\` \`${P}setupgaming\` \`${P}kontak\` \`${P}menuios\``
        );
        await panel.kirimTombolAsli(sock, m.chat, {
          text: `🎨 *MAKER SUITE* — pilih alatnya 👇`,
          footer: `${cfg.botName} BOT • tanpa poll`,
          buttons: [{
            type: 'select',
            title: '🎨 Pilih Maker',
            rows: DAFTAR.slice(0, 10).map(d => ({
              id: `${P}${d.id}`,
              title: String(d.ket).slice(0, 24),
              description: `Contoh: ${P}${d.id}`.slice(0, 72)
            }))
          }]
        }, m.raw);
      },
      _sub: {
        bantuan: async ({ sock, m }) => {
          await m.reply(
            `❓ *CARA PAKAI MAKER SUITE*\n\n` +
            `💬 *${P}iqc* <teks> — chat iOS palsu (reply/ketik teks)\n` +
            `📸 *${P}iqs* <teks> — quote status 9:16\n` +
            `👥 *${P}fakegc* <teks> — chat grup (pisahkan dengan |)\n` +
            `✅ *${P}testi* <teks> — testimoni pembeli\n` +
            `💳 *${P}qris* <nominal> — QR pembayaran (opsional: nama merchant)\n` +
            `📦 *${P}stokakun* — katalog stok (format: Nama, Harga, Stok per baris)\n` +
            `🏆 *${P}clubquote* <teks> — kutipan 4:5\n` +
            `🖥️ *${P}setupgaming* — spek setup (format: Label: Nilai per baris)\n` +
            `📇 *${P}kontak* <nomor> — profil kontak iOS\n` +
            `🌐 *${P}menuios* — menu bot bergaya profil iOS\n\n` +
            `_Semua bisa juga lewat tombol poll 📊 di pesan ${P}maker._`
          );
        }
      }
    },

    /* -------- IQC: chat quote iOS -------- */
    iqc: {
      name: 'iqc', desc: 'Quote bergaya chat WhatsApp iOS', usage: `${P}iqc <teks>`,
      async run({ sock, m, args }) {
        const teks = ambilTeks(m, args) || 'Halo, ini contoh quote bergaya chat iPhone.';
        await m.react('💬');
        const buf = await ios.iqc({ teks, jam: jamSekarang() });
        await kirim(sock, m, buf, `💬 *IQC* — quote ala chat iOS\n_oleh ${m.pushName || 'Anon'}_`);
      }
    },

    /* -------- IQS: status quote -------- */
    iqs: {
      name: 'iqs', desc: 'Quote bergaya status WhatsApp', usage: `${P}iqs <teks>`,
      async run({ sock, m, args }) {
        const teks = ambilTeks(m, args) || 'Satu langkah kecil hari ini lebih baik dari rencana besar besok.';
        await m.react('📸');
        const buf = await ios.iqs({ teks, jam: jamSekarang() });
        await kirim(sock, m, buf, `📸 *IQS* — quote status\n_oleh ${m.pushName || 'Anon'}_`);
      }
    },

    /* -------- FakeGC: percakapan grup (layar chat penuh) -------- */
    fakegc: {
      name: 'fakegc', desc: 'Buat tampilan chat grup (pisahkan pesan dengan |)', usage: `${P}fakegc A: halo | B: hai`,
      alias: ['fch', 'fakechatgc'],
      async run({ sock, m, args }) {
        let teks = ambilTeks(m, args);
        if (!teks) return m.reply(`Kirim teks dengan format:\n*${P}fakegc* Nama: pesan | Nama: pesan\n\nContoh:\n*${P}fakegc* Rina: halo semua | Budi: hai rin`);
        // parse "Nama: pesan" dipisah |
        const bagian = teks.split('|').map(s => s.trim()).filter(Boolean).slice(0, 10);
        const SAYA = /^(saya|aku|gue|gw|me|bot|admin)$/i;
        const pesan = bagian.map((p, i) => {
          const cocok = p.match(/^([^:]{1,20}):\s*(.+)$/);
          if (cocok) {
            const nm = cocok[1].trim();
            // "Saya: ..." = pengirim bot -> bubble hijau kanan
            if (SAYA.test(nm)) return { dariSaya: true, teks: cocok[2].trim(), jam: jamSekarang() };
            return { nama: nm, teks: cocok[2].trim(), jam: jamSekarang() };
          }
          return { dariSaya: i % 2 === 1, teks: p, jam: jamSekarang() };
        });
        const adaNama = pesan.some(p => p.nama);
        await m.react('👥');
        const buf = await ios.chatHP({
          judul: 'Grup ' + (cfg.botName || 'WA'),
          sub: 'Grup WhatsApp', grup: true, pesan, jam: jamSekarang()
        });
        await kirim(sock, m, buf, `👥 *FAKE GC* — ${pesan.length} pesan${adaNama ? '' : ''}`);
      }
    },

    /* -------- Testi: poster 2 layar HP (bukti transfer + chat) -------- */
    testi: {
      name: 'testi', desc: 'Kartu testimoni pembeli (Nama: isi | Nama: isi)', usage: `${P}testi Rina: mantap | Budi: aman`,
      alias: ['testimoni', 'ulasan'],
      async run({ sock, m, args }) {
        const teks = ambilTeks(m, args);
        if (!teks) return m.reply(`Format: *${P}testi* Nama: isi testimoni | Nama: isi\n\nContoh:\n*${P}testi* Rina: prosesnya cepat | Budi: amanah`);
        const items = teks.split('|').map(s => s.trim()).filter(Boolean).slice(0, 6).map(p => {
          const c = p.match(/^([^:]{1,20}):\s*(.+)$/);
          return c ? { nama: c[1].trim(), isi: c[2].trim(), rating: '5.0', tanggal: 'baru saja' }
                   : { nama: 'Pembeli', isi: p, rating: '5.0', tanggal: 'baru saja' };
        });
        await m.react('✅');
        const buf = await ios.testi({ items, jam: jamSekarang(), nomor: nomorWA(), nama: sosmedBot(), web: sosmedBot() });
        await kirim(sock, m, buf, `✅ *TESTIMONI* — ${items.length} ulasan`);
      }
    },

    /* -------- QRIS: poster QRIS (payload EMVCo asli) -------- */
    qris: {
      name: 'qris', desc: 'Buat gambar QRIS (opsional nominal)', usage: `${P}qris 25000`,
      alias: ['qrpay', 'buatqris'],
      async run({ sock, m, args }) {
        const teks = ambilTeks(m, args);
        const nominal = parseInt(String(teks).replace(/[^\d]/g, ''), 10) || 0;
        const merchant = (args.filter(a => /[a-zA-Z]/.test(a)).join(' ') || cfg.botName || 'EYANVERS').toUpperCase();
        await m.react('💳');
        const keterangan = nominal > 0 ? `Nominal *Rp ${nominal.toLocaleString('id-ID')}*` : 'Nominal bebas (isi sendiri)';
        // alur 2 langkah: nominal dulu bila belum ada
        if (!nominal && !(args || []).length) {
          await m.reply(
            `💳 *QRIS MAKER*\n\n` +
            `Kirim nominalnya, atau langsung tap pilihan di bawah 👇\n` +
            `Contoh: *${P}qris 25000*\n\n` +
            `Untuk nama merchant sendiri: *${P}qris 25000 Nama Toko*`
          );
          return panel.kirimTombolAsli(sock, m.chat, {
            text: `💳 *QRIS* — pilih nominal 👇`,
            footer: `${cfg.botName} BOT • tanpa poll`,
            buttons: [{
              type: 'select',
              title: '💳 Nominal QRIS',
              rows: [
                { id: `${P}qris 0`, title: 'Bebas', description: 'Kirim nominal sendiri' },
                { id: `${P}qris 10000`, title: '10.000', description: `${P}qris 10000` },
                { id: `${P}qris 25000`, title: '25.000', description: `${P}qris 25000` },
                { id: `${P}qris 50000`, title: '50.000', description: `${P}qris 50000` },
                { id: `${P}qris 100000`, title: '100.000', description: `${P}qris 100000` }
              ]
            }]
          }, m.raw);
        }
        const buf = await ios.qris({
          merchant, kota: (cfg.kota || 'PEKANBARU').toUpperCase(), nominal,
          nmid: 'ID' + String(Date.now()).slice(-13), acuan: 'INV-' + String(Date.now()).slice(-6),
          nomor: nomorWA(), sosmed: sosmedBot(), template: 1
        });
        await kirim(sock, m, buf, `💳 *QRIS* — ${keterangan}\n_Merchant: ${merchant}_`);
      }
    },

    /* -------- StokAkun: poster toko + gambar katalog akun -------- */
    stokakun: {
      name: 'stokakun', desc: 'Katalog stok akun (Nama, Harga, Stok)', usage: `${P}stokakun Netflix, 35000, 4`,
      alias: ['stok', 'katalog'],
      async run({ sock, m, args }) {
        const teks = ambilTeks(m, args);
        if (!teks) {
          return m.reply(
            `📦 *STOK AKUN — KATALOG*\n\n` +
            `Format: *Nama, Harga, Stok* — satu per baris\n\n` +
            `Contoh:\n${P}stokakun\nNetflix 1B, 35000, 4\nSpotify 1B, 20000, 0\nCanva Pro, 15000, 9`
          );
        }
        const items = teks.split(/\n|\||;/).map(b => b.trim()).filter(Boolean).slice(0, 9).map(b => {
          const p = b.split(',').map(x => x.trim());
          return { nama: p[0] || '-', harga: p[1] ? (/^rp/i.test(p[1]) ? p[1] : 'Rp ' + Number(String(p[1]).replace(/[^\d]/g, '') || 0).toLocaleString('id-ID')) : '-', stok: parseInt(p[2], 10) || 0 };
        });
        await m.react('📦');
        const buf = await ios.stokAkun({
          items, jam: jamSekarang(), judul: 'STOK AKUN',
          toko: (cfg.botName || 'STORE').toUpperCase() + ' STORE', nomor: nomorWA(), sosmed: sosmedBot()
        });
        await kirim(sock, m, buf, `📦 *KATALOG STOK* — ${items.length} produk`);
      }
    },

    /* -------- ClubQuote: poster kutipan (foto club malam) -------- */
    clubquote: {
      name: 'clubquote', desc: 'Kartu kutipan 4:5 (tema: hijau/biru/ungu/emas/merah)', usage: `${P}clubquote <teks> | tema`,
      alias: ['kutipan', 'quoteclub'],
      async run({ sock, m, args }) {
        const mentah = ambilTeks(m, args) || 'Kita tidak perlu jadi sempurna, cukup konsisten tiap hari.';
        const tema = ['hijau', 'biru', 'ungu', 'emas', 'merah'].find(t => new RegExp('\\b' + t + '\\b', 'i').test(mentah)) || 'hijau';
        const teks = mentah.replace(/\b(hijau|biru|ungu|emas|merah)\b/gi, '').trim();
        await m.react('🏆');
        const buf = await ios.clubQuote({ teks, template: 1 });
        await kirim(sock, m, buf, `🏆 *CLUB QUOTE* — poster kutipan`);
      }
    },

    /* -------- SetupGaming: foto meja + layar spesifikasi 3D -------- */
    setupgaming: {
      name: 'setupgaming', desc: 'Kartu spesifikasi setup gaming', usage: `${P}setupgaming CPU: Ryzen 7`,
      alias: ['setup', 'spekpc'],
      async run({ sock, m, args }) {
        const teks = ambilTeks(m, args);
        let spek;
        if (teks) {
          spek = teks.split(/\n|\|/).map(b => b.trim()).filter(Boolean).slice(0, 8).map(b => {
            const c = b.match(/^([^:]{1,24}):\s*(.+)$/);
            return c ? [c[1].trim(), c[2].trim()] : ['Spek', b];
          });
        } else {
          spek = [
            ['Prosesor', 'Ryzen 7 7800X3D'], ['Kartu Grafis', 'RTX 4070 Ti Super'],
            ['RAM', '32GB DDR5 6000MHz'], ['Penyimpanan', '2TB NVMe Gen4'],
            ['Monitor', '27" 2K 165Hz'], ['Keyboard', 'Keychron Q1 Pro'],
            ['Mouse', 'Logitech G Pro X'], ['Headset', 'HyperX Cloud III']
          ];
        }
        await m.react('🖥️');
        const buf = await ios.setupGaming({ spek, judul: 'SETUP GAMING', sub: m.pushName ? 'punya ' + m.pushName : 'spesifikasi & gear' });
        await kirim(sock, m, buf, `🖥️ *SETUP GAMING* — ${spek.length} komponen`);
      }
    },

    /* -------- Kontak: layar Info Kontak iOS -------- */
    kontak: {
      name: 'kontak', desc: 'Kartu profil kontak iOS untuk nomor apa pun', usage: `${P}kontak 6281234567890`,
      alias: ['profil', 'vcard'],
      async run({ sock, m, args }) {
        const teks = ambilTeks(m, args).replace(/[^\d]/g, '');
        const nomor = teks || String(m.sender || '').split('@')[0].split(':')[0];
        if (!nomor || nomor.length < 8) return m.reply(`Kirim nomor: *${P}kontak 6281234567890*`);
        await m.react('📇');
        let digit = nomor.startsWith('0') ? '62' + nomor.slice(1) : nomor;
        // format cantik +62 812-3456-7890 (dulu dobel "+6281234567890" tanpa spasi)
        const tampil = digit.startsWith('62')
          ? `+62 ${digit.slice(2, 5)}-${digit.slice(5, 9)}-${digit.slice(9)}`
          : '+' + digit;
        const buf = await ios.iqontact({ nama: tampil, nomor: '', jam: jamSekarang() });
        await kirim(sock, m, buf, `📇 *KONTAK* — ${tampil}`);
      }
    },

    /* -------- MenuIOS: layar Info Saluran berisi ringkasan menu -------- */
    menuios: {
      name: 'menuios', desc: 'Menu bot bergaya profil iOS', usage: `${P}menuios`,
      alias: ['iosmenu'],
      async run({ sock, m, registry }) {
        await m.react('🌐');
        const unik = (reg) => [...new Map([...reg.values()].map(c => [c.name, c])).values()];
        const semua = unik(registry);
        const kat = {};
        for (const c of semua) { if (c.hidden) continue; kat[c.category || 'lainnya'] = (kat[c.category || 'lainnya'] || 0) + 1; }
        const deskripsi = Object.entries(kat).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => `${k.toUpperCase()}: ${v} fitur`).join('\n');
        /* subtitle: angka "1,2 rb pengikut" milik template diganti label fitur */
        const buf = await ios.fakeCH({
          nama: cfg.botName + ' Menu', pengikut: semua.length,
          subtitle: `${semua.length} fitur aktif · ${Object.keys(kat).length} kategori`,
          deskripsi, jam: jamSekarang()
        });
        await kirim(sock, m, buf, `🌐 *MENU iOS* — ${semua.length} fitur\n\n_tap ${P}maker untuk maker suite_`);
      }
    }
  }
};
