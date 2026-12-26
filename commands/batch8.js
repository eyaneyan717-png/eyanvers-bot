'use strict';
/* ================= BATCH 8: DATA LIVE & INFO (dari 197 API SiputZX) =================
 * gempa  -> BMKG gempa terkini (LIVE)
 * kodepos -> cari kode pos
 * negara -> info negara lengkap
 * jadwaltv -> jadwal TV
 * gadget -> spesifikasi HP (gsmarena)
 * gita  -> tanya ajaran Hindu (Bhagavad Gita AI)
 */
const cfg = require('../config');
const { jfetch } = require('../lib/api');

const P = () => cfg.prefix[0];
const potong = (s, n) => { s = String(s ?? ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const B = 'https://api.siputzx.my.id/api';

module.exports = {
  category: 'info',
  commands: {
    /* -------- GEMPA BMKG (LIVE) -------- */
    gempa: {
      name: 'gempa', desc: '🌋 Gempa terkini di Indonesia (BMKG live)', usage: 'gempa [terkini|dirasakan]',
      alias: ['bmkg', 'gempaearth', 'infogempa'],
      async run({ m, arg }) {
        await m.react('🌋');
        const jenis = /dirasakan/i.test(arg || '') ? 'dirasakan' : 'auto';
        const url = jenis === 'dirasakan' ? `${B}/info/bmkg?type=dirasakan` : `${B}/info/bmkg`;
        let d;
        try {
          const r = await jfetch(url, 18000);
          d = r.json;
        } catch (e) { return m.reply('🌋 Gagal mengambil data BMKG: ' + e.message.slice(0, 60)); }

        const g = d?.data?.auto?.Infogempa?.gempa || d?.data?.gempa || d?.result?.gempa || d?.gempa;
        if (!g) {
          return m.reply('🌋 Data gempa BMKG tidak tersedia saat ini.\nCoba lagi beberapa saat lagi.');
        }
        const peringatan = /tsunami/i.test(g.Potensi || '') && !/tidak/i.test(g.Potensi || '')
          ? '\n\n⚠️ *PERINGATAN TSUNAMI!* Ikuti arahan BMKG!'
          : '';
        return m.reply(`🌋 *GEMPA TERKINI — BMKG*
_${g.Tanggal || '-'} • ${g.Jam || '-'}_

📍 *Lokasi:* ${g.Wilayah || '-'}
📊 *Magnitude:* ${g.Magnitude || '-'} SR
🕳️ *Kedalaman:* ${g.Kedalaman || '-'}
🧭 *Koordinat:* ${g.Coordinates || '-'}
🎯 *Potensi:* ${g.Potensi || '-'}
${g.Dirasakan ? `📳 *Dirasakan:* ${g.Dirasakan}` : ''}${peringatan}

💡 Data live dari BMKG • ${P()}gempa berulang untuk update`);
      }
    },

    /* -------- KODE POS -------- */
    kodepos: {
      name: 'kodepos', desc: '📮 Cari kode pos (kecamatan/kota)', usage: 'kodepos <kecamatan/kota>',
      alias: ['postalcode', 'carikodepos'],
      async run({ m, arg }) {
        const q = (arg || '').trim();
        if (!q) return m.reply(`Contoh: *${P()}kodepos pekanbaru*`);
        await m.react('📮');
        try {
          let list = [];
          try {
            const r = await jfetch(`${B}/tools/kodepos?form=${encodeURIComponent(q)}`, 16000);
            const d = r.json?.data || r.json?.result || r.json;
            list = Array.isArray(d) ? d : (d?.data || []);
          } catch (_) { list = []; }
          /* CADANGAN GRATIS TANPA KEY: kodepos.vercel.app (data Kemendagri).
             API utama di atas butuh key pihak ketiga, jadi sering kosong/gagal. */
          if (!list.length) {
            try {
              const rr = await fetch('https://kodepos.vercel.app/search/?q=' + encodeURIComponent(q),
                { signal: AbortSignal.timeout(9000) });
              const jj = await rr.json();
              list = (jj && jj.data) || [];
            } catch (_) { list = []; }
          }
          if (!list.length) return m.reply(`📮 Kode pos *${q}* tidak ditemukan`);
          const isi = list.slice(0, 12).map((x, i) =>
            `${i + 1}. ${x.village || x.kelurahan || x.nama || '-'}\n   📮 ${x.postalcode || x.kodepos || x.code || '-'} • ${x.district || x.kecamatan || x.regency || ''}`
          ).join('\n');
          return m.reply(`📮 *KODE POS: ${q.toUpperCase()}*\n\n${isi}`);
        } catch (e) { return m.reply('Gagal: ' + e.message.slice(0, 70)); }
      }
    },

    /* -------- INFO NEGARA -------- */
    negara: {
      name: 'negara', desc: '🌍 Info lengkap negara (ibu kota, luas, tetangga)', usage: 'negara <nama>',
      alias: ['countryinfo', 'country', 'infonegara'],
      async run({ sock, m, arg }) {
        const q = (arg || '').trim();
        if (!q) return m.reply(`Contoh: *${P()}negara indonesia*`);
        await m.react('🌍');
        try {
          const r = await jfetch(`${B}/tools/countryInfo?name=${encodeURIComponent(q)}`, 18000);
          const d = r.json?.data;
          if (!d || !d.name) return m.reply(`🌍 Negara *${q}* tidak ditemukan`);
          const tetangga = (d.neighbors || []).map(x => x.name).slice(0, 6).join(', ') || '-';
          const isi = `🌍 *INFO NEGARA: ${String(d.name).toUpperCase()}*

┃ 🏛️ Ibu kota   : ${d.capital || '-'}
┃ 🌐 Benua      : ${d.continent?.emoji || ''} ${d.continent?.name || '-'}
┃ 📞 Kode tele  : ${d.phoneCode || '-'}
┃ 📏 Luas       : ${d.area?.squareKilometers ? d.area.squareKilometers.toLocaleString('id-ID') + ' km²' : '-'}
┃ 🗣️ Bahasa     : ${(d.languages?.native || []).join(', ') || '-'}
┃ 🏛️ Bentuk     : ${d.constitutionalForm || '-'}
┃ 🌊 Terkurung  : ${d.landlocked ? 'Ya (tidak punya laut)' : 'Tidak (punya laut)'}
┃ 👥 Tetangga   : ${tetangga}
┃ 🎯 Terkenal   : ${potong(d.famousFor || '-', 80)}
┃ 📍 Koordinat  : ${d.coordinates?.latitude?.toFixed(2) || '-'}, ${d.coordinates?.longitude?.toFixed(2) || '-'}
${d.googleMapsLink ? `\n🗺️ ${d.googleMapsLink}` : ''}`;
          if (d.flag && sock) {
            // FIX REQ-85: dulu memakai m.sock yang TIDAK PERNAH diisi serialize.js
            // -> crash "Cannot read properties of undefined". Socket ada di context run().
            try {
              return await sock.sendMessage(m.chat, { image: { url: d.flag }, caption: isi }, { quoted: m.raw });
            } catch (_) {}
          }
          return m.reply(isi);
        } catch (e) { return m.reply('Gagal: ' + e.message.slice(0, 70)); }
      }
    },

    jadwaltv: {
      name: 'jadwaltv', desc: '📺 Jadwal acara TV hari ini', usage: 'jadwaltv [channel]',
      alias: ['tv', 'acaratv', 'jadwaltvhariini'],
      async run({ m, arg }) {
        await m.react('📺');
        const ch = (arg || '').toLowerCase().trim();
        try {
          const r = await jfetch(`${B}/info/jadwaltv${ch ? '?channel=' + encodeURIComponent(ch) : ''}`, 18000);
          const d = r.json?.data || r.json?.result || r.json;
          if (!d) return m.reply('📺 Jadwal TV tidak tersedia sekarang');

          // format bisa: {channel: [{jam, acara}]} atau array
          let out = '📺 *JADWAL TV*\n\n';
          if (Array.isArray(d)) {
            for (const c of d.slice(0, 5)) {
              out += `📡 *${(c.channel || c.nama || 'TV').toUpperCase()}*\n`;
              const acara = c.jadwal || c.programs || c.acara || [];
              out += acara.slice(0, 8).map(x => `┃ ${x.jam || x.time || '-'} • ${potong(x.acara || x.title, 40)}`).join('\n') + '\n\n';
            }
          } else if (typeof d === 'object') {
            for (const [nama, acara] of Object.entries(d).slice(0, 4)) {
              if (!Array.isArray(acara)) continue;
              out += `📡 *${nama.toUpperCase()}*\n`;
              out += acara.slice(0, 8).map(x => `┃ ${x.jam || x.time || '-'} • ${potong(x.acara || x.title || x, 40)}`).join('\n') + '\n\n';
            }
          }
          return m.reply(out.length > 50 ? out : '📺 Format jadwal tidak dikenali, coba lagi nanti.');
        } catch (e) { return m.reply('Gagal: ' + e.message.slice(0, 70)); }
      }
    },

    /* -------- SPESIFIKASI GADGET -------- */
    gadget: {
      name: 'gadget', desc: '📱 Spesifikasi HP (GSMArena)', usage: 'gadget <nama hp>',
      alias: ['gsmarena', 'spek', 'spesifikasihp', 'cekhp'],
      async run({ m, arg }) {
        const q = (arg || '').trim();
        if (!q) return m.reply(`Contoh: *${P()}gadget iphone 15*`);
        await m.react('📱');
        try {
          const r = await jfetch(`${B}/s/gsmarena?query=${encodeURIComponent(q)}`, 20000);
          const d = r.json?.data;
          const hp = Array.isArray(d) ? d[0] : d;
          if (!hp || !hp.name) {
            return m.reply(`📱 HP *${q}* tidak ditemukan di GSMArena.\n\nCoba nama lebih umum:\n*${P()}gadget iphone*\n*${P()}gadget samsung*`);
          }
          const isi = `📱 *${String(hp.name).toUpperCase()}*

┃ 📅 Rilis   : ${hp.release || hp.released || '-'}
┃ 📐 Layar   : ${potong(hp.display || hp.screen || '-', 50)}
┃ ⚙️ Chipset : ${potong(hp.chipset || hp.platform || '-', 50)}
┃ 🧠 Memori  : ${potong(hp.memory || hp.ram || '-', 40)}
┃ 📷 Kamera  : ${potong(hp.camera || hp.mainCamera || '-', 50)}
┃ 🔋 Baterai : ${potong(hp.battery || '-', 40)}
┃ 💾 Storage : ${potong(hp.storage || '-', 40)}
${hp.url ? `\n🔗 ${hp.url}` : ''}`;
          return m.reply(isi);
        } catch (e) { return m.reply('Gagal: ' + e.message.slice(0, 70)); }
      }
    },

    gita: {
      name: 'gita', desc: '🕉️ Tanya ajaran Hindu (Bhagavad Gita AI)', usage: 'gita <pertanyaan>',
      alias: ['bhagavadgita', 'hindubot'],
      async run({ m, arg }) {
        const q = (arg || '').trim();
        if (!q) return m.reply(`Contoh: *${P()}gita apa itu karma yoga?*`);
        await m.react('🕉️');
        try {
          const r = await jfetch(`${B}/ai/gita?q=${encodeURIComponent(q)}`, 30000);
          const j = r.json;
          const jawab = j?.data?.response || j?.data?.message || j?.data?.answer || j?.result || j?.message || (typeof j === 'string' ? j : '');
          if (!jawab) {
            return m.reply(`🕉️ *AI Gita sedang tidak tersedia* (server AI Hindu down).\n\n` +
              `Sementara ini, ajaran dasar Bhagavad Gita:\n\n` +
              `_"Karmanye vadhikaraste, ma phaleshu kadachana"_\n` +
              `Artinya: _Kamu berhak atas perbuatanmu, bukan hasilnya._\n\n` +
              `Fokuslah pada kerja tanpa pamrih — itu inti karma yoga. 🙏`);
          }
          return m.reply(`🕉️ *BHAGAVAD GITA*\n\n${potong(jawab, 3000)}`);
        } catch (e) { return m.reply('Gagal: ' + e.message.slice(0, 70)); }
      }
    },

  }
};

