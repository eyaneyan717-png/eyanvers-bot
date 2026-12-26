'use strict';
/* ============================================================================
 * PP COUPLE — potong SATU karya jadi dua potret yang benar-benar "pas".
 *
 * Keluhan owner: *"PP couple masih nggak pas"*. Kalau cuma dibagi dua di
 * tengah, hasilnya sering cuma potongan badan/hair, bukan wajah.
 *
 * Referensi (Pinterest "matching anime pfp", Hero.page): dua potret **close-up
 * wajah** dari satu lukisan, ukuran kepala sama besar, warna sama.
 *
 * Caranya di sini: gambar dibaca pikselnya (sharp), dicari **area berkulit**
 * (wajah) dengan masker warna + connected component, lalu tiap wajah dipotong
 * kotak dengan ukuran sama. Kalau deteksi gagal → jatuh ke potongan 0,30/0,70.
 * ========================================================================== */

const sharp = require('sharp');

/** Baca gambar kecil & kembalikan { data, w, h } RGB. */
async function pikselKecil(buf, lebar = 240) {
  const { data, info } = await sharp(buf)
    .resize({ width: lebar, withoutEnlargement: true })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}

/** Masker warna kulit (cocok untuk gaya anime terang). */
function maskerKulit(px) {
  const { data, w, h } = px;
  const mask = new Uint8Array(w * h);
  for (let i = 0, p = 0; i < data.length; i += 3, p++) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    if (r > 168 && g > 118 && b > 96 && r > g + 10 && g > b + 4 && r - b < 128) mask[p] = 1;
  }
  return mask;
}

/** Connected component → daftar kotak (bounding box) blob. */
function blob(mask, w, h) {
  const dilihat = new Uint8Array(w * h);
  const hasil = [];
  const tumpuk = new Int32Array(w * h);
  const minimal = Math.max(28, Math.round(w * h * 0.0035));
  for (let awal = 0; awal < mask.length; awal++) {
    if (!mask[awal] || dilihat[awal]) continue;
    let atas = tumpuk.length;
    tumpuk[--atas] = awal;
    dilihat[awal] = 1;
    let n = 0, x1 = w, x2 = 0, y1 = h, y2 = 0, jx = 0, jy = 0;
    while (atas < tumpuk.length) {
      const p = tumpuk[atas++];
      const x = p % w, y = (p - x) / w;
      n++; jx += x; jy += y;
      if (x < x1) x1 = x; if (x > x2) x2 = x;
      if (y < y1) y1 = y; if (y > y2) y2 = y;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const q = ny * w + nx;
          if (mask[q] && !dilihat[q]) { dilihat[q] = 1; tumpuk[--atas] = q; }
        }
      }
    }
    if (n >= minimal) {
      const lebar = x2 - x1 + 1, tinggi = y2 - y1 + 1;
      const nisbah = lebar / tinggi;
      const penuh = n / (lebar * tinggi);
      if (nisbah > 0.6 && nisbah < 1.7 && penuh > 0.42) {
        hasil.push({ n, x1, x2, y1, y2, cx: jx / n, cy: jy / n, lebar, tinggi, penuh });
      }
    }
  }
  return hasil.sort((a, b) => b.n - a.n);
}


/** Rasio piksel gelap (mata/alis/lip) di dalam kotak blob — pembeda wajah vs tangan. */
function rasioGelap(px, k) {
  const { data, w } = px;
  let gelap = 0, total = 0;
  for (let y = k.y1; y <= k.y2; y++) {
    for (let x = k.x1; x <= k.x2; x++) {
      const i = (y * w + x) * 3;
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      if (lum < 78) gelap++;
      total++;
    }
  }
  return total ? gelap / total : 0;
}

/**
 * Cari dua wajah di dalam karya couple.
 * @returns {Promise<Array<{cx:number,cy:number,skala:number}>|null>} koordinat relatif 0..1
 */
async function cariDuaWajah(buf) {
  const px = await pikselKecil(buf, 240);
  const kotak = blob(maskerKulit(px), px.w, px.h);
  if (!kotak.length) return null;
  /* ambil blob terbesar yang tidak tumpang tindih, maksimal dua */
  /* blob lebar = dua wajah berhimpit (karya couple yang berpelukan) → pecah */
  const dipecah = [];
  for (const k of kotak) {
    if (k.lebar > px.w * 0.26 && k.lebar < px.w * 0.62) {
      const separuh = Math.round(k.lebar * 0.30);
      dipecah.push({ ...k, cx: k.x1 + separuh, lebar: k.lebar * 0.5, n: k.n * 0.5 });
      dipecah.push({ ...k, cx: k.x2 - separuh, lebar: k.lebar * 0.5, n: k.n * 0.5 });
    }
  }
  const semuaKotak = kotak.concat(dipecah);

  /* hanya ambil kandidat yang masuk akal sebagai kepala */
  const calon = semuaKotak.filter((k) => {
    if (k.cy > px.h * 0.72) return false;                 // bukan wajah kalau di kaki
    const luas = (k.lebar * k.tinggi) / (px.w * px.h);
    if (luas <= 0.0022 || luas >= 0.14) return false;
    /* wajah selalu punya mata/alis/lip gelap; tangan & kaki hampir rata */
    const gelap = rasioGelap(px, k);
    k.gelap = gelap;
    return gelap > 0.018 && gelap < 0.42;
  });
  if (calon.length < 2) return null;

  const sisiDari = (k) => Math.min(0.62, Math.max(0.30, (k.lebar / px.w) * 2.6));
  const kotakPotong = (k) => {
    const sisi = sisiDari(k) * px.w;
    const cx = k.cx, cy = k.cy - sisi * 0.04;
    return { cx, cy, sisi: sisi / px.w, kiri: cx / px.w - sisi / px.w / 2, atas: cy / px.h - (sisi / px.h) * 0.5 };
  };

  let terbaik = null;
  for (let i = 0; i < calon.length; i++) {
    for (let j = i + 1; j < calon.length; j++) {
      const a = calon[i], b = calon[j];
      if (Math.abs(a.cx - b.cx) < px.w * 0.115) continue;   // wajah terlalu berdekatan
      if (Math.abs(a.cy - b.cy) > px.h * 0.30) continue;   // kepala harus sejajar
      const pa = kotakPotong(a), pb = kotakPotong(b);
      /* tiap potongan tidak boleh memuat wajah pasangannya */
      const memuat = (p, k) => Math.abs(k.cx / px.w - p.cx / px.w) < p.sisi * 0.55 &&
        Math.abs(k.cy / px.h - p.cy / px.h) < p.sisi * 0.55;
      if (memuat(pa, b) || memuat(pb, a)) continue;
      /* dua potongan tidak boleh hampir sama (itu tanda wajahnya sama) */
      if (Math.abs(pa.cx - pb.cx) < pa.sisi * 0.60) continue;
      const skor = a.n + b.n;
      if (!terbaik || skor > terbaik.skor) terbaik = { a, b, skor };
    }
  }
  if (!terbaik) return null;

  /* SKALA SERAGAM: dua potret wajib seukuran, kalau tidak terlihat "nggak pas" */
  const skalaSama = Math.min(0.62, Math.max(sisiDari(terbaik.a), sisiDari(terbaik.b)));
  return [terbaik.a, terbaik.b]
    .sort((x, y) => x.cx - y.cx)
    .map((k) => ({
      cx: k.cx / px.w,
      cy: (k.cy - skalaSama * px.w * 0.05) / px.h,
      skala: skalaSama,
    }));
}

/** Potong satu wajah jadi JPEG persegi. */
async function potong(buf, wajah, i, ukuran) {
  const meta = await sharp(buf).metadata();
  const sisi = Math.round(Math.min(meta.width, meta.height) * wajah.skala);
  const kiri = Math.round(wajah.cx * meta.width - sisi / 2);
  const atas = Math.round(wajah.cy * meta.height - sisi * 0.46);
  const jepit = (v, maks) => Math.max(0, Math.min(maks, v));
  const dasar = sharp(buf)
    .extract({
      left: jepit(kiri, meta.width - sisi),
      top: jepit(atas, meta.height - sisi),
      width: sisi,
      height: sisi,
    })
    .resize(ukuran, ukuran, { fit: 'cover', kernel: 'lanczos3' });
  /* sisi kanan dicerminkan supaya kedua tokoh saling memandang
     (ciri khas PP couple yang "pas") */
  if (i === 1) dasar.flop();
  return dasar.jpeg({ quality: 92 }).toBuffer();
}

/** Cadangan: potong karya jadi kiri & kanan, ambil bagian atas (kepala). */
async function potretSeparuh(buf, ukuran = 640) {
  const meta = await sharp(buf).metadata();
  const setengah = Math.round(meta.width / 2);
  const sisi = Math.min(setengah, meta.height);
  const atas = Math.max(0, Math.min(meta.height - sisi, Math.round(meta.height * 0.05)));
  const hasil = [];
  for (let i = 0; i < 2; i++) {
    const kiri = i === 0 ? 0 : meta.width - sisi;
    let p = sharp(buf).extract({ left: kiri, top: atas, width: sisi, height: sisi })
      .resize(ukuran, ukuran, { fit: 'cover', kernel: 'lanczos3' });
    if (i === 1) p = p.flop();
    hasil.push(await p.jpeg({ quality: 92 }).toBuffer());
  }
  return hasil;
}

/**
 * Periksa satu potret: harus ada SATU wajah dekat tengah.
 * Dipakai sebagai gerbang mutu — kalau gagal, karya dilewati dan bot cari
 * karya lain, supaya hasil tidak pernah "potongan badan/rambut".
 */
async function potretValid(jpeg, sisiUji = 200) {
  try {
    const px = await pikselKecil(jpeg, sisiUji);
    const kotak = blob(maskerKulit(px), px.w, px.h);
    const wajah = kotak
      .filter((k) => k.cy < px.h * 0.85 && (k.lebar * k.tinggi) / (px.w * px.h) > 0.004)
      .sort((a, b) => b.n - a.n);
    if (!wajah.length) return false;
    const terbesar = wajah[0];
    const dx = Math.abs(terbesar.cx / px.w - 0.5);
    const dy = Math.abs(terbesar.cy / px.h - 0.5);
    return dx < 0.34 && dy < 0.38;
  } catch (_) {
    return false;
  }
}

/**
 * Dua potret dari satu karya.
 * @param {Buffer} buf karya asli
 * @param {number} ukuran sisi potret (px)
 * @returns {Promise<Buffer[]|null>}
 */
async function potretDuo(buf, ukuran = 640) {
  /* 1. coba deteksi dua wajah */
  let cadangan = null;
  let wajah = null;
  try { wajah = await cariDuaWajah(buf); } catch (_) { wajah = null; }

  if (wajah) {
    const hasil = [];
    for (let i = 0; i < 2; i++) {
      const out = await potong(buf, wajah[i], i, ukuran);
      if (!out || out.length < 6000) { hasil.length = 0; break; }
      hasil.push(out);
    }
    if (hasil.length === 2) {
      const cek = await Promise.all(hasil.map((h) => potretValid(h)));
      if (cek[0] && cek[1]) return hasil;
      cadangan = hasil;                 // masih dipakai kalau jalur lain gagal
    }
  }

  /* 2. cadangan: kiri & kanan, ambil bagian kepala */
  try {
    const separuh = await potretSeparuh(buf, ukuran);
    const cek = await Promise.all(separuh.map((h) => potretValid(h)));
    if (cek[0] && cek[1]) return separuh;
  } catch (_) { /* lanjut */ }

  /* 3. jalur terakhir: bagi dua karya di 0,30 / 0,70 (selalu ada hasil) */
  if (cadangan) return cadangan;
  const fallback = [];
  for (let i = 0; i < 2; i++) {
    const out = await potong(buf, { cx: i ? 0.70 : 0.30, cy: 0.34, skala: 0.44 }, i, ukuran);
    if (!out) return null;
    fallback.push(out);
  }
  return fallback;
}

/** Diagnosa untuk penyetelan (bukan dipakai di produksi). */
async function diagnosa(buf) {
  const px = await pikselKecil(buf, 240);
  const semua = blob(maskerKulit(px), px.w, px.h);
  const calon = semua.filter((k) => {
    if (k.cy > px.h * 0.72) return false;
    const luas = (k.lebar * k.tinggi) / (px.w * px.h);
    if (luas <= 0.0022 || luas >= 0.14) return false;
    const d = rasioGelap(px, k);
    k.gelap = d;
    return d > 0.018 && d < 0.42;
  }).map((k) => ({ cx: +(k.cx / px.w).toFixed(2), cy: +(k.cy / px.h).toFixed(2),
    w: +(k.lebar / px.w).toFixed(2), h: +(k.tinggi / px.h).toFixed(2), gelap: +k.gelap.toFixed(3) }));
  return { blob: semua.length, calon, wajah: await cariDuaWajah(buf) };
}

module.exports = { diagnosa, potong, potretDuo, potretSeparuh, potretValid, cariDuaWajah, pikselKecil, maskerKulit, blob };
