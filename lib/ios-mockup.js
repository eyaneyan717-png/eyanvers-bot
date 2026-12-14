'use strict';
/* ============================================================================
 *  IOS-MOCKUP — adapter tipis ke engine gambar EYANVERS
 *
 *  Dulu: semua kartu digambar sendiri lewat SVG + ImageMagick (hasilnya
 *  "kayak gambar bukan pesan" — penuh header/footer merek).
 *
 *  Sekarang: seluruh render memakai engine zireku-canvas (MIT, port CJS di
 *  lib/zireku-canvas/) + modul layar tambahan (lib/zireku-canvas/layar.js).
 *  Hasilnya screenshot iOS asli: bubble chat di wallpaper WA, layar Info
 *  Saluran/Grup/Kontak, poster QRIS/StokAkun/Testi, dsb.
 *
 *  Nama fungsi lama dipertahankan supaya perintah lama tetap jalan.
 * ========================================================================== */
const QRC = require('./zireku-canvas/common.js');
const ZIQC = require('./zireku-canvas/iqc.js');
const ZIQS = require('./zireku-canvas/iqs.js');
const ZIQC2 = require('./zireku-canvas/iqontact.js');
const ZFCH = require('./zireku-canvas/fakechios.js');
const ZFGC = require('./zireku-canvas/fakegcios.js');
const ZQRIS = require('./zireku-canvas/bikinqris.js');
const ZSTOK = require('./zireku-canvas/bikinstokakun.js');
const ZTESTI = require('./zireku-canvas/bikintesti.js');
const ZSETUP = require('./zireku-canvas/setupgaming.js');
const ZTT = require('./zireku-canvas/fakettvt.js');
const ZCLUB = require('./zireku-canvas/clubquotes.js');
const LAYAR = require('./zireku-canvas/layar.js');

function jamSekarang() {
  try {
    return new Date().toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hour12: false }).replace(':', '.');
  } catch (_) {
    const d = new Date();
    return String(d.getHours()).padStart(2, '0') + '.' + String(d.getMinutes()).padStart(2, '0');
  }
}

/* ======================================================================
 * 1. BUBBLE CHAT (IQC)
 *    - { stiker: true }  -> gelembung transparan 512x512 (untuk .qc stiker)
 *    - default           -> screenshot penuh 1080x2338 seperti zireku IQC
 * ====================================================================== */
async function bubbleChat({ teks = '', nama = '', jam = '', judul = '', botName = '', stiker = false, gaya = '', kutip = null } = {}) {
  const waktu = (jam || jamSekarang()).replace(':', '.');
  if (stiker) {
    return LAYAR.renderBubbleSticker({ text: teks, time: waktu, nama, gaya: gaya || 'keluar', kutip });
  }
  return ZIQC.renderIQC({ text: teks, time: waktu });
}

/* IQC eksplisit (screenshot) */
async function iqc({ teks = '', jam = '' } = {}) {
  return ZIQC.renderIQC({ text: teks, time: (jam || jamSekarang()).replace(':', '.') });
}

/* 2. IQS — balasan status: quote (status orang) + pesan balasan */
async function iqs({ teks = '', quote = '', jam = '' } = {}) {
  const waktu = (jam || jamSekarang()).replace(':', '.');
  const pesan = String(teks || '').trim();
  let kutipan = String(quote || '').trim();
  // bila hanya satu teks: "kutipan | balasan" (gaya .iqs Nama: isi | isi) atau
  // kalimat pertama jadi quote, sisanya jadi balasan
  if (!kutipan) {
    if (pesan.includes('|')) {
      const p = pesan.split('|');
      kutipan = p.shift().trim();
      teks = p.join('|').trim() || kutipan;
    } else {
      const potong = pesan.split(/\r?\n/);
      if (potong.length > 1) { kutipan = potong.shift(); teks = potong.join('\n'); }
      else if (pesan.length > 42) {
        const idx = pesan.indexOf(' ', 28);
        const i2 = idx > 0 ? idx : 40;
        kutipan = pesan.slice(0, i2).trim();
        teks = pesan.slice(i2).trim() || kutipan;
      } else {
        kutipan = 'Status';
      }
    }
  }
  return ZIQS.renderIQS({ quote: kutipan.slice(0, 140), message: String(teks || '').trim() || kutipan, time: waktu });
}

/* 3. IQONTACT — layar Info Kontak iOS */
async function iqontact({ nama = '', nomor = '', jam = '', avatar = null } = {}) {
  return ZIQC2.renderIQontact({
    name: nama || 'Kontak', number: nomor || '', avatar: avatar || undefined,
    time: (jam || jamSekarang()).replace(':', '.')
  });
}

/* 4. FAKE CHANNEL — layar Info Saluran iOS (dipakai juga untuk menuios & saluran) */
async function fakeCH({ nama = 'Saluran', pengikut = '0', deskripsi = '', jam = '', avatar = null, subtitle = '' } = {}) {
  return ZFCH.renderFakeCH({
    channelName: nama, followers: String(pengikut || 0), description: deskripsi,
    avatar: avatar || undefined, time: (jam || jamSekarang()).replace(':', '.'),
    subtitle
  });
}

/* 5. FAKE GROUP — layar Info Grup iOS */
async function fakeGCInfo({ nama = 'Grup', anggota = '100', deskripsi = '', jam = '', avatar = null } = {}) {
  return ZFGC.renderFakeGC({
    groupName: nama, memberCount: String(anggota || 100), description: deskripsi,
    avatar: avatar || undefined, time: (jam || jamSekarang()).replace(':', '.')
  });
}

/* 6. CHAT THREAD — layar chat WA penuh dengan banyak bubble (pribadi/grup) */
async function chatHP({ judul = 'Chat', sub = 'online', pesan = [], jam = '', grup = false, avatar = null } = {}) {
  return LAYAR.renderChatHP({ judul, sub, pesan, jam: (jam || jamSekarang()).replace(':', '.'), grup, avatar });
}

/* 7. BUKTI TRANSFER */
async function transfer({ bank = 'BANK', nominal = 0, penerima = '', pengirim = '', acuan = '', waktu = '', jam = '', status = 'Berhasil' } = {}) {
  return LAYAR.renderTransfer({ bank, nominal, penerima, pengirim, acuan, waktu, jam: jam || jamSekarang(), status });
}

/* 8. QRIS — poster QRIS (template 1) */
function crc16(buf) {
  let crc = 0xffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i] << 8;
    for (let j = 0; j < 8; j++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}
function tlv(id, val) { return id + String(val.length).padStart(2, '0') + val; }

function bangunPayloadQRIS({ merchant = 'MERCHANT', kota = 'JAKARTA', nominal = 0, nmid = 'ID' + Date.now().toString().slice(-13), acuan = '1' }) {
  const bersih = s => String(s).toUpperCase().replace(/[^A-Z0-9 ]/g, '').slice(0, 25);
  let p = tlv('00', '01') + tlv('01', nominal > 0 ? '12' : '11');
  p += tlv('26', tlv('00', 'ID.CO.QRIS.WWW') + tlv('01', nmid) + tlv('02', bersih(merchant)) + tlv('03', 'UMI'));
  p += tlv('52', '5812') + tlv('53', '360');
  if (nominal > 0) p += tlv('54', String(Math.round(nominal)));
  p += tlv('58', 'ID') + tlv('59', bersih(merchant)) + tlv('60', bersih(kota)) + tlv('61', '10110') + tlv('62', tlv('05', acuan) + tlv('07', ''));
  p += '6304';
  return p + crc16(Buffer.from(p, 'utf8'));
}

/**
 * qris({merchant, kota, nominal, nmid, acuan, nomor, sosmed, template})
 * Membuat payload EMVCo -> QR PNG -> tempel ke poster QRIS Zireku.
 */
async function qris({ merchant = 'MERCHANT', kota = 'JAKARTA', nominal = 0, nmid, acuan, nomor = '', sosmed = '', template = 1 } = {}) {
  const QRCode = require('qrcode');
  const payload = bangunPayloadQRIS({ merchant, kota, nominal, nmid, acuan });
  const qrPng = await QRCode.toBuffer(payload, { type: 'png', width: 900, margin: 2, errorCorrectionLevel: 'M' });
  return ZQRIS.renderBikinQRIS({
    qrisImage: qrPng, number: nomor, name: sosmed, template
  });
}

/* 9. STOK AKUN — poster Store (template Zireku) dengan gambar katalog akun */
async function stokAkun({ judul = 'STOK AKUN', items = [], jam = '', toko = '', nomor = '', sosmed = '', harga = '', gambar = null } = {}) {
  let accountImage = gambar;
  if (!accountImage) {
    accountImage = await LAYAR.renderKatalogAkun({ judul, items, jam: (jam || jamSekarang()).replace(':', '.') });
  }
  // harga pill: ambil dari item pertama jika tak diberi
  let price = harga;
  if (!price) {
    const pert = items[0] && items[0].harga ? String(items[0].harga).replace(/[^\d]/g, '') : '';
    price = pert || '0';
  }
  return ZSTOK.renderBikinStokAkun({
    accountImage,
    store: toko || judul || 'STOK AKUN',
    price,
    number: nomor,
    sosmed
  });
}

/* 10. TESTI — poster 2 layar HP (testimoni). Butuh 2 gambar; bisa disintesis. */
async function testi({ items = [], jam = '', gambar1 = null, gambar2 = null, nomor = '', nama = '', web = '' } = {}) {
  const waktu = (jam || jamSekarang()).replace(':', '.');
  let img1 = gambar1, img2 = gambar2;
  if (!img1 || !img2) {
    const pesan = items.map(it => ({ nama: it.nama || 'Pembeli', teks: it.isi || '', jam: waktu }));
    const chat = await LAYAR.renderChatHP({ judul: 'Testimoni Pembeli', sub: 'pelanggan', grup: true, pesan, jam: waktu });
    // cari nominal di teks testimoni
    let nominal = 0;
    for (const it of items) {
      const m = String(it.isi || '').match(/(\d[\d.]{2,})/);
      if (m) { nominal = parseInt(m[1].replace(/\./g, ''), 10) || 0; if (nominal >= 1000) break; }
    }
    const trf = await LAYAR.renderTransfer({
      bank: 'DANA', nominal: nominal || 50000,
      penerima: 'Pembayaran Order', pengirim: (items[0] && items[0].nama) || 'Pembeli',
      waktu: waktu + ' WIB', acuan: 'TRX' + Date.now().toString().slice(-8)
    });
    if (!img1) img1 = trf;
    if (!img2) img2 = chat;
  }
  return ZTESTI.renderBikinTesti({ image1: img1, image2: img2, number: nomor, name: nama, web, template: 1 });
}

/* 11. CLUB QUOTE — poster kutipan klub malam (template 1 / 2) */
async function clubQuote({ teks = '', template = 1 } = {}) {
  const t = Number(template) === 2 ? 2 : 1;
  return ZCLUB.renderClubQuotes({ text: String(teks || '').toUpperCase(), template: t });
}

/* 12. SETUP GAMING — foto meja + layar spesifikasi (perspektif 3D) */
async function setupGaming({ judul = 'SETUP GAMING', sub = '', spek = [], layar = null } = {}) {
  let screenImage = layar;
  if (!screenImage) {
    screenImage = await LAYAR.renderLayarSpek({ judul, sub, spek });
  }
  return ZSETUP.renderSetupGaming({ screenImage });
}

/* 13. FAKE TIKTOK — mockup TikTok; tanpa video: frame disintesis */
async function fakeTT({ video = null, teks = '', nama = '@user', suka = '12500', komentar = '340', bagikan = '210', simpan = '', avatar = null, jam = '' } = {}) {
  let vid = video;
  if (!vid) vid = await LAYAR.renderFrameVideo({ teks });
  return ZTT.renderFakeTTVT({
    video: vid, avatar: avatar || undefined,
    name: nama, caption: teks, likes: suka, comments: komentar, shares: bagikan, bookmarks: simpan || undefined
  });
}

/* ======================================================================
 *  KARTU GENERIK (nama lama `kartuIOS`) — dipetakan ke layar Info Saluran
 *  agar menuios tetap "profil iOS" dan tidak lagi kartu SVG kotak.
 * ====================================================================== */
async function kartuIOS({ judul = 'Menu', avatarNama = 'Eyanvers', subjudul = '', barisInfo = [], statistik = [], jam = '', botName = '' } = {}) {
  const deskripsi = barisInfo.map(([k, v]) => `${k}: ${v}`).join('\n');
  const pengikut = subjudul || (statistik[0] ? String(statistik[0][1]) : '0');
  return ZFCH.renderFakeCH({
    channelName: avatarNama || judul || botName || 'Eyanvers',
    followers: pengikut, description: deskripsi,
    time: (jam || jamSekarang()).replace(':', '.')
  });
}

/*  `infoSaluran` lama: dipetakan ke layar Info Saluran (channel) atau
 *  Info Kontak (bila tipe = 'Kontak'). */
async function infoSaluran({ nama = '', pengikut = '', deskripsi = '', jam = '', gambar = null, tipe = 'Saluran', subtitle = '' } = {}) {
  if (/kontak|contact/i.test(String(tipe))) {
    return iqontact({ nama, nomor: nama, jam, avatar: gambar });
  }
  return fakeCH({ nama, pengikut: pengikut || '0', deskripsi, jam, avatar: gambar, subtitle });
}

/*  `fakeGC` lama (pesan: [{nama, teks, jam, dariSaya}]) -> layar chat HP */
async function fakeGC({ judul = 'Grup', pesan = [], jam = '', grup = null } = {}) {
  const daftar = (pesan || []).map(p => ({
    nama: p.nama || '', teks: p.teks || '', jam: p.jam || '', dariSaya: !!p.dariSaya
  }));
  const adaNama = daftar.some(p => p.nama);
  const isGrup = grup == null ? adaNama : !!grup;
  return LAYAR.renderChatHP({
    judul, sub: isGrup ? 'Grup WhatsApp' : 'online', grup: isGrup,
    pesan: daftar, jam: (jam || jamSekarang()).replace(':', '.')
  });
}

/*  layar panggilan masuk */
async function panggilan({ nama = 'Eyan', jam = '', avatar = null } = {}) {
  return LAYAR.renderLayarPanggilan({ nama, jam: (jam || jamSekarang()).replace(':', '.'), avatar });
}

module.exports = {
  // inti baru
  iqc, iqs, iqontact, fakeCH, fakeGCInfo, chatHP, transfer, qris, stokAkun,
  testi, clubQuote, setupGaming, fakeTT, panggilan,
  // nama lama (kompatibel)
  bubbleChat, infoSaluran, kartuIOS, fakeGC,
  bangunPayloadQRIS, crc16,
  // util
  jamSekarang
};
