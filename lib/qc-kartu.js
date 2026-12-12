'use strict';
/**
 * QC KARTU — quote chat jadi stiker kartu kelas premium (ala bot kualitas tinggi).
 *
 * Kenapa file ini ada: versi lama hanya menaruh teks putih di atas kotak #111827
 * (polos, gelap, tanpa identitas) — terlihat "ampas".
 *
 * Sekarang: gradient arang RIXX, garis emerald, tanda kutip besar, avatar inisial,
 * nama + waktu, watermark bot, dan auto-shrink agar teks tidak terpotong.
 */
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const { promisify } = require('util');
const execFileP = promisify(execFile);

const FONT = 'DejaVu-Sans';
const FONTB = 'DejaVu-Sans-Bold';
const MONO = 'DejaVu-Sans-Mono';

function esc(t) { return String(t).replace(/["\\]/g, ''); }

/** bungkus teks berdasarkan lebar piksel (bukan jumlah karakter) */
function bungkus(teks, maxPx, pointsize, font) {
  const perkiraan = pointsize * 0.56;          // rata-rata lebar glyph
  const maksHuruf = Math.max(12, Math.floor(maxPx / perkiraan));
  const kata = String(teks).replace(/\s+/g, ' ').trim().split(' ');
  const baris = [];
  let kini = '';
  for (const k of kata) {
    const coba = kini ? kini + ' ' + k : k;
    if (coba.length > maksHuruf && kini) { baris.push(kini); kini = k; }
    else kini = coba;
  }
  if (kini) baris.push(kini);
  return baris;
}

async function buatKartuQC({ teks, nama, waktu, botName, ownerName }) {
  const W = 800, PAD = 56;
  const isi = esc(String(teks || '').slice(0, 420)).trim() || '...';
  const namaAman = esc(String(nama || 'Anon')).slice(0, 28);
  const jam = esc(String(waktu || ''));

  // auto-shrink: mulai 34px, kecilkan sampai muat <= 9 baris
  let ps = 34, baris = bungkus(isi, W - PAD * 2 - 40, ps);
  while (baris.length > 9 && ps > 22) { ps -= 2; baris = bungkus(isi, W - PAD * 2 - 40, ps); }
  const lh = Math.round(ps * 1.45);
  const blokTeks = baris.length * lh;

  const H = Math.max(360, 210 + blokTeks + 120);
  const out = path.join(require('os').tmpdir(), 'qc-' + Date.now() + '-' + process.pid + '.png');
  const inisial = (namaAman.match(/\b\w/g) || ['A']).slice(0, 2).join('').toUpperCase();
  const yTeks = 210;

  // gradient vertical arang (#0f141b -> #121a24) + aksen emerald
  const args = [
    '-size', `${W}x${H}`,
    'gradient:#0f141b-#141d27',
    // garis emerald kiri
    '-fill', '#00e58f', '-draw', `rectangle 0,0 6,${H}`,
    // tanda kutip besar
    '-font', FONTB, '-pointsize', '150', '-fill', '#00e58f18',
    '-annotate', `+${W - 190}+150`, '\u201C'
  ];

  // avatar bulat + inisial
  args.push(
    '-fill', '#0d2b21', '-draw', `circle ${PAD + 26},86 ${PAD + 26},126`,
    '-fill', '#00e58f', '-font', FONTB, '-pointsize', '26',
    '-annotate', `+${PAD + 12}+96`, inisial
  );
  // nama + waktu
  args.push('-font', FONTB, '-pointsize', '27', '-fill', '#eef2f7', '-annotate', `+${PAD + 70}+98`, namaAman);
  if (jam) args.push('-font', MONO, '-pointsize', '16', '-fill', '#8b9bb0', '-annotate', `+${PAD + 70}+124`, jam);
  // garis pemisah halus
  args.push('-fill', '#233040', '-draw', `rectangle ${PAD},150 ${W - PAD},152`);

  // isi quote
  args.push('-font', FONT, '-pointsize', String(ps), '-fill', '#eef2f7');
  baris.forEach((b, i) => args.push('-annotate', `+${PAD + 20}+${yTeks + i * lh}`, b));

  // footer: brand bot + owner
  const yFoot = yTeks + blokTeks + 46;
  args.push(
    '-fill', '#233040', '-draw', `rectangle ${PAD},${yFoot - 34} ${W - PAD},${yFoot - 32}`,
    '-font', MONO, '-pointsize', '15', '-fill', '#00e58f',
    '-annotate', `+${PAD}+${yFoot + 6}`, esc(String(botName || 'EYANVERS')).toUpperCase(),
    '-font', MONO, '-pointsize', '15', '-fill', '#5c6b7d',
    '-annotate', `+${PAD + 150}+${yFoot + 6}`, `• ${esc(ownerName || 'owner')}`,
    '-fill', '#00e58f', '-draw', `circle ${W - PAD - 6},${yFoot} ${W - PAD - 6},${yFoot + 7}`,
    out
  );

  await execFileP('convert', args, { timeout: 30000 });
  const buf = fs.readFileSync(out);
  try { fs.unlinkSync(out); } catch (_) {}
  return buf;
}

module.exports = { buatKartuQC };
