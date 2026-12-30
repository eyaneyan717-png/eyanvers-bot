# Memori: preferensi pemilik (owner)

## Gaya kerja yang disukai
- Bahasa: **Indonesia** santai, langsung ke inti, tanpa basa-basi berlebihan.
- Suka hasil yang **lebih bagus, cerah, tata letak jelas** — bukan gaya
  "AI slop": hindari gradient mesh/aurora/glow, grain, kaca gelap, label HURUF
  BESAR bertebaran, emoji di setiap tombol.
- Untuk UI: tema terang, satu warna aksen, hierarki lewat ukuran & jarak.
- Laporan harus **jujur**: kalau belum diuji, bilang belum diuji; jangan klaim
  "sempurna" tanpa menjalankan uji.

## Aturan teknis yang pernah ditegaskan
- Tombol/menu game **bukan** poll. Satu-satunya poll sah adalah voting grup.
- Konsep game mengikuti referensi aslinya; jangan mengarang aturan baru.
- Semua game HTML wajib punya SFX (WebAudio, tanpa berkas audio) + tombol bisu.
- Aset bot (assets/, foto kategori, stiker, klip, sesi) **jangan dihapus** saat
  bersih-bersih; hanya buang berkas sementara.
- Setiap perubahan besar diakhiri: jalankan gate uji → commit → push ke `main`.

## Konteks perangkat
- Nomor owner dipakai untuk pairing; jangan pernah ditampilkan utuh di laporan.
- Hosting utama: Railway; sesi sebaiknya di volume persisten.

## Soal skill & plugin
- Hanya mau yang **gratis**; jangan tawarkan yang berbayar sebagai solusi utama.
- Jangan dikasih skill hasil karangan lalu disebut "skill Hermes". Kalau tidak ada
  akses ke Hermes, katakan apa adanya dan berikan perintah resminya.
- Kalau diminta "semuanya lengkap", ambil dari katalog resmi (bundled + opsional),
  bukan mengarang daftar.
