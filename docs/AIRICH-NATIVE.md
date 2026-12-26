# AIRich ASLI (kartu gaya Meta AI) — kenapa TIDAK perlu ganti library

> Sejak putaran 43 kartu ini dipakai **`.menu`**. Perintah `.airich`
> dipensiunkan (hidden + menjelaskan), karena kemampuannya sudah jadi tampilan
> menu utama.

Dokumen ini mencatat koreksi penting: kesimpulan lama bot ("library
`@whiskeysockets/baileys` 7.2.2 tidak punya rich response, harus ganti fork")
**salah**. Fork tidak dibutuhkan. Tidak ada satu pun dependency yang diganti.

## 1. Kesalahan lama dan penyebabnya

Dulu bot mengirim:

```js
// SALAH
{ botForwardedMessage: { message: { richResponseMessage: {
    unifiedResponse: { data: JSON.stringify(...) }   // string JSON mentah
} } } }
```

Hasilnya protobufjs melempar `invalid encoding`, lalu disimpulkan "library
tidak mendukung". Uji ulang 2026-12-10 membuktikan: data = **JSON mentah**
GAGAL, data = **base64 atau Buffer** BERHASIL. Jadi yang salah hanya **isi
field bytes**, bukan library-nya:

| Field | Tipe di protobuf | Dulu dikirim | Hasil |
|---|---|---|---|
| `unifiedResponse.data` | `bytes` | **JSON mentah** (bukan base64) | `invalid encoding` |
| `unifiedResponse.data` | `bytes` | base64 / Buffer | diterima |
| `submessages[].messageText` | `string` | benar |
| `submessages[].tableMetadata` | message | benar |

Jadi yang perlu diperbaiki bukan library-nya, tapi payload-nya.

## 2. Yang ternyata sudah ada di library resmi 7.2.2

```
Message.botForwardedMessage            (FutureProofMessage)
  └─ .message.richResponseMessage      (AIRichResponseMessage)
       ├─ messageType                  1
       ├─ unifiedResponse.data         BYTES  → base64(JSON GenAIUnifiedResponse)
       ├─ contextInfo                  { isForwarded: true, forwardOrigin: 4 }
       └─ submessages[]                (AIRichResponseSubMessage)
             messageType 2 = TEXT   → messageText
             messageType 4 = TABLE  → tableMetadata { title, rows: [{ items: [] }] }
             messageType 5 = CODE   → codeMetadata { codeLanguage, codeBlocks: [{ highlightType, codeContent }] }
```

Bukti (dijalankan di sandbox, tanpa akun WhatsApp — cukup encode → decode):

- encode → decode payload penuh: **508 byte**, 4 submessage (`2,5,4`) utuh
- `unifiedResponse.data` setelah encode berupa **Buffer** (bytes), isi JSON-nya
  bisa di-parse dan memuat `GenAIMarkdownTextUXPrimitive`
- `contextInfo.isForwarded/forwardOrigin` ikut ter-encode
- `generateWAMessageFromContent()` menerima payload ini tanpa error
- payload contoh lengkap: [`docs/contoh-payload-airich.json`](contoh-payload-airich.json)

## 3. Satu jebakan yang wajib diingat

`generateWAMessageFromContent()` mengembalikan pesan dengan
`unifiedResponse.data` berupa **string base64**. protobufjs masih menerimanya,
tapi supaya bentuk pesan selalu kanonik (dan tidak ada peluang berubah jadi
JSON mentah di jalur lain), field itu dinormalkan ke `Buffer` sebelum relay.

`lib/wa-rich.js` menanganinya:

1. `rapikanBytes(pesan.message)` → string base64 diubah kembali ke `Buffer`
2. encode percobaan lewat `proto.Message.encode(...)`; kalau gagal, pesan
   **tidak dikirim** dan `lib/airich.js` otomatis memakai kartu nativeFlow
   (pengguna tetap dapat isinya)

## 4. Yang bisa dan tidak bisa diverifikasi di sini

| Bisa diverifikasi | Tidak bisa |
|---|---|
| Pesan terbentuk & protobuf valid | Tampilan akhir di HP penerima |
| Isi tabel/kode/teks utuh | Apakah tombol "Read more" muncul di semua versi WhatsApp |
| Jatuh ke kartu nativeFlow kalau gagal | — |

Karena rendering bergantung versi WhatsApp klien, bot selalu punya jaring:
`AIRICH_NATIVE=off` → kartu nativeFlow (`interactiveMessage`) seperti
sebelumnya, isi sama.

## 5. Kalau ingin mencoba fork (opsional, tidak perlu)

Ini hanya jalur alternatif kalau suatu saat kartu asli tampil aneh di HP
tertentu. Yang benar-benar ada di npm dan diuji bisa di-`require()` dari proyek
CommonJS + protobuf rich-nya valid: **`kage-baileys` 26.12.86**.

```bash
# 1) pasang fork
npm i kage-baileys
# 2) arahkan bot ke fork — dua cara:
#    a. uji cepat tanpa mengubah dependency:
WA_LIB=kage-baileys node index.js
#    b. tetap (semua require '@whiskeysockets/baileys' ikut fork):
#       package.json → "@whiskeysockets/baileys": "npm:kage-baileys@26.12.86"
npm install
# 3) balik ke library resmi:
#    kembalikan package.json seperti semula, lalu npm install
```

Catatan jujur tentang fork:

- `@mikuhost/baileys` **tidak ada** di npm (404); `@vanzxy/baileys` dan
  `arsya-baileys` hanya nama kosong `0.0.1-security`; `ourin-baileys` dan
  `plogme` sudah **dicabut** dari registry.
- `@itsliaaa/baileys` butuh `better-sqlite3` (build native) → rapuh di hosting.
- `@minamii/baileys` rusak saat dipasang (file `.js` berisi sintaks TS).
- `kage-baileys` mencetak banner promosi di konsol saat di-`require()`.

## 6. Env terkait

| Env | Fungsi |
|---|---|
| `AIRICH_NATIVE=off` | paksa kartu nativeFlow (jaring kalau rich tampil aneh) |
| `AIRICH=off` | semua kartu rich dikirim sebagai teks biasa |
| `WA_LIB=<paket>` | hook uji: pakai library lain (mis. `kage-baileys`) |
