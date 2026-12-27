'use strict';
/* ============================================================================
 * MESIN: UNO DI ARENA (2–4 pemain, aturan resmi Mattel)
 *
 * Aturan & kartu TIDAK ditulis ulang: memakai `lib/uno2.js` (`buatDeck`,
 * `urai`, `namaKartu`, `namaKetik`, `parseKartu`, `bolehMain`) yang sudah
 * diuji terhadap instruction sheet Mattel. Yang baru: pembungkus giliran versi
 * arena supaya UNO ikut konsep lobi grup (wasit bot, papan HTML, batas waktu).
 *
 *   kartu merah5 / kartu +4 biru / kartu balik     → mainkan kartu
 *   ambil                                          → ambil 1 kartu
 *   warna biru                                     → tentukan warna wild
 *   uno                                            → bilang UNO (wajib saat sisa 1 kartu)
 *
 * Kartu tangan hanya terlihat oleh pemiliknya lewat DM (`pribadi`), grup cuma
 * melihat jumlah kartu — sama seperti UNO sungguhan.
 * ========================================================================== */

const uno = require('../uno2');
const util = require('./util');

const WARNA = uno.WARNA;

module.exports = {
  id: 'uno',
  nama: 'UNO',
  emoji: '🃏',
  min: 2,
  maks: 4,
  perintah: ['kartu', 'ambil', 'warna', 'uno'],
  aturan: [
    'Cocokkan warna atau angka/simbol; kartu Wild selalu boleh.',
    'Wild +4 hanya sah kalau tangan tidak punya kartu berwarna aktif.',
    '+2 / Skip / Reverse: pemain berikutnya menarik kartu & kehilangan giliran.',
    'Reverse dengan 2 pemain berlaku sebagai Skip.',
    'Sisa 1 kartu WAJIB ketik *uno* saat itu juga; lupa = kena 2 kartu.',
    'Tidak ada stacking (aturan resmi) — kartu diambil sesuai nilai kartunya.',
    'Kartu tangan dikirim ke DM masing-masing, grup hanya melihat jumlahnya.',
  ],

  buat(pemain) {
    const tumpukan = util.kocok(uno.buatDeck('classic'));
    /* kartu pembuka wajib kartu ANGKA (aturan resmi) */
    let pembuka = 'R0';
    const sisa = [];
    while (tumpukan.length) {
      const c = tumpukan.pop();
      if (/^[0-9]$/.test(uno.urai(c).nilai)) { pembuka = c; break; }
      sisa.unshift(c);
    }
    const tangan = pemain.map(() => {
      const t = [];
      for (let k = 0; k < 7; k++) {
        if (sisa.length) t.push(sisa.pop());
        else if (tumpukan.length) t.push(tumpukan.pop());
      }
      return t;
    });
    return {
      tumpukan: sisa.concat(tumpukan), buang: [pembuka], tangan,
      arah: 1, warnaAktif: uno.urai(pembuka).warna,
      menungguWarna: null, sebutUno: pemain.map(() => false),
      langkah: 0, warnaDipilih: null,
    };
  },

  /** kartu teratas di tumpukan buang */
  top(state) { return state.buang[state.buang.length - 1]; },

  _ambil(state, jumlah) {
    const hasil = [];
    for (let i = 0; i < jumlah; i++) {
      if (!state.tumpukan.length) {
        if (state.buang.length <= 1) break;
        const atas = state.buang.pop();
        state.tumpukan = util.kocok(state.buang);
        state.buang = [atas];
      }
      hasil.push(state.tumpukan.pop());
    }
    return hasil;
  },

  /** intip pemain berikutnya sesuai arah */
  _berikut(state, i, jumlah, langkah = 1) {
    return ((i + state.arah * langkah) % jumlah + jumlah) % jumlah;
  },

  aksi(state, i, input) {
    const jumlah = state.tangan.length;
    const jenis = String((input && input.jenis) || 'kartu').toLowerCase();
    const log = [];
    const gagal = (pesan) => ({ state, log: [pesan], galat: true, giliranBerikut: i });

    /* wajib pilih warna dulu kalau kartu wild sudah dimainkan */
    if (state.menungguWarna != null) {
      if (jenis !== 'warna' || state.menungguWarna !== i) {
        return gagal(`🎨 Tunggu *pemain ${state.menungguWarna + 1}* memilih warna wild dulu.`);
      }
      const pilih = String((input && input.nilai) || '').toLowerCase();
      if (!WARNA.includes(pilih)) return gagal('🎨 Pilih salah satu: *warna merah / kuning / hijau / biru*.');
      state.warnaAktif = pilih;
      state.menungguWarna = null;
      state.warnaDipilih = pilih;
      log.push(`🎨 warna aktif sekarang ${uno.EMOJI_WARNA[pilih]} *${pilih}*`);
      /* setelah memilih warna, giliran lanjut ke pemain berikutnya */
      const lanjut = state._lanjut != null ? state._lanjut : this._berikut(state, i, jumlah);
      state._lanjut = null;
      return { state, log, selesai: false, pemenang: null, giliranBerikut: lanjut };
    }

    /* ---- penalti lupa bilang UNO (diperiksa sebelum langkah berikutnya) ---- */
    for (let k = 0; k < jumlah; k++) {
      if (state.tangan[k].length === 1 && !state.sebutUno[k]) {
        const denda = this._ambil(state, 2);
        state.tangan[k].push(...denda);
        state.sebutUno[k] = false;
        log.push(`❗ *Pemain ${k + 1}* lupa bilang UNO → ambil 2 kartu.`);
      }
    }

    if (jenis === 'uno') {
      state.sebutUno[i] = state.tangan[i].length === 1;
      return {
        state,
        log: [state.sebutUno[i] ? '📣 *UNO!* tercatat.' : '📣 UNO hanya bisa diteriakkan saat kartu tinggal 1.', ...log],
        selesai: false, pemenang: null, giliranBerikut: i,
      };
    }

    if (jenis === 'ambil') {
      const kartu = this._ambil(state, 1);
      state.tangan[i].push(...kartu);
      state.sebutUno[i] = false;
      state.langkah += 1;
      const nama = kartu.length ? uno.namaKartu(kartu[0]) : 'kartu';
      const bisa = kartu.length && uno.bolehMain(kartu[0], this.top(state), state.warnaAktif, state.tangan[i]);
      return {
        state,
        log: [...log.map((x) => '• ' + x), `🃏 ambil 1 kartu${bisa ? ' — bisa langsung dimainkan (ketik *kartu …*)' : ''}`, `_(kartu: ${nama} — hanya kamu yang lihat)_`],
        selesai: false, pemenang: null, giliranBerikut: i, sudahAmbil: true,
      };
    }

    /* ---- mainkan kartu ---- */
    const kode = uno.parseKartu((input && input.nilai) || '', state.tangan[i]);
    if (!kode) return gagal('✍️ Tulis nama kartunya, contoh: *kartu merah5* · *kartu +4 biru*');
    const idx = state.tangan[i].indexOf(kode);
    if (idx < 0) return gagal(`🚫 Kartu *${uno.namaKartu(kode)}* tidak ada di tanganmu. Lihat DM untuk daftar kartu.`);
    if (!uno.bolehMain(kode, this.top(state), state.warnaAktif, state.tangan[i])) {
      return gagal(`🚫 *${uno.namaKartu(kode)}* tidak cocok dengan warna *${state.warnaAktif}* / kartu atas *${uno.namaKartu(this.top(state))}*.` +
        (uno.urai(kode).nilai === 'W4' ? '\n(Wild +4 hanya boleh kalau kamu tidak punya kartu berwarna aktif.)' : ''));
    }

    state.tangan[i].splice(idx, 1);
    state.buang.push(kode);
    state.langkah += 1;
    const k = uno.urai(kode);
    log.push(`🃏 ${kode === 'W4' ? 'Wild +4' : uno.namaKartu(kode)} dimainkan`);
    if (k.warna) state.warnaAktif = k.warna;

    /* menang? */
    if (!state.tangan[i].length) {
      return { state, log: [...log, `🏆 tangan habis!`], selesai: true, pemenang: i, giliranBerikut: null };
    }

    let berikut = this._berikut(state, i, jumlah);

    /* efek kartu */
    const nilai = k.nilai;
    if (nilai === 'R' || nilai === 'WR4') {
      state.arah *= -1;
      if (jumlah === 2) {
        log.push('↩️ Reverse dengan 2 pemain = giliran dilewati');
        berikut = i;
      } else {
        log.push('↩️ arah permainan dibalik');
        berikut = this._berikut(state, i, jumlah);
      }
    }
    if (nilai === 'S' || nilai === 'K') {
      log.push('⛔ pemain berikutnya kehilangan giliran');
      berikut = this._berikut(state, berikut, jumlah);
    }
    const tarik = uno.TARIK[nilai] || 0;
    if (tarik && !['D1', 'D5', 'W2', 'WDC'].includes(nilai)) {
      const korban = this._berikut(state, i, jumlah);
      const kartu = this._ambil(state, tarik);
      state.tangan[korban].push(...kartu);
      state.sebutUno[korban] = false;
      log.push(`📥 pemain ${korban + 1} ambil ${kartu.length} kartu & kehilangan giliran`);
      berikut = this._berikut(state, korban, jumlah);
    }

    /* wild: pemain yang memainkan memilih warna, giliran ditahan */
    if (k.wild) {
      state.menungguWarna = i;
      state._lanjut = berikut;
      log.push('🎨 pilih warna: *warna merah / kuning / hijau / biru*');
      berikut = i;
    }

    /* sisa 1 kartu -> wajib bilang UNO */
    if (state.tangan[i].length === 1) {
      state.sebutUno[i] = false;
      log.push('📣 kartu tinggal 1 — ketik *uno* SEKARANG atau kena 2 kartu!');
    } else {
      state.sebutUno[i] = false;
    }

    return { state, log, selesai: false, pemenang: null, giliranBerikut: berikut };
  },

  lewat(state, i) {
    const jumlah = state.tangan.length;
    state.sebutUno[i] = false;
    return { log: ['⏭️ lewat waktu, giliran berpindah'], giliranBerikut: this._berikut(state, i, jumlah) };
  },

  ringkas(state, pemain, i) {
    const baris = pemain.map((p, k) => {
      const n = (state.tangan[k] || []).length;
      return `${k + 1}. ${p.nama}: ${n} kartu${n === 1 ? ' ⚠️' : ''}`;
    });
    return `🎯 Giliran *${pemain[i] ? pemain[i].nama : '-'}*\n` +
      `Meja: ${uno.namaKartu(this.top(state))} · warna aktif ${uno.EMOJI_WARNA[state.warnaAktif] || ''} *${state.warnaAktif}*\n` +
      `Arah: ${state.arah === 1 ? '➡️' : '⬅️'} · sisa tumpukan: ${state.tumpukan.length}\n` +
      baris.join('\n');
  },

  /** kartu tangan pribadi (dikirim ke DM pemiliknya saja) */
  pribadi(state, pemain, i) {
    const t = state.tangan[i] || [];
    const daftar = t.map((c, k) => `${k + 1}. ${uno.namaKartu(c)} → ketik *kartu ${uno.namaKetik(c)}*`).join('\n');
    return `🖐️ *KARTUMU* (${t.length} kartu)\n${daftar || '(kosong)'}\n\n` +
      `Meja: ${uno.namaKartu(this.top(state))} · warna aktif ${state.warnaAktif}\n` +
      (state.menungguWarna === i ? '🎨 Kamu harus memilih warna: *warna merah|kuning|hijau|biru*\n' : '') +
      (t.length === 1 ? '📣 Sisa 1 kartu — ketik *uno*!\n' : '') +
      'Main: *kartu merah5* · ambil: *ambil*';
  },

  papan(state, pemain, u) {
    const { esc } = u;
    let html = '<div class="info">';
    pemain.forEach((p, k) => {
      html += `<span>${esc(p.nama)}: ${(state.tangan[k] || []).length} kartu</span>`;
    });
    html += `</div><div class="uno-meja"><div class="tumpuk">${uno.namaKartu(this.top(state))}</div>`;
    html += `<div class="arah">${state.arah === 1 ? '➡️' : '⬅️'}</div>`;
    html += `<div class="warna" style="border-color:${uno.EMOJI_WARNA[state.warnaAktif] ? '#fff' : '#fff'}">warna: ${esc(state.warnaAktif)}</div></div>`;
    return html;
  },
};
