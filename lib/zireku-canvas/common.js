'use strict';
/* ============================================================================
 *  zireku-canvas (port CommonJS) — common.js
 *  Sumber: github.com/Zireku/zireku-canvas (MIT, © 2026 Zireku).
 *  Di-port ke CommonJS + font disesuaikan:
 *    - "SF Pro ..." diganti Inter (OFL) dengan NAMA FAMILI YANG SAMA supaya
 *      kode renderer di modul lain tidak perlu diubah.
 *    - Emoji berwarna memakai Noto Color Emoji sistem (Skia/@napi-rs/canvas).
 *  Aset (template + font) ada di assets/zireku.
 * ========================================================================== */
const { GlobalFonts } = require('@napi-rs/canvas');
const sharp = require('sharp');
const fs = require('node:fs');
const path = require('node:path');

const ROOT_DIR = path.resolve(__dirname, '..', '..');
const ASSET_DIR = path.join(ROOT_DIR, 'assets', 'zireku');

function getAssetPath(...segments) {
  return path.join(ASSET_DIR, ...segments);
}

let _fontsSiap = false;
function registerFonts() {
  if (_fontsSiap) return;
  _fontsSiap = true;
  const fontMappings = [
    // Inter (OFL) dipetakan ke nama "SF Pro ..." agar cocok dengan kode modul
    { file: 'InterDisplay-Bold.ttf', names: ['SF Pro Display Bold', 'SF Pro Display'] },
    { file: 'InterDisplay-SemiBold.ttf', names: ['SF Pro Display Semibold'] },
    { file: 'InterDisplay-Medium.ttf', names: ['SF Pro Display Medium'] },
    { file: 'Inter-Regular.ttf', names: ['SF Pro Text Regular', 'SF Pro'] },
    { file: 'Inter-Medium.ttf', names: ['SF Pro Text Medium'] },
    { file: 'Poppins-Bold.ttf', names: ['Poppins Bold', 'Plus Jakarta Sans', 'Poppins'] },
    { file: 'Anton-Regular.ttf', names: ['Anton'] },
    { file: 'RobotoCondensed-Bold.ttf', names: ['Roboto Condensed Bold', 'Roboto Condensed'] },
    { file: 'Aldrich-Regular.ttf', names: ['Aldrich'] }
  ];
  for (const item of fontMappings) {
    const fullPath = getAssetPath('font', item.file);
    if (!fs.existsSync(fullPath)) continue;
    for (const nama of item.names) {
      try { GlobalFonts.registerFromPath(fullPath, nama); } catch (e) {}
    }
  }
  // Emoji berwarna: Noto Color Emoji (sistem). Di Railway dipasang lewat nixpacks (noto-fonts-emoji).
  const kandidatEmoji = [
    '/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf',
    '/usr/share/fonts/noto/NotoColorEmoji.ttf',
    '/usr/share/fonts/truetype/noto-emoji/NotoColorEmoji.ttf',
    getAssetPath('font', 'NotoColorEmoji.ttf')
  ];
  for (const p of kandidatEmoji) {
    if (!fs.existsSync(p)) continue;
    for (const nama of ['Noto Color Emoji', 'NotoColorEmoji', 'Android Emoji', 'Apple Color Emoji']) {
      try { GlobalFonts.registerFromPath(p, nama); } catch (e) {}
    }
    break;
  }
}

let renderQueue = Promise.resolve();
function queueRender(task) {
  const next = renderQueue.then(task, task);
  renderQueue = next.catch(() => {});
  return next;
}

async function normalizeAvatar(input, size = 300) {
  if (!input) return null;
  let buf = input;
  if (typeof input === 'string') {
    if (input.startsWith('http://') || input.startsWith('https://')) {
      const res = await fetch(input);
      buf = Buffer.from(await res.arrayBuffer());
    } else if (input.startsWith('data:image/')) {
      const b64 = input.split(',')[1] || '';
      buf = Buffer.from(b64, 'base64');
    } else if (/^[A-Za-z0-9+/=\s]{100,}$/.test(input.trim())) {
      buf = Buffer.from(input.trim().replace(/\s+/g, ''), 'base64');
    } else if (fs.existsSync(input)) {
      buf = await fs.promises.readFile(input);
    }
  }
  return await sharp(buf)
    .resize({ width: size, height: size, fit: 'cover', position: 'center' })
    .png({ quality: 95 })
    .toBuffer();
}

function tokenizeMarkdown(text) {
  if (!text) return [];
  const tokens = [];
  let pos = 0;
  const len = text.length;
  while (pos < len) {
    const nextAst = text.indexOf('*', pos);
    const nextUnd = text.indexOf('_', pos);
    const nextTld = text.indexOf('~', pos);
    const candidates = [
      { type: 'bold', index: nextAst, char: '*' },
      { type: 'italic', index: nextUnd, char: '_' },
      { type: 'strike', index: nextTld, char: '~' }
    ].filter(c => c.index !== -1).sort((a, b) => a.index - b.index);
    if (candidates.length === 0) {
      tokens.push({ text: text.slice(pos), bold: false, italic: false, strike: false });
      break;
    }
    const first = candidates[0];
    if (first.index > pos) {
      tokens.push({ text: text.slice(pos, first.index), bold: false, italic: false, strike: false });
      pos = first.index;
    }
    const closeIdx = text.indexOf(first.char, pos + 1);
    if (closeIdx === -1) {
      tokens.push({ text: text.slice(pos), bold: false, italic: false, strike: false });
      break;
    }
    const innerContent = text.slice(pos + 1, closeIdx);
    tokens.push({
      text: innerContent,
      bold: first.type === 'bold',
      italic: first.type === 'italic',
      strike: first.type === 'strike'
    });
    pos = closeIdx + 1;
  }
  return tokens.filter(t => t.text.length > 0);
}

function getFontString(size, style = {}, fontType = 'Text') {
  const isBold = Boolean(style.bold);
  const isItalic = Boolean(style.italic);
  const baseFamily = fontType === 'Display' ? 'SF Pro Display' : 'SF Pro Text';
  const weight = isBold ? 'bold' : (fontType === 'Display' ? '600' : 'normal');
  const fontName = isBold
    ? (fontType === 'Display' ? 'SF Pro Display Bold' : 'SF Pro Text Medium')
    : (fontType === 'Display' ? 'SF Pro Display Semibold' : 'SF Pro Text Regular');
  let fontStr = '';
  if (isItalic) fontStr += 'italic ';
  fontStr += `${weight} ${size}px "${fontName}", "${baseFamily}", "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
  return fontStr;
}

function measureTokens(ctx, tokens, fontSize, fontType = 'Text') {
  let w = 0;
  for (const tok of tokens) {
    ctx.font = getFontString(fontSize, tok, fontType);
    w += ctx.measureText(tok.text).width;
  }
  return w;
}

function renderTokens(ctx, tokens, x, y, fontSize, defaultColor = '#ffffff', fontType = 'Text') {
  let curX = x;
  for (const tok of tokens) {
    ctx.font = getFontString(fontSize, tok, fontType);
    ctx.fillStyle = defaultColor;
    ctx.fillText(tok.text, curX, y);
    const tw = ctx.measureText(tok.text).width;
    if (tok.strike) {
      ctx.save();
      ctx.strokeStyle = defaultColor;
      ctx.lineWidth = Math.max(1, Math.round(fontSize / 15));
      ctx.beginPath();
      ctx.moveTo(curX, y - fontSize * 0.28);
      ctx.lineTo(curX + tw, y - fontSize * 0.28);
      ctx.stroke();
      ctx.restore();
    }
    curX += tw;
  }
  return curX;
}

function formatRupiah(val) {
  if (val === undefined || val === null) return '0';
  const numStr = String(val).replace(/[^0-9]/g, '');
  if (!numStr) return '0';
  return numStr.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

module.exports = {
  ROOT_DIR,
  ASSET_DIR,
  getAssetPath,
  registerFonts,
  queueRender,
  normalizeAvatar,
  tokenizeMarkdown,
  getFontString,
  measureTokens,
  renderTokens,
  formatRupiah
};
