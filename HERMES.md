# HERMES di bot EYANVERS

Panduan pemasangan **Hermes Agent (Nous Research)** ke bot ini.

> Singkatnya: **Hermes bukan paket npm.** Ia aplikasi Python terpisah yang
> dijalankan sendiri di server. Bot ini menyambung ke **API server**-nya yang
> OpenAI-compatible (`http://127.0.0.1:8642/v1`). Sesudah disambungkan, Hermes
> jadi **otak utama** bot; kalau Hermes mati, bot otomatis kembali memakai
> Gemini/Groq/OpenRouter sehingga tidak ada jawaban yang hilang.

---

## 1. Di sisi server: pasang & jalankan Hermes

```bash
git clone https://github.com/NousResearch/hermes-agent
cd hermes-agent
pip install -e .            # atau: uv tool install hermes-agent

hermes setup               # pilih provider/model untuk otak Hermes sendiri
```

Nyalakan API server — edit `~/.hermes/.env`:

```env
API_SERVER_ENABLED=true
API_SERVER_KEY=<kunci-rahasia-min-8-karakter>
API_SERVER_HOST=127.0.0.1
API_SERVER_PORT=8642
```

Jalankan (biarkan hidup; bisa pakai `systemd`, `screen`, atau `tmux`):

```bash
hermes gateway
# [API Server] API server listening on http://127.0.0.1:8642
```

Cek cepat dari server:

```bash
curl http://127.0.0.1:8642/health
# {"status":"ok"}
```

## 2. Di sisi bot: sambungkan

Tambahkan ke `.env` bot, lalu **restart bot**:

```env
HERMES_API_KEY=<sama persis dengan API_SERVER_KEY di atas>
HERMES_API_URL=http://127.0.0.1:8642/v1
HERMES_MODEL=hermes-agent
# Opsional: id sesi tetap supaya Hermes menyambung riwayat antar pesan
HERMES_SESSION_ID=
```

Kalau API server Hermes sengaja dibuat **tanpa kunci** (hanya aman untuk
localhost), set `HERMES_AKTIF=1` — tanpa itu bot menganggap Hermes belum
dikonfigurasi dan melewatinya.

## 3. Periksa dari WhatsApp (owner)

| Perintah | Fungsi |
|---|---|
| `.hermes` | status: aktif/tidak, alamat, model, server sehat, jumlah berhasil/gagal |
| `.hermes tes` | kirim satu permintaan sungguhan ke Hermes + ukur waktunya |
| `.hermes model` | daftar model yang dilayani Hermes |
| `.hermes reset` | hidupkan lagi sekarang (setelah server diperbaiki) |
| `.hermes cara` | langkah pemasangan ini, langsung di chat |

## 4. Perilaku yang sudah dijamin (diuji otomatis)

`node tools/uji-hermes.js` — **50 pemeriksaan**, termasuk memakai server HTTP
Hermes tiruan yang sungguhan berjalan di localhost:

| Keadaan | Perilaku bot |
|---|---|
| `HERMES_API_KEY` kosong | Hermes **dilewati tanpa panggilan jaringan** — bot jalan seperti biasa |
| Hermes sehat | jawaban Hermes dipakai lebih dulu; header `Authorization: Bearer` + `X-Hermes-Session-Id` terkirim |
| Hermes balas HTTP 5xx | pindah ke provider cadangan, jawaban tetap keluar |
| Kunci ditolak (401/403) | Hermes dimatikan **30 menit** lalu dicoba lagi otomatis |
| Server mati / jaringan putus | dimatikan **5 menit**, gagal cepat (± beberapa ms), tidak menggantung |
| Jawaban kosong (mis. hanya menjalankan tool) | dilewati saja, provider **tidak** dimatikan |
| Server ditutup total | bot tetap menjawab lewat provider lama |

## 5. Yang perlu kamu tahu (jujur)

- **Jangan** menyalakan fitur WhatsApp bridge milik Hermes dengan nomor yang
  sama dengan bot ini. WhatsApp hanya mengizinkan satu sesi hidup per nomor —
  dua sesi akan saling menendang. Kalau mau Hermes punya jalur WA sendiri,
  pakai nomor lain.
- API server Hermes memberi akses ke **tool Hermes, termasuk perintah terminal**
  di mesin tempat Hermes berjalan. Karena itu: pakai `API_SERVER_KEY` yang
  panjang & acak, jangan bind ke `0.0.0.0` tanpa reverse-proxy + TLS, dan jangan
  bagikan kuncinya.
- Latensi Hermes lebih tinggi daripada model biasa (ia menjalankan tool dulu),
  jadi batas waktu di bot sengaja dibuat 90 detik untuk Hermes, sementara
  provider lain tetap 15 detik rantai.
- Kalau Hermes dipasang beda mesin/container, ganti `HERMES_API_URL` ke alamat
  yang bisa dijangkau bot (mis. `http://hermes:8642/v1` di jaringan Docker).

## 6. Berkas yang terlibat

| Berkas | Isi |
|---|---|
| `lib/hermes.js` | klien HTTP: health, daftar model, chat, penonaktifan sementara, status |
| `lib/ai.js` | `hermesChat()` ditaruh **paling depan** rantai AI + ekspor status |
| `commands/hermes.js` | perintah `.hermes` (owner) |
| `config.js` | `ai.hermes*` dari `.env` |
| `tools/uji-hermes.js` | 50 pemeriksaan, termasuk server Hermes sungguhan di localhost |
