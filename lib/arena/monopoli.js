'use strict';
/* ============================================================================
 * MESIN: MONOPOLI (2–4 pemain) versi ARENA
 *
 * Sebelumnya monopoli di repo ini hanya halaman HTML satu pemain. Sekarang
 * bot jadi bank + wasit: uang, sewa, pembelian, penjara, dan kebangkrutan
 * dihitung di server dan berlaku untuk semua pemain di grup.
 *
 *   lempar        lempar dadu & jalan (otomatis bayar sewa / dapat gaji)
 *   mp beli       beli properti yang kamu injak
 *   mp lewat      tidak membeli (properti tetap milik bank)
 *
 * Papan 20 kotak (versi ringkas tapi aturannya nyata): START, 8 properti,
 * 2 kesempatan, 2 pajak, penjara, bebas parkir, dan "masuk penjara".
 * Uang awal 1500. Bangkrut (uang < 0) = keluar. Sisa 1 pemain = menang.
 * ========================================================================== */

const KOTAK = [
  { nama: 'START', jenis: 'start' },
  { nama: 'Jakarta', jenis: 'properti', harga: 600, sewa: 60 },
  { nama: 'Kesempatan', jenis: 'kesempatan' },
  { nama: 'Bandung', jenis: 'properti', harga: 1000, sewa: 100 },
  { nama: 'Pajak', jenis: 'pajak', nilai: 150 },
  { nama: 'Penjara', jenis: 'penjara' },
  { nama: 'Surabaya', jenis: 'properti', harga: 1400, sewa: 140 },
  { nama: 'Bebas Parkir', jenis: 'bebas' },
  { nama: 'Bali', jenis: 'properti', harga: 1800, sewa: 180 },
  { nama: 'Masuk Penjara', jenis: 'masukpenjara' },
  { nama: 'Medan', jenis: 'properti', harga: 2000, sewa: 200 },
  { nama: 'Kesempatan', jenis: 'kesempatan' },
  { nama: 'Semarang', jenis: 'properti', harga: 2200, sewa: 220 },
  { nama: 'Pajak Mewah', jenis: 'pajak', nilai: 200 },
  { nama: 'Makassar', jenis: 'properti', harga: 2400, sewa: 240 },
  { nama: 'Bebas Parkir', jenis: 'bebas' },
  { nama: 'Yogyakarta', jenis: 'properti', harga: 2600, sewa: 260 },
  { nama: 'Kesempatan', jenis: 'kesempatan' },
  { nama: 'Palembang', jenis: 'properti', harga: 2800, sewa: 280 },
  { nama: 'Pajak Akhir', jenis: 'pajak', nilai: 250 },
];

const UANG_AWAL = 1500;
const GAJI = 200;
const DAFTAR_KESEMPATAN = [
  { teks: 'Kamu menang undian RT: +150', uang: 150 },
  { teks: 'Servis kendaraan: −120', uang: -120 },
  { teks: 'Kembali ke START dan terima gaji', keStart: true },
  { teks: 'Masuk penjara (1 giliran)', penjara: true },
  { teks: 'Dapat bonus proyek: +250', uang: 250 },
  { teks: 'Denda kebersihan: −80', uang: -80 },
];

module.exports = {
  id: 'monopoli',
  nama: 'Monopoli',
  emoji: '🏘️',
  min: 2,
  maks: 4,
  perintah: ['lempar', 'beli', 'lewat'],
  aturan: [
    'Lempar dadu untuk jalan; lewat START dapat gaji 200.',
    'Properti yang belum dimiliki bisa dibeli (*mp beli*) atau dilewati (*mp lewat*).',
    'Mendarat di properti orang lain = bayar sewa otomatis.',
    'Penjara = 1 giliran terlewat. Uang minus = bangkrut, keluar dari permainan.',
    'Sisa 1 pemain = menang (kalau sudah 40 putaran, pemenang = uang terbanyak).',
  ],

  buat(pemain) {
    return {
      uang: pemain.map(() => UANG_AWAL),
      posisi: pemain.map(() => 0),
      penjara: pemain.map(() => 0),
      keluar: pemain.map(() => false),
      pemilik: KOTAK.map(() => null),
      menungguBeli: null,      // {i, kotak} kalau pemain baru mendarat di properti kosong
      putaran: 0,
      langkah: 0,
    };
  },

  _penjara(state, i) {
    state.penjara[i] = 1;
    state.posisi[i] = 5;
  },

  aksi(state, i, input) {
    const jumlah = state.uang.length;
    const jenis = String((input && input.jenis) || 'lempar').toLowerCase();
    const log = [];

    if (state.menungguBeli != null && state.menungguBeli.i === i && jenis === 'lempar') {
      return { state, log: ['⏳ Selesaikan dulu: *mp beli* atau *mp lewat*.'], galat: true, giliranBerikut: i };
    }

    /* --- beli / lewat --- */
    if (jenis === 'beli' || jenis === 'lewat') {
      if (state.menungguBeli == null || state.menungguBeli.i !== i) {
        return { state, log: ['🚫 Tidak ada properti yang sedang ditawarkan.'], galat: true, giliranBerikut: i };
      }
      const k = state.menungguBeli.kotak;
      const kotak = KOTAK[k];
      state.menungguBeli = null;
      if (jenis === 'beli') {
        if (state.uang[i] < kotak.harga) {
          log.push(`💸 uang tidak cukup untuk membeli *${kotak.nama}* (butuh ${kotak.harga})`);
        } else {
          state.uang[i] -= kotak.harga;
          state.pemilik[k] = i;
          log.push(`🏠 *${kotak.nama}* dibeli ${kotak.harga} (sisa uang ${state.uang[i]})`);
        }
      } else {
        log.push(`🙅 tidak membeli *${kotak.nama}*`);
      }
      return { state, log, selesai: false, pemenang: null, giliranBerikut: this._berikut(state, i, jumlah) };
    }

    /* --- lempar dadu --- */
    const d = Number.isFinite(Number(input && input.dadu)) ? Number(input.dadu) : 1;
    state.langkah += 1;

    if (state.penjara[i] > 0) {
      state.penjara[i] = 0;
      log.push(`🔒 ${pemainNama(i)} masih di penjara — giliran ini hangus`);
      return { state, log, selesai: false, pemenang: null, giliranBerikut: this._berikut(state, i, jumlah) };
    }

    const posLama = state.posisi[i];
    let pos = (posLama + d) % KOTAK.length;
    if (pos < posLama) { state.uang[i] += GAJI; log.push(`💰 lewat START, gaji +${GAJI}`); }
    state.posisi[i] = pos;
    const kotak = KOTAK[pos];
    log.push(`🎲 dadu **${d}** → kotak ${pos} *${kotak.nama}*`);

    if (kotak.jenis === 'properti') {
      const pemilik = state.pemilik[pos];
      if (pemilik == null) {
        state.menungguBeli = { i, kotak: pos };
        log.push(`🏷️ belum ada pemilik — *mp beli* (${kotak.harga}) atau *mp lewat*`);
      } else if (pemilik === i) {
        log.push('🏠 ini propertimu sendiri, aman.');
      } else {
        const sewa = kotak.sewa;
        state.uang[i] -= sewa;
        state.uang[pemilik] += sewa;
        log.push(`💵 bayar sewa ${sewa} ke pemain ${pemilik + 1} (sisa uang ${state.uang[i]})`);
      }
    } else if (kotak.jenis === 'pajak') {
      state.uang[i] -= kotak.nilai;
      log.push(`🧾 pajak ${kotak.nilai} (sisa uang ${state.uang[i]})`);
    } else if (kotak.jenis === 'penjara') {
      log.push('🔒 mendarat di penjara — 1 giliran terlewat');
      state.penjara[i] = 1;
    } else if (kotak.jenis === 'masukpenjara') {
      log.push('🚔 masuk penjara!');
      this._penjara(state, i);
    } else if (kotak.jenis === 'kesempatan') {
      const kartu = DAFTAR_KESEMPATAN[Math.floor(state.langkah % DAFTAR_KESEMPATAN.length)];
      log.push(`🃏 Kesempatan: ${kartu.teks}`);
      if (kartu.uang) state.uang[i] += kartu.uang;
      if (kartu.keStart) { state.uang[i] += GAJI; state.posisi[i] = 0; }
      if (kartu.penjara) this._penjara(state, i);
    } else if (kotak.jenis === 'start') {
      state.uang[i] += GAJI;
      log.push(`💰 mendarat di START, +${GAJI}`);
    } else {
      log.push('😌 kotak aman, tidak ada efek.');
    }

    /* bangkrut */
    const bangkrut = [];
    state.uang.forEach((u, k) => {
      if (!state.keluar[k] && u < 0) {
        state.keluar[k] = true;
        bangkrut.push(k + 1);
      }
    });
    if (bangkrut.length) log.push(`💀 pemain ${bangkrut.join(', ')} bangkrut & keluar`);

    const hidup = state.keluar.map((v, k) => (v ? -1 : k)).filter((k) => k >= 0);
    if (hidup.length === 1) {
      return { state, log: [...log, `🏆 tinggal satu pemain`], selesai: true, pemenang: hidup[0], giliranBerikut: null };
    }
    state.putaran += 1;
    if (state.putaran >= 40 * jumlah) {
      let juara = hidup[0];
      for (const k of hidup) if (state.uang[k] > state.uang[juara]) juara = k;
      return {
        state, log: [...log, `⏱️ batas ${40 * jumlah} giliran tercapai — pemenang: uang terbanyak`],
        selesai: true, pemenang: juara, giliranBerikut: null,
      };
    }

    /* kalau pemain berikutnya bangkrut, lewati */
    let berikut = this._berikut(state, i, jumlah);
    let putar = 0;
    while (state.keluar[berikut] && putar < jumlah) { berikut = this._berikut(state, berikut, jumlah); putar += 1; }

    /* masih menunggu keputusan beli -> giliran tetap di pemain ini */
    if (state.menungguBeli != null) berikut = i;
    return { state, log, selesai: false, pemenang: null, giliranBerikut: berikut };
  },

  _berikut(state, i, jumlah) {
    let k = i;
    for (let n = 0; n < jumlah; n++) {
      k = (k + 1) % jumlah;
      if (!state.keluar[k]) return k;
    }
    return i;
  },

  lewat(state, i) {
    const jumlah = state.uang.length;
    state.menungguBeli = null;
    return { log: ['⏭️ lewat waktu, giliran berpindah'], giliranBerikut: this._berikut(state, i, jumlah) };
  },

  ringkas(state, pemain, i) {
    const baris = pemain.map((p, k) => {
      const tanda = state.keluar[k] ? '💀' : state.penjara[k] ? '🔒' : '';
      return `${k + 1}. ${p.nama}: 💰${state.uang[k]} · kotak ${state.posisi[k]} ${tanda}`;
    });
    const sekarang = pemain[i] ? pemain[i].nama : '-';
    const tunggu = state.menungguBeli != null && state.menungguBeli.i === i
      ? `\n🏷️ Kamu di *${KOTAK[state.menungguBeli.kotak].nama}* — *mp beli* (${KOTAK[state.menungguBeli.kotak].harga}) atau *mp lewat*` : '';
    return `🎯 Giliran *${sekarang}* — ketik *lempar*${tunggu}\n` + baris.join('\n');
  },

  papan(state, pemain, util) {
    const { esc } = util;
    let html = '<div class="monopoli">';
    KOTAK.forEach((k, n) => {
      const pemilik = state.pemilik[n];
      const warna = pemilik == null ? '#fdfaf1' : ['#2f6fe0', '#e33b3b', '#2f9e58', '#e0a72f'][pemilik];
      const isi = state.posisi.map((p, i) => (p === n && !state.keluar[i] ? `P${i + 1}` : '')).filter(Boolean).join(' ');
      html += `<span style="border-color:${warna}"><b>${n}</b>${esc(k.nama)}` +
        (k.jenis === 'properti' ? `<i>${k.harga}</i>` : '') +
        (isi ? `<u>${isi}</u>` : '') + '</span>';
    });
    html += '</div><div class="info" style="margin-top:10px">';
    pemain.forEach((p, k) => {
      html += `<span style="border-color:${['#2f6fe0', '#e33b3b', '#2f9e58', '#e0a72f'][k]}">${esc(p.nama)} · 💰${state.uang[k]}</span>`;
    });
    html += '</div>';
    return html;
  },

  KOTAK, UANG_AWAL, GAJI,
};

function pemainNama(i) { return `Pemain ${i + 1}`; }
