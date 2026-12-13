#!/usr/bin/env bash
# ============================================================
# PUSH 21 COMMIT KE GITHUB
# Cara pakai:
#   bash push-github.sh
# lalu tempel PAT saat diminta (input disembunyikan, tidak masuk riwayat)
# ============================================================
set -e
REPO="https://github.com/eyaneyan717-png/eyanvers-bot.git"
DIR="${1:-$HOME/eyanvers-bot}"

if [ ! -d "$DIR/.git" ]; then
  echo "❌ Folder repo tidak ditemukan: $DIR"
  echo "   Kalau kamu di server lain, jalankan: bash push-github.sh /path/ke/repo"
  exit 1
fi
cd "$DIR"

echo "📍 Repo : $DIR"
echo "📦 HEAD : $(git rev-parse --short HEAD)"
echo "⏳ Commit menunggu push: $(git rev-list --count origin/main..HEAD 2>/dev/null || echo '?')"
echo

printf "🔑 Tempel PAT GitHub (tidak akan terlihat): "
read -rs PAT
echo
if [ -z "$PAT" ]; then echo "❌ PAT kosong."; exit 1; fi

# jangan simpan token ke .git/config
URL="https://x-access-token:${PAT}@github.com/eyaneyan717-png/eyanvers-bot.git"

echo "🚀 Mendorong..."
if git -c credential.helper= push "$URL" HEAD:main 2>&1 | tail -6; then
  echo
  echo "✅ BERHASIL."
  echo "   Bot di server tinggal: git pull && npm install && pm2 restart eyanvers"
else
  echo
  echo "❌ Gagal. Kemungkinan:"
  echo "   • PAT salah / kedaluwarsa"
  echo "   • PAT belum punya izin 'Contents: Read and write' untuk repo ini"
  echo "   • repo dimiliki akun lain (cek eyaneyan717-png)"
fi
