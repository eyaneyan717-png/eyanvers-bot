'use strict';
/* ================= BATCH 7: STATUS API & PUSAT API =================
 * apistatus  -> API mana yang kosong/hidup + link daftar GRATIS
 * apites     -> tes hidup semua API publik (tanpa key)
 * apisrc     -> sumber API yang dipakai bot + cara ganti
 */
const cfg = require('../config');
const { STATUS_KEY, API, jfetch } = require('../lib/api');

const P = () => cfg.prefix[0];

/* daftar API PUBLIK yang dipakai bot (tanpa key) */
const PUBLIK = [
  { nama: 'SiputZX API', url: 'https://api.siputzx.my.id/api/r/quotesanime', pakai: 'primbon, brat, berita, quotes anime' },
  { nama: 'Wikidata', url: 'https://www.wikidata.org/w/api.php?action=wbgetentities&ids=Q252&format=json', pakai: 'data live AI (presiden dll)' },
  { nama: 'Wikipedia ID', url: 'https://id.wikipedia.org/api/rest_v1/page/summary/Indonesia', pakai: 'wiki, konteks AI' },
  { nama: 'GitHub API', url: 'https://api.github.com/users/torvalds', pakai: 'ghstalk' },
  { nama: 'npm registry', url: 'https://registry.npmjs.org/express', pakai: 'npmstalk' },
  { nama: 'wttr.in', url: 'https://wttr.in/Pekanbaru?format=j1', pakai: 'cuaca' },
  { nama: 'open.er-api', url: 'https://open.er-api.com/v6/latest/IDR', pakai: 'kurs, konversi uang' },
  { nama: 'tikwm', url: 'https://tikwm.com/api/?url=https://www.tiktok.com/@scout2015/video/6718335390845095173', pakai: 'download TikTok' },
  { nama: 'Google Translate TTS', url: 'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=id&q=tes', pakai: 'TTs / voice note' },
  { nama: 'Google Translate', url: 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=id&dt=t&q=hello', pakai: 'translate' },
  { nama: 'flagcdn', url: 'https://flagcdn.com/w80/id.png', pakai: 'bendera' },
  { nama: 'ip-api', url: 'http://ip-api.com/json/8.8.8.8?fields=status,country,city,isp,query', pakai: 'ipinfo' },
  { nama: 'ocr.space', url: 'https://api.ocr.space/parse/imageurl?apikey=helloworld&url=https://i.imgur.com/vb3FfYj.png', pakai: 'ocr' },
  { nama: 'waifu.pics', url: 'https://api.waifu.pics/sfw/waifu', pakai: 'waifu/husbu (cadangan)' }
];

async function tesCepat(url, timeout = 9000) {
  const t0 = Date.now();
  try {
    const r = await jfetch(url, timeout);
    return { ok: r.ok && r.status < 400, status: r.status, ms: Date.now() - t0 };
  } catch (e) {
    return { ok: false, status: e.name === 'AbortError' ? 'timeout' : 'gagal', ms: Date.now() - t0 };
  }
}

module.exports = {
  category: 'info',
  commands: {
    /* ============ .apistatus ============ */
    apistatus: {
      name: 'apistatus', desc: '🔑 Status API: mana yang kosong & link daftar GRATIS', usage: 'apistatus',
      alias: ['statusapi', 'cekapi', 'apikey', 'apakosong'],
      async run({ m }) {
        await m.react('🔑');
        const ada = STATUS_KEY.filter(x => x.isi);
        const kosong = STATUS_KEY.filter(x => !x.isi);

        let out = `🔑 *STATUS API — ${cfg.botName}*\n_${new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB_\n\n`;

        // cek live: kalau NexOracle terpasang, apakah akun sudah diverifikasi?
        let stNex = null;
        const nex = STATUS_KEY.find(x => x.id === 'nexoracle');
        if (nex && nex.isi) {
          try {
            const { jfetch, pesanNexOracle } = require('../lib/api');
            const rr = await jfetch(`https://api.nexoracle.com/stalking/ip?apikey=${encodeURIComponent(nex.isi)}&q=8.8.8.8`, 12000);
            stNex = pesanNexOracle(rr.json);
          } catch (_) { stNex = 'JARINGAN'; }
        }

        out += `✅ *TERPASANG (${ada.length}/${STATUS_KEY.length})*\n`;
        if (ada.length) {
          for (const x of ada) {
            let ikon = '🟢';
            let catatan = '';
            if (x.id === 'nexoracle' && stNex) {
              if (stNex === 'VERIFIKASI') { ikon = '🟡'; catatan = '\n┃    ⚠️ *BELUM DIVERIFIKASI* — login api.nexoracle.com → avatar → Profile → Verify'; }
              else if (stNex === 'KEY_SALAH') { ikon = '🔴'; catatan = '\n┃    ❌ key tidak valid'; }
              else if (stNex === 'KUOTA') { ikon = '🟠'; catatan = '\n┃    ⏳ kuota harian habis (100/hari)'; }
            }
            out += `${ikon} *${x.nama}*\n┃    ${x.env} = ${x.isi.slice(0, 4)}…${x.isi.slice(-4)}\n┃    _${x.pakai}_${catatan}\n`;
          }
        } else out += `┃ _(belum ada)_\n`;

        if (kosong.length) {
          out += `\n⚠️ *KOSONG (${kosong.length})* — isi di file *.env*\n\n`;
          for (const x of kosong) {
            out += `⚪ *${x.nama}*\n┃ env: \`${x.env}\`\n┃ daftar GRATIS: ${x.gratis}\n┃ kegunaan: ${x.pakai}\n`;
            if (Array.isArray(x.langkah)) out += `┃\n┃ *Cara daftar:*\n${x.langkah.map(l => '┃    ' + l).join('\n')}\n`;
            out += `\n`;
          }
        } else {
          out += `\n🎉 *Semua API sudah terpasang!*\n`;
        }

        out += `━━━━━━━━━━━━━━\n💡 *Cara isi:*\n1. Buka file *.env* di server\n2. Tambah baris: \`NAMA_KEY=nilaimu\`\n3. Simpan → bot restart\n\n`;
        out += `⚠️ *CATATAN:* \`instagram-dm-bot.rapidapi.com\` itu BOT KIRIM DM,\n` +
          `bukan stalker IG. Butuh akun IG kamu (berisiko dibatasi).\n` +
          `Untuk stalk IG pakai *RAPIDAPI_KEY* (Instagram Scraper API2)\n` +
          `atau *NEXORACLE_API_KEY* (100 req/hari gratis).\n\n`;
        out += `🧪 Tes API publik: *${P()}apites*`;

        return m.reply(out);
      }
    },

    /* ============ .apites ============ */
    apites: {
      name: 'apites', desc: '🧪 Tes hidup semua API publik bot (tanpa key)', usage: 'apites',
      alias: ['tesapi', 'healtapi', 'apihidup'],
      async run({ m }) {
        await m.react('🧪');
        await m.reply(`🧪 *TES API PUBLIK*\n_Menghubungi ${PUBLIK.length} endpoint..._`);

        const hasil = [];
        // tes berurutan agar tidak dianggap flood
        for (const a of PUBLIK) {
          const r = await tesCepat(a.url);
          hasil.push({ ...a, ...r });
        }
        const hidup = hasil.filter(x => x.ok).length;
        const baris = hasil.map(x =>
          `${x.ok ? '🟢' : '🔴'} *${x.nama}* — ${x.ok ? x.ms + ' ms' : (x.status || 'gagal')}\n   ┃ ${x.pakai}`
        ).join('\n');

        return m.reply(`🧪 *HASIL TES API PUBLIK*\n_${hidup}/${hasil.length} hidup_\n\n${baris}\n\n` +
          `${hidup >= hasil.length - 2 ? '✅ Jaringan API bot sehat!' : '⚠️ Beberapa API sedang down — fitur terkait otomatis pakai cadangan.'}\n\n` +
          `💡 Cek key: *${P()}apistatus*`);
      }
    },

    /* ============ .apisrc ============ */
    apisrc: {
      name: 'apisrc', desc: '📚 Sumber & daftar API gratis yang dipakai bot', usage: 'apisrc',
      alias: ['sumberapi', 'daftarapi', 'freeapi', 'apigratis'],
      async run({ m }) {
        const { coba } = require('../lib/api');
        return m.reply(`📚 *SUMBER API GRATIS — ${cfg.botName}*

*1. AI Chat (berlapis)*
• https://aistudio.google.com/apikey — Gemini 1.500/hari
• https://console.groq.com/keys — Groq (TERCEPAT + Whisper)
• https://openrouter.ai/keys — ada model :free

*2. Stalk Sosmed*
• https://api.github.com — GitHub (60/jam, 5000 dgn token)
• https://rapidapi.com — IG Scraper API2 (500/bln gratis)
• https://nexoracle.com — IG/Twitter (gratis daftar)

*3. Downloader*
• https://tikwm.com/api — TikTok (gratis)
• https://rapidapi.com — IG Downloader

*4. Tanpa key sama sekali*
• https://api.siputzx.my.id — 197 endpoint (primbon, brat, berita, anime)
• https://wttr.in — cuaca
• https://open.er-api.com — kurs
• https://api.github.com — github
• https://registry.npmjs.org — npm
• https://id.wikipedia.org — wikipedia
• https://wikidata.org — data pejabat live
• https://translate.google.com — TTS & translate
• https://apkpure.com — situs APK

*📂 Satu tempat ganti URL:* \`lib/api.js\`
Semua endpoint ada di file itu — kalau satu mati, ganti 1 baris saja.

💡 *${P()}apistatus* — cek key kosong
💡 *${P()}apites* — tes hidup/tidak`);
      }
    },

    /* ============ .apitest <nama> ============ */
    berita: {
      name: 'berita', desc: '📰 Berita terkini (Kompas/Tribun/Suara)', usage: 'berita [kompas|tribun|suara]',
      alias: ['news', 'kabar', 'kabarberita', 'headline'],
      category: 'info',
      async run({ sock, m, args }) {
        const cfg = require('../config');
        const { jfetch } = require('../lib/api');
        const sumber = (args[0] || 'kompas').toLowerCase();
        const peta = {
          kompas: 'kompas', tribun: 'tribunnews', tribunnews: 'tribunnews',
          suara: 'suara', sindo: 'sindonews', sindonews: 'sindonews',
          merdeka: 'merdeka', jkt48: 'jkt48'
        };
        const slug = peta[sumber] || 'kompas';
        await m.react('📰');
        let list = [];
        try {
          const r = await jfetch(`https://api.siputzx.my.id/api/berita/${slug}`, 18000);
          const d = r.json;
          list = Array.isArray(d) ? d : (d?.data || d?.result || []);
        } catch (_) {}
        if (!list.length) {
          return m.reply(`📰 Maaf, berita *${slug}* sedang tidak bisa diambil.\n\nCoba sumber lain:\n*${cfg.prefix[0]}berita kompas*\n*${cfg.prefix[0]}berita tribun*\n*${cfg.prefix[0]}berita suara*`);
        }
        const top = list.slice(0, 8);
        const isi = top.map((n, i) =>
          `${i + 1}. *${String(n.title || '').slice(0, 85)}*\n   🏷️ ${n.category || 'umum'} • 🗓️ ${n.date || '-'}\n   🔗 ${n.link || ''}`
        ).join('\n\n');
        const head = `📰 *BERITA TERKINI — ${slug.toUpperCase()}*\n_${new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB_\n\n`;
        // kirim gambar berita pertama + daftar
        const gambar = top[0]?.image;
        if (gambar) {
          try {
            await sock.sendMessage(m.chat, { image: { url: gambar }, caption: head + isi.slice(0, 900) }, { quoted: m.raw });
            return;
          } catch (_) {}
        }
        return m.reply(head + isi);
      }
    },

    apites1: {
      name: 'apites1', desc: '🔬 Tes satu API spesifik (debug)', usage: 'apites1 <nama>', hidden: true,
      owner: true,
      async run({ m, arg }) {
        const cari = (arg || '').toLowerCase().trim();
        if (!cari) return m.reply(`Pilihan: ${PUBLIK.map(x => x.nama.split(' ')[0].toLowerCase()).join(', ')}`);
        const a = PUBLIK.find(x => x.nama.toLowerCase().includes(cari));
        if (!a) return m.reply('API tidak ditemukan di daftar');
        try {
          const r = await jfetch(a.url, 15000);
          return m.reply(`🔬 *${a.nama}*\nStatus: ${r.status}\n\nCuplikan:\n\`\`\`${String(r.text || '').slice(0, 800)}\`\`\``);
        } catch (e) {
          return m.reply(`🔬 *${a.nama}*\n❌ Gagal: ${e.message.slice(0, 100)}`);
        }
      }
    }
  }
};
