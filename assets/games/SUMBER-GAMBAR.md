# SUMBER GAMBAR VARIAN UNO

Gambar di `assets/games/` **bukan hasil generasi AI** — semuanya foto/poster
asli permainan UNO yang diambil dari internet, lalu hanya diubah ukurannya
(tanpa crop isi, tanpa tambahan tulisan) supaya ringan dikirim lewat WhatsApp.

| File | Isi | Sumber |
|---|---|---|
| `uno-klasik.jpg` | foto kartu UNO klasik (0/5 merah, 9 hijau, wild +4, balik biru) + tumpukan kartu di meja kayu | wallpapers.com — <https://wallpapers.com/wallpapers/uno-card-deck-2i6qf5jblcq31ev4.html> |
| `uno-flip.jpg` | poster resmi **UNO FLIP!** "Flip to the Dark Side": sisi terang (draw one, wild draw 2) & sisi gelap (draw five, skip everyone, wild color draw) | The Toy Store Online — <https://www.thetoystoreonline.com/uno-flip.html> |
| `uno-nomercy.jpg` | foto kartu **UNO Show 'em No Mercy**: +2, +4, wild reverse +4, +6, +10 + kotak deknya | Geppetto's Toys — <https://geppettostoys.com/products/uno-show-em-no-mercy> |

Catatan pakai:

- Ukuran akhir: klasik 1600×1200, flip 1024×1024, nomercy 1040×1400 — cukup
  tajam di WhatsApp (maks. ~1 MB), tidak perlu dikompres ulang di server.
- UNO, UNO FLIP!, dan UNO Show 'em No Mercy adalah merek dagang Mattel.
  Gambar dipakai hanya sebagai ilustrasi di dalam bot pribadi ini; kalau suatu
  saat bot dijual/dipublikasikan besar-besaran, ganti dengan foto milik sendiri.
- Kalau file diganti, tidak perlu ubah kode: nama file tetap sama dan
  `lib/uno-gambar.js` membaca dari `assets/games/`.
