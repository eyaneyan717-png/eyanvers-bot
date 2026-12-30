---
name: alat-grup
description: Alat admin grup WhatsApp yang aman, tidak salah tendang
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [Grup, Admin, Kick, Promote, Welcome]
related_skills: [antispam-batas-laju, pesan-interaktif]
---
# Alat grup (admin, welcome, kick, promote)

## When to Use

- Perlu perintah grup: sambut anggota baru, keluarkan, jadikan admin, tautan undangan.
- Bot tidak bisa mengeluarkan siapa pun, atau malah mengeluarkannya sendiri.
- Ingin memasang penjaga tautan (antilink) di grup.

## Procedure

1. **Pastikan bot admin dulu.** Tanpa status admin, `groupParticipantsUpdate` gagal
   dengan error yang mudah disalahartikan sebagai "fitur rusak". Cek status bot di
   grup sebelum menjalankan aksi.
2. **Cek izin pelaku.** Hanya admin/owner yang boleh kick, promote, demote, atau
   ubah pengaturan grup. Jangan percaya nama tampilan — pakai JID.
3. **Jangan pernah menyentuh owner, bot sendiri, atau admin lain** lewat kick/demote.
   Tambahkan penjaga eksplisit.
4. **Sambutan anggota baru**: satu pesan singkat + tombol menu utama. Hindari
   mengirim 5 pesan sambutan berurutan.
5. **Antilink**: hapus pesan yang mengandung tautan grup lain, beri peringatan sekali,
   baru keluarkan kalau diulang. Jangan langsung kick pada pelanggaran pertama.
6. **Tautan undangan**: ambil kode grup saat ini lewat API grup; jangan simpan kode
   lama (bisa sudah direset).
7. **Konfirmasi sebelum aksi destruktif** (kick massal) — satu langkah konfirmasi
   dengan tombol.

## Pitfalls

- Kick gagal karena bot bukan admin, lalu dilaporkan "bot error".
- Menyimpan daftar anggota di memori dan memakainya setelah ada yang keluar/masuk.
- Antilink aktif di grup yang memang butuh tautan (grup jualan) → anggota kabur.
- Memakai poll untuk konfirmasi kick — gunakan tombol.
- Menampilkan nomor lengkap anggota di log publik.

## Verification

- Uji di grup percobaan: kick, promote, demote, welcome, antilink — satu per satu.
- Bot bukan admin → perintah menjawab "jadikan bot admin dulu", bukan crash.
- Owner mencoba kick owner → ditolak dengan pesan jelas.
- `node tools/uji-tombol.js` hijau (tombol konfirmasi punya handler).
