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

    /* ============ .apites ============ */
    apites: {
      name: 'apites', desc: '🧪 Tes hidup semua API publik bot (tanpa key)', usage: 'apites',
      alias: ['tesapi', 'healtapi', 'apihidup', 'apistatus'],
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
