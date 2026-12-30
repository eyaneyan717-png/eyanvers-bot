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

---

## 7. Soal "nyalakan bridge WhatsApp Hermes di nomor yang sama"

**Jangan.** Ini bukan soal selera, ini tabrakan teknis yang bisa kamu lihat
gejalanya dalam hitungan detik:

| Gejala | Penyebab |
|---|---|
| Log bot: `Stream Errored (conflict)` lalu login ulang terus-menerus | Dua klien Baileys memakai identitas akun yang sama; WhatsApp hanya mengizinkan satu sesi aktif per perangkat |
| Satu pertanyaan dibalas **dua kali** | Bot ini dan Hermes sama-sama menerima pesan masuk dan sama-sama menjawab |
| Sebagian pesan "hilang" / gagal didekripsi | Kunci Signal dirotasi oleh dua klien sekaligus |
| Centang biru & "sedang menulis" berkedip aneh | Kedua program mengirim presence untuk akun yang sama |

Bridge WhatsApp Hermes (`hermes whatsapp` → `hermes gateway`) dibuat untuk
**memegang** satu nomor, bukan berbagi. Karena itu ada tiga pilihan:

### A. Bot ini pegang WhatsApp, Hermes jadi otak (SUDAH TERPASANG, disarankan)
Tidak ada bridge Hermes yang dinyalakan. Bot tetap satu-satunya yang tersambung
ke WhatsApp; Hermes dipanggil lewat API server. Semua 2355 fitur tetap jalan,
dan kamu mendapat seluruh kemampuan Hermes (tool, memori, skill).
→ Ikuti bagian 1–3 di atas. Periksa dengan `.hermes tes`.

### B. Hermes pegang nomor KEDUA (aman, kalau kamu memang mau dua bot)
```bash
# di sisi Hermes (~/.hermes/.env)
WHATSAPP_ENABLED=true
WHATSAPP_MODE=bot
WHATSAPP_ALLOWED_USERS=<nomormu>
hermes whatsapp        # scan QR dari nomor KEDUA (bukan nomor bot ini)
hermes gateway
```
Nomor harus nomor lain yang benar-benar aktif di WhatsApp (SIM kedua, Google
Voice, atau VoIP). Periksa tabrakannya kapan saja:
```bash
node tools/cek-hermes-wa.js     # 0 = aman · 1 = konflik · 2 = belum diketahui
```
atau dari WhatsApp: `.hermes cekwa`

### C. Hermes pegang nomor ini, bot ini dimatikan
Hanya masuk akal kalau kamu rela kehilangan seluruh fitur bot ini. Langkahnya:
matikan proses bot → hapus `sessions/` bot → jalankan `hermes whatsapp` dan scan
QR → `hermes gateway`. **Jangan** menyalakan keduanya bersamaan.

> Kalau kamu mencoba C lalu ingin kembali: matikan Hermes (`hermes gateway stop`
> + hapus `~/.hermes/platforms/whatsapp/session`), lalu nyalakan bot ini lagi dan
> pairing ulang — sesi lama tidak bisa dipakai karena sudah ditendang.
