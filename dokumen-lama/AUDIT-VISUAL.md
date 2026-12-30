# Audit visual Game Center (papan gambar + tombol + poll)

Audit lama melewati bagian ini ("papan gambar dimatikan supaya jalan tanpa
canvas"). Sekarang semuanya benar-benar dirender dan diuji:
`AUDIT_MODE=1 node audit-visual.js` — 30 cek, semua lulus.

## Temuan & perbaikan

| Bagian | Bug (sebelum) | Sesudah |
|---|---|---|
| Papan Ludo | bukan papan Ludo: markas 3x3 menimpa jalur, kotak dinomori 1-52 berantakan, jalur 47 kotak lalu ditambal asal, tidak ada kolom rumah | papan 15x15 asli: 4 markas 6x6 di sudut, jalur **52 kotak** (start tiap warna 13 kotak, 8 kotak aman ★), 4 kolom rumah 3 kotak + segitiga tengah |
| Pion Ludo | tidak tampil di papan (papan gambar tidak tahu posisi pion) | pion digambar di kotak aslinya, termasuk pion di markas, di kolom rumah, dan yang sudah sampai (di segitiga warnanya) |
| Papan Ular Tangga | angka kotak tertutup gambar ular/tangga; kotak berbahaya tidak ditandai | angka digambar **di atas** hiasan, kotak kepala ular merah, kaki tangga kuning, kotak 100 hijau |
| Tangan UNO | belum ada gambar sama sekali; teks memakai kode mesin (`R5`, `YS`, `W4`, `RD10`) | `kartuUno()` baru: kartu bergaya UNO, simbol asli (⊘ ⇄ +4), nomor perintah, **bingkai biru = kartu bisa dimainkan** |
| Kartu UNO: grup atau DM | dua-duanya pernah salah: dulu hanya **DM** (kalau DM ditolak, kartu tidak pernah sampai), lalu dibalik jadi **selalu di grup** sehingga lawan bisa melihat isi tanganmu | kartu tangan **selalu ke DM** (default); grup hanya diberi kabar "kartu dibagikan lewat DM". Kalau semua DM gagal (nomor LID/privasi), kartu dikirim ke grup dengan tanda **⚠️ DM gagal**. Yang *ingin* diperlihatkan di grup: `uno privasi grup` |
| Kartu UNO (tampilan) | kotak warna + oval dengan kode mesin; wild digambar kotak warna penuh, wild biasa malah bertuliskan "0" | gaya kartu asli: bingkai putih, oval putih miring, simbol digambar sebagai vektor (⊘ coret, panah balik), wild **hitam + 4 belah ketupat + tulisan WILD** seperti kartu referensi |
| Warna wild | setelah wild dimainkan, status tetap menulis "warna aktif: merah" (warna lama) padahal belum dipilih; pilihan warna hanya bisa lewat hafalan `uno warna merah` | status jadi **🌈 belum dipilih (wild menunggu warna)**, pilihan warna dikirim sebagai **poll 4 warna** yang bisa diketuk, dan `uno warna` tanpa warna memunculkan poll lagi |
| Panel Ludo (tombol) | 4 tombol (roll + 2 select + refresh) → melebihi batas 3 tombol WhatsApp, payload ditolak | 1 select gabungan (pion + power, maks 10 baris) + 2 quick = 3 tombol |
| Panel Catur | 4 tombol dan select berisi 20 baris | 3 tombol, maks 10 baris (Remis jadi baris di dalam select) |
| Menu pion Ludo | judul baris `Pion 1 📍 kotak [object Object]` (mencetak objek pion, bukan posisinya) + 31 karakter (batas 24) | `Pion 1 • kotak 12` / `• markas` / `• rumah +2` / `• sampai` |
| Papan catur | sorotan langkah terakhir **tidak pernah muncul** (`moves[].from` sudah berupa indeks tapi dilewatkan ke `sqToIdx` yang hanya menerima "e2" → -1) | sorotan hijau tampil di kotak asal & tujuan langkah terakhir |

| Info di grup | saat permainan jalan grup hampir tanpa kabar: efek terkirim **sebelum** "X memainkan ...", gambar tangan bisa terkirim 2x, dan kalau giliran tertahan di pemain manusia grup **diam selamanya** | satu pesan per langkah: `X memainkan <kartu>` + efek (kena +n / SKIP SEMUA / UNO!) + `🎴 Meja / 🎯 Giliran / sisa kartu semua pemain`; gambar tangan hanya untuk pemain yang sedang giliran dan tidak dobel; bot menegur **maks 2x** lalu diam |
| Kartu angka vs serang | kode `R2`/`Y6` dipakai untuk angka **sekaligus** kartu serang, jadi kartu kuning 6 tampil `+6` dan benar-benar menempel +6 ke lawan | kartu serang selalu berawalan `D` (`RD2`, `GD5`, `YD6`, `BD10`, `W4`); angka 2/5/6 tetap angka, `drawValue` angka = 0 |
| Wild FLIP (WF) | satu-satunya wild yang **tidak** minta warna (warnanya dipaksa `FLIP_PAIR`), jadi terlihat seperti "wild langsung dapat warna" | semua wild (`W`, `W4`, `WF`, `WD6`, `WD10`) wajib pilih warna; selagi belum dipilih, main kartu lain / draw / pass ditolak |
| Bot main wild | bot memilih warna acak/merah terus; `pendingWild` milik bot tidak pernah dibersihkan sehingga bisa mengunci giliran | bot memilih warna terbanyak di tangannya, dan `pendingWild` hanya dipasang untuk pemain manusia |
| Ambil kartu | pesan menyebut **kartu apa** yang didapat (bocor ke lawan di grup) dan gambar tangan dikirim tiap ambil | pesan hanya bilang "kartunya bisa dimainkan"; gambar tangan hanya kalau kartu itu memang bisa dimainkan |
| No mercy | kalau tumpukan habis & tidak ada kartu bisa dimainkan, bot menarik 0 kartu berulang (game tidak pernah selesai) | game ditutup otomatis, pemenang = pemegang kartu paling sedikit |
| Tombol UNO | hanya teks perintah — pemain harus mengetik `uno play <nomor>` | panel tombol **tanpa poll** per giliran (kartu yang bisa dimainkan, ambil, lewati, kartu saya, meja) + daftar bernomor 1️⃣–9️⃣ yang bisa dibalas angkanya; tidak dobel untuk giliran yang sama, dan tidak dikirim saat giliran bot |
| Info kartu keluar | grup hanya melihat "memainkan X" tanpa keadaan buangan | tiap langkah menyebut kartu yang dikeluarkan + sisa tangan + total di meja + riwayat 3 kartu terakhir; `uno meja` mengirim gambar 4 kartu terakhir |
| Kartu angka 4 | kunci simbol `4` (milik wild +4) membuat kartu ANGKA 4 tercetak `+4` di teks dan di gambar | `4` dihapus dari peta simbol; wild +4 hanya lewat cabang wild |

## Yang benar-benar diuji

1. Render PNG: Ludo 1200x1630 (125 KB), Ular Tangga 1200x1583 (237 KB),
   Catur 676x722 (48 KB), tangan UNO 1200x1113 (114 KB) — bukan gambar kosong
   (deviasi piksel diperiksa).
2. Geometri Ludo: 52 kotak unik, tidak ada lompatan, hanya 4 belokan dalam,
   start 13 kotak terpisah, kolom rumah tidak bertumpuk jalur.
3. Payload tombol: jumlah tombol ≤ 3, teks quick ≤ 20, baris select ≤ 10,
   judul baris ≤ 24, deskripsi ≤ 72, body ≤ 1024.
4. Payload poll: opsi ≤ 12, label ≤ 100, pertanyaan ≤ 250.
5. Papan dikirim sebagai GAMBAR (bukan teks) + caption pendek, tangan UNO
   sampai ke pemain sebagai gambar **dan** daftar angka cadangan.
6. UNO di grup: kartu tangan masuk ke **jid DM** pemain (dicek dari jid tujuan)
   dan **tidak ada** gambar kartu yang dikirim ke jid grup; grup tetap menerima
   satu baris kabar "kartu dibagikan lewat DM"; kalau DM disimulasikan gagal,
   kartu muncul di grup dengan tanda "DM gagal"; `uno privasi grup` memang
   menampilkannya di grup.
7. Wild: kartu wild **tidak** dicat merah (piksel area kartu diukur), panel
   warna berisi 4 tombol warna (tanpa poll), dan status menyebut "belum dipilih".
8. Tombol & info meja (`audit-uno.js` bagian 11): panel giliran berisi aksi
   Ambil/Lewati/Kartu saya/Meja **tanpa objek poll sama sekali**, balas angka
   terpetakan ke `.uno play n` / `uno draw` / `uno warna <warna>`, angka di luar
   daftar diabaikan, tidak ada panel saat giliran bot, panel tidak dobel, pesan grup
   memuat "Kartu dikeluarkan" + sisa tangan + total meja + riwayat, dan
   `uno meja` menghasilkan gambar > 20 KB.
9. Info grup (`audit-uno.js` bagian 10): tiap langkah = 1 pesan berisi
   "memainkan" + blok **📋 REKAP MEJA** (kartu teratas, warna aktif, sisa
   tumpukan, kartu keluar, jumlah kartu semua pemain, penanda giliran) yang juga
   ikut di pesan pembuka, `draw`, dan `pass`; efek +n/
   SKIP/UNO selalu menempel di pesan yang sama (tidak pernah berdiri sendiri);
   tangan yang isinya sama hanya dikirim 1 gambar; bot menegur 1–2x kalau
   giliran tertahan (tidak spam); wild FLIP menunggu warna; selama menunggu
   warna kartu lain/draw/pass ditolak; kartu angka tidak menempel kartu.

## Batas

Tidak menguji render nyata di WhatsApp/HP. Yang bisa dipastikan: gambar PNG
valid dan payload sesuai batas resmi WhatsApp. Pratinjau tampilan ada di
`../preview/papan-wa.html` (gambar asli hasil server + tiruan gelembung WA).
