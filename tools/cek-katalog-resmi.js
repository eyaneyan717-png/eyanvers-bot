'use strict';
/* ============================================================================
 * CEK KATALOG RESMI — bandingkan hermes-pack/katalog-resmi.json dengan
 * dokumentasi resmi Hermes di internet.
 *
 * Kenapa: katalog itu salinan manual. Uji ini memastikan tidak ada salah tulis,
 * nama hilang, atau kategori keliru.
 *
 * Cara kerja: ambil halaman dokumentasi, ambil semua tautan skill
 *   /docs/user-guide/skills/optional/<kategori>/<kategori>-<nama>
 *   /docs/user-guide/skills/bundled/<kategori>/<kategori>-<nama>
 * lalu bandingkan himpunan (kategori, nama) dengan berkas JSON.
 *
 * Pemakaian:
 *   node tools/cek-katalog-resmi.js           # bandingkan
 *   node tools/cek-katalog-resmi.js --tulis   # timpa JSON dengan data resmi
 *
 * Tanpa jaringan: berhenti dengan kode 0 dan pesan jelas (bukan gagal palsu).
 * ========================================================================== */
const fs = require('fs');
const path = require('path');
const kat = require('../lib/katalog-hermes');

const TULIS = process.argv.includes('--tulis');
const SUMBER = {
  bundled: 'https://hermesagent.com/docs/reference/skills-catalog',
  optional: 'https://hermesagent.com/docs/reference/optional-skills-catalog',
};
const garis = '='.repeat(66);

function turunkan(html) {
  const hasil = { bundled: new Map(), optional: new Map() };
  /* ambil dulu bentuk mentah /docs/user-guide/skills/<jenis>/<kategori>/<slug>,
     lalu buang awalan "<kategori>-" dari slug. (Regex greedy sebelumnya salah
     memotong slug seperti autonomous-ai-agents-agent-merge-conflict-arbiter.) */
  const pola = /\/docs\/user-guide\/skills\/(bundled|optional)\/([a-z0-9-]+)\/([a-z0-9-]+)/g;
  let m;
  while ((m = pola.exec(html))) {
    const jenis = m[1];
    const kategori = m[2];
    const slug = m[3];
    const awalan = kategori + '-';
    const nama = slug.startsWith(awalan) ? slug.slice(awalan.length) : slug;
    if (!nama) continue;
    if (!hasil[jenis].has(kategori)) hasil[jenis].set(kategori, new Set());
    hasil[jenis].get(kategori).add(nama);
  }
  return hasil;
}

async function ambil(url) {
  const r = await fetch(url, {
    headers: { 'user-agent': 'eyanvers-bot/1.0 (cek katalog skill)' },
    signal: AbortSignal.timeout(30000),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status} untuk ${url}`);
  return r.text();
}

(async () => {
  let html;
  try {
    html = { bundled: await ambil(SUMBER.bundled), optional: await ambil(SUMBER.optional) };
  } catch (e) {
    console.log(garis);
    console.log(' CEK KATALOG: DILEWATI — tidak bisa menghubungi dokumentasi resmi');
    console.log(' alasan: ' + e.message);
    console.log(' (katalog lokal tetap dipakai; jalankan lagi saat ada jaringan)');
    console.log(garis);
    process.exit(0);
  }

  /* turunkan() selalu memeriksa kedua pola, jadi ambil irisan sesuai halaman */
  const resmi = {
    bundled: turunkan(html.bundled).bundled,
    optional: turunkan(html.optional).optional,
  };
  const lokal = kat.muatKatalog();

  console.log(garis);
  console.log(' BANDINGKAN KATALOG LOKAL vs DOKUMENTASI RESMI');
  console.log(garis);

  let gagal = 0;
  for (const jenis of ['bundled', 'optional']) {
    const lokalSet = new Map();
    /* dokumentasi memakai bentuk datar: <kategori>-<sub>-<nama> */
    const kunciLokal = (s) => (s.sub ? `${s.sub}-${s.nama}` : s.nama);
    for (const s of lokal[jenis]) {
      if (!lokalSet.has(s.kategori)) lokalSet.set(s.kategori, new Set());
      lokalSet.get(s.kategori).add(kunciLokal(s));
    }
    const resmiSet = resmi[jenis];

    const hilang = [];   // ada di resmi, tidak ada di lokal
    const lebih = [];    // ada di lokal, tidak ada di resmi
    const pindah = [];   // sama nama, beda kategori

    const semuaNama = (m) => {
      const peta = new Map();
      for (const [k, v] of m) for (const n of v) peta.set(n, k);
      return peta;
    };
    const petaLokal = semuaNama(lokalSet);
    const petaResmi = semuaNama(resmiSet);

    for (const [nama, kategori] of petaResmi) {
      if (!petaLokal.has(nama)) hilang.push(`${kategori}/${nama}`);
      else if (petaLokal.get(nama) !== kategori) pindah.push(`${nama}: lokal=${petaLokal.get(nama)} resmi=${kategori}`);
    }
    for (const [nama, kategori] of petaLokal) {
      if (!petaResmi.has(nama)) lebih.push(`${kategori}/${nama}`);
    }

    const totalResmi = petaResmi.size;
    const totalLokal = petaLokal.size;
    console.log(` ${jenis.padEnd(9)} lokal ${totalLokal} · resmi ${totalResmi} · ` +
      `hilang ${hilang.length} · lebih ${lebih.length} · beda kategori ${pindah.length}`);
    if (hilang.length) { gagal += hilang.length; console.log('   HILANG (ada di dokumentasi, tidak di katalog):'); console.log('     ' + hilang.slice(0, 15).join(', ')); }
    if (lebih.length) { gagal += lebih.length; console.log('   LEBIH (ada di katalog, tidak di dokumentasi):'); console.log('     ' + lebih.slice(0, 15).join(', ')); }
    if (pindah.length) { gagal += pindah.length; console.log('   BEDA KATEGORI:'); console.log('     ' + pindah.slice(0, 15).join('; ')); }

    if (TULIS) {
      /* tulis ulang dari data resmi, keterangan diambil dari katalog lokal bila ada */
      /* cocokkan dulu dengan entri lama (kunci datar) supaya sub-folder & ket
         tidak hilang; kalau benar-benar baru, pakai keterangan dari dokumentasi */
      const petaLama = new Map(lokal[jenis].map((s) => [(s.sub ? `${s.sub}-` : '') + s.nama, s]));
      const baru = [];
      for (const kategori of [...resmiSet.keys()].sort()) {
        for (const kunci of [...resmiSet.get(kategori)].sort()) {
          const lama = petaLama.get(kunci);
          const item = lama
            ? { ...lama }
            : { kategori, nama: kunci, ket: '(keterangan belum diambil — lihat dokumentasi resmi)' };
          item.kategori = kategori;
          item.pasang = jenis === 'bundled'
            ? 'sudah terpasang (bundled)'
            : `hermes skills install official/${kategori}/${item.sub ? item.sub + '/' : ''}${item.nama}`;
          item.id_resmi = jenis === 'bundled' ? undefined : `${kategori}/${item.sub ? item.sub + '/' : ''}${item.nama}`;
          if (!item.id_resmi) delete item.id_resmi;
          baru.push(item);
        }
      }
      lokal[jenis] = baru;
    }
  }

  if (TULIS) {
    lokal.jumlah = { bundled: lokal.bundled.length, optional: lokal.optional.length };
    lokal.diambil = new Date().toISOString().slice(0, 10);
    lokal.sumber = [SUMBER.bundled, SUMBER.optional,
      'https://hermesagent.com/docs/user-guide/features/skills'];
    fs.writeFileSync(kat.BERKAS_KATALOG, JSON.stringify(lokal, null, 1) + '\n');
    console.log('');
    console.log(' KATALOG DITULIS ULANG dari dokumentasi resmi:');
    console.log(`   bundled ${lokal.bundled.length} · opsional ${lokal.optional.length}`);
    console.log(' Perintah pasang ikut dibuat ulang (official/<kategori>/<nama>).');
  }

  console.log(garis);
  console.log(gagal === 0 ? ' HASIL: katalog lokal SAMA dengan dokumentasi resmi' : ` HASIL: ${gagal} perbedaan ditemukan`);
  console.log(garis);
  process.exit(TULIS ? 0 : (gagal ? 1 : 0));
})();
