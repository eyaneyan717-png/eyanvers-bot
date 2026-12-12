'use strict';
/* ============================================================
   🎯 EYANVERS KUIS TAP — 6 game kuis edukasi interaktif
   ============================================================ */
const cfg = require('../config');
const panel = require('../lib/panel');

const pick = arr => arr[Math.floor(Math.random() * arr.length)];

function jawabPanel(sock, m, self, hasil, soal) {
  return panel.sendInteractive(sock, m.chat, {
    title: hasil === 'benar' ? '🎉 BENAR! +2 POIN' : '😢 SALAH!',
    text: hasil === 'benar'
      ? `Jawabanmu tepat! 🎯\n\n_Luar biasa! Coba soal berikutnya!_`
      : `Yah, belum tepat! 🙈\n\n_Jangan menyerah, coba soal berikutnya!_`,
    buttons: [
      { id: `${cfg.prefix[0]}${self}`, text: '➡️ Soal Berikutnya' },
      { id: `${cfg.prefix[0]}menu game`, text: '🎮 Game Lain' }
    ]
  }, m.raw);
}

function quizPanel(sock, m, self, judul, soal, opsi, jawaban) {
  return panel.sendInteractive(sock, m.chat, {
    title: judul,
    text: `${soal}\n\n${opsi.map((o, i) => `${['🅰️', '🅱️', '🅲', '🅳'][i]} ${o}`).join('\n')}\n\n_Tap jawabanmu!_`,
    buttons: [
      ...opsi.map((o, i) => ({ id: `${cfg.prefix[0]}${self} jawab ${i === jawaban ? 'benar' : 'salah'}`, text: `${['🅰️', '🅱️', '🅲', '🅳'][i]} ${o.slice(0, 18)}` })),
      { id: `${cfg.prefix[0]}${self}`, text: '➡️ Soal Lain' }
    ]
  }, m.raw);
}

const commands = {


    sinonim: {
      name: 'sinonim', desc: '🔤 Sinonim Kata — pilih kata yang sepadan!', usage: 'sinonim',
      alias: ['katasinonim', 'persamaankata'],
      async run({ sock, m, args }) {
        const Q = [
          ['Sinonim dari "bahagia"...', ['Senang', 'Sedih', 'Marah', 'Takut'], 0],
          ['Sinonim dari "cerdas"...', ['Bodoh', 'Pandai', 'Malas', 'Lambat'], 1],
          ['Sinonim dari "indah"...', ['Jelek', 'Elok', 'Kotor', 'Kasar'], 1],
          ['Sinonim dari "berani"...', ['Penakut', 'Gagah', 'Pemalu', 'Lemah'], 1],
          ['Sinonim dari "cepat"...', ['Lambat', 'Laju', 'Diam', 'Berat'], 1],
          ['Sinonim dari "gembira"...', ['Duka', 'Ria', 'Murung', 'Letih'], 1],
          ['Sinonim dari "berat"...', ['Ringan', 'Tumpul', 'Berbobot', 'Tipis'], 2],
          ['Sinonim dari "berkumpul"...', ['Bubar', 'Tersebar', 'Pertemuan', 'Menyendiri'], 2]
        ];
        const q = pick(Q);
        if (args[0] === 'jawab') return jawabPanel(sock, m, 'sinonim', args[1], q[0]);
        return quizPanel(sock, m, 'sinonim', '🔤 SINONIM', `*${q[0]}*`, q[1], q[2]);
      }
    },

    antonim: {
      name: 'antonim', desc: '🔁 Antonim Kata — pilih lawan katanya!', usage: 'antonim',
      alias: ['kataantonim', 'lawankata'],
      async run({ sock, m, args }) {
        const Q = [
          ['Lawan kata dari "tinggi"...', ['Rendah', 'Tinggi', 'Panjang', 'Lebar'], 0],
          ['Lawan kata dari "gelap"...', ['Redup', 'Terang', 'Hitam', 'Malam'], 1],
          ['Lawan kata dari "kaya"...', ['Mewah', 'Miskin', 'Cukup', 'Hemat'], 1],
          ['Lawan kata dari "damai"...', ['Tenteram', 'Perang', 'Aman', 'Rukun'], 1],
          ['Lawan kata dari "jujur"...', ['Adil', 'Dusta', 'Tulus', 'Lugas'], 1],
          ['Lawan kata dari "tua"...', ['Dewasa', 'Muda', 'Lansia', 'Matang'], 1],
          ['Lawan kata dari "hemat"...', ['Irit', 'Boros', 'Cermat', 'Rapi'], 1],
          ['Lawan kata dari "kuat"...', ['Tangguh', 'Lemah', 'Kokoh', 'Sehat'], 1]
        ];
        const q = pick(Q);
        if (args[0] === 'jawab') return jawabPanel(sock, m, 'antonim', args[1], q[0]);
        return quizPanel(sock, m, 'antonim', '🔁 ANTONIM', `*${q[0]}*`, q[1], q[2]);
      }
    },






};

module.exports = { category: '🌟 Fitur Spesial', commands };
