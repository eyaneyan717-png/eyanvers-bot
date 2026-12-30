# PACK HERMES — skill, memori, dan plugin gratis

Isi folder `hermes-pack/` adalah **21 skill siap pakai + 2 memori + daftar plugin gratis**
untuk Hermes Agent (Nous Research). Semua ditulis untuk bot WhatsApp repo ini, bukan
template kosong.

> **Jujur di depan:** perintah `hermes` **tidak tersedia di sandbox** tempat pack ini
> dibuat, jadi pack ini **tidak** dipasang langsung ke `~/.hermes`. Yang saya lakukan:
> menulis pack sesuai format resmi Hermes, menguji pemasangnya, lalu memberi Anda
> perintah untuk menjalankannya di mesin Anda. Tidak ada kode pihak ketiga yang
> diunduh oleh installer — semua isinya berkas teks di repo ini.

---

## 1. Cara pasang (2 menit)

```bash
# 1) lihat dulu apa yang akan terjadi (tidak menulis apa pun)
npm run hermes:pack

# 2) pasang ke ~/.hermes  (skill → ~/.hermes/skills/<kategori>/<nama>/SKILL.md)
npm run hermes:pack:pasang

# 3) pastikan terbaca Hermes
hermes skills list
```

Setelah itu skill langsung bisa dipanggil sebagai slash command di sesi **baru**:
`/ops-bot-wa`, `/handover-nomor`, `/server-api-hermes`, `/deploy-railway`,
`/stiker-klip-wa`, `/rantai-model-fallback`, `/rahasia-aman`, `/pesan-interaktif`,
`/database-json-aman`, `/gate-uji-repo`, `/game-arena-bot`, `/dashboard-web`,
`/webhook-pembayaran`, `/antispam-batas-laju`, `/alat-grup`, `/audio-lagu-musik`,
`/airich-kartu`, `/persona-owner-bot`, `/cari-web-sitasi`, `/diagnosa-log`, `/izin-owner`.

Opsi pemasang:

| Perintah | Arti |
|---|---|
| `npm run hermes:pack` | dry-run: tampilkan rencana, tidak menyentuh apa pun |
| `npm run hermes:pack:pasang` | benar-benar memasang |
| `node tools/pasang-hermes-pack.js --terapkan --paksa` | timpa skill yang sudah ada |
| `HERMES_HOME=/path/lain ...` | pasang ke rumah Hermes lain (mis. untuk uji) |

**Memori tidak pernah ditimpa.** Kalau `MEMORY.md`/`USER.md` sudah ada, isi pack
disimpan sebagai `MEMORY.usulan.md` / `USER.usulan.md` supaya Anda bisa gabungkan
sendiri. Installer juga tidak pernah menghapus berkas apa pun.

---

## 2. Isi pack

### Skill (21)

| Kategori | Skill | Isi nyata |
|---|---|---|
| whatsapp | `ops-bot-wa` | start/pairing/log/restart, pola error `[CONNECTED]`, `conflict`, `401`, `[PARKIR]` |
| whatsapp | `handover-nomor` | serah-terima nomor bot ↔ Hermes + rollback, sesi mana yang dipakai |
| whatsapp | `pesan-interaktif` | tombol nativeFlow / listMessage / kartu, fallback teks, id tombol wajib punya handler |
| devops | `server-api-hermes` | API server (port 8642, kunci, `/health`, `/v1/chat/completions`, session id) |
| devops | `deploy-railway` | deploy, crash loop, sesi WA harus di volume persisten |
| devops | `gate-uji-repo` | urutan gate uji sebelum commit, cara baca laporan LULUS/GAGAL |
| media | `stiker-klip-wa` | stiker webp 512 px (sharp), klip ≤6 detik 15 fps (ffmpeg), batas ukuran |
| ai | `rantai-model-fallback` | rantai model utama → cadangan, circuit breaker, hemat kuota |
| keamanan | `rahasia-aman` | `.env`, penyamaran kunci di log, rotasi kalau bocor |
| data | `database-json-aman` | tulis atomik `db.json`, cadangan harian, pulihkan tanpa kehilangan data |
| game | `game-arena-bot` | konsep game asli, SFX wajib, tema terang, kontrol tombol (bukan poll), state multiplayer |
| devops | `dashboard-web` | bind `0.0.0.0`, port dari env, host/origin preview, aset sebaris, proteksi tombol |
| integrasi | `webhook-pembayaran` | HMAC dari body mentah, balas 200 cepat, idempoten `event_id`, cocokkan nominal |
| whatsapp | `antispam-batas-laju` | `lib/antispam.js`: jendela 10 dtk, 8 pesan, mute 5 mnt, `check/isMuted/reset` |
| whatsapp | `alat-grup` | welcome, kick/promote, antilink, syarat bot jadi admin, JID bukan nama |
| media | `audio-lagu-musik` | `lib/audio-cari.js` (Deezer 30 dtk), `voices/anime/`, ffmpeg, batas ukuran |
| ai | `airich-kartu` | kelas `AIRich` + `.table()`, deteksi dukungan, cadangan nativeFlow |
| ai | `persona-owner-bot` | aturan persona, anti-karang, jangan bocorkan prompt sistem |
| data | `cari-web-sitasi` | `butuhCari`/`konteksCariWeb`, sebut sumber + tanggal, jangan halusinasi tautan |
| devops | `diagnosa-log` | pola `[CONNECTED]`/`conflict`/`401`/`ENOMEM`, lacak error pertama, restart aman |
| keamanan | `izin-owner` | pakai `m.sender`, gagal = tolak, jangan tampilkan daftar owner |

Tiap skill punya: frontmatter sah (`name`, `description` ≤ 60 karakter, `version`,
`license`, `tags`), lalu bagian **When to Use · Procedure · Pitfalls · Verification**.
Batas resmi Hermes: nama `^[a-z0-9][a-z0-9._-]*$`, isi ≤ 100.000 karakter.

### Memori (2)

- `memori/MEMORY.md` — fakta sistem: Baileys, registry `commands/index.js`, sesi,
  `lib/ai.js`, lokasi skill `~/.hermes/skills/`, dan pengingat bahwa
  **install ≠ enable** untuk plugin.
- `memori/USER.md` — preferensi owner: bahasa Indonesia, anti-gaya slop, tombol ≠ poll,
  SFX wajib, laporan harus berdasarkan uji nyata.

### Plugin gratis

Lihat `hermes-pack/plugins-gratis.md` — tabel provider memori gratis (bawaan Hermes,
OpenViking, Munin, Mem0, dll), perintah katalog resmi, dan daftar
**"jangan dipasang dulu"** beserta alasannya.

---

## 3. Plugin & memori gratis — perintah untuk Anda jalankan

Ini perintah **resmi** Hermes; saya tidak bisa menjalankannya dari sini.

```bash
# lihat katalog
hermes plugins search memory
hermes plugins info <nama>
hermes plugins capabilities <nama>

# pasang lalu AKTIFKAN (install saja belum aktif)
hermes plugins install <nama>
hermes plugins enable <nama>

# memori
hermes memory setup      # pilih satu provider
hermes memory status
hermes memory off
```

Aturan yang sudah terbukti dari dokumentasi:

1. **install ≠ enable** — plugin terpasang tapi belum aktif sampai `plugins enable`.
2. Hanya **satu** provider memori aktif; memori bawaan (`MEMORY.md` / `USER.md`) tetap jalan.
3. Plugin komunitas punya hak akses (beberapa membuka tool terminal) — baca manifest
   sebelum enable; `hermes plugins install` menjalankan security scan, baca hasilnya.
4. Plugin `model-provider` lewat CLI native sering **gagal senyap** karena hanya dibaca
   dari `~/.hermes/plugins/model-providers/`. Kalau provider tidak muncul, itu sebabnya.
5. **Jangan** memasang bridge WhatsApp pada nomor yang sama dengan bot Node —
   sesi akan konflik. Pakai nomor berbeda.

---

## 4. Uji pack ini sendiri

```bash
npm run uji:pack
```

41 pemeriksaan, semuanya dijalankan sungguhan: frontmatter sah & description ≤ 60,
nama = nama folder, tidak ada rahasia (PAT/`sk-`/nomor utuh), dry-run tidak menulis,
`--terapkan` menulis ke folder yang benar, jalankan ulang tidak menimpa, memori
pengguna utuh, `--paksa` menimpa skill rusak, installer tanpa jaringan dan tanpa
penghapusan berkas, serta katalog plugin hanya berisi perintah resmi + tautan `https`, `related_skills`
harus menunjuk skill yang benar-benar ada, dan skill tersebar di ≥ 5 kategori.

---

## 5. Membersihkan berkas lama (bagian lain permintaan)

```bash
npm run bersih:lama              # laporan saja
npm run hermes:pack              # cek pack (tidak menulis)
node tools/bersih-lama.js --terapkan   # benar-benar bersihkan
```

Yang dilakukan: berkas **kode** di akar repo yang namanya tidak dirujuk siapa pun
dihapus (masih ada di riwayat git), sedangkan **dokumen** lama dipindah ke
`dokumen-lama/` — tidak ada isinya yang hilang.

Hasil bersih-bersih ini (sudah dijalankan):

- **11 kode dihapus**: `audit-addpesan.js`, `audit-batchlain.js`, `audit-batchlain2.js`,
  `audit-batchlain3.js`, `audit-bubble.js`, `audit-identitas.js`, `audit-owner-bot.js`,
  `buat-preview.js`, `cek-ai.js`, `arsip-game-lama/`, `arsip-kode-lama/`.
- **15 dokumen dipindah** ke `dokumen-lama/` (laporan audit lama, profil, status fitur).
- **16 sampah runtime dibuang**: 12 berkas `tmp/mini/*.html` + 4 `contoh-html/pratinjau-*.png`.
- **Tidak disentuh**: `assets/`, `data/`, `sessions/`, `database/`, `contoh-html/`,
  `tools/`, `lib/`, `commands/`, `hermes-pack/`, `.env`, dan semua dokumen yang masih
  dipakai (`README.md`, `DEPLOY.md`, `CARA-PUSH.md`, `HERMES.md`, `MIGRASI-HERMES-WA.md`, …).

Huruf besar di atas bukan gaya-gayaan: itu daftar berkas yang benar-benar dipindah.

---

## 6. Kalau Hermes membaca pack ini tapi tidak memakainya

Bukan soal isi skill, biasanya soal pemuatan:

1. `hermes skills list` — kalau tidak muncul, folder salah (`HERMES_HOME` beda).
2. Skill baru aktif di **sesi baru**, bukan sesi yang sedang jalan.
3. `skills_list()` hanya menampilkan **indeks**; isi skill baru dimuat saat
   `skill_view()` dipanggil — jadi deskripsi harus cukup menjelaskan kapan dipakai.
4. Kalau skill ditolak: cek nama folder = `name` di frontmatter, dan `description`
   ≤ 60 karakter (paling sering ini).
