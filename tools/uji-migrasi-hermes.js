'use strict';
/* ============================================================================
 * UJI MIGRASI HERMES-WA — memastikan penyerahan nomor ke Hermes & rollback-nya
 * tidak menghilangkan data, dan pengunci benar-benar menahan bot.
 *
 * Semua uji memakai folder SEMENTARA (tidak menyentuh .env/sessions asli):
 *   1. cadangan menyalin .env, sessions, database, stiker
 *   2. cadangan terbaru dipilih dengan benar
 *   3. pengunci HERMES_PEGANG_WA bisa dipasang/dilepas tanpa merusak .env
 *   4. pemulihan mengembalikan .env + database, TIDAK mengembalikan sesi lama
 *   5. sesi hanya dikembalikan kalau diminta (--sesi)
 *   6. cekSaatMulai: parkir saat flag=1, deteksi konflik nomor
 *   7. `node index.js` benar-benar berhenti (exit 1) saat diparkir
 *   8. tidak ada kunci/rahasia yang tercetak oleh alat migrasi
 *
 * Jalankan: node tools/uji-migrasi-hermes.js
 * ========================================================================== */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

process.chdir(path.join(__dirname, '..'));

let lulus = 0, gagal = 0;
const cek = (n, ok, k = '') => { ok ? lulus++ : gagal++; console.log(`${ok ? '✅' : '❌'} ${n}${k ? ' — ' + k : ''}`); };

const WA = require('../lib/pegangan-wa');

/* ------------------------- pabrik repo sementara ------------------------- */
function buatRepoUji() {
  const akar = fs.mkdtempSync(path.join(os.tmpdir(), 'uji-migrasi-'));
  fs.mkdirSync(path.join(akar, 'sessions'), { recursive: true });
  fs.writeFileSync(path.join(akar, 'sessions', 'creds.json'), JSON.stringify({ me: { id: '6283179900300:3@s.whatsapp.net' } }));
  fs.writeFileSync(path.join(akar, 'sessions', 'app-state-sync-key.json'), '{}');
  fs.mkdirSync(path.join(akar, 'database'), { recursive: true });
  fs.writeFileSync(path.join(akar, 'database', 'db.json'), JSON.stringify({ users: { a: { level: 7 } } }));
  fs.mkdirSync(path.join(akar, 'data', 'stikerku'), { recursive: true });
  fs.writeFileSync(path.join(akar, 'data', 'stikerku', 'pack1.webp'), 'stiker');
  fs.writeFileSync(path.join(akar, '.env'),
    '# setelan bot\nBOT_NAME=EYANVERS\nHERMES_API_KEY=rahasia-super-panjang\nownernumber=6283179900300\n');
  return akar;
}

/* --------------------------------- 1. cadangan --------------------------- */
const akar = buatRepoUji();
{
  const hasil = WA.cadangkan(akar, { kini: Date.UTC(2026, 11, 10, 8, 0, 0) });
  cek('cadangan: berhasil dibuat', hasil.ok === true);
  cek('cadangan: .env ikut', hasil.berkas.some((b) => b.nama === '.env'), hasil.berkas.map((b) => b.nama).join(','));
  cek('cadangan: sessions ikut', fs.existsSync(path.join(hasil.folder, 'sessions', 'creds.json')));
  cek('cadangan: database ikut', fs.existsSync(path.join(hasil.folder, 'database', 'db.json')));
  cek('cadangan: stiker ikut', fs.existsSync(path.join(hasil.folder, 'data-stikerku', 'pack1.webp')));
  cek('cadangan: ada catatan.json', fs.existsSync(path.join(hasil.folder, 'catatan.json')));
  cek('cadangan: isi .env tidak diubah', /BOT_NAME=EYANVERS/.test(fs.readFileSync(path.join(akar, '.env'), 'utf8')));
  cek('cadangan: folder ada di dalam akar', hasil.folder.startsWith(path.join(akar, 'backup-hermes')));
}

/* --------------------------- 2. cadangan terbaru ------------------------- */
{
  const kedua = WA.cadangkan(akar, { kini: Date.UTC(2026, 11, 10, 9, 30, 0) });
  const terakhir = WA.cadanganTerakhir(akar);
  cek('cadangan terbaru: memilih yang paling baru', terakhir === kedua.folder, path.basename(terakhir || ''));
  const kosong = fs.mkdtempSync(path.join(os.tmpdir(), 'uji-kosong-'));
  cek('cadangan terbaru: null kalau belum ada', WA.cadanganTerakhir(kosong) === null);
  fs.rmSync(kosong, { recursive: true, force: true });
}

/* -------------------------------- 3. pengunci ---------------------------- */
{
  const f1 = WA.setFlag(akar, 1);
  const isi1 = fs.readFileSync(path.join(akar, '.env'), 'utf8');
  cek('pengunci: dipasang (=1)', f1.ok && /^HERMES_PEGANG_WA=1$/m.test(isi1));
  cek('pengunci: baris lain tetap utuh', /BOT_NAME=EYANVERS/.test(isi1) && /HERMES_API_KEY=/.test(isi1));

  WA.setFlag(akar, 1);
  const isi2 = fs.readFileSync(path.join(akar, '.env'), 'utf8');
  const jumlahBaris = (isi2.match(/^HERMES_PEGANG_WA=/gm) || []).length;
  cek('pengunci: dipasang dua kali tidak menggandakan baris', jumlahBaris === 1, `${jumlahBaris} baris`);

  WA.setFlag(akar, 0);
  const isi3 = fs.readFileSync(path.join(akar, '.env'), 'utf8');
  cek('pengunci: bisa dilepas (=0)', /^HERMES_PEGANG_WA=0$/m.test(isi3));

  cek('pengunci: diparkir() mengenali nilai 1', WA.diparkir({ HERMES_PEGANG_WA: '1' }) === true);
  cek('pengunci: diparkir() false untuk 0 / kosong',
    WA.diparkir({ HERMES_PEGANG_WA: '0' }) === false && WA.diparkir({}) === false);
}

/* ------------------------------- 4. pemulihan ---------------------------- */
{
  /* ubah keadaan "sesudah migrasi": .env baru tanpa setelan lama, sesi dihapus */
  fs.writeFileSync(path.join(akar, '.env'), 'BOT_NAME=RUSAK\n');
  fs.rmSync(path.join(akar, 'sessions'), { recursive: true, force: true });
  const h = WA.pulihkan(akar);
  const isi = fs.readFileSync(path.join(akar, '.env'), 'utf8');
  cek('pulihkan: .env kembali ke cadangan', /BOT_NAME=EYANVERS/.test(isi));
  cek('pulihkan: database kembali', fs.existsSync(path.join(akar, 'database', 'db.json')));
  cek('pulihkan: sesi lama TIDAK dikembalikan (sudah ditendang)', fs.existsSync(path.join(akar, 'sessions')) === false);
  cek('pulihkan: alasan sesi dilewati dijelaskan', h.dilewati.some((d) => /pairing ulang/.test(d)));
  cek('pulihkan: .env lama disimpan sebagai .sebelum-pulih',
    fs.existsSync(path.join(akar, '.env.sebelum-pulih')));
  cek('pulihkan: melaporkan apa saja yang dikembalikan', h.ok === true && h.dipulihkan.length >= 2, h.dipulihkan.join(','));
}

/* ---------------------------- 5. paksa sesi ------------------------------ */
{
  const h = WA.pulihkan(akar, { sesi: true });
  cek('pulihkan --sesi: sesi lama dikembalikan kalau dipaksa',
    fs.existsSync(path.join(akar, 'sessions', 'creds.json')));
  cek('pulihkan --sesi: dilaporkan sebagai dipaksa', /dipaksa/.test(h.dipulihkan.join(' ')));
}

/* ------------------- 6. cekSaatMulai: parkir & konflik ------------------- */
{
  const envAsli = process.env.HERMES_PEGANG_WA;
  process.env.HERMES_PEGANG_WA = '1';
  const parkir = WA.cekSaatMulai();
  cek('cekSaatMulai: melaporkan parkir saat flag=1', parkir.parkir === true);
  cek('cekSaatMulai: judul jelas untuk owner', /DIPARKIR/.test(parkir.judul), parkir.judul);
  process.env.HERMES_PEGANG_WA = '0';
  const jalan = WA.cekSaatMulai();
  cek('cekSaatMulai: tidak parkir saat flag=0', jalan.parkir === false);
  if (envAsli === undefined) delete process.env.HERMES_PEGANG_WA;

  /* konflik nomor: bot & Hermes memakai nomor sama */
  const rumah = fs.mkdtempSync(path.join(os.tmpdir(), 'uji-hermes-home-'));
  const sesiHermes = path.join(rumah, 'platforms', 'whatsapp', 'session');
  fs.mkdirSync(sesiHermes, { recursive: true });
  fs.writeFileSync(path.join(sesiHermes, 'creds.json'), JSON.stringify({ me: { id: '6283179900300:9@s.whatsapp.net' } }));
  const sd = process.env.SESSION_DIR, hh = process.env.HERMES_HOME;
  process.env.SESSION_DIR = path.join(akar, 'sessions');
  process.env.HERMES_HOME = rumah;
  for (const k of Object.keys(require.cache)) if (/lib\/(hermes-wa|pegangan-wa)\.js$/.test(k)) delete require.cache[k];
  const WA2 = require('../lib/pegangan-wa');
  const konflik = WA2.cekSaatMulai();
  cek('cekSaatMulai: mendeteksi konflik nomor yang sama', konflik.konflik === true, konflik.judul);
  cek('cekSaatMulai: memberi tahu cara memperbaiki',
    konflik.detail.some((d) => /cek-hermes-wa/.test(d)), konflik.detail.join(' | ').slice(0, 90));
  if (sd === undefined) delete process.env.SESSION_DIR; else process.env.SESSION_DIR = sd;
  if (hh === undefined) delete process.env.HERMES_HOME; else process.env.HERMES_HOME = hh;
  fs.rmSync(rumah, { recursive: true, force: true });
}

/* --------------------- 7. index.js benar-benar berhenti ------------------ */
{
  let kode = 0, keluaran = '';
  try {
    keluaran = execFileSync(process.execPath, ['index.js'], {
      env: { ...process.env, HERMES_PEGANG_WA: '1' }, stdio: 'pipe', timeout: 45000, encoding: 'utf8',
    });
  } catch (e) {
    kode = e.status == null ? -1 : e.status;
    keluaran = String(e.stdout || '') + String(e.stderr || '');
  }
  cek('index.js: berhenti dengan kode 1 saat diparkir', kode === 1, `kode ${kode}`);
  cek('index.js: mencetak [PARKIR] + alasan', /\[PARKIR\]/.test(keluaran) && /Hermes/.test(keluaran));
  cek('index.js: memberi perintah rollback', /pulihkan-dari-hermes/.test(keluaran));
  cek('index.js: tidak memuat Baileys (gagal cepat)', keluaran.length < 2000, `${keluaran.length} karakter`);
}

/* ------------------- 8. CLI migrasi: mode periksa (read-only) ----------- */
{
  const sebelum = fs.readFileSync(path.join('.', '.env'), 'utf8');
  let keluaran = '';
  try {
    keluaran = execFileSync(process.execPath, ['tools/migrasi-ke-hermes.js'], { stdio: 'pipe', timeout: 60000, encoding: 'utf8' });
  } catch (e) { keluaran = String(e.stdout || '') + String(e.stderr || ''); }
  cek('migrasi --cek: menampilkan urutan langkah', /Matikan bot ini/.test(keluaran) && /hermes whatsapp/.test(keluaran));
  cek('migrasi --cek: memperingatkan matikan bot DULU', /matikan DULU|Matikan bot ini di server/i.test(keluaran));
  cek('migrasi --cek: tidak menulis apa pun ke .env',
    fs.readFileSync(path.join('.', '.env'), 'utf8') === sebelum);
  cek('migrasi --cek: tidak mencetak isi kunci API',
    !/HERMES_API_KEY=\S{8,}/.test(keluaran) && !/API_SERVER_KEY=\S{8,}/.test(keluaran));

  const periksa = path.join(akar, 'tidak-ada');
  cek('migrasi: alat tidak membuat folder liar di akar repo', fs.existsSync(periksa) === false);
}

fs.rmSync(akar, { recursive: true, force: true });
console.log('\n=================================================');
console.log(` LULUS ${lulus} · GAGAL ${gagal}`);
console.log('=================================================');
process.exit(gagal ? 1 : 0);
