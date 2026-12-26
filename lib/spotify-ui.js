'use strict';
/* ============================================================================
 * SPOTIFY-UI — kartu bergaya "mini app Spotify" di dalam chat, mengikuti
 * referensi video @rixxcode (UI baru: layar Cari → Now Playing → Lirik).
 *
 * Tiga layar:
 *   layarCari({ kueri, hasil })          → layar awal / kosong
 *   layarPutar({ lagu, hasil, progres }) → now playing (sampul besar + kontrol)
 *   layarLirik({ lagu, baris, aktif })   → lirik tersinkron
 *
 * Semua digambar dengan SVG → JPEG (sharp). Ikon dibuat sebagai vektor, bukan
 * emoji, supaya tampil sama di semua server. Sampul album dipakai sebagai latar
 * blur, persis seperti referensi.
 * ========================================================================== */

const W = 720;                 // lebar kartu
const PAD = 34;                // padding dalam
const HIJAU = '#1ed760';
const HIJAU_GELAP = '#0f8f3e';
const PUTIH = '#ffffff';
const ABU = '#9a9a9a';
const ABU_GELAP = '#6d6d6d';
const KARTU = '#141414';
const FONT = "Liberation Sans, DejaVu Sans, Noto Sans, sans-serif";

/* ------------------------------ perkakas teks ----------------------------- */
/** perkiraan lebar teks (cukup akurat untuk Liberation Sans) */
const lebar = (teks, ukuran, tebal = false) => String(teks).length * ukuran * (tebal ? 0.56 : 0.52);

/** potong teks jadi beberapa baris sesuai lebar maksimum */
function bungkus(teks, maksPx, ukuran, tebal = false) {
  const kata = String(teks || '').split(/\s+/).filter(Boolean);
  const baris = [];
  let kini = '';
  for (const k of kata) {
    const coba = kini ? `${kini} ${k}` : k;
    if (lebar(coba, ukuran, tebal) > maksPx && kini) { baris.push(kini); kini = k; } else kini = coba;
  }
  if (kini) baris.push(kini);
  return baris;
}

const esc = (t) => String(t == null ? '' : t)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&apos;');

const detikKeWaktu = (d) => {
  const n = Math.max(0, Math.round(Number(d) || 0));
  return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
};

/** "3:33" → 213 detik */
const waktuKeDetik = (t) => {
  const m = String(t || '').match(/(\d+):(\d+)/);
  return m ? parseInt(m[1], 10) * 60 + parseInt(m[2], 10) : 0;
};

/* --------------------------------- ikon ---------------------------------- */
const ikon = {
  /* lingkaran hijau dengan segitiga play (logo) */
  logo: (x, y, r) => `
    <circle cx="${x}" cy="${y}" r="${r}" fill="${HIJAU}"/>
    <path d="M ${x - r * 0.28} ${y - r * 0.42} L ${x + r * 0.46} ${y} L ${x - r * 0.28} ${y + r * 0.42} Z" fill="#04120a"/>`,
  cari: (x, y, s, warna = ABU) => `
    <g stroke="${warna}" stroke-width="${s * 0.16}" fill="none" stroke-linecap="round">
      <circle cx="${x - s * 0.12}" cy="${y - s * 0.12}" r="${s * 0.42}"/>
      <line x1="${x + s * 0.2}" y1="${y + s * 0.2}" x2="${x + s * 0.55}" y2="${y + s * 0.55}"/>
    </g>`,
  mic: (x, y, s, warna = ABU) => `
    <g stroke="${warna}" stroke-width="${s * 0.15}" fill="none" stroke-linecap="round">
      <rect x="${x - s * 0.2}" y="${y - s * 0.55}" width="${s * 0.4}" height="${s * 0.7}" rx="${s * 0.2}"/>
      <path d="M ${x - s * 0.42} ${y - s * 0.02} a ${s * 0.42} ${s * 0.42} 0 0 0 ${s * 0.84} 0"/>
      <line x1="${x}" y1="${y + s * 0.42}" x2="${x}" y2="${y + s * 0.62}"/>
    </g>`,
  play: (x, y, s, warna = '#04120a') => `<path d="M ${x - s * 0.24} ${y - s * 0.36} L ${x + s * 0.38} ${y} L ${x - s * 0.24} ${y + s * 0.36} Z" fill="${warna}"/>`,
  jeda: (x, y, s, warna = '#04120a') => `
    <rect x="${x - s * 0.26}" y="${y - s * 0.34}" width="${s * 0.18}" height="${s * 0.68}" rx="2" fill="${warna}"/>
    <rect x="${x + s * 0.08}" y="${y - s * 0.34}" width="${s * 0.18}" height="${s * 0.68}" rx="2" fill="${warna}"/>`,
  sebelumnya: (x, y, s, warna = PUTIH) => `
    <rect x="${x - s * 0.42}" y="${y - s * 0.32}" width="${s * 0.1}" height="${s * 0.64}" rx="2" fill="${warna}"/>
    <path d="M ${x + s * 0.3} ${y - s * 0.32} L ${x - s * 0.26} ${y} L ${x + s * 0.3} ${y + s * 0.32} Z" fill="${warna}"/>`,
  berikutnya: (x, y, s, warna = PUTIH) => `
    <rect x="${x + s * 0.32}" y="${y - s * 0.32}" width="${s * 0.1}" height="${s * 0.64}" rx="2" fill="${warna}"/>
    <path d="M ${x - s * 0.3} ${y - s * 0.32} L ${x + s * 0.26} ${y} L ${x - s * 0.3} ${y + s * 0.32} Z" fill="${warna}"/>`,
  acak: (x, y, s, warna = ABU) => `
    <g stroke="${warna}" stroke-width="${s * 0.12}" fill="none" stroke-linecap="round">
      <path d="M ${x - s * 0.4} ${y - s * 0.24} h ${s * 0.28} l ${s * 0.5} ${s * 0.48} h ${s * 0.14}"/>
      <path d="M ${x - s * 0.4} ${y + s * 0.24} h ${s * 0.28} l ${s * 0.22} -${s * 0.2}"/>
      <path d="M ${x + s * 0.34} ${y - s * 0.34} l ${s * 0.12} ${s * 0.1} l -${s * 0.12} ${s * 0.1}"/>
      <path d="M ${x + s * 0.34} ${y + s * 0.14} l ${s * 0.12} ${s * 0.1} l -${s * 0.12} ${s * 0.1}"/>
    </g>`,
  ulang: (x, y, s, warna = ABU) => `
    <g stroke="${warna}" stroke-width="${s * 0.12}" fill="none" stroke-linecap="round">
      <path d="M ${x - s * 0.34} ${y + s * 0.14} a ${s * 0.34} ${s * 0.34} 0 1 1 ${s * 0.16} ${s * 0.28}"/>
      <path d="M ${x - s * 0.44} ${y - s * 0.02} l ${s * 0.1} ${s * 0.16} l ${s * 0.16} -${s * 0.1}"/>
    </g>`,
  simpan: (x, y, s, warna = ABU) => `
    <path d="M ${x - s * 0.26} ${y - s * 0.4} h ${s * 0.52} v ${s * 0.84} l -${s * 0.26} -${s * 0.22} l -${s * 0.26} ${s * 0.22} Z"
          fill="none" stroke="${warna}" stroke-width="${s * 0.1}" stroke-linejoin="round"/>`,
  kembali: (x, y, s, warna = PUTIH) => `
    <path d="M ${x + s * 0.2} ${y - s * 0.36} L ${x - s * 0.2} ${y} L ${x + s * 0.2} ${y + s * 0.36}"
          fill="none" stroke="${warna}" stroke-width="${s * 0.14}" stroke-linecap="round" stroke-linejoin="round"/>`,
  nota: (x, y, s, warna = HIJAU) => `
    <g fill="${warna}">
      <circle cx="${x - s * 0.18}" cy="${y + s * 0.28}" r="${s * 0.2}"/>
      <rect x="${x}" y="${y - s * 0.5}" width="${s * 0.1}" height="${s * 0.78}" rx="2"/>
      <path d="M ${x} ${y - s * 0.5} q ${s * 0.42} ${s * 0.1} ${s * 0.34} ${s * 0.38} l -${s * 0.12} 0 q 0 -${s * 0.2} -${s * 0.22} -${s * 0.26} Z"/>
    </g>`,
};

/* --------------------------- ambil gambar (URL) ---------------------------
 * PENTING: `sharp()` bawaan TIDAK bisa mengambil gambar dari URL (libvips di
 * server tanpa dukungan curl) — akibatnya sampul & latar blur hilang dan
 * kartunya jadi kotak hitam kosong (user menyebutnya "cuma foto").
 * Jadi URL diunduh dulu ke Buffer, disimpan sementara (cache 10 menit).
 */
const cacheGambar = new Map();
async function ambilGambar(src) {
  if (!src) return null;
  if (Buffer.isBuffer(src)) return src;
  const kunci = String(src);
  const simpan = cacheGambar.get(kunci);
  if (simpan && Date.now() - simpan.waktu < 10 * 60 * 1000) return simpan.buf;
  if (/^data:/i.test(kunci)) {
    const b = Buffer.from(kunci.split(',')[1] || '', 'base64');
    return b.length ? b : null;
  }
  if (!/^https?:\/\//i.test(kunci)) {
    try { return require('fs').readFileSync(kunci); } catch (_) { return null; }
  }
  try {
    const r = await fetch(kunci, {
      headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'image/*' },
      signal: AbortSignal.timeout(12000),
    });
    if (!r.ok) return null;
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length < 200) return null;
    cacheGambar.set(kunci, { buf, waktu: Date.now() });
    if (cacheGambar.size > 40) cacheGambar.delete(cacheGambar.keys().next().value);
    return buf;
  } catch (_) { return null; }
}

/* ------------------------------- latar blur ------------------------------- */
async function latarBlur(sampul, w, h) {
  if (!sampul) {
    return `<rect x="0" y="0" width="${w}" height="${h}" fill="#0a0a0a"/>
      <rect x="0" y="0" width="${w}" height="${h}" fill="url(#redup)"/>`;
  }
  try {
    const sharp = require('sharp');
    const bahan = await ambilGambar(sampul);
    if (!bahan) throw new Error('gambar kosong');
    const buf = await sharp(bahan)
      .resize(w, h, { fit: 'cover' })
      .blur(34)
      .modulate({ brightness: 0.42, saturation: 1.15 })
      .jpeg({ quality: 70 })
      .toBuffer();
    return `<image x="0" y="0" width="${w}" height="${h}" href="data:image/jpeg;base64,${buf.toString('base64')}" preserveAspectRatio="xMidYMid slice"/>
      <rect x="0" y="0" width="${w}" height="${h}" fill="#050505" opacity="0.35"/>`;
  } catch (_) {
    return `<rect x="0" y="0" width="${w}" height="${h}" fill="#0a0a0a"/>`;
  }
}

/* --------------------------------- header -------------------------------- */
function header(judulKecil = 'SPOTIFY LIVE', judulBesar = 'Cari & Denger Bareng') {
  return `
    ${ikon.logo(PAD + 26, 64, 26)}
    <text x="${PAD + 74}" y="50" font-family="${FONT}" font-size="15" letter-spacing="2.4" fill="${ABU}">${esc(judulKecil)}</text>
    <text x="${PAD + 74}" y="78" font-family="${FONT}" font-size="26" font-weight="bold" fill="${PUTIH}">${esc(judulBesar)}</text>
    ${ikon.simpan(W - PAD - 18, 60, 40, '#cfcfcf')}`;
}

/* ------------------------------ navigasi bawah ---------------------------- */
function navigasiBawah(y, aktif = 'home') {
  const tengahKiri = W * 0.32;
  const tengahKanan = W * 0.68;
  const hijauAktif = aktif === 'home';
  return `
    <line x1="${PAD}" y1="${y - 26}" x2="${W - PAD}" y2="${y - 26}" stroke="#ffffff" stroke-opacity="0.08"/>
    ${ikon.cari(tengahKiri, y + 2, 34, hijauAktif ? PUTIH : ABU_GELAP)}
    <text x="${tengahKiri}" y="${y + 40}" font-family="${FONT}" font-size="17" text-anchor="middle" fill="${hijauAktif ? PUTIH : ABU_GELAP}">Home</text>
    ${hijauAktif ? `<rect x="${tengahKiri - 22}" y="${y + 52}" width="44" height="4" rx="2" fill="${HIJAU}"/>` : ''}
    ${ikon.mic(tengahKanan, y + 2, 34, !hijauAktif ? PUTIH : ABU_GELAP)}
    <text x="${tengahKanan}" y="${y + 40}" font-family="${FONT}" font-size="17" text-anchor="middle" fill="${!hijauAktif ? PUTIH : ABU_GELAP}">Lirik</text>
    ${!hijauAktif ? `<rect x="${tengahKanan - 22}" y="${y + 52}" width="44" height="4" rx="2" fill="${HIJAU}"/>` : ''}`;
}

/* --------------------------- mini player (bawah) -------------------------- */
async function miniPlayer(y, { judul, sampul, diputar = false, sub = '' }) {
  const tinggi = 92;
  let thumb = '';
  if (sampul) {
    try {
      const sharp = require('sharp');
      const bahan = await ambilGambar(sampul);
      if (!bahan) throw new Error('gambar kosong');
      const t = await sharp(bahan).resize(64, 64, { fit: 'cover' }).jpeg({ quality: 82 }).toBuffer();
      thumb = `<image x="${PAD + 12}" y="${y + (tinggi - 64) / 2}" width="64" height="64" rx="8" href="data:image/jpeg;base64,${t.toString('base64')}"/>`;
    } catch (_) {}
  }
  return `
    <rect x="${PAD}" y="${y}" width="${W - PAD * 2}" height="${tinggi}" rx="16" fill="#1a1a1a"/>
    ${thumb || ikon.nota(PAD + 44, y + tinggi / 2, 34, HIJAU)}
    <text x="${PAD + (thumb ? 92 : 84)}" y="${y + (sub ? 40 : 52)}" font-family="${FONT}" font-size="19" font-weight="bold" fill="${PUTIH}">${esc(judul || 'Belum diputar')}</text>
    ${sub ? `<text x="${PAD + (thumb ? 92 : 84)}" y="${y + 64}" font-family="${FONT}" font-size="15" fill="${ABU}">${esc(sub)}</text>` : ''}
    <circle cx="${W - PAD - 44}" cy="${y + tinggi / 2}" r="26" fill="${PUTIH}"/>
    ${diputar ? ikon.jeda(W - PAD - 44, y + tinggi / 2, 34) : ikon.play(W - PAD - 44, y + tinggi / 2, 34)}`;
}

/* --------------------------------- tangkap -------------------------------- */
async function render(svg, tinggi) {
  const sharp = require('sharp');
  return sharp(Buffer.from(svg))
    .jpeg({ quality: 90, chromaSubsampling: '4:4:4' })
    .toBuffer();
}

/* ============================== LAYAR 1: CARI ============================ */
async function layarCari({ kueri = '', jumlah = 0, catatan = '' } = {}) {
  const H = 1120;
  const svg = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="redup" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#151515"/><stop offset="1" stop-color="#050505"/>
      </linearGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="#050505"/>
    ${header()}

    <!-- kolom pencarian -->
    <rect x="${PAD}" y="128" width="${W - PAD * 2 - 132}" height="76" rx="38" fill="${PUTIH}"/>
    ${ikon.cari(PAD + 44, 166, 36, '#2a2a2a')}
    <text x="${PAD + 78}" y="176" font-family="${FONT}" font-size="23" fill="#1d1d1d">${esc(kueri || 'Cari lagu...')}</text>
    ${kueri ? `<g stroke="#8a8a8a" stroke-width="3.4" stroke-linecap="round">
        <line x1="${W - PAD - 196}" y1="152" x2="${W - PAD - 176}" y2="172"/>
        <line x1="${W - PAD - 176}" y1="152" x2="${W - PAD - 196}" y2="172"/></g>` : ''}
    <rect x="${W - PAD - 116}" y="128" width="116" height="76" rx="38" fill="${PUTIH}"/>
    <text x="${W - PAD - 58}" y="176" font-family="${FONT}" font-size="23" font-weight="bold" text-anchor="middle" fill="#111">Cari</text>

    <text x="${W / 2}" y="246" font-family="${FONT}" font-size="18" text-anchor="middle" fill="${HIJAU}">${esc(catatan || 'Ketik judul lagu, artis, atau tautan di atas.')}</text>

    <!-- ikon besar kosong -->
    <circle cx="${W / 2}" cy="392" r="62" fill="#191919"/>
    ${ikon.nota(W / 2, 392, 66, HIJAU)}

    <text x="${W / 2}" y="512" font-family="${FONT}" font-size="27" font-weight="bold" text-anchor="middle" fill="${PUTIH}">${esc('Lagu apa yang mau kamu dengerin?')}</text>
    ${bungkus('Ketik judul lagu, nama artis, atau tempelkan tautan Spotify di kolom atas — 10 hasil terbaik langsung muncul. Ketuk lagunya buat putar, atau tekan Lirik di bawah untuk liriknya.', W - PAD * 2 - 30, 18)
      .map((b, i) => `<text x="${W / 2}" y="${560 + i * 30}" font-family="${FONT}" font-size="18" text-anchor="middle" fill="${ABU}">${esc(b)}</text>`).join('')}

    <g transform="translate(${PAD + 8}, 726)">
      ${ikon.play(14, 0, 26, HIJAU)}
      ${bungkus('Mau denger bareng teman? Buat room, lalu bagikan tautan room-nya.', W - PAD * 2 - 60, 16)
        .map((b, i) => `<text x="36" y="${6 + i * 24}" font-family="${FONT}" font-size="16" fill="${ABU_GELAP}">${esc(b)}</text>`).join('')}
    </g>

    ${await miniPlayer(H - 236, { judul: 'Belum diputar', sub: jumlah ? `${jumlah} hasil siap diputar` : 'Cari lagu dulu biar hidup' })}
    ${navigasiBawah(H - 96, 'home')}
  </svg>`;
  return render(svg, H);
}

/* ========================= LAYAR 2: NOW PLAYING ========================== */
async function layarPutar({ lagu = {}, jumlah = 0, progres = 0, durasi = 0 } = {}) {
  const H = 1240;
  const judul = lagu.judul || 'Tanpa judul';
  const artis = lagu.artis || '';
  const total = durasi || waktuKeDetik(lagu.menit) || 0;
  const sekarang = Math.max(0, Math.min(progres, total));
  let sampulTag = '';
  if (lagu.sampul) {
    try {
      const sharp = require('sharp');
      const bahan = await ambilGambar(lagu.sampul);
      if (!bahan) throw new Error('gambar kosong');
      const s = await sharp(bahan).resize(430, 430, { fit: 'cover' }).jpeg({ quality: 90 }).toBuffer();
      sampulTag = `<image x="${(W - 430) / 2}" y="196" width="430" height="430" rx="14" href="data:image/jpeg;base64,${s.toString('base64')}"/>`;
    } catch (_) {}
  }

  const svg = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
    ${await latarBlur(lagu.sampul, W, H)}
    ${header()}

    ${sampulTag}
    ${ikon.kembali(PAD + 14, 300, 32, '#ffffffcc')}

    <text x="${PAD}" y="700" font-family="${FONT}" font-size="34" font-weight="bold" fill="${PUTIH}">${esc(judul)}</text>
    <text x="${PAD}" y="736" font-family="${FONT}" font-size="21" fill="${ABU}">${esc(artis)}</text>

    <!-- progres -->
    <text x="${PAD}" y="782" font-family="${FONT}" font-size="15" fill="${ABU}">${detikKeWaktu(sekarang)}</text>
    <text x="${W - PAD}" y="782" font-family="${FONT}" font-size="15" text-anchor="end" fill="${ABU}">${detikKeWaktu(total)}</text>
    <rect x="${PAD}" y="804" width="${W - PAD * 2}" height="4" rx="2" fill="#ffffff" opacity="0.26"/>
    <rect x="${PAD}" y="804" width="${Math.max(3, (total ? sekarang / total : 0) * (W - PAD * 2))}" height="4" rx="2" fill="${PUTIH}"/>
    <circle cx="${PAD + (total ? sekarang / total : 0) * (W - PAD * 2)}" cy="806" r="7" fill="${PUTIH}"/>

    <!-- kontrol -->
    ${ikon.acak(PAD + 30, 886, 34, ABU)}
    ${ikon.sebelumnya(W / 2 - 108, 886, 44, PUTIH)}
    <circle cx="${W / 2}" cy="886" r="46" fill="${PUTIH}"/>
    ${ikon.jeda(W / 2, 886, 52, '#0a0a0a')}
    ${ikon.berikutnya(W / 2 + 108, 886, 44, PUTIH)}
    ${ikon.ulang(W - PAD - 30, 886, 34, ABU)}

    <text x="${W / 2}" y="972" font-family="${FONT}" font-size="17" text-anchor="middle" fill="${HIJAU}">${esc(jumlah ? `${jumlah} hasil ditemukan · ketuk lagu untuk memulai` : 'Powered by Spotify')}</text>

    ${await miniPlayer(H - 250, { judul, sampul: lagu.sampul, diputar: true, sub: artis })}
    ${navigasiBawah(H - 96, 'home')}
  </svg>`;
  return render(svg, H);
}

/* ============================== LAYAR 3: LIRIK =========================== */
async function layarLirik({ lagu = {}, baris = [], aktif = 0, offset = 0 } = {}) {
  const isi = (baris || []).filter(Boolean).slice(0, 40);
  const mulai = Math.max(0, aktif - 3);
  const tampil = isi.slice(mulai, mulai + 9);
  const H = Math.max(980, 520 + tampil.length * 62 + 250);
  const svg = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
    ${await latarBlur(lagu.sampul, W, H)}
    ${header()}

    <text x="${PAD}" y="196" font-family="${FONT}" font-size="32" font-weight="bold" fill="${PUTIH}">Lirik</text>
    <text x="${PAD}" y="234" font-family="${FONT}" font-size="18" fill="${ABU}">'${esc((lagu.judul || '').toLowerCase())}' · ${esc(lagu.artis || '')}</text>

    <!-- chip waktu -->
    <g>
      <rect x="${PAD}" y="262" width="104" height="38" rx="19" fill="#1e1e1e"/>
      <text x="${PAD + 52}" y="287" font-family="${FONT}" font-size="16" text-anchor="middle" fill="${ABU}">−1 dtk</text>
      <rect x="${PAD + 116}" y="262" width="128" height="38" rx="19" fill="${PUTIH}"/>
      <text x="${PAD + 180}" y="287" font-family="${FONT}" font-size="16" font-weight="bold" text-anchor="middle" fill="#111">tim pas</text>
      <rect x="${PAD + 256}" y="262" width="104" height="38" rx="19" fill="#1e1e1e"/>
      <text x="${PAD + 308}" y="287" font-family="${FONT}" font-size="16" text-anchor="middle" fill="${ABU}">+1 dtk</text>
      ${offset ? `<text x="${PAD + 384}" y="287" font-family="${FONT}" font-size="15" fill="${HIJAU}">geser ${offset > 0 ? '+' : ''}${offset} dtk</text>` : ''}
    </g>

    ${tampil.length
      ? tampil.map((b, i) => {
          const posisi = mulai + i;
          const kini = posisi === aktif;
          const warna = kini ? PUTIH : (Math.abs(posisi - aktif) === 1 ? '#a5a5a5' : '#6a6a6a');
          const ukuran = kini ? 27 : 23;
          const baris2 = bungkus(b, W - PAD * 2, ukuran, kini);
          return baris2.map((x, j) => `<text x="${PAD}" y="${346 + i * 62 + j * 32}" font-family="${FONT}" font-size="${ukuran}" font-weight="${kini ? 'bold' : 'normal'}" fill="${warna}">${esc(x)}</text>`).join('');
        }).join('')
      : `<text x="${PAD}" y="380" font-family="${FONT}" font-size="21" fill="${ABU}">Lirik belum tersedia untuk lagu ini.</text>`}

    ${await miniPlayer(H - 250, { judul: lagu.judul || 'Belum diputar', sampul: lagu.sampul, diputar: true, sub: lagu.artis || '' })}
    ${navigasiBawah(H - 96, 'lirik')}
  </svg>`;
  return render(svg, H);
}

/* helper sinkron lirik: pilih baris yang sedang dinyanyikan */
function barisAktif(baris, detik) {
  if (!Array.isArray(baris) || !baris.length) return 0;
  for (let i = baris.length - 1; i >= 0; i--) {
    if (baris[i] && baris[i].t != null && detik >= baris[i].t) return i;
  }
  return 0;
}

module.exports = {
  ambilGambar, layarCari, layarPutar, layarLirik, barisAktif, waktuKeDetik, detikKeWaktu, W };
