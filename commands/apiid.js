'use strict';
/* ============================================================================
 * API ID — perintah yang memakai API publik hasil riset (lihat API-CATALOG.md).
 *
 * Semua sumber di bawah ini GRATIS dan TANPA API KEY, jadi langsung jalan:
 *   • Harga emas  : api.goldprice.dev (spot per karat, IDR) +
 *                   logam-mulia-api.iamutaki.workers.dev (harga ANTAM jual/buyback)
 *   • Kripto      : api.coingecko.com (gratis, rate-limit ±30/menit)
 *   • Kode pos    : kodepos.vercel.app (dipakai sebagai cadangan di .kodepos)
 *   • Wilayah     : wilayah.id (provinsi → kabupaten → kecamatan → desa)
 *
 * Yang BUTUH KEY (gratis, daftar sendiri) dipakai kalau key diisi di .env:
 *   • RAJAONGKIR_KEY        → ongkir asli (lihat commands/populer2.js)
 *   • BINDERBYTE_API_KEY    → lacak resi asli (lihat commands/cek.js)
 *   • AGENWEBSITE_API_KEY   → alternatif ongkir 150 req/hari
 *   • API_INDONESIA_KEY     → kode pos + hari libur + UMP + kurs BI
 * ========================================================================== */
const cfg = require('../config');
const tools = require('../lib/tools');

const P = () => (cfg.prefix && cfg.prefix[0]) || '.';
const commands = {};
const GARIS = '────────────────────';
const rp = (n) => 'Rp' + Math.round(Number(n) || 0).toLocaleString('id-ID');
const num = (n, d = 2) => Number(Number(n).toFixed(d)).toLocaleString('id-ID');
const pakai = (m, c) => m.reply(`Pakai: *${P()}${c}*`);

const A = (nama, desc, usage, alias, fn, contoh) => {
  commands[nama] = { name: nama, category: 'tools', desc, usage: P() + usage, alias: alias || [], contoh: contoh || '', async run(ctx) { return fn(ctx); } };
};

/* ============================== 1. HARGA EMAS ============================ */
A('hargamas', '🥇 Harga emas hari ini (spot per karat + ANTAM jual/buyback)', 'hargamas [gram]', ['hargaemas', 'emas'], async ({ m, args }) => {
  const gram = Number.isFinite(parseFloat(args[0])) ? Math.max(parseFloat(args[0]), 0.1) : 1;
  try {
    const karat = await tools.fetchJSON('https://api.goldprice.dev/v1/carat?currency=IDR', {}, 9000);
    const c = karat.json || {};
    if (!c.price_gram_24k) throw new Error('balasan kosong');
    let antam = null;
    try {
      const a = await tools.fetchJSON('https://logam-mulia-api.iamutaki.workers.dev/api/prices/anekalogam', {}, 9000);
      const daftar = (a.json && a.json.data) || [];
      antam = daftar.find(x => x.weight === 1 && /antam/i.test(x.materialType || '')) || daftar.find(x => x.weight === 1) || null;
    } catch (_) { /* harga ANTAM opsional */ }
    const baris = [24, 22, 21, 20, 18, 14].map(k => {
      const v = Number(c[`price_gram_${k}k`]);
      return Number.isFinite(v) ? `• ${k}K : *${rp(v)}/gram* → ${gram !== 1 ? rp(v * gram) + ` (${num(gram, 2)} g)` : ''}` : null;
    }).filter(Boolean);
    return m.reply(`🥇 *HARGA EMAS HARI INI*\n${GARIS}\n` + baris.join('\n') +
      (antam ? `\n\n*ANTAM (1 gram)*\n• Harga jual : *${rp(antam.sellPrice)}*\n• Buyback : ${rp(antam.buybackPrice)}\n• Sumber : ${antam.displayName || 'Aneka Logam'} · ${antam.recordedDate || ''}` : '') +
      `\n\n⏱️ Spot delay ±${c.delayed_minutes || 15} menit · ${String(c.timestamp || '').slice(0, 16).replace('T', ' ')} UTC` +
      `\n💡 Cek zakat emasmu: *${P()}zakatemas ${Math.round(gram)}*`);
  } catch (e) {
    return m.reply(`😵 Gagal ambil harga emas: ${e.message}\nCoba lagi nanti — sumbernya gratis & kadang kena limit.`);
  }
}, '1');

/* ============================ 2. HARGA KRIPTO =========================== */
const KOIN = {
  btc: 'bitcoin', eth: 'ethereum', sol: 'solana', bnb: 'binancecoin', xrp: 'ripple',
  doge: 'dogecoin', ada: 'cardano', ton: 'the-open-network', trx: 'tron', usdt: 'tether'
};
A('hargakripto', '🪙 Harga kripto (IDR & USD) + perubahan 24 jam', 'hargakripto [btc eth ...]', ['kripto', 'hargacoin'], async ({ m, args }) => {
  const diminta = (args.length ? args : ['btc', 'eth', 'sol', 'bnb']).slice(0, 8)
    .map(x => KOIN[String(x).toLowerCase()] || String(x).toLowerCase());
  try {
    const url = 'https://api.coingecko.com/api/v3/simple/price?ids=' + encodeURIComponent(diminta.join(',')) +
      '&vs_currencies=idr,usd&include_24hr_change=true';
    const r = await tools.fetchJSON(url, { headers: { accept: 'application/json' } }, 9000);
    const j = r.json || {};
    const nama = Object.entries(j);
    if (!nama.length) throw new Error('koin tidak ditemukan');
    const baris = nama.map(([id, v]) => {
      const ch = Number(v.idr_24h_change);
      const panah = Number.isFinite(ch) ? (ch >= 0 ? '🟢 +' : '🔴 ') + num(ch, 2) + '%' : '';
      return `• *${id.toUpperCase()}* ${rp(v.idr)} | $${num(v.usd, v.usd < 1 ? 4 : 2)} ${panah}`;
    });
    return m.reply(`🪙 *HARGA KRIPTO*\n${GARIS}\n${baris.join('\n')}\n\n` +
      `Sumber: CoinGecko (gratis) · ${new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB\n` +
      `Koin lain: *${P()}hargakripto <id coingecko>* · contoh: *${P()}hargakripto litecoin*`);
  } catch (e) {
    return m.reply(`😵 Gagal ambil harga kripto: ${e.message}\nCoba lagi sebentar (rate-limit CoinGecko ±30/menit).`);
  }
}, 'btc eth');

/* ============================== 3. KODE POS ============================= */
/* ============================== 4. WILAYAH ============================== */
A('wilayah', '🗾 Data wilayah Indonesia (provinsi → kabupaten → kecamatan → desa)', 'wilayah [provinsi | kabupaten 14 | kecamatan 1406 | desa 1406010]', ['wilayahid'], async ({ m, args }) => {
  const sub = String(args[0] || 'provinsi').toLowerCase();
  const id = String(args[1] || '').trim();
  const rute = {
    provinsi: 'https://wilayah.id/api/provinces.json',
    kabupaten: id ? `https://wilayah.id/api/regencies/${id}.json` : 'https://wilayah.id/api/regencies/14.json',
    kecamatan: id ? `https://wilayah.id/api/districts/${id}.json` : null,
    desa: id ? `https://wilayah.id/api/villages/${id}.json` : null
  }[sub];
  if (!rute) return m.reply(`Pakai:\n• *${P()}wilayah provinsi*\n• *${P()}wilayah kabupaten 14* (kode provinsi)\n` +
    `• *${P()}wilayah kecamatan 1406* (kode kabupaten)\n• *${P()}wilayah desa 1406010* (kode kecamatan)`);
  try {
    const r = await tools.fetchJSON(rute, {}, 9000);
    const data = (r.json && r.json.data) || [];
    if (!data.length) return m.reply('🗾 Data kosong. Cek kode wilayahnya (lihat *' + P() + 'wilayah provinsi*).');
    const tampil = data.slice(0, 40);
    return m.reply(`🗾 *DATA ${sub.toUpperCase()}* (${data.length} total)\n${GARIS}\n` +
      tampil.map(d => `• ${d.code} — ${d.name}`).join('\n') +
      (data.length > 40 ? `\n… ${data.length - 40} lainnya` : '') +
      `\n\nSumber: wilayah.id (tanpa API key). Turun satu tingkat: *${P()}wilayah ${sub === 'provinsi' ? 'kabupaten' : sub === 'kabupaten' ? 'kecamatan' : 'desa'} <kode>*`);
  } catch (e) {
    return m.reply(`😵 Gagal ambil data wilayah: ${e.message}`);
  }
}, 'provinsi');

/* ==================== 5. ONGKIR ASLI (butuh key gratis) ================= */
A('ongkirasli', '📦 Ongkir asli dari RajaOngkir/AgenWebsite (butuh key gratis)', 'ongkirasli pekanbaru jakarta 1000', ['tarifkurir'], async ({ m, args }) => {
  const asal = String(args[0] || ''), tujuan = String(args[1] || ''), berat = parseInt(args[2], 10) || 1000;
  const keyRaja = (cfg.api && cfg.api.rajaongkir) || process.env.RAJAONGKIR_KEY || '';
  if (!asal || !tujuan) return pakai(m, 'ongkirasli pekanbaru jakarta 1000');
  if (!keyRaja) {
    return m.reply(`📦 *ONGKIR ASLI*\n${GARIS}\nPerintah ini butuh API key **gratis** (RajaOngkir Starter: 100 hit/hari, kurir JNE/POS/TIKI).\n\n` +
      `1. Daftar gratis: https://rajaongkir.com (pilih akun Starter)\n` +
      `2. Salin key, lalu isi di .env server:\n   \`RAJAONGKIR_KEY=keymu\`\n` +
      `3. Restart bot → *${P()}ongkirasli ${asal} ${tujuan} ${berat}*\n\n` +
      `Tanpa key, pakai *${P()}ongkir ${Math.max(berat / 1000, 1)}* untuk hitung berat terchargeable + estimasi tarif per kgmu.`);
  }
  try {
    const kotaRes = await tools.fetchJSON('https://api.rajaongkir.com/starter/city', { headers: { key: keyRaja } }, 10000);
    const kota = (kotaRes.json && kotaRes.json.rajaongkir && kotaRes.json.rajaongkir.results) || [];
    const cari = (q) => kota.find(k => String(k.city_name).toLowerCase() === q.toLowerCase())
      || kota.find(k => String(k.city_name).toLowerCase().includes(q.toLowerCase()))
      || kota.find(k => String(k.type + ' ' + k.city_name).toLowerCase().includes(q.toLowerCase()));
    const dari = cari(asal), ke = cari(tujuan);
    if (!dari || !ke) return m.reply(`❌ Kota tidak ketemu: ${!dari ? asal : tujuan}. Coba nama kota lain (contoh: pekanbaru, jakarta).`);
    const hasil = [];
    for (const kurir of ['jne', 'pos', 'tiki']) {
      try {
        const r = await tools.fetchJSON('https://api.rajaongkir.com/starter/cost', {
          method: 'POST',
          headers: { key: keyRaja, 'content-type': 'application/x-www-form-urlencoded' },
          body: `origin=${dari.city_id}&destination=${ke.city_id}&weight=${berat}&courier=${kurir}`
        }, 10000);
        const rr = r.json && r.json.rajaongkir && r.json.rajaongkir.results && r.json.rajaongkir.results[0];
        if (rr && rr.costs) {
          const termurah = rr.costs.map(c => ({ s: c.service, d: c.description, h: c.cost[0].value, e: c.cost[0].etd }))
            .sort((a, b) => a.h - b.h).slice(0, 2);
          termurah.forEach(t => hasil.push(`• ${rr.name} ${t.s}: *${rp(t.h)}* (${t.e || '?'} hari)`));
        }
      } catch (_) { /* kurir ini gagal, lanjut */ }
    }
    if (!hasil.length) return m.reply('📦 RajaOngkir tidak mengembalikan tarif. Cek kuota harian akunmu (100 hit/hari).');
    return m.reply(`📦 *ONGKIR ASLI*\n${GARIS}\n` +
      `${dari.type} ${dari.city_name} → ${ke.type} ${ke.city_name}\nBerat: ${num(berat / 1000, 2)} kg\n\n` +
      hasil.join('\n') + `\n\nSumber: RajaOngkir Starter · tarif bisa beda di aplikasi kurir.`);
  } catch (e) {
    return m.reply(`😵 Gagal ambil ongkir: ${e.message}`);
  }
}, 'pekanbaru jakarta 1000');

module.exports = { category: 'tools', commands, __jumlah: Object.keys(commands).length };
