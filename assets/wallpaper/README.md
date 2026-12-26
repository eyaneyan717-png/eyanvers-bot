# Wallpaper live (video) untuk menu

Taruh file video anime pendek di folder ini — bot akan memilih satu secara acak
dan mengirimnya sebagai "wallpaper live" sebelum kartu `.menu`.

- Format: `.mp4` (paling aman), `.webm`, `.mov`, `.mkv`
- Durasi: 3–8 detik, tanpa suara (kalau ada suara pun akan dibuang otomatis)
- Ukuran: sebaiknya < 8 MB supaya ringan di kuota
- Bot otomatis menormalkan semuanya jadi MP4 ≤720p, ≤6 detik (env
  `AIRICH_WALLPAPER_DETIK`), 24 fps, tanpa audio.

Urutan sumber yang dipakai bot:
1. `AIRICH_WALLPAPER_VIDEO` (env, URL atau path file tertentu)
2. folder ini (acak)
3. Pexels (kalau `PEXELS_API_KEY` diisi)
4. Wikimedia Commons (tanpa API key)
5. GIF nekos.best (cadangan terakhir)
