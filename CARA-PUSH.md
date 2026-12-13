# CARA PUSH 21 COMMIT KE GITHUB

Semua sudah teruji. Bundle sudah **dibuktikan** bisa mengambil dari commit
`e37809f` (remote sekarang) sampai `90f92fc` — 21 commit, lengkap, tanpa file
rahasia.

---

## CARA A — Langsung dari server bot (paling mudah)

Masuk ke server bot, lalu:

```bash
cd ~/eyanvers-bot
bash push-github.sh
```

Skrip akan minta PAT (input tersembunyi). Tempel, tekan Enter. Selesai.

> Kalau skripnya belum ada di server, ambil dari workspace: `push-github.sh`.

**Membuat PAT:**
1. github.com → Settings → Developer settings → Personal access tokens →
   **Tokens (classic)** → Generate new token
2. Centang **`repo`** (atau *Contents: Read and write* untuk fine-grained)
3. Pilih repo `eyaneyan717-png/eyanvers-bot`, masa berlaku 7 hari
4. Copy token (`ghp_...`) — hanya muncul sekali

Setelah push berhasil, **hapus/expire** token itu.

---

## CARA B — Pakai bundle (kalau tidak mau menempel PAT di server)

1. Unduh dua file dari workspace:
   - `eyanvers-21commit.bundle` (6.8 MB)
   - `push-github.sh`
2. Taruh di komputer, lalu di dekat repo:

```bash
# kalau repo sudah ada
cd eyanvers-bot
git fetch /path/ke/eyanvers-21commit.bundle main:main
git log --oneline -3        # harus muncul 90f92fc
bash /path/ke/push-github.sh .
```

---

## CARA C — Lewat GitHub Desktop / VS Code (tanpa terminal)

1. Unduh `eyanvers-21commit.bundle`
2. Di repo lokal: **Repository → Fetch** lalu jalankan
   `git fetch <path-bundle> main:main`
3. Klik **Push origin** di GitHub Desktop
4. Login GitHub Desktop sudah menyimpan kredensialmu

---

# SETELAH PUSH — DEPLOY DI SERVER BOT

```bash
cd ~/eyanvers-bot
git pull
npm install          # akan lebih lama: mengunduh model removebg (~132 MB)
pm2 restart eyanvers
pm2 logs eyanvers --lines 50
```

**Tidak perlu install ffmpeg** — sudah pakai `ffmpeg-static` (7.0.2).

ImageMagick tetap disarankan:
```bash
pkg install imagemagick     # Termux
# atau
sudo apt install imagemagick  # VPS
```
Tanpa ImageMagick pun 31 efek foto tetap jalan (ada cadangan sharp).

---

# CARA MEMASTIKAN SUKSES

Di server, setelah `git pull`:

```bash
git log --oneline -3
# harus terlihat:
# 90f92fc Sempurnakan: togif/tovideo mustahil dipakai...
# 594078c Laporan: verifikasi tuntas + rincian 8 kebocoran nama bot
# 1757291 Bersihkan nama bot lain dari menu + verifikasi tuntas
```

Lalu di WhatsApp:
```
.menu          → kartu + panel keluar
.togif         → reply stiker, harus keluar GIF/video
.removebg      → reply foto, harus jadi PNG transparan
.tot           → jumlah fitur
```

---

# 21 COMMIT YANG AKAN MASUK

```
90f92fc Sempurnakan: togif/tovideo mustahil dipakai, alias beli & verifikasi salah, ffmpeg-static
594078c Laporan: verifikasi tuntas + rincian 8 kebocoran nama bot
1757291 Bersihkan nama bot lain dari menu + verifikasi tuntas
6c1aaaa Sempurnakan menu: 5 bug asli diperbaiki, 1170/1170 perintah menjawab
1d16edf removebg lokal tanpa API key (koreksi klaim) + cakupan bot populer 46/46
bcaed1c Katalog Zireku 574 nama: 561/574 (98%) + pulihkan removebg & alias API
463d983 Kartu menu: hijau -> magenta + Zireku 225/225 + kembalikan banner
5b2e7a5 zireku: selesaikan rebutan nama mirror/glitch + adu akhir 522/522
3e6a5d7 Zireku tuntas + buang banner hijau/duplikat
e12d584 docs: laporan audit REQ-85 (1152/1152 terbukti bekerja)
+ 11 commit sebelumnya
```

---

# KEAMANAN — sudah diperiksa

| Yang diperiksa | Hasil |
|---|---|
| `.env` ikut ter-commit? | ✅ tidak |
| `sessions/` (kredensial WhatsApp) ikut? | ✅ tidak |
| `database/db.json` ikut? | ✅ tidak |
| Token ter-hardcode di kode? | ✅ tidak ada |
| Bundle berisi file rahasia? | ✅ tidak ada |

Bundle hanya berisi kode bot + dokumen.
