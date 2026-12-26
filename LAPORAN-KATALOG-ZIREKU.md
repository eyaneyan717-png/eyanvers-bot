# Katalog Zireku vs EYANVERS BOT

Diperbarui: 2026-12-26 · HEAD `zireku gelombang 15`

## Angka pokok

| | jumlah |
|---|---|
| Nama di katalog (setelah pemangkasan) | **1.265** |
| Nama yang dikenali bot | **1.265** |
| Cakupan | **100%** |
| Nama dibuang (ada alasannya, lihat lampiran) | **77** |
| Perintah bot saat ini | 2.320 tampil di menu (registry 2.474) |

Cek ulang sendiri: `.cekfitur` (bot) atau `node tools/cek-menu-lengkap.js`.

## Yang dikerjakan (gelombang 9–15)

1. **`commands/zireku9.js` (85)** — alat admin grup (approveall/rejectall, warn,
   sambutan teks & gambar, absen, zona tenang, rvo, invitemeta, reactch, …) dan
   pengaturan owner (setwm, setheader/footer, setmodel, key API, repo, file,
   broadcast, premium/invoice).
2. **`commands/zireku10.js` (26)** — stalker Twitter (fxtwitter), Pinterest,
   repost TikTok; downloader Apple Music/iTunes, TikTok mp3, Douyin, pixeldrain,
   daftar YouTube; 19 game (brankas, balapkuda, defuse, curi, …).
3. **`commands/zireku11.js` (128)** — studio gambar AI: ±75 gaya `to…` dari foto,
   8 teks→gambar, alias AI teks, upscale HD 2–4x, foto→video, ambil frame video.
   Mesin: Pollinations (gratis, 1 gambar/45 detik per jaringan; isi
   `POLLINATIONS_TOKEN` untuk menghilangkan jeda).
4. **`commands/zireku12.js` (73)** — sakelar owner, backup/restore nyata, bind,
   toko user, 19 game, menu pintas, jalur RPG.
5. **`commands/zireku13.js` (43)** — manga & komik lewat MangaDex API: cari,
   detail + sampul, daftar chapter, **baca chapter (halaman dikirim)**, terbaru,
   terpopuler, genre.
6. **`commands/zireku14.js` (57)** — **alternatif** untuk sumber yang mati:
   AniList GraphQL untuk 31 menu anime (cari/detail/episode/streaming resmi/
   jadwal/genre/trending/ongoing/tamat), Kitsu sebagai cadangan, Dailymotion,
   bible-api, RSS CNN, t.me, Google TTS (pengganti elevenlabs).
7. **`commands/zireku15.js` (150)** — `*skip`/`*clue` yang benar-benar bekerja
   pada sesi kuis bersama (`lib/sesi-kuis.js`), 60+ perintah operator (key,
   provider, plugin, blokir nomor, PIN, lisensi, paket, mail, ads, perbaikan
   database), bot hosting, converter (codesnap, jpg2png, trigger, mpls,
   favicon.ico), brat video, utilitas (pinimg/pinvid, removewm, word, excel,
   anonymous, cekupdate).

## Lampiran: 77 nama yang dibuang

Tersimpan rinci di `data/katalog-zireku-dihapus.json` (nama + alasan). Ringkasnya:

- **Konten dewasa / asupan (15)** — hentairead-*, hentaixyuri-*, bocil, ukhty, dst.
- **Pemalsuan bukti bayar (10)** — fakegopay, fakeovo, fakeml, fakeff, fakechattt, afinitasml, …
- **Sumber memblokir server / butuh API berbayar (30)** — igstalk*, stalkig, jkt48*, mlstalk2, terabox, igs, thcontent, scribd, sfile, cecctv, darkweb, vpsnat*, netflix-*, rbg, whatmusic, ytscript, …
- **Butuh pustaka yang tidak ada (7)** — pdf2docx/jpg/png/pptx/psd/xslx, snobg.
- **Panel multi-instance yang tidak ada di bot ini (7)** — *-subbot, fixinstance, clearinstance, fixlag, fixbugplan.
- **Nama internal tanpa keterangan fungsi (8)** — common, load, bella, sider, qckyzz, smemekyzz, shenzhen, img2prompt.

Keputusan pemilik: *"cari alternatif kalau nggak ada hapus"* — semua yang bisa
diganti sumbernya sudah diganti (AniList, Kitsu, MangaDex, Dailymotion, bible-api,
CNN RSS, t.me, Google TTS, tikwm, iTunes, Pinterest, Pollinations); sisanya
dibuang dan dicatat di lampiran di atas.
