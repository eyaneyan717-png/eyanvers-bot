#!/bin/bash
set -e
SRC=$(dirname "$0")/../assets/anime-src
OUT=$(dirname "$0")/../assets/banners

buat() {
  local file="$1" out="$2" judul="$3" sub="$4" fokus="$5" aksen="$6"
  # 1) foto anime asli -> 960x540 crop fokus
  convert "$SRC/$file" -resize 960x540^ -gravity "$fokus" -extent 960x540 /tmp/b1.png
  # 2) gradient gelap dari bawah agar teks terbaca
  convert -size 960x540 gradient:'#00000000-#0b141aE6' -rotate 180 /tmp/grad.png
  convert /tmp/grad.png -fill none -draw "rectangle 0,0 960,300 fill #00000000" /tmp/grad2.png 2>/dev/null || cp /tmp/grad.png /tmp/grad2.png
  # 3) gabung + teks (judul putih bold, sub abu, garis aksen)
  convert /tmp/b1.png /tmp/grad2.png -compose over -composite \
    -font DejaVu-Sans-Bold -pointsize 46 -fill white -annotate +40+430 "$judul" \
    -font DejaVu-Sans -pointsize 20 -fill "#cbd5e1" -annotate +42+466 "$sub" \
    -fill "$aksen" -draw "rectangle 40,488 132,494" \
    -font DejaVu-Sans-Bold -pointsize 15 -fill "$aksen" -annotate +40+522 "EYANVERS BOT" \
    -quality 90 "$OUT/$out"
}

buat sakura.jpg        menu.jpg        "MENU UTAMA"          "913 fitur • 18 kategori • gaya WhatsApp iOS"        center "#00e58f"
buat gojo.jpg          game.jpg        "GAME CENTER"         "165 game: papan, kuis, RPG, battle, arena"          north  "#8ace00"
buat frieren.jpg       ai.jpg          "AI & KECERDASAN"     "chat AI, roleplay, voice, translate"                 center "#4cc9f0"
buat chainsawman.jpg   anime.jpg       "ANIME & WEEB"        "waifu, karakter, quote anime"                        center "#ff5c7a"
buat demonslayer.jpg   sticker.jpg     "STICKER LAB"         "sticker bersuara, brat 14 gaya, efek foto 31"        center "#ffd60a"
buat onepiece.jpg      downloader.jpg  "DOWNLOADER"          "TikTok, Instagram, YouTube, Spotify"                 center "#ff9f1c"
buat naruto.jpg        tools.jpg       "MAKER & TOOLS"       "IQC, QRIS, Testi, konverter, audio"                  center "#00e58f"
buat aot.jpg           grup.jpg        "GRUP MANAGER"        "admin, anti-spam, welcome, absen"                    center "#94a3b8"
buat onepiece.jpg      ekonomi.jpg     "EKONOMI & TRADING"   "uang, bank, toko, kripto, staking"                   south  "#22d3ee"
buat gojo.jpg          rpg.jpg         "RPG & PETUALANGAN"   "mancing, tambang, pet, klan, dungeon"                center "#f59e0b"
buat chainsawman.jpg   pokemon.jpg     "POKEMON"             "tangkap, latih, evolusi, raid, trade"                center "#ef4444"
buat frieren.jpg       islami.jpg      "ISLAMI & DOA"        "asmaul husna, ayat kursi, niat sholat"               center "#10b981"
buat demonslayer.jpg   fun.jpg         "FUN & HIBURAN"       "bucin, galau, sindiran, pantun, truth dare"          center "#c77dff"
buat sakura.jpg        user.jpg        "USER & PROFIL"       "profil, bio, level, premium, redeem"                 north  "#38bdf8"
buat naruto.jpg        toko.jpg        "TOKO & MARKETPLACE"  "produk, invoice, bayar, order, iklan"                center "#fbbf24"
buat chainsawman.jpg   owner.jpg       "OWNER MENU"          "kontrol penuh bot, backup, broadcast"                north  "#f15c6d"
buat aot.jpg           info.jpg        "INFO & SERVER"       "botstat, server, storage, checkapi"                  center "#60a5fa"
buat frieren.jpg       utama.jpg       "PANDUAN AWAL"        "menu, help, totalfitur, cari"                        north  "#00e58f"
buat gojo.jpg          spesial.jpg     "FITUR SPESIAL"       "niche kreatif, hiburan ekstra, kuis tap"             south  "#a78bfa"
buat sakura.jpg        donasi.jpg      "DONASI"              "dukung bot agar tetap hidup"                         north  "#f472b6"
buat sakura.jpg        group.jpg       "GRUP"                "info grup, absen, link undangan"                     north  "#8b5cf6"
