# PROFIL OWNER — `.owner` (des 2026)

Perintah `.owner` sekarang **bukan cuma vCard**. Sekali jalan dia mengirim:

1. **Kartu gambar profil owner** (`lib/profil-owner.js`, 1080 × 1380–1614 px, JPEG ±170 KB)
2. **Caption panjang** berisi kontak, tautan, jam aktif, statistik bot, dan perintah cepat
3. **Panel tombol aksi** (tanpa poll) — 4 tombol siap ketuk
4. **vCard owner** — ketuk → *Simpan kontak*

## Isi kartu

```
┌────────────────────────────────────────────┐
│ ● EYANVERS                       OWNER CARD│
│                                            │
│              ╭──────────╮                  │
│              │    E     │ ✓  (avatar/PP bot)│
│              ╰──────────╯                  │
│                 EYAN                       │
│           @6285783678277                   │
│        ▓ OWNER & DEVELOPER ▓               │
│   "Bot-nya boleh dipinjam, tapi nyapa dulu"│
│  ┌────────┐  ┌────────┐  ┌────────┐        │
│  │ 2j 14m │  │   39   │  │   30   │        │
│  │ UPTIME │  │  USER  │  │  GRUP  │        │
│  └────────┘  └────────┘  └────────┘        │
│  KONTAK & TAUTAN ───────────────           │
│  WHATSAPP            +62 857-8367-8277     │
│  PERAN                Owner & Developer    │
│  BOT                EYANVERS • v1.0.0      │
│  SALURAN/WEBSITE/DONASI … (otomatis)       │
│  ( OWNER ) ( VERIFIED ) ( DEVELOPER )      │
│  Dibuat & dirawat oleh Eyan    v1.0.0      │
└────────────────────────────────────────────┘
```

- **Avatar**: foto profil bot kalau ada (`sock.profilePictureUrl` → diunduh, di-cache 30 menit),
  kalau tidak ada dipakai **monogram** huruf pertama nama owner.
- **Tinggi kartu menyesuaikan**: 3 baris info → 1380 px, 6 baris → 1614 px. Tidak ada
  lubang kosong besar dan tidak ada teks yang menabrak footer.
- **Tanpa emoji di dalam gambar**: server sering tidak punya font emoji berwarna,
  jadi semua ikon digambar sebagai bentuk vektor (lingkaran, centang, gradient).
- **Font** dari `assets/zireku/font` (Inter + Poppins, OFL) didaftarkan ke `GlobalFonts`.

## Caption (contoh nyata, 705 karakter)

```
👑 PROFIL OWNER EYANVERS

Kenalan dulu ya — aku Eyan, pemilik sekaligus pengembang bot ini.
Ada bug, ide fitur, mau sewa bot, atau sekadar nyapa? Chat langsung aja 👇

╭─〔 📇 KONTAK 〕
│ 📱 +62 857-8367-8277
│ 💬 wa.me/6285783678277
│ 🏷️ Owner & Developer EYANVERS
│ 🕘 Aktif: setiap hari (WIB)
│ 🟢 Status bot: online
╰────────────
╭─〔 📊 BOT SEKARANG 〕
│ ⏱️ Aktif: 2d 6h 11m
│ 👥 User: 39
│ 🏘️ Grup: 30
│ ⌨️ Perintah: 12.481
│ 🧩 Fitur: 1.171
╰────────────
💡 Perintah cepat
• .owner kontak — simpan nomorku
• .owner kartu — kirim ulang kartu profil
• .donasi • .sewa • .menu
```

Blok TAUTAN (saluran/grup/website) muncul **hanya jika** `CHANNEL_LINK`,
`GROUP_LINK`, atau `WEBSITE_LINK` diisi di `.env`. Caption dijaga ≤ 1024
karakter supaya tidak dipotong WhatsApp.

## Sub-perintah

| Perintah | Hasil |
|---|---|
| `.owner` | kartu + caption + panel tombol + vCard (lengkap) |
| `.owner kontak` | vCard saja + petunjuk singkat (perilaku lama, tetap ada) |
| `.owner kartu` | kartu gambar + caption saja |
| `.ownerku` / `.profilowner` / `.myowner` | alias dari `.owner` |

## Panel aksi (tanpa poll)

`👑 Simpan Kontak` → `.owner kontak` • `💝 Donasi` → `.donasi` •
`📣 Saluran` → `.saluran` • `🛒 Sewa Bot` → `.sewa`

Body panel diberi daftar bernomor 1️⃣–4️⃣ supaya tetap bisa dipakai dengan
membalas angka / mengetik perintahnya (akun WhatsApp unofficial sering tidak
merender tombol).

## Yang dijaga (biar tidak jadi masalah)

- **Cache kartu 5 menit** — kunci cache memakai menit uptime (bukan detik), jadi
  `.owner` kedua dan seterusnya **1 ms** (tidak render ulang).
- **Cache foto 30 menit** — tidak memanggil WhatsApp + mengunduh foto tiap perintah.
- **Fallback teks** — kalau upload gambar gagal, caption tetap dikirim sebagai teks
  (perintah tidak pernah "diam").
- **Nomor tidak bocor sebagai LID** — nomor dirapikan dari `cfg.ownerNumber`.
- **Tidak ada rahasia di pesan** — audit memeriksa token/API key tidak ikut terkirim.

## Bukti audit

```
AUDIT_MODE=1 node audit-profil-owner.js      → 41 cek, SEMUA LULUS
```

Yang diperiksa: registry & alias, JPEG valid 1080 px, tinggi dinamis, ukuran
60–600 KB, latar gelap + variasi warna, foto avatar dipakai, nama panjang
dipotong, caption memuat nama/nomor/wa.me/peran/statistik/perintah cepat,
≤ 1024 karakter, tanpa `NaN`/`undefined`, mention owner, panel 4 tombol (semua
mengarah ke perintah yang benar-benar ada), **tanpa poll**, vCard `waid` benar,
cache (buffer identik, 1 ms), sub-perintah `kontak`/`kartu`, dan fallback teks.
