# MIGRASI: NOMOR WHATSAPP DISERAHKAN KE HERMES (opsi C)

Dokumen ini untuk keadaan: **Hermes Agent memegang nomor WhatsApp kamu, bot
EYANVERS berhenti.** Baca bagian 7 di `HERMES.md` dulu kalau belum — nomor yang
sama tidak boleh dipegang dua program.

> Yang kamu dapat: bot Hermes (agent dengan tool, memori, skill, cron).
> Yang kamu lepas: **seluruh 2.355 fitur bot ini** (menu, game, stiker, downloader,
> ekonomi, dll). Ini bukan pertukaran yang bisa dibalik tanpa pairing ulang.

---

## 0. Sebelum mulai (wajib, 2 menit)

```bash
# 1) pastikan Hermes sudah terpasang
which hermes            # harus ada isinya
hermes --version

# 2) periksa kesiapan tanpa mengubah apa pun
node tools/migrasi-ke-hermes.js

# 3) buat cadangan .env + sessions + database + stiker
node tools/migrasi-ke-hermes.js --cadangkan
```

Cadangan tersimpan di `backup-hermes/<tanggal-jam>/`. **Jangan hapus folder ini**
sampai kamu yakin tidak akan kembali ke bot ini.

---

## 1. Matikan bot ini DULU (urutan ini penting)

```bash
# Railway / hosting: tekan Stop pada service bot
# VPS / terminal:  Ctrl+C   (atau: pm2 stop eyanvers)
```

Jangan menyalakan Hermes sebelum bot benar-benar berhenti. Kalau dua-duanya
hidup, WhatsApp akan mengirim `Stream Errored (conflict)` ke keduanya dan
nomormu bisa masuk siklus login–tendang.

---

## 2. Setel bridge WhatsApp Hermes

Edit `~/.hermes/.env`:

```env
WHATSAPP_ENABLED=true
WHATSAPP_MODE=bot
WHATSAPP_ALLOWED_USERS=<nomormu, tanpa + dan tanpa spasi>
```

`WHATSAPP_MODE=bot` artinya Hermes memakai nomor bot yang berdiri sendiri
(bukan self-chat). Kalau kamu hanya punya satu nomor dan ingin Hermes menjawab
di chat pribadimu sendiri, pakai `WHATSAPP_MODE=self-chat` — tapi baca
konsekuensinya di dokumentasi Hermes dulu (di mode itu bot = dirimu).

---

## 3. Pairing nomor tersebut ke Hermes

```bash
hermes whatsapp
# QR muncul di terminal:
#   HP → WhatsApp → Setelan → Perangkat tertaut → Tautkan perangkat → scan
```

Sesi Hermes disimpan di `~/.hermes/platforms/whatsapp/session`. **Jangan**
bagikan atau commit folder itu — isinya kunci akun WhatsApp kamu.

---

## 4. Jalankan gateway Hermes

```bash
hermes gateway            # biarkan hidup
# atau sebagai layanan:  hermes gateway install
```

Cek sehat:

```bash
curl http://127.0.0.1:8642/health      # {"status":"ok"}  (kalau API server dinyalakan)
```

---

## 5. Pasang pengunci bot ini

```bash
node tools/migrasi-ke-hermes.js --terapkan
```

Ini menambahkan `HERMES_PEGANG_WA=1` di `.env` bot. Sejak itu, kalau ada yang
(tidak sengaja) menjalankan bot ini — mis. hosting auto-restart — bot langsung
berhenti dengan pesan:

```
[PARKIR] BOT INI DIPARKIR (HERMES_PEGANG_WA=1)
  Nomor WhatsApp sedang dipegang Hermes Agent.
```

Jadi tidak akan pernah ada dua sesi pada satu nomor.

---

## 6. Uji

1. Kirim pesan ke nomor itu → yang menjawab harus **Hermes** (gaya jawabannya beda,
   tidak ada menu `.menu` bot ini).
2. `node tools/cek-hermes-wa.js` → harus **kode 1 (konflik)**: itu memang
   tujuannya sekarang — satu nomor, satu pemegang (Hermes), bot diparkir.
3. Kalau kamu mau bot ini tetap bisa dipakai **tanpa** WhatsApp (mis. dashboard
   web saja), jalankan dengan `HERMES_PEGANG_WA=0` — tapi **jangan** biarkan
   proses WhatsApp-nya hidup.

---

## 7. Rollback: ambil kembali nomor untuk bot ini

```bash
# 1) hentikan Hermes
hermes gateway stop        # atau Ctrl+C
rm -rf ~/.hermes/platforms/whatsapp/session

# 2) lihat apa yang akan dipulihkan (read-only)
node tools/pulihkan-dari-hermes.js

# 3) pulihkan .env + database + stiker, dan lepas pengunci
node tools/pulihkan-dari-hermes.js --ya

# 4) pairing ulang nomor ke bot ini
npm start            # atau: node pair.js
#   → QR tampil di terminal, scan dari WhatsApp
#   → atau buka dashboard bot → "Minta kode pairing"
```

**Kenapa sesi lama tidak dikembalikan otomatis?** Karena begitu Hermes memegang
nomor itu, sesi bot yang lama sudah ditendang WhatsApp dan kuncinya tidak sah
lagi. Mengembalikannya hanya membuat bot gagal tersambung. Alat ini sengaja
melewatinya dan menyuruh pairing ulang. Kalau kamu tetap ingin mencoba
(kasus langka: sesi belum ditendang), pakai `--ya --sesi`.

Kalau saat pairing muncul `conflict`, artinya masih ada sesi lain yang hidup —
matikan Hermes (dan perangkat tertaut lain di HP) lalu coba lagi.

---

## 8. Berkas yang terlibat

| Berkas | Isi |
|---|---|
| `lib/pegangan-wa.js` | pengunci `HERMES_PEGANG_WA`, cadangan, pemulihan, cek start |
| `lib/hermes-wa.js` | pendeteksi nomor kembar (bot vs bridge Hermes) |
| `index.js` | menolak start (exit 1) saat diparkir, peringatan saat konflik |
| `tools/migrasi-ke-hermes.js` | periksa → cadangkan → pasang pengunci |
| `tools/pulihkan-dari-hermes.js` | rollback + langkah pairing ulang |
| `tools/cek-hermes-wa.js` | cek nomor kembar (0 aman · 1 konflik · 2 belum pasti) |
| `tools/uji-migrasi-hermes.js` | 38 pemeriksaan migrasi & rollback |
