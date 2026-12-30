# PACK HERMES — skill, memori, dan plugin gratis

Isi folder `hermes-pack/` adalah **102 skill siap pakai + 2 memori + daftar plugin gratis**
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
`/airich-kartu`, `/persona-owner-bot`, `/cari-web-sitasi`, `/diagnosa-log`, `/izin-owner`, dan
semua nama skill lain di daftar bawah (`/<nama-skill>`).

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

## 2. Pindah pack ke mesin lain (tanpa git)

```bash
npm run hermes:pack:zip      # menghasilkan hermes-pack-YYYYMMDD.zip (~170 KB)
```

Lalu di mesin tujuan: `unzip hermes-pack-YYYYMMDD.zip` → `npm run hermes:pack:pasang`.
Zip tidak di-commit (bisa dibuat ulang kapan saja).

## 3. Isi pack

### Skill

**102 skill dalam 11 kategori.** Daftar lengkap + tag ada di
`hermes-pack/DAFTAR-SKILL.md`.

**DevOps & hosting** (18): `backup-restore-otomatis`, `cron-pengingat`, `dashboard-web`, `dependensi-aman`, `deploy-railway`, `deploy-vps-pm2`, `diagnosa-log`, `disk-kuota`, `docker-compose`, `gate-uji-repo`, `git-displin`, `host-lokal-uji`, `log-rotasi`, `memori-node-sehat`, `rollout-bertahap`, `server-api-hermes`, `uptime-status`, `versi-rilis-changelog`

**Game** (16): `ekonomi-game-seimbang`, `game-arena-bot`, `game-biliar-fisika`, `game-catur-ai`, `game-html-mini`, `game-kuis-online`, `game-ludo-giliran`, `game-monopoli-papan`, `game-tebak-gambar`, `game-tebak-kata`, `game-tetris-kontrol`, `game-ular-tangga`, `game-uno-kartu`, `mabar-grup`, `sfx-game`, `turnamen-grup`

**WhatsApp** (14): `alat-grup`, `antispam-batas-laju`, `handover-nomor`, `kutip-balas-tag`, `multi-nomor`, `ops-bot-wa`, `pesan-interaktif`, `pesan-terjadwal`, `poll-voting-grup`, `saluran-newsletter`, `stiker-gambar-otomatis`, `template-pesan`, `unduh-media-wa`, `wa-beta-fitur`

**Media** (11): `audio-lagu-musik`, `gambar-ai`, `gambar-pencarian`, `konversi-media`, `lirik-sinkron`, `qr-barcode`, `spotify-ui-halaman`, `stiker-klip-wa`, `teks-jadi-gambar`, `video-potong-ffmpeg`, `wallpaper-live`

**AI & bahasa** (9): `airich-kartu`, `bahasa-daerah`, `konteks-hemat-token`, `persona-owner-bot`, `prompt-cepat`, `rantai-model-fallback`, `ringkasan-chat`, `roleplay-karakter`, `terjemahan-bahasa`

**Arsitektur bot** (8): `menu-registry`, `migrasi-skema`, `moderasi-konten`, `plugin-audit`, `plugin-lokal-hermes`, `sakelar-fitur`, `struktur-proyek`, `tombol-router`

**Data & info** (8): `cari-lokal-embedding`, `cari-web-sitasi`, `database-json-aman`, `fakta-live`, `impor-csv`, `kartu-skor-gambar`, `sheets-integrasi`, `validasi-payload`

**Keamanan** (6): `anti-phishing`, `audit-akses`, `data-sensitif`, `izin-owner`, `rahasia-aman`, `rate-limit-web`

**Ekonomi & level** (5): `ekonomi-bot`, `hadiah-harian`, `level-gamifikasi`, `premium-akses`, `toko-item`

**Integrasi** (4): `api-pihak-ketiga`, `email-notifikasi`, `rss-konten`, `webhook-pembayaran`

**Meta (menulis skill)** (3): `dokumentasi-repo`, `menulis-skill-baru`, `paket-proyek-baru`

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

## 5. Uji pack ini sendiri

```bash
npm run uji:pack
```

44 pemeriksaan, semuanya dijalankan sungguhan: frontmatter sah & description ≤ 60,
nama = nama folder, tidak ada rahasia (PAT/`sk-`/nomor utuh), dry-run tidak menulis,
`--terapkan` menulis ke folder yang benar, jalankan ulang tidak menimpa, memori
pengguna utuh, `--paksa` menimpa skill rusak, installer tanpa jaringan dan tanpa
penghapusan berkas, serta katalog plugin hanya berisi perintah resmi + tautan `https`, `related_skills`
harus menunjuk skill yang benar-benar ada, dan skill tersebar di ≥ 10 kategori (sekarang 11), serta `DAFTAR-SKILL.md` memuat
semua nama skill.

---

## 6. Membersihkan berkas lama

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

## 7. Kalau Hermes membaca pack ini tapi tidak memakainya

Bukan soal isi skill, biasanya soal pemuatan:

1. `hermes skills list` — kalau tidak muncul, folder salah (`HERMES_HOME` beda).
2. Skill baru aktif di **sesi baru**, bukan sesi yang sedang jalan.
3. `skills_list()` hanya menampilkan **indeks**; isi skill baru dimuat saat
   `skill_view()` dipanggil — jadi deskripsi harus cukup menjelaskan kapan dipakai.
4. Kalau skill ditolak: cek nama folder = `name` di frontmatter, dan `description`
   ≤ 60 karakter (paling sering ini).
