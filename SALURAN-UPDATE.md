# SALURAN WHATSAPP + INFO UPDATE (des 2026)

Saluran resmi bot sudah **dipasang** di kode:

> 📢 **EYANVERS • Eyan** — https://whatsapp.com/channel/0029VbDnk99Au3aVk9sici03

Tidak perlu isi `.env` lagi. Kalau nanti link salurannya berubah, cukup ganti
`CHANNEL_LINK` di `.env` (atau pakai `.salurkan set <link>` dari WhatsApp).

## 1. Perintah untuk semua pengguna

| Perintah | Fungsi |
|---|---|
| `.infosaluran` | Kartu saluran: nama, status, jumlah pengikut, **link untuk ikut** |
| `.changelog` | Info update bot (panel, tombol ke Saluran / Roadmap / Menu) |
| `.changelog semua` | Seluruh riwayat update |
| `.changelog 2` | 2 entri terbaru (bisa 1–10) |
| `.updatebot` | Versi teks dari info update (tanpa tombol) |
| `.salurkan` | Teks link saluran + ajakan ikut (perintah lama, tetap jalan) |

Sudah otomatis juga di tempat lain:

- **Menu utama** → tombol **📢 BUKA SALURAN** (kalau link sudah diatur).
- **Kartu profil owner** → baris tautan saluran.
- **Pesan "diteruskan"** (`.diteruskan`) → label *diteruskan dari* saluran
  memakai JID asli (`…@newsletter`), bukan lagi URL.

## 2. Perintah owner

| Perintah | Fungsi |
|---|---|
| `.postupdate` | Kirim catatan update **terbaru** ke saluran |
| `.postupdate 2` | Kirim entri ke-2 |
| `.tambahupdate Judul \| isi` | Tambah catatan update baru ke `UPDATE-BOT.md` |

Contoh:

```
.tambahupdate Fitur stiker AI | Stiker otomatis dari teks, aktif di semua grup.
.changelog          (cek hasilnya)
.postupdate         (kirim ke saluran)
```

⚠️ Supaya `.postupdate` berhasil, **nomor WhatsApp bot harus mengikuti saluran
itu sebagai admin** (buka saluran → ⋮ → Kelola admin → tambahkan nomor bot).
Kalau belum, bot akan menjawab dengan penjelasan, bukan diam.

## 3. Cara kerja info update

- Sumber data: file **`UPDATE-BOT.md`** di root repo.
- Format entri (entri **terbaru di paling atas**):

  ```
  ## 2026-12-10 — Judul singkat

  - poin perubahan
  - poin perubahan
  ```

- Tanggal di judul dipakai otomatis; tanda `**tebal**` (markdown) diubah jadi
  `*tebal*` (format WhatsApp) saat dikirim.
- `.postupdate` mengirim entri terbaru ke JID saluran dari `cfg.links.channelId`
  (hasil turunan otomatis dari link).

## 4. Konfigurasi (`config.js` / `.env`)

| Env | Default | Arti |
|---|---|---|
| `CHANNEL_LINK` | `https://whatsapp.com/channel/0029VbDnk99Au3aVk9sici03` | link undangan saluran |
| `CHANNEL_ID` | *(kosong)* | JID saluran; kalau kosong diturunkan dari link |
| `CHANNEL_NAME` | `EYANVERS • Eyan` | nama saluran di kartu & label diteruskan |
| `UPDATE_FILE` | `UPDATE-BOT.md` | file changelog |
| `UPDATE_AUTOPOST` | `false` | dicadangkan untuk posting otomatis |

Semua dibaca lewat satu modul: **`lib/saluran.js`** (`link/kode/jid/nama/siap/
pengikut/entriUpdate/teksChangelog/tambahUpdate`).

## 5. Bukti audit

```
AUDIT_MODE=1 node audit-saluran.js    -> 51 cek, SEMUA LULUS
```

Yang diperiksa: link & JID saluran benar, helper lengkap, `UPDATE-BOT.md` terbaca
(entri terbaru di atas, format tebal WhatsApp, tanggal tidak dobel), `.infosaluran`
menampilkan nama + link + jumlah pengikut, `.changelog` dinamis (bukan teks mati)
dan memuat versi + link, `.postupdate` hanya owner & mengirim ke **JID**
`0029VbDnk99Au3aVk9sici03@newsletter` (bukan ke link/chat biasa), kegagalan kirim
dijelaskan, `.tambahupdate` hanya owner & entri baru masuk paling atas tanpa
menghapus entri lama, `.salurkan` lama tetap jalan, label "diteruskan" memakai JID
asli (bug lama: diisi URL), dan menu tetap memuat link saluran.

## 6. Kalau mau menambah update berikutnya

1. `.tambahupdate Judul | isi` dari WhatsApp (paling cepat), **atau** edit
   `UPDATE-BOT.md` langsung lalu commit.
2. Cek dengan `.changelog`.
3. Kirim ke pengikut: `.postupdate`.
