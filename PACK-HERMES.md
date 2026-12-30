# PACK HERMES — skill, memori, dan plugin gratis

Isi folder `hermes-pack/` adalah **79 skill siap pakai + 2 memori + daftar plugin gratis**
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

## 2. Isi pack

### Skill

**79 skill dalam 11 kategori.**

**DevOps & hosting** (15)
- `backup-restore-otomatis` — Cadangkan data bot berkala dan buktikan bisa dipulihkan
- `cron-pengingat` — Jadwalkan pengingat, event, dan adzan tanpa bentrok
- `dashboard-web` — Jalankan dashboard web bot agar bisa dibuka dari HP/luar
- `dependensi-aman` — Tambah dan perbarui paket npm tanpa merusak bot
- `deploy-railway` — Deploy & perbaiki bot Node di Railway (env, log, crash loop)
- `deploy-vps-pm2` — Jalankan bot di VPS dengan proses yang tidak mati
- `diagnosa-log` — Baca log bot untuk menemukan penyebab masalah nyata
- `gate-uji-repo` — Jalankan dan tafsirkan seluruh gate uji repo sebelum commit
- `git-displin` — Commit, revert, dan push aman tanpa membocorkan token
- `host-lokal-uji` — Jalankan bot di lokal tanpa mengganggu nomor utama
- `log-rotasi` — Simpan log secukupnya, jangan sampai memenuhi disk
- `memori-node-sehat` — Jaga pemakaian RAM bot agar tidak mati mendadak
- `server-api-hermes` — Kelola API server Hermes (kunci, port, health, sesi)
- `uptime-status` — Pantau kesehatan bot dan tampilkan status yang jujur
- `versi-rilis-changelog` — Catat versi, commit, dan riwayat fitur bot

**Game** (13)
- `game-arena-bot` — Bikin game bot sesuai konsep aslinya, bersuara, tema cerah
- `game-biliar-fisika` — Biliar: sudut, gesekan, dan deteksi masuk lubang
- `game-catur-ai` — Catur lawan AI: langkah sah dan nilai bidak
- `game-html-mini` — Game HTML mini: muat cepat, tetap jalan tanpa jaringan
- `game-kuis-online` — Kuis: bank soal lokal, tanpa duplikat, tanpa jawaban bocor
- `game-ludo-giliran` — Ludo: dadu, jalur, dan urutan giliran konsisten
- `game-monopoli-papan` — Monopoli: properti, sewa, dan uang tetap seimbang
- `game-tebak-kata` — Tebak kata/emoji: petunjuk jelas, jawaban tidak bocor
- `game-tetris-kontrol` — Tetris: jatuh, putar, dan bersihkan baris dengan benar
- `game-ular-tangga` — Papan ular tangga: aturan, dadu, dan giliran benar
- `game-uno-kartu` — UNO: kartu, warna, dan aturan khusus tanpa kacau
- `mabar-grup` — Main bareng di grup: lobi, giliran, dan keluar masuk peserta
- `sfx-game` — Semua game wajib bersuara: pola SFX yang konsisten

**WhatsApp** (11)
- `alat-grup` — Alat admin grup WhatsApp yang aman, tidak salah tendang
- `antispam-batas-laju` — Redam spam dan flood tanpa memblokir pengguna wajar
- `handover-nomor` — Serahkan/tarik kembali nomor WhatsApp antara bot dan Hermes
- `kutip-balas-tag` — Kutip, balas, dan tag orang dengan benar di grup
- `ops-bot-wa` — Operasikan bot WhatsApp EYANVERS: start, pairing, log
- `pesan-interaktif` — Kirim tombol, list, dan kartu WhatsApp yang hidup
- `saluran-newsletter` — Kirim ke Saluran WhatsApp dan baca pengikutnya
- `stiker-gambar-otomatis` — Bikin stiker, avatar, dan gambar profil dari bahan apa pun
- `template-pesan` — Susun teks pesan bot yang konsisten dan tidak berantakan
- `unduh-media-wa` — Ambil media dari pesan masuk dengan aman dan hemat
- `wa-beta-fitur` — Uji fitur WhatsApp beta tanpa merusak jalur stabil

**Media** (9)
- `audio-lagu-musik` — Cari dan kirim audio lagu, klip, dan suara karakter
- `gambar-ai` — Buat/ubah gambar dengan AI secara jujur dan aman
- `gambar-pencarian` — Cari gambar dan foto profil tanpa melanggar hak cipta
- `lirik-sinkron` — Tampilkan lirik yang benar, bukan karangan
- `spotify-ui-halaman` — Kelola halaman UI Spotify di dalam bot
- `stiker-klip-wa` — Buat stiker & klip WhatsApp (ffmpeg/sharp) dengan aman
- `teks-jadi-gambar` — Render teks jadi kartu gambar yang enak dibaca
- `video-potong-ffmpeg` — Potong, kompres, dan ubah video/audio dengan ffmpeg
- `wallpaper-live` — Wallpaper/video latar yang tetap ringan dan legal

**AI & bahasa** (7)
- `airich-kartu` — Kirim kartu kaya AIRich dengan cadangan tombol nativeFlow
- `konteks-hemat-token` — Kelola riwayat percakapan agar murah dan tetap nyambung
- `persona-owner-bot` — Atur gaya jawaban bot agar konsisten dan tidak mengarang
- `rantai-model-fallback` — Atur rantai model AI + cadangan otomatis dan hemat kuota
- `ringkasan-chat` — Ringkas percakapan panjang tanpa kehilangan poin penting
- `roleplay-karakter` — Main peran karakter tanpa keluar dari batas aman
- `terjemahan-bahasa` — Terjemahkan dengan tepat tanpa merusak nama dan istilah

**Arsitektur bot** (6)
- `menu-registry` — Tambah perintah dan menu tanpa merusak registry
- `migrasi-skema` — Ubah struktur data lama tanpa kehilangan data pengguna
- `moderasi-konten` — Saring kata kasar dan konten berisiko secara proporsional
- `plugin-audit` — Nilai plugin pihak ketiga sebelum dipasang
- `sakelar-fitur` — Nyalakan/matikan fitur bot tanpa deploy ulang
- `tombol-router` — Rutekan id tombol ke perintah dengan cara yang benar

**Data & info** (6)
- `cari-web-sitasi` — Cari info terbaru di web dan sebut sumbernya dengan benar
- `database-json-aman` — Baca-tulis database JSON bot tanpa korup atau data hilang
- `fakta-live` — Jawab fakta berubah cepat dengan data terbaru, bukan hafalan
- `kartu-skor-gambar` — Rank card dan kartu skor yang rapi di HP
- `sheets-integrasi` — Sinkronkan data bot ke Google Sheets dengan aman
- `validasi-payload` — Jangan percaya input: validasi sebelum diproses

**Ekonomi & level** (5)
- `ekonomi-bot` — Atur uang, harga, dan transaksi bot tanpa saldo minus
- `hadiah-harian` — Hadiah harian & bonus tanpa bisa diklaim berkali-kali
- `level-gamifikasi` — Level, XP, dan papan peringkat yang adil
- `premium-akses` — Kunci fitur premium dan batas pemakaian harian
- `toko-item` — Toko & inventori: stok, harga, dan kepemilikan konsisten

**Keamanan** (4)
- `anti-phishing` — Kenali tautan menipu sebelum pengguna mengkliknya
- `data-sensitif` — Samarkan dan lindungi data pribadi di bot
- `izin-owner` — Pastikan perintah berbahaya hanya bisa dipakai owner
- `rahasia-aman` — Jaga rahasia (API key, sesi WA) agar tidak bocor

**Integrasi** (2)
- `api-pihak-ketiga` — Panggil API luar dengan timeout, retry, dan kunci yang aman
- `webhook-pembayaran` — Terima webhook pembayaran dengan aman dan idempoten

**Meta (menulis skill)** (1)
- `menulis-skill-baru` — Tulis skill Hermes baru yang sah dan benar-benar berguna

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

42 pemeriksaan, semuanya dijalankan sungguhan: frontmatter sah & description ≤ 60,
nama = nama folder, tidak ada rahasia (PAT/`sk-`/nomor utuh), dry-run tidak menulis,
`--terapkan` menulis ke folder yang benar, jalankan ulang tidak menimpa, memori
pengguna utuh, `--paksa` menimpa skill rusak, installer tanpa jaringan dan tanpa
penghapusan berkas, serta katalog plugin hanya berisi perintah resmi + tautan `https`, `related_skills`
harus menunjuk skill yang benar-benar ada, dan skill tersebar di ≥ 10 kategori.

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
