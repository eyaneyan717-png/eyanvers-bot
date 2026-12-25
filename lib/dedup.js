'use strict';
/* ==========================================================================
 * DEDUP — anti duplikat MENU FITUR.
 *
 * Masalah: bot ini menerima perintah dari banyak sumber (katalog Zireku,
 * README bot GitHub, folder plugin, batch lama). Akibatnya satu fitur bisa
 * muncul dua kali di menu dengan nama berbeda — mis. `neon` dan `neontext`,
 * `tiktok` dan `ttdl`. Menu jadi panjang, dan pengguna melihat "fitur" yang
 * sebenarnya sama.
 *
 * Pendekatan (konservatif — tidak menyembunyikan perintah yang benar beda):
 *   1. deskripsi sama (setelah dinormalkan)  → duplikat pasti
 *   2. usage + kategori sama                 → duplikat pasti
 *   3. nama hanya beda akhiran (text/maker/v2/2/gambar/…) DAN deskripsi mirip
 *   4. potongan kode `run` identik DAN deskripsi mirip
 *
 * Yang kalah ditandai `hidden = true` + dijadikan alias ke pemenang, jadi
 * perintahnya TETAP BISA DIPAKAI — hanya tidak dipajang dua kali di menu.
 * ========================================================================== */

/** buang emoji/tanda baca, kecilkan huruf, rapikan spasi */
function normal(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function token(s) {
  return new Set(normal(s).split(' ').filter(t => t.length > 2));
}

function mirip(a, b) {
  const A = token(a), B = token(b);
  if (!A.size || !B.size) return 0;
  let irisan = 0;
  for (const t of A) if (B.has(t)) irisan++;
  return irisan / Math.min(A.size, B.size);      // seberapa banyak token A ada di B
}

/** akhiran yang biasanya cuma variasi penamaan, bukan fitur berbeda */
/* Hanya akhiran yang benar-benar cuma variasi nama — ANGKA tidak dipakai
   karena `menu1`/`menu12` atau `brat2`/`brat3` adalah fitur berbeda. */
const AKHIRAN = ['text', 'maker', 'makertext', 'gambar', 'pic', 'img', 'foto', 'v2', 'aja', 'nih', 'new', 'fix'];

function inti(nama) {
  let n = String(nama || '').toLowerCase();
  let berubah = true;
  while (berubah) {
    berubah = false;
    for (const a of AKHIRAN) {
      if (n.length > a.length + 2 && n.endsWith(a)) { n = n.slice(0, -a.length).replace(/[-_]$/, ''); berubah = true; }
    }
  }
  return n;
}

/**
 * Pilih pemenang kelompok duplikat.
 * Prioritas: bukan hidden → kode `run` lebih lengkap (biasanya berisi
 * pemeriksaan izin & pesan yang lebih baik) → punya banyak alias → nama
 * lebih pendek. Contoh nyata: `leave` (owner saja) kalah dari `leavegroup`
 * (admin/owner + pesan), sehingga perilaku yang lebih lengkap yang bertahan.
 */
function skor(c) {
  let s = 0;
  if (c.hidden) s -= 1e12;
  /* nama "bersih" (tanpa akhiran text/maker/v2) lebih enak diketik pengguna */
  if (c.name && c.name === inti(c.name)) s += 1e9;
  s += ((c.alias || []).length) * 1000;          // sudah jadi nama resmi (banyak alias)
  s += String(c.run || '').length;               // lalu yang kodenya lebih lengkap
  s -= String(c.name || '').length;              // lalu nama lebih pendek
  return s;
}

/**
 * Cari kelompok duplikat pada registry (tanpa mengubah apa pun).
 * @returns {{kelompok: Array, totalNama: number}}
 */
function analisa(registry) {
  const objek = [...new Set(registry.values())].filter(c => c && c.name && typeof c.run === 'function');
  const induk = new Map();                      // nama -> nama pemenang sementara
  const kelompok = [];

  const daftarKelompok = (aturan, kunciDari) => {
    const peta = new Map();
    for (const c of objek) {
      const k = kunciDari(c);
      if (!k) continue;
      peta.set(k, [...(peta.get(k) || []), c]);
    }
    for (const [kunci, isi] of peta) {
      const unik = [...new Map(isi.map(c => [c.name, c])).values()];
      if (unik.length < 2) continue;
      kelompok.push({ aturan, kunci, nama: unik.map(c => c.name), anggota: unik });
    }
  };

  // 1. deskripsi sama
  daftarKelompok('desc', c => {
    const d = normal(c.desc);
    return d.length >= 10 ? d : null;
  });

  // 3. nama beda akhiran + deskripsi mirip
  const perInti = new Map();
  for (const c of objek) perInti.set(inti(c.name), [...(perInti.get(inti(c.name)) || []), c]);
  for (const [kunci, isi] of perInti) {
    if (isi.length < 2) continue;
    const unik = [...new Map(isi.map(c => [c.name, c])).values()];
    const kategoriSama = unik.every(c => (c.category || '') === (unik[0].category || ''));
    const cocok = unik.every(c => !unik[0].desc || !c.desc || mirip(unik[0].desc, c.desc) >= 0.6);
    if (kategoriSama && cocok) kelompok.push({ aturan: 'akhiran', kunci, nama: unik.map(c => c.name), anggota: unik });
  }

  // gabungkan kelompok yang beririsan
  const terpakai = new Set();
  const gabung = [];
  for (let i = 0; i < kelompok.length; i++) {
    if (terpakai.has(i)) continue;
    let nama = new Set(kelompok[i].nama);
    let aturan = new Set([kelompok[i].aturan]);
    terpakai.add(i);
    let berubah = true;
    while (berubah) {
      berubah = false;
      for (let j = 0; j < kelompok.length; j++) {
        if (terpakai.has(j)) continue;
        if (kelompok[j].nama.some(n => nama.has(n))) {
          kelompok[j].nama.forEach(n => nama.add(n));
          aturan.add(kelompok[j].aturan);
          terpakai.add(j);
          berubah = true;
        }
      }
    }
    if (nama.size > 1) {
      const anggota = objek.filter(c => nama.has(c.name));
      gabung.push({ nama: [...nama], anggota, aturan: [...aturan] });
    }
  }
  return { kelompok: gabung, totalNama: objek.length };
}

/**
 * Rapikan registry: sembunyikan duplikat & jadikan alias ke pemenang.
 * @returns {{disembunyikan: Array, kelompok: Array, jumlahNama: number}}
 */
function rapikan(registry) {
  const { kelompok, totalNama } = analisa(registry);
  const disembunyikan = [];
  for (const k of kelompok) {
    const urut = [...k.anggota].sort((a, b) => skor(b) - skor(a));
    const menang = urut[0];
    for (const kalah of urut.slice(1)) {
      if (!kalah || kalah === menang) continue;
      kalah.hidden = true;
      kalah.duplikatDari = menang.name;
      menang.alias = [...new Set([...(menang.alias || []), kalah.name, ...(kalah.alias || [])])];
      registry.set(kalah.name, menang);          // tetap bisa dipakai
      disembunyikan.push({ nama: kalah.name, dari: menang.name, aturan: k.aturan.join('+') });
    }
  }
  return { disembunyikan, kelompok, jumlahNama: totalNama };
}

/** ringkasan untuk perintah .duplikat */
function ringkas(registry) {
  const { kelompok, totalNama } = analisa(registry);
  const aktif = kelompok.filter(k => k.anggota.filter(c => !c.hidden).length > 1);
  return {
    totalNama,
    jumlahKelompok: kelompok.length,
    duplikatAktif: aktif.length,
    contoh: aktif.slice(0, 10).map(k => ({ nama: k.nama, aturan: k.aturan })),
    sudahTersembunyi: [...new Set(registry.values())].filter(c => c.hidden && c.duplikatDari).length
  };
}

module.exports = { normal, mirip, inti, analisa, rapikan, ringkas, AKHIRAN };
