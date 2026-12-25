# INFO UPDATE BOT

Catatan rilis bot. Dibaca oleh perintah `.changelog` (semua pengguna) dan
dikirim ke saluran WhatsApp lewat `.postupdate` (owner).
Entri **terbaru selalu di paling atas**.


## 2026-12-10 — Fitur dari 108 bot GitHub: 3.072 perintah, 50,8% katalog Zireku

- **Katalog pembanding baru**: 449 repo bot WhatsApp di GitHub dipanen, 397 README disimpan, 108 di antaranya menghasilkan **1.139 nama perintah unik** → `data/katalog-bot-lain.json`. Cek sendiri: `.cekfitur` (sekarang ada baris pembanding bot GitHub).
- **4 modul baru**: `tekskit` (90 perintah teks/sandi/hash/hitung), `grupkit` (18 alat grup + **23 anti-fitur yang benar-benar ditegakkan**), `medkit` (9 konversi media: `img2png`, `img2jpg`, `img2webp`, `imageinfo`, `mediainfo`, `vtoimg`, `videotovn`, `audio2mp3`, `qr`), `carifitur` (`.carifitur`, `.fiturkategori`, `.infofitur`).
- **Anti-fitur baru**: anti-link TikTok/IG/FB/YouTube/capcut/saluran/daget, anti-forward, anti-kata porno, anti-video/foto/voice-note, anti-tag-status/admin, anti-swgc, anti-virtex, **anti-call** (tolak panggilan), **automute/autounmute** (tutup grup 5 menit), **autopromote/autodemote**.
- **Modul `lainkit` (66 nama)**: variabel bot (`.setvar` `.getvar` `.delvar` `.listvar`), sakelar perintah (`.enable` `.disable` `.fiturmati`), info (`.hello` `.source` `.metrics` `.countstats` `.privacy` `.donation`), grup (`.groupbackup` `.grouprestore` `.whois` `.feedback` `.bacasaran`), hiburan (`.say` `.rps`) + 13 alias (`video`, `fb`, `insta`, `img`, `stats`, `test`, `gemini`, `deepseek`, `ask`, `agent`, `schedule`, `infogc`).
- **Kuis tidak pernah mati lagi**: `lib/kuis-online.js` kini punya bank soal lokal (77 soal, 14 jenis) + generator hitung cepat. Kalau API publik tumbang, soal tetap keluar.
- **Game Center**: arcade HTML jadi tombol pertama dan dijelaskan di katalog, plus keterangan label "Diteruskan".
- **Rincian lengkap**: `LAPORAN-FITUR-BOT-LAIN.md` (termasuk daftar fitur yang sengaja tidak dibuat: AI berbayar, manga/anime, hosting subbot, struk palsu).

## 2026-12-21 — Cek lengkap, Voice Changer 191 nama, cakupan Zireku 49%

- **Perintah cek baru**: `.ceknik` `.cekplat` `.cekhp` `.cekwa` `.cekresi` `.cekcuaca` `.cekgempa` `.cekkurs` `.cekip` `.cekusia` `.cekweton` `.cekzodiak` `.ceknpwp` `.cekbpjs` `.ceksim` `.cekbansos` `.cekpajak` `.cekpip` `.cekinsentif` `.stalkgithub` `.stalknpm` `.stalkroblox` `.stalktiktok` — semuanya data resmi/terbuka, bukan karangan. Lihat semuanya: `.cek`.
- **Voice Changer 191 nama**: `.abigail <teks>` … `.xavier <teks>` jadi voice note; `.daftarsuara` untuk daftar, `.suarainfo` untuk detail suara.
- **Nama katalog Zireku** yang dulu "tidak dikenal" sekarang jalan: `.allmenu` `.check` `.profile` `.pocket` `.gc` `.everyone` `.captcha` dan lainnya (19 alias).
- **Fitur grup baru**: `.admin`, `.groups`, `.accept`, `.requestlist`, `.mute`/`.unmute`, `.setnamegc`, `.kickall` (pakai konfirmasi).
- **Cek cakupan**: `.cekfitur` — 658/1336 nama katalog Zireku dikenali (49,3%), naik dari 33,9%. Rincian & alasan: `LAPORAN-ZIREKU-3.md`.

## 2026-12-10 — Arena AI jadi lapisan AI paling depan

- Bot sekarang memakai **Arena AI** (`api.arena.ai/v1`) sebagai provider pertama sebelum Gemini, Groq, dan lainnya — satu key untuk model kelas atas.
- Kalau Arena bermasalah, bot **tidak menunggu**: saldo kosong → dimatikan 6 jam, key ditolak → 24 jam, lalu jawaban tetap keluar dari provider cadangan.
- Perintah owner baru: `.cekarena` (status), `.cekarena tes` (uji sungguhan), `.cekarena reset` (hidupkan lagi setelah saldo diisi).
- Catatan: Arena AI berbayar. Selama saldo akun masih 0, bot otomatis memakai provider lain — fitur lain tidak terpengaruh.

## 2026-12-10 — Gambar kartu UNO (tangan pemain)

- Tangan pemain sekarang dikirim sebagai **gambar kartu** di DM (bukan cuma daftar teks), lengkap dengan warna & simbol aslinya.
- 231 gambar kartu: klasik 54, FLIP sisi terang 54, FLIP sisi gelap 54 (pink/teal/oranye/ungu), No Mercy 69 (+2/+4/+6/+10, wild reverse +4, roulette, buang semua, skip semua).
- Perintah baru `.uno meja` — lihat gambar 3 kartu teratas di meja (aman di grup, tanpa membuka kartu siapa pun).
- Grup tetap tidak pernah menerima gambar tangan pemain.

## 2026-12-10 — Auto-post update & statistik saluran

- **Auto-post**: owner tinggal `.autopost on`, lalu setiap `.tambahupdate` langsung terkirim ke saluran. Matikan dengan `.autopost off`.
- **Statistik saluran**: `.statistiksaluran` menampilkan pengikut terakhir, angka hari ini, kemarin, selisih harian, puncak, dan grafik 7 hari. `.statistiksaluran cek` membaca angka terbaru langsung dari WhatsApp.
- Angka pengikut dicatat otomatis tiap hari (tanpa cron) setiap kali jumlahnya dibaca, disimpan 90 hari terakhir.
- Kalau nomor bot belum jadi admin saluran, bot menjelaskan penyebabnya — catatan update tetap tersimpan.

## 2026-12-10 — Saluran resmi & info update

- Saluran resmi bot: **EYANVERS • Eyan** — https://whatsapp.com/channel/0029VbDnk99Au3aVk9sici03
- Perintah baru `.infosaluran` — kartu saluran (nama, status, jumlah pengikut, link untuk ikut).
- Perintah baru `.changelog` — info update bot langsung di chat (`.changelog semua` untuk seluruh riwayat).
- Owner: `.postupdate` mengirim catatan update ke saluran, `.tambahupdate Judul | isi` menambah catatan baru.
- Link saluran sekarang ikut tampil di menu utama (tombol **BUKA SALURAN**) dan di kartu profil owner — tidak perlu isi `.env` lagi.

## 2026-12-10 — UNO Flip! & UNO Show 'em No Mercy

- `.uno start flip` — 112 kartu dua sisi. Kartu *flip* membalik tumpukan buang, tumpukan sisa, dan semua tangan. Sisi terang: *draw one*, *wild draw 2*; sisi gelap: *draw five*, *skip semua*, *wild draw color*.
- `.uno start nomercy` — 168 kartu: +2/+4/+6/+10, *wild reverse +4*, *roulette warna*, *buang semua*, *skip semua*, kartu 7 tukar tangan, kartu 0 serahkan tangan.
- Aturan resmi dijalankan penuh: stacking nilai (kartu tarik harus ≥ nilai terakhir), **25 kartu = gugur**, dan tarik terus sampai dapat kartu yang bisa dimainkan.
- Varian bisa digabung bot: `.uno start flip bot 2`, `.uno start nomercy bot`.

## 2026-12-10 — Game Center dirombak

- 93 game lama dipensiunkan (ludo, catur, ular tangga, poker, slot, werewolf, dll). File dan riwayatnya tetap ada di arsip — tidak dihapus.
- Yang tersisa: **UNO generasi baru** + **43 game kuis/kata/logika**.
- `.gamecenter` sekarang katalog rapi + panel tombol, tanpa poll.

## 2026-12-10 — UNO aturan resmi

- UNO ditulis ulang: kartu tangan hanya dikirim ke **DM**, grup cuma dapat rekap meja.
- Main pakai **nama kartu** (`uno p merah5`, `uno p +4 biru`, `uno d`), bukan nomor indeks.
- +4 hanya sah kalau tidak punya kartu sewarna; lupa bilang UNO = ambil 2; bot 3 tingkat kesulitan.
