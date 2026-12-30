---
name: plugin-lokal-hermes
description: Bikin plugin Hermes sendiri di folder proyek
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, P, l, u, g, i, n, ,,  , H, e, r, m, e, s, ,,  , L, o, k, a, l, ,,  , M, a, n, i, f, e, s, t, ,,  , T, o, o, l, ]]
    related_skills: [plugin-audit, menulis-skill-baru]
---

# Plugin Hermes lokal

## When to Use

- Ingin menambah tool/perilaku khas ke Hermes (mis. perintah khusus repo ini).
- Plugin katalog tidak cocok atau terlalu berat.
- Perlu plugin yang hanya berlaku di proyek ini.

## Procedure

1. **Skill vs plugin**: skill = instruksi (markdown, tidak menjalankan kode).
   Plugin = kode (menambah tool/command). Untuk hal yang cukup ditulis sebagai
   panduan, **pilih skill** — lebih aman.
2. **Lokasi**: plugin proyek di `./.hermes/plugins/`, plugin global di
   `~/.hermes/plugins/`. Perhatikan: gateway **tidak** memuat plugin proyek —
   kalau butuh di gateway, pasang di rumah pengguna.
3. **Manifest jelas**: nama, versi, izin, entry point; jangan minta izin lebih dari
   yang dipakai.
4. **Uji di rumah terpisah**: `HERMES_HOME=/tmp/uji` sebelum instalasi utama.
5. **Tool yang diekspos harus spesifik** — satu tool satu tugas; jangan tool
   `run_shell(command)` bebas.
6. **Dokumentasikan & siapkan cara melepas** (hapus folder / `hermes plugins disable`).

## Pitfalls

- Menulis plugin hanya untuk hal yang bisa diselesaikan skill (limbah risiko).
- Memberi plugin akses penuh ke `.env` dan terminal.
- Mengandalkan plugin proyek padahal dijalankan gateway → tidak dimuat, "gagal senyap".
- `load_timeout_seconds` (default 10 s) terlampaui karena plugin lambat start.
- Tidak ada versi → sulit melacak perubahan perilaku.

## Verification

- Plugin muncul di `hermes plugins list` di rumah uji dan bisa dipakai.
- Tidak ada tool yang bisa menjalankan perintah bebas.
- Setelah plugin dilepas, perilaku kembali normal (diuji).
- Catatan plugin (nama, versi, izin) ada di dokumen repo.
