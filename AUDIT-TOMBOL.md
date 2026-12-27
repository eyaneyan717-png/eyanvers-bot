# AUDIT TOMBOL — "kok banyak tombol yang nggak berfungsi?"

Audit menyeluruh atas **setiap tombol yang dikirim bot**: apakah saat ditekan
benar-benar menjalankan sesuatu, dan kalau dijalankan apakah error.

Hasil akhir (10 Des 2026):

| Ukuran | Angka |
|---|---|
| id tombol diperiksa (statis + runtime) | **486** |
| ✅ hidup (tap-nya menjalankan perintah nyata) | **395** |
| ❌ mati (tap tidak menjalankan apa pun) | **0** |
| 💥 rusak (perintah jalan tapi error) | **0** |
| ❔ perlu dicek manual (kata tunggal, belum tentu tombol) | 91 |

Sebelum perbaikan di bawah, hasilnya: **7 id mati**, **1 perintah error**, dan
satu kelas bug yang tidak terlihat oleh pemindaian karena tersembunyi di
*konteks* pesan (poin 1 & 2).

Cara mengulang:

```bash
node tools/audit-tombol.js          # audit penuh (keluar kode 1 kalau ada temuan)
node tools/audit-tombol.js --json   # keluaran mesin
node tools/uji-tombol.js            # 39 cek regresi tombol
```

---

## Akar masalahnya: tombol dijalankan dengan `m` tiruan

Ini yang membuat komplain "tombolnya ditekan tapi tidak bereaksi / error"
muncul di banyak fitur sekaligus, bukan di satu perintah saja.

Sebelum diperbaiki, `index.js` menangkap tap tombol **sebelum** `serialize()`
lalu menjalankan perintah dengan objek pesan buatan tangan:

```js
const m2 = {
  chat, sender, pushName: 'Tombol', isOwner: false, mentions: [],
  quoted: null, msg: { message: {} }, raw: null,
  reply: ..., react: async () => {}
};
```

Akibatnya **setiap** tombol mewarisi kerusakan yang sama:

| Yang hilang/keliru | Akibat nyata saat tombol ditekan |
|---|---|
| `isOwner` selalu `false` | tombol fitur owner/premium/sudo selalu ditolak "khusus owner" |
| `sender` tidak diterjemahkan dari `@lid` | pengguna LID dianggap bukan siapa-siapa → level, ekonomi, premium, syarat grup meleset |
| `raw: null` | perintah yang menghapus/mengutip pesan error `Cannot read properties of null (reading 'key')` |
| tanpa `text`, `key`, `type`, `content`, `download`, `bimbing` | perintah yang membaca field itu error atau memakai data kosong |
| jalur poll tanpa `games`/`tools`/`ai` | perintah game & AI error walau **kalau diketik** normal |
| guard dilewati | ban, `.mati`, maintenance, hanya-admin, mode grup tidak berlaku untuk tombol |

**Perbaikan.** Deteksi tap/poll sekarang hanya *mencatat aksi*
(`aksiTombol`), lalu setelah `serialize()` aksi itu ditempelkan ke objek `m`
yang asli dan diteruskan ke **satu jalur dispatch yang sama** dengan perintah
ketik. Semua guard (owner, maintenance, admin grup, premium, penegakan
`.banuser`/`.slowmode`, sakelar) otomatis berlaku, dan perintah menerima
konteks lengkap seperti kalau user mengetiknya.

## Daftar bug yang ditemukan & diperbaiki

1. **Konteks tap tiruan** (`isOwner:false`, `raw:null`, sender belum LID→nomor,
   tanpa `ai/games/tools`) — diperbaiki dengan jalur dispatch tunggal.
2. **Jalur klik poll lebih parah**: hanya mengirim
   `{sock, m, arg, args, db, cfg, registry}` sehingga perintah game/AI
   (`trivia`, game papan, dll.) error saat dipicu dari poll.
3. **Tombol berisi angka mati.** Panel kirim id `"3"`; kode lama mencarinya
   sebagai perintah `.3` → tidak ada → bot diam. Sekarang dikenali sebagai
   `jenis:"angka"` dan masuk jalur balas angka (menu bernomor, panel UNO,
   sesi spotify).
4. **ID tak dikenal = bot diam total.** Pemain mengira tombol rusak padahal
   menu sudah diperbarui. Sekarang dijawab jelas: *"⌛ Tombol ini sudah
   kedaluwarsa"* + cara membuka menu baru.
5. **Semua tombol panel Ular Tangga mati.** `lib/boardgames.js` mengirim
   `.ut roll`, `.ut pow`, `.ut status`, padahal perintahnya sudah di-rename
   jadi **`.utlama`** sejak papan HTML mini ada → 8 id mati. Sekarang id
   mengikuti perintah yang benar-benar terdaftar.
6. **Tap tombol dihitung sebagai jawaban captcha salah.** Member baru yang
   menekan tombol apa pun saat verifikasi berjalan bisa terkumpul 3× "salah"
   lalu **dikeluarkan**. Sekarang pemeriksaan captcha melewati aksi tombol.
7. **Prefix tidak dihormati.** Kode lama selalu `teks.slice(1)` dan menganggap
   prefix 1 karakter. Sekarang panjang prefix yang cocok dipakai
   (aman untuk prefix multi-karakter), id tanpa prefix tetap ditambal prefix,
   dan spasi berlebih dirapikan.
8. **Perintah kustom grup (`cmdset`)** yang dipicu tombol dulu langsung
   berhenti di "tombol kedaluwarsa"; sekarang dikenali lalu dijalankan
   dispatcher.
9. **`.restart` / `.updater` mematikan proses audit.** `process.exit` tidak
   menghormati `AUDIT_MODE` (2 tempat) → pemindaian mati separuh jalan.
   Sekarang dihormati, jadi seluruh 4922 perintah bisa dipindai ulang.

## Arsitektur baru (kenapa tidak kambuh)

* **`lib/tombol-router.js`** — satu-satunya tempat aturan "id tombol → perintah":
  - `ambilIdTombol(pesan)` : 7 bentuk balasan WhatsApp (nativeFlow,
    `interactiveResponseMessage`, body JSON, list, template, tombol legacy,
    termasuk yang dibungkus viewOnce/ephemeral/botForwarded),
  - `rute(id)` : `hal:2:game` → `.menu game 2`, tanpa prefix → ditambal,
    angka → jalur angka,
  - `tempelkanKeM(aksi, m, {registry, prefix})` : menempelkan ke `m` asli.
* **`index.js`** memakai modul itu; tidak ada lagi `m` tiruan.
* **`tools/audit-tombol.js`** memakai modul yang **sama** → "id yang dianggap
  hidup oleh audit" = "id yang benar-benar dijalankan bot". Ini yang dulu tidak
  mungkin: aturan tombol ditulis tiga kali (jalur tombol, jalur poll,
  `poll-tombol.js`) dengan selisih kecil yang justru jadi bug.
* **`tools/uji-tombol.js`** (39 cek) mengunci perilaku: pembacaan 7 bentuk id,
  semua varian rute, penempelan ke `m`, captcha, fallback, dan pemeriksaan
  bahwa 25 tombol kartu menu + 9 tombol `.fiturkategori` + 8 tombol panel
  papan game semuanya menuju perintah terdaftar.

## Yang jujur TIDAK bisa diperbaiki dari sisi kode

* **Tombol `nativeFlow` hanya bisa diketuk di WhatsApp yang mendukungnya.**
  Di WA unofficial tombolnya sering tampil tapi tidak merespons. Karena itu
  panel game sejak dulu dikirim sebagai **poll** (selalu bisa diklik), dan
  kartu menu selalu menyertakan **daftar bernomor** — balas angkanya, tetap
  jalan. Ini batasan aplikasi WhatsApp, bukan bug bot.
* **Id tombol poll disimpan di database saat runtime** (bukan di kode), jadi
  tidak bisa diaudit statis; yang diperiksa adalah jalur penerjemahannya
  (lewat uji poll di `uji-tombol` + `uji-mabar`).
* `tools/uji-semua-perintah.js` memindai 4922 perintah dan butuh > 4 menit —
  itu alat uji besar, bukan bagian dari audit tombol.

## Status uji setelah perbaikan

```
tools/uji-tombol.js           39/39
tools/uji-mabar.js            23/23
tools/uji-menu-kartu.js       33/33
tools/uji-fiturwa.js          33/33
tools/uji-interaktif-2027.js  11/11
tools/uji-karakter-menu.js     8/8
tools/uji-library-ui.js       14/14
tools/uji-ui-fitur.js         14/14
tools/uji-wa-beta.js          14/14
tools/uji-reaksi-stiker.js    15/15
tools/uji-audio-cari.js       11/11
tools/uji-fitur-baru.js       12/12
tools/uji-spotify-ui.js        8/8
tools/uji-airich.js            8/8
tools/uji-stiker-pack.js       5/5
tools/uji-ui.js                9/9
tools/cek-menu-lengkap.js     TOTAL FITUR 2351
tools/audit-tombol.js         mati 0 · rusak 0 · dicek 486
```
