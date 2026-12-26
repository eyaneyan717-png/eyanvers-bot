'use strict';
/* ============================================================================
 * MABAR DINO — lari bareng di grup, wasitnya bot.
 *
 * Gaya main (mirip bot pembanding "mabar dino"):
 *   .mabar dino      → buka lobi (2–4 pemain)
 *   .mabar gabung    → teman ikut
 *   .mabar gas       → host mulai
 *   .lompat          → lompati rintangan (bisa berkali-kali per detik, dihitung sekali)
 *
 * Tiap ronde (±2,5 detik) bot mengirim satu rintangan:
 *   • yang sempat ketik .lompat  → skor +1
 *   • yang tidak                → nyawa −1 (mulai 3)
 * Selesai kalau ada yang skor 10 (juara) atau hanya satu pemain tersisa.
 * Semua keadaan dihitung di server, jadi tidak bisa diakali dari chat.
 * ========================================================================== */

const RONDE_MS = 2500;
const MAKS_PEMAIN = 4;
const MIN_PEMAIN = 2;
const NYAWA_AWAL = 3;
const SKOR_MENANG = 10;
const KEDALUWARSA = 5 * 60 * 1000;

const LOBI = new Map();        // chat -> lobi
let urut = 0;

const namaUnik = () => 'Pemain' + (++urut);

function buka(chat, jid, namaHost) {
  if (LOBI.has(chat)) {
    const l = LOBI.get(chat);
    if (l.status === 'main') return { error: 'Sedang ada game berjalan di chat ini.' };
    if (!l.pemain.some((p) => p.jid === jid)) return { error: 'Lobi sudah dibuka orang lain. Ketik *.mabar gabung* untuk ikut.' };
    return { error: 'Kamu sudah membuka lobi. Tunggu pemain lain, lalu *.mabar gas*.' };
  }
  const lobi = {
    chat, status: 'lobi', t: Date.now(), ronde: 0,
    pemain: [{ jid, nama: namaHost || namaUnik(), nyawa: NYAWA_AWAL, skor: 0, lompat: false }],
    timer: null,
  };
  LOBI.set(chat, lobi);
  return { lobi };
}

function gabung(chat, jid, nama) {
  const l = LOBI.get(chat);
  if (!l) return { error: 'Belum ada lobi. Buka dengan *.mabar dino*' };
  if (l.status !== 'lobi') return { error: 'Game sudah mulai, tunggu ronde berikutnya.' };
  if (l.pemain.some((p) => p.jid === jid)) return { error: 'Kamu sudah ikut di lobi ini.' };
  if (l.pemain.length >= MAKS_PEMAIN) return { error: `Lobi penuh (${MAKS_PEMAIN} pemain).` };
  l.pemain.push({ jid, nama: nama || namaUnik(), nyawa: NYAWA_AWAL, skor: 0, lompat: false });
  return { lobi: l };
}

function keluar(chat, jid) {
  const l = LOBI.get(chat);
  if (!l) return { error: 'Tidak ada lobi.' };
  if (l.status === 'main') return { error: 'Game sedang berjalan.' };
  l.pemain = l.pemain.filter((p) => p.jid !== jid);
  if (!l.pemain.length) { LOBI.delete(chat); return { batal: true }; }
  return { lobi: l };
}

/**
 * Mulai permainan.
 * @param {string} chat
 * @param {string} jid host
 * @param {(teks:string, selesai?:boolean)=>Promise<any>} kirim pengirim pesan ke grup
 */
async function mulai(chat, jid, kirim) {
  const l = LOBI.get(chat);
  if (!l) return { error: 'Belum ada lobi. Buka dengan *.mabar dino*' };
  if (l.status === 'main') return { error: 'Game sudah berjalan.' };
  if (l.pemain[0].jid !== jid) return { error: 'Hanya pembuka lobi yang bisa memulai.' };
  if (l.pemain.length < MIN_PEMAIN) return { error: `Butuh minimal ${MIN_PEMAIN} pemain. Tunggu temanmu *.mabar gabung*.` };

  l.status = 'main';
  l.ronde = 0;
  await kirim(`🦖 *MABAR DINO — MULAI!*\n\nPemain: ${l.pemain.map((p) => p.nama).join(', ')}\n` +
    `Tiap rintangan datang, ketik *.lompat* (jendela ${(RONDE_MS / 1000).toFixed(1)} detik).\n` +
    `Nyawa 3 · juara butuh skor ${SKOR_MENANG}.\n\nRintangan pertama…`);

  const jalan = async () => {
    const lobi = LOBI.get(chat);
    if (!lobi || lobi.status !== 'main') return;
    lobi.ronde += 1;

    const ambil = [];
    for (const p of lobi.pemain) {
      if (p.nyawa <= 0) continue;
      if (p.lompat) { p.skor += 1; p.lompat = false; ambil.push(`🦘 ${p.nama} lompat → skor ${p.skor}`); }
      else { p.nyawa -= 1; ambil.push(`💥 ${p.nama} kena rintangan → nyawa ${p.nyawa}`); }
    }
    const hidup = lobi.pemain.filter((p) => p.nyawa > 0);
    const juara = lobi.pemain.find((p) => p.skor >= SKOR_MENANG);

    if (juara || hidup.length <= 1) {
      lobi.status = 'selesai';
      const pemenang = juara || hidup[0] || lobi.pemain.slice().sort((a, b) => b.skor - a.skor)[0];
      const papan = lobi.pemain.slice().sort((a, b) => b.skor - a.skor || b.nyawa - a.nyawa)
        .map((p, i) => `${['🥇', '🥈', '🥉', '4️⃣'][i] || '•'} ${p.nama} — skor ${p.skor} · nyawa ${Math.max(0, p.nyawa)}`)
        .join('\n');
      clearTimeout(lobi.timer);
      LOBI.delete(chat);
      return kirim(
        `🏁 *MABAR DINO SELESAI*\n\n` +
        `🏆 Juara: *${pemenang.nama}* (skor ${pemenang.skor})\n\n${papan}\n\n` +
        `Main lagi: *.mabar dino*`
      );
    }

    await kirim(
      `🦖 *RINTANGAN ${lobi.ronde}* — ketik *.lompat*!\n\n${ambil.join('\n')}\n\n` +
      `⏱️ ${(RONDE_MS / 1000).toFixed(1)} detik…`
    );
    lobi.timer = setTimeout(jalan, RONDE_MS);
    if (typeof lobi.timer.unref === 'function') lobi.timer.unref();
  };

  l.timer = setTimeout(jalan, RONDE_MS);
  if (typeof l.timer.unref === 'function') l.timer.unref();
  return { mulai: true };
}

function lompat(chat, jid) {
  const l = LOBI.get(chat);
  if (!l) return { error: 'Belum ada game. Buka dengan *.mabar dino*' };
  if (l.status !== 'main') return { error: 'Game belum mulai.' };
  const p = l.pemain.find((x) => x.jid === jid);
  if (!p) return { error: 'Kamu tidak ikut di game ini.' };
  if (p.nyawa <= 0) return { error: 'Kamu sudah kalah, tunggu ronde berikutnya ya.' };
  if (p.lompat) return { sudah: true };
  p.lompat = true;
  return { ok: true, ronde: l.ronde };
}

const ambil = (chat) => LOBI.get(chat) || null;
const batal = (chat) => {
  const l = LOBI.get(chat);
  if (!l) return false;
  if (l.timer) clearTimeout(l.timer);
  LOBI.delete(chat);
  return true;
};

/* pembersih lobi menganggur */
const sapu = setInterval(() => {
  const kini = Date.now();
  for (const [chat, l] of LOBI) {
    if (l.status === 'lobi' && kini - l.t > KEDALUWARSA) {
      if (l.timer) clearTimeout(l.timer);
      LOBI.delete(chat);
    }
  }
}, 60 * 1000);
if (typeof sapu.unref === 'function') sapu.unref();

module.exports = { buka, gabung, keluar, mulai, lompat, ambil, batal, RONDE_MS, MAKS_PEMAIN, SKOR_MENANG, NYAWA_AWAL };
