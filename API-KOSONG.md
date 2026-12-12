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

### 1. `NEXORACLE_API_KEY`
- **Daftar gratis:** https://nexoracle.com
- **Tanpa biaya?** Ya, gratis — daftar lalu dapat key
- **Kegunaan:** stalk Instagram & Twitter/X (cadangan utama)
- **Kalau kosong:** stalk IG/TW pakai API publik (sering down)

### 2. `RAPIDAPI_KEY`  ← **PALING PENTING**
- **Daftar gratis:** https://rapidapi.com
- **Kuota gratis:** 500 request/bulan
- **Cara:** daftar → cari 2 API ini → subscribe **gratis** → salin `X-RapidAPI-Key`
  1. **"Instagram Scraper API2"** → untuk `.igstalk`
  2. **"Instagram Downloader ... Videos Stories"** → untuk download IG
- **Kalau kosong:** stalk & download IG tidak stabil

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
