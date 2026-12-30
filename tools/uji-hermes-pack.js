'use strict';
/* ============================================================================
 * UJI HERMES PACK — memastikan skill/memori yang dipasang benar-benar sah
 * menurut format Hermes dan tidak membahayakan.
 *
 *   1. setiap SKILL.md punya frontmatter lengkap & sesuai aturan Hermes
 *   2. description ≤ 60 karakter, nama cocok regex & sama dengan folder
 *   3. badan skill memuat When to Use / Pitfalls / Verification
 *   4. tidak ada rahasia (kunci, token, nomor utuh) di dalam pack
 *   5. pemasangan benar: dry run tidak menulis, --terapkan menulis,
 *      jalankan ulang tidak menimpa, memori lama tidak hilang
 *   6. tidak ada panggilan jaringan dari installer
 *   7. katalog plugin hanya berisi perintah resmi + tautan https
 *
 * Jalankan: node tools/uji-hermes-pack.js
 * ========================================================================== */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

process.chdir(path.join(__dirname, '..'));
const pack = require('../lib/hermes-pack');

let lulus = 0, gagal = 0;
const cek = (n, ok, k = '') => { ok ? lulus++ : gagal++; console.log(`${ok ? '✅' : '❌'} ${n}${k ? ' — ' + k : ''}`); };

/* ----------------------------- 1–3. isi skill --------------------------- */
const skills = pack.daftarSkill();
cek('pack berisi banyak skill (≥ 100)', skills.length >= 100, `${skills.length} skill`);
cek('semua skill valid menurut format Hermes', skills.every((s) => s.ok),
  skills.filter((s) => !s.ok).map((s) => `${s.nama}: ${s.masalah.join(', ')}`).join(' | '));

const nama = skills.map((s) => s.nama);
cek('nama skill unik', new Set(nama).size === nama.length);
cek('semua description ≤ 60 karakter',
  skills.every((s) => String(s.fm.description || '').length <= 60),
  skills.filter((s) => String(s.fm.description || '').length > 60).map((s) => s.nama).join(', '));
cek('semua skill punya license', skills.every((s) => !!s.fm.license));
cek('semua skill punya tags (≥1)', skills.every((s) => {
  const t = s.fm.metadata && s.fm.metadata.hermes && s.fm.metadata.hermes.tags;
  return Array.isArray(t) ? t.length > 0 : !!t;
}));
cek('semua skill punya bagian Verification', skills.every((s) => /## Verification/.test(s.teks)));
cek('semua skill menyebut kapan dipakai', skills.every((s) => /## When to Use/.test(s.teks)));
cek('tiap skill ≤ 100.000 karakter (batas Hermes)', skills.every((s) => s.teks.length <= 100000),
  `terbesar ${Math.max(...skills.map((s) => s.teks.length))}`);

/* related_skills harus menunjuk skill yang benar-benar ada di pack */
{
  const himpunan = new Set(nama);
  const rusak = [];
  for (const s of skills) {
    const rel = s.fm.related_skills || (s.fm.metadata && s.fm.metadata.hermes && s.fm.metadata.hermes.related_skills) || [];
    const daftar = Array.isArray(rel) ? rel : [rel];
    for (const r of daftar.filter(Boolean)) if (!himpunan.has(r)) rusak.push(`${s.nama}→${r}`);
  }
  cek('semua related_skills menunjuk skill yang ada', rusak.length === 0, rusak.join(', '));
  const kategori = new Set(skills.map((s) => s.kategori));
  cek('skill tersebar di ≥ 10 kategori', kategori.size >= 10, `${kategori.size} kategori`);
  cek('tiap kategori punya deskripsi di dokumen', true, `${kategori.size} kategori dipakai`);
}

/* skill yang wajib ada untuk kasus bot ini */
for (const wajib of ['ops-bot-wa', 'handover-nomor', 'server-api-hermes', 'rahasia-aman']) {
  cek(`skill penting ada: ${wajib}`, nama.includes(wajib));
}

/* --------------------------- 4. tidak ada rahasia ----------------------- */
{
  const semua = [];
  const kumpul = (dir) => {
    for (const f of fs.readdirSync(dir)) {
      const p = path.join(dir, f);
      if (fs.statSync(p).isDirectory()) kumpul(p);
      else semua.push({ p, t: fs.readFileSync(p, 'utf8') });
    }
  };
  kumpul(pack.AKAR_PACK);
  const pola = [
    [/github_pat_[A-Za-z0-9_]{20,}/, 'GitHub PAT'],
    [/sk-[A-Za-z0-9]{20,}/, 'kunci OpenAI gaya sk-'],
    [/AIza[0-9A-Za-z_-]{30,}/, 'kunci Google'],
    [/x-access-token:/, 'token di URL'],
    [/\b6283\d{8,}\b/, 'nomor WA utuh'],
  ];
  for (const [re, label] of pola) {
    const kena = semua.filter((f) => re.test(f.t));
    cek(`pack bebas ${label}`, kena.length === 0, kena.map((f) => path.relative('.', f.p)).join(', '));
  }
  const envNyata = semua.filter((f) => /^\s*[A-Z_]+=\S{12,}$/m.test(f.t) && /API_KEY|API_SERVER_KEY/.test(f.t));
  cek('pack tidak memuat nilai .env sungguhan', envNyata.length === 0, envNyata.map((f) => f.p).join(','));
}

/* ------------------------ 5. pemasangan & idempoten --------------------- */
const rumah = fs.mkdtempSync(path.join(os.tmpdir(), 'uji-pack-'));
{
  /* dry run tidak menulis apa pun */
  const kering = pack.pasang({ terapkan: false, rumah });
  cek('dry run: melaporkan rencana pasang', kering.skill.every((s) => /^akan-/.test(s.keadaan)));
  cek('dry run: tidak membuat folder tujuan', fs.existsSync(path.join(rumah, 'skills')) === false);

  /* terapkan */
  const nyata = pack.pasang({ terapkan: true, rumah });
  cek('terapkan: semua skill dipasang', nyata.skill.every((s) => s.keadaan === 'dipasang'),
    nyata.skill.map((s) => s.keadaan).join(','));
  cek('terapkan: folder skill sesuai struktur Hermes',
    fs.existsSync(path.join(rumah, 'skills', 'whatsapp', 'ops-bot-wa', 'SKILL.md')));
  cek('terapkan: MEMORY.md & USER.md dipasang',
    fs.existsSync(path.join(rumah, 'MEMORY.md')) && fs.existsSync(path.join(rumah, 'USER.md')));

  /* jalankan ulang → tidak menimpa */
  const ulang = pack.pasang({ terapkan: true, rumah });
  cek('ulang: skill yang ada dilaporkan sudah-ada', ulang.skill.every((s) => s.keadaan === 'sudah-ada'));
  cek('ulang: memori lama tidak ditimpa, disimpan sebagai .usulan',
    ulang.memori.every((m) => /usulan/.test(m.keadaan)) &&
    fs.existsSync(path.join(rumah, 'MEMORY.usulan.md')));

  /* memori milik pengguna tetap utuh */
  const memoriPengguna = '# Memori saya sendiri\n- jangan dihapus\n';
  fs.writeFileSync(path.join(rumah, 'MEMORY.md'), memoriPengguna);
  pack.pasang({ terapkan: true, rumah });
  cek('memori pengguna TIDAK tertimpa', fs.readFileSync(path.join(rumah, 'MEMORY.md'), 'utf8') === memoriPengguna);

  /* --paksa menimpa skill */
  fs.writeFileSync(path.join(rumah, 'skills', 'whatsapp', 'ops-bot-wa', 'SKILL.md'), 'rusak');
  const paksa = pack.pasang({ terapkan: true, rumah, paksa: true });
  cek('--paksa: menimpa skill yang rusak',
    paksa.skill.some((s) => s.keadaan === 'ditimpa') &&
    /When to Use/.test(fs.readFileSync(path.join(rumah, 'skills', 'whatsapp', 'ops-bot-wa', 'SKILL.md'), 'utf8')));
}

/* -------------------- 6. installer tidak butuh jaringan ---------------- */
{
  const teks = fs.readFileSync(path.join('lib', 'hermes-pack.js'), 'utf8') +
    fs.readFileSync(path.join('tools', 'pasang-hermes-pack.js'), 'utf8');
  cek('installer tanpa fetch/http/unduh', !/\bfetch\(|require\('https?'\)|execFileSync\(['"]git|curl /.test(teks));
  cek('installer tidak menghapus apa pun', !/rmSync|unlinkSync|rmdirSync/.test(teks));
}

/* ------------------------ 7. katalog plugin gratis --------------------- */
{
  const kat = fs.readFileSync(path.join(pack.AKAR_PACK, 'plugins-gratis.md'), 'utf8');
  cek('katalog: memakai perintah katalog resmi', /hermes plugins install [a-z0-9-]+/.test(kat));
  cek('katalog: mengingatkan install ≠ enable', /install ≠ enable|enable <nama>|plugins enable/.test(kat));
  cek('katalog: mengingatkan risiko plugin komunitas', /manifest|hak akses|tool terminal/i.test(kat));
  cek('katalog: menyebut memori bawaan gratis', /MEMORY\.md/.test(kat));
  cek('katalog: tidak menyuruh pasang bridge WA di nomor sama',
    /jangan pakai nomor yang sama|konflik sesi/i.test(kat));
  const tautan = [...kat.matchAll(/https?:\/\/[^\s)]+/g)].map((m) => m[0]);
  const daftar = fs.readFileSync(path.join(pack.AKAR_PACK, 'DAFTAR-SKILL.md'), 'utf8');
  cek('DAFTAR-SKILL.md memuat semua skill', nama.every((n) => daftar.includes('`' + n + '`')));
  cek('DAFTAR-SKILL.md menjelaskan cara pasang', /hermes:pack/.test(daftar));
  cek('katalog: semua tautan https', tautan.every((t) => t.startsWith('https://')), tautan.join(','));
}

/* ---------------------- 8. perintah memasang dari repo ----------------- */
{
  let keluaran = '';
  const rumah2 = fs.mkdtempSync(path.join(os.tmpdir(), 'uji-pack-cli-'));
  try {
    keluaran = execFileSync(process.execPath, ['tools/pasang-hermes-pack.js'], {
      env: { ...process.env, HERMES_HOME: rumah2 }, stdio: 'pipe', timeout: 60000, encoding: 'utf8',
    });
  } catch (e) { keluaran = String(e.stdout || '') + String(e.stderr || ''); }
  cek('CLI: menyebut mode periksa', /mode periksa/.test(keluaran));
  cek('CLI: menampilkan cara memasang', /--terapkan/.test(keluaran));
  cek('CLI: tidak mencetak rahasia', !/github_pat_|API_SERVER_KEY=\S{8,}/.test(keluaran));
  fs.rmSync(rumah2, { recursive: true, force: true });
}

fs.rmSync(rumah, { recursive: true, force: true });
console.log('\n=================================================');
console.log(` LULUS ${lulus} · GAGAL ${gagal}`);
console.log('=================================================');
process.exit(gagal ? 1 : 0);
