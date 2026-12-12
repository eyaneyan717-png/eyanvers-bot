# 🚀 DEPLOY EYANVERS — Biar Hidup 24 Jam

Sandbox Arena bakal mati kalau sesi berakhir. Supaya bot jalan terus 24/7, kita pindahkan ke hosting.
Kode sudah **100% siap** — tinggal push ke GitHub lalu sambungkan ke hosting.

---

## ⚠️ Baca Dulu (penting)

| Hal | Kenyataan |
|---|---|
| **`.env` TIDAK ikut di-push** | Sudah dijaga `.gitignore`. Secrets aman — isi ulang di dashboard hosting. |
| **Session login (`sessions/`) juga tidak** | Kamu akan pairing **sekali lagi** di hosting, lalu session disimpan permanen. |
| **Nomor bot = nomor kedua** | Baileys itu WhatsApp tidak resmi → pakai nomor khusus bot, jangan nomor utama. |
| **Free tier yang "tidur"** | Render Free & sebagian tier free lain **mematikan** service saat idle → bot mati. Pilih yang 24/7 nyata (Railway Hobby ±$5/bln, Koyeb, Fly.io, atau VPS). Cek harga terkini di situs masing-masing. |

---

## LANGKAH 1 — Push ke GitHub (di komputer/laptop kamu)

Folder `eyanvers-bot` di workspace ini **sudah dijadikan repo git** dengan 1 commit siap.
Pindahkan ke komputermu, lalu:

```bash
# 1) Buat repo KOSONG (tanpa README) di github.com → New repository
#    misal nama: eyanvers-bot  (boleh Private)

# 2) Masuk ke folder project
cd eyanvers-bot

# 3) Sambungkan ke repo kamu (ganti USERNAME)
git remote add origin https://github.com/USERNAME/eyanvers-bot.git

# 4) Push
git branch -M main
git push -u origin main
```

> Butuh password? GitHub tidak menerima password biasa. Buat **Personal Access Token**:
> GitHub → Settings → Developer settings → Personal access tokens → Generate (scope `repo`)
> lalu pakai token itu sebagai password saat `git push`.

**Kalau kamu bekerja langsung dari workspace ini** dan mau aku bantu push:
kirim URL repo-nya, tapi **jangan kirim token ke chat**. Lebih aman push sendiri dengan perintah di atas.

---

## LANGKAH 2 — Deploy di Railway (rekomendasi, ±$5/bln)

1. Buka **railway.app** → login pakai GitHub
2. **New Project → Deploy from GitHub repo** → pilih `eyanvers-bot`
3. Railway otomatis mendeteksi Node.js. Set **Start Command**:
   ```
   npm run hosting
   ```
4. Tab **Variables** → tambahkan:

   | Variable | Nilai |
   |---|---|
   | `DASHBOARD_USER` | `eyan` (atau bebas) |
   | `DASHBOARD_PASS` | password kuat pilihanmu |
   | `BOT_AUTOSTART` | `1` |
   | `BOT_NAME` | `EYANVERS` |
   | `OWNER_NAME` | `Eyan` |
   | `OWNER_NUMBER` | `6285783678277` |
   | `PAIRING_NUMBER` | `6283179900300` |
   | `PUBLIC_MODE` | `true` |
   | `DANA_NUMBER` / `GOPAY_NUMBER` | `6285783678277` |
   | `GEMINI_API_KEY` dll | isi punya kamu (opsional) |

5. **Volume permanen** (WAJIB, biar session tidak hilang saat redeploy):
   Railway → service → **Volumes** → New Volume, mount di `/data`
   lalu tambah variable:
   ```
   SESSION_DIR=/data/sessions
   ```
6. **Settings → Networking → Generate Domain** → kamu dapat URL publik dashboard
7. Buka URL itu → browser minta username/password → masuk
8. Di dashboard: isi **nomor bot** → **⚡ Buat Kode Pairing** → masukkan kode di WA nomor bot dalam ±2 menit
9. Status berubah 🎉 **BERHASIL DITAUTKAN** → session tersimpan di volume
10. Redeploy/restart kapan pun → bot **auto-jalan** karena `BOT_AUTOSTART=1`

---

## LANGKAH 3 — Alternatif Hosting

### 🔵 VPS (paling murah jangka panjang, paling stabil)
VPS Indonesia/global ±Rp 25–50rb/bln (RAM 1GB cukup):

```bash
# di VPS: install node 20 lalu
git clone https://github.com/USERNAME/eyanvers-bot.git
cd eyanvers-bot
npm install
cp .env.example .env && nano .env     # isi nilai

# jalan permanen dengan pm2
npm i -g pm2
pm2 start index.js --name eyanvers
pm2 save && pm2 startup
```

Pairing di VPS: jalankan `npm run pair` sekali, masukkan kode, lalu `pm2 start index.js`.
(Session tersimpan di `./sessions` — di VPS filesystem permanen, aman.)

### 🟣 Koyeb / Fly.io
Sama seperti Railway: sambungkan repo GitHub, set start command `npm run hosting`,
isi variables yang sama, dan **mount volume** untuk `SESSION_DIR`.

### ⚫ Render
Bisa dipakai, **tapi** tier Free mematikan service saat idle → bot mati.
Kalau tetap Render, pilih paket berbayar + volume.

---

## Setelah Bot Online

- **Dashboard** hanya perlu password (`DASHBOARD_USER`/`DASHBOARD_PASS`) — tanpa itu siapa pun bisa lihat/mengubah config
- **Uji dari WA**: kirim `menu` ke nomor bot → harus membalas ✨ EYANVERS
- **Kalau mau ganti nomor / logout**: dashboard → **🗑️ Reset Session** → pairing ulang
- **Update kode**: `git push` → hosting auto-redeploy; session di volume tetap aman
- **Log**: Railway → tab Deployments → View Logs (atau `pm2 logs eyanvers` di VPS)

---

## Checklist Aman Sebelum Push

- [x] `.env` masuk `.gitignore` → tidak ter-push
- [x] `sessions/` di-ignore → tidak ter-push
- [x] `node_modules/` di-ignore
- [x] `database/db.json` (data user) di-ignore
- [x] `.env.example` tersedia sebagai template
- [x] Dashboard punya password (Basic Auth + `?token=`)
- [x] `PORT` otomatis mengikuti `$PORT` dari hosting
- [x] Session otomatis pindah ke `/tmp` bila `NODE_ENV=production` & tanpa volume
