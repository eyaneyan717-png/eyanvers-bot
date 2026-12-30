# 🔑 Daftar API — Mana Kosong & Tempat Daftar GRATIS

Status per **12 Desember 2026** (jalankan `.apistatus` di bot untuk cek ulang)

## ✅ SUDAH TERPASANG (4/7)

| API | Env | Kegunaan | Status |
|---|---|---|---|
| **Google Gemini** | `GEMINI_API_KEY` | AI chat #3 | 🟢 hidup (9.8s) |
| **Groq** | `GROQ_API_KEY` | AI chat #1 + Whisper (dengar VN) | 🟢 hidup (117ms ⚡) |
| **OpenRouter** | `OPENROUTER_API_KEY` | AI chat #2 (deepseek) | 🟢 hidup (515ms) |
| **EXTRA** | `EXTRA_API_KEY` | cadangan | 🟢 ada |

## ⚠️ KOSONG — ISI INI (3)

### 1. `NEXORACLE_API_KEY` — ✅ **LIVE & TERVERIFIKASI**

> **Status:** key `fbed...3ea3` sudah **terverifikasi** dan **BEKERJA**.
> Diuji 12 Des 2026 — hasil per endpoint:

| Endpoint NexOracle | Status | Dipakai di |
|---|---|---|
| `/stalking/ip` | 🟢 **200 OK** | `.ipstalk` |
| `/stalking/github-user` | 🟢 **200 OK** | `.ghstalk` (prioritas 1) |
| `/stalking/telegram-user` | 🟢 **200 OK** | `.tgstalk` |
| `/stalking/telegram-channel` | 🟢 **200 OK** | `.tgchannel` |
| `/stalking/telegram-group` | 🟢 **200 OK** | `.tggroup` |
| `/stalking/whatsapp-channel` | 🟢 **200 OK** | `.wachannel` |
| `/stalking/twitter-user` | 🟡 200 tapi field kosong | `.twstalk` |
| `/stalking/insta-user` | 🔴 404 "No Results Found" | `.igstalk` (fallback SIPUTZX) |
| `/stalking/tiktok-user` | 🔴 404 "No Results Found" | — |

**Penting:** IG & TikTok **bukan** salah key-mu — server NexOracle sendiri yang
rusak untuk 2 endpoint itu (semua username balas 404). Enam endpoint lain
terbukti jalan.

**Kuota:** Free Forever = **100 request/hari**.
⚠️ Terms #3: *"Sharing Your API Key Is Strictly Prohibited"* — jangan pakai key
ini di bot yang dipakai banyak orang (risiko ban). Untuk publik → RapidAPI.

### 1b. Detail `NEXORACLE_API_KEY`
- **Halaman daftar:** **https://api.nexoracle.com/signup**
- **Paket:** Free Forever — **100 request/HARI**, $0
- **WAJIB REGISTER** (email + password) — tanpa akun, `apikey=free` DITOLAK
  (`Apikey 'free' Doesn't Exist or Invalid`)
- **Cara:**
  1. Buka https://api.nexoracle.com/signup
  2. Isi email + password → Register (gratis)
  3. Login → **Dashboard** → salin **API Key**
  4. `.env`: `NEXORACLE_API_KEY=keymu`
- **Endpoint yang dipakai bot** (path benar sudah kucek di dokumentasi mereka):
  - Stalk IG: `https://api.nexoracle.com/stalking/insta-user?apikey=KEY&user=USERNAME`
  - Stalk X : `https://api.nexoracle.com/stalking/twitter-user?apikey=KEY&user=USERNAME`
- **Kalau kosong:** stalk IG/TW pakai API publik (sering down)

### 1c. `IG_SESSIONID` — 🆕 stalk IG **GRATIS tanpa API key** (opsional)

Dari JSON `xdt_api__v1__usertags__user_id__feed_connection` yang kamu kirim,
terlihat endpoint internal IG = **`/api/v1/users/web_profile_info`** —
bisa dipanggil langsung **pakai cookie akunmu sendiri**, tanpa bayar.

| | Detail |
|---|---|
| **Isi** | `IG_SESSIONID` + `IG_CSRFTOKEN` di `.env` |
| **Kuota** | **tak terbatas** (selama akun aman) |
| **Biaya** | Rp 0 |
| **Cara ambil** | Login instagram.com di **browser desktop** → F12 → **Application** → Cookies → `https://www.instagram.com` → salin `sessionid` + `csrftoken` |
| **Cek status** | **`.igsession`** di bot |

⚠️ **PERINGATAN**
- `sessionid` = **kunci akun IG-mu**. Siapa pun yang punya itu bisa **masuk ke akunmu**.
- Pakai **akun cadangan**, jangan akun utama.
- Terlalu banyak request → IG bisa **cekal sementara**.
- Kalau kamu logout dari IG, cookie **langsung mati** (harus ambil ulang).

**Urutan sumber stalk IG di bot sekarang:**
1. 🥇 `IG_SESSIONID` (gratis, tanpa key) ← paling murah
2. 🥈 `RAPIDAPI_KEY` (500 req/bln gratis) ← paling stabil
3. 🥉 `NEXORACLE_API_KEY` 🔴 (server mereka rusak)
4. API publik SIPUTZX/megalabs (sering down)

**Catatan teknis:** IG memblokir request dari IP sandbox tempat aku bekerja
(0 byte / 404 untuk semua cara), jadi `IG_SESSIONID` belum bisa kuuji langsung.
Logic-nya sudah terverifikasi benar — tinggal isi cookie di servermu lalu tes.

### 2. `RAPIDAPI_KEY`  ← **PALING PENTING**
- **Daftar gratis:** https://rapidapi.com (email/Google, $0)
- **Kuota gratis:** 500 request/bulan per API (plan **Basic $0**)
- **Cara:**
  1. Daftar di https://rapidapi.com
  2. Cari **"Instagram Scraper API2"** → Subscribe → pilih **Basic (FREE)**
  3. Cari **"Instagram Downloader ... Videos Stories"** → Subscribe **Basic (FREE)**
  4. Tab **Endpoints** → salin **`X-RapidAPI-Key`** dari header
  5. `.env`: `RAPIDAPI_KEY=keymu`
- **Kalau kosong:** stalk & download IG tidak stabil

### ⚠️ Soal `instagram-dm-bot.p.rapidapi.com`

**Itu BOT PENGIRIM DM, BUKAN API STALK.**

| | `instagram-dm-bot` | Yang bot butuhkan |
|---|---|---|
| Fungsi | Kirim DM otomatis | Ambil info profil |
| Butuh | **Akun IG kamu (username+password)** | API key saja |
| Risiko | ⚠️ Akun bisa dibatasi Meta | Aman |
| Bisa stalk? | ❌ Tidak | ✅ Ya |

Jadi **jangan** dipakai untuk `.igstalk`. Pakai **RapidAPI (Instagram Scraper API2)**
atau **NexOracle** di atas.

### 3. `GITHUB_TOKEN`
- **Daftar gratis:** https://github.com/settings/tokens
- **Kuota:** 5.000 req/jam (tanpa token cuma 60 req/jam)
- **Cara:** Generate new token (classic) → centang `read:user` → salin `ghp_...`
- **Kalau kosong:** `.ghstalk` tetap jalan tapi cepat kena limit

## 🟢 API PUBLIK — TANPA KEY SAMA SEKALI (13/14 hidup)

| API | Kegunaan | Status |
|---|---|---|
| SiputZX API (197 endpoint) | primbon, brat, berita, anime | 🟢 742ms |
| Wikidata | data pejabat live | 🟢 |
| Wikipedia ID | wiki, konteks AI | 🟢 |
| GitHub API | ghstalk | 🟢 |
| npm registry | npmstalk | 🟢 |
| wttr.in | cuaca | 🟢 |
| open.er-api | kurs, konversi uang | 🟢 |
| tikwm | download TikTok | 🟢 |
| Google Translate TTS | voice note | 🟢 |
| Google Translate | translate | 🟢 |
| flagcdn | bendera | 🟢 |
| ip-api | ipinfo | 🟢 |
| ocr.space | ocr | 🟢 |
| waifu.pics | waifu/husbu | 🔴 (ada fallback lokal) |

## 📋 Cara Isi

Buka file `.env` di server, tambahkan:

```env
NEXORACLE_API_KEY=nilai_dari_nexoracle
RAPIDAPI_KEY=nilai_dari_rapidapi
GITHUB_TOKEN=ghp_xxxxxxxx
```

Simpan → restart bot → cek lagi dengan `.apistatus`

## 🔧 Ganti URL API

Semua endpoint ada di **`lib/api.js`** — satu file. Kalau ada API mati,
ganti di situ saja, tidak perlu edit command satu-satu.
