# Memori: sistem yang saya kelola

## Bot WhatsApp EYANVERS (repo `eyanvers-bot`)
- Node.js 20+ memakai Baileys (`@whiskeysockets/baileys`), login **pairing code**
  (bukan QR wajib). Titik masuk: `index.js`; pairing: `pair.js`.
- Struktur penting: `lib/` (mesin fitur), `commands/` (registry perintah, ±4.900
  nama termasuk alias), `tools/` (skrip uji & operasional), `contoh-html/` (hasil
  generate halaman), `data/` (runtime, jangan di-commit).
- Registry perintah: `commands/index.js` mendaftar modul; semua perintah di
  dalamnya otomatis muncul di menu (`.menu`) — tidak perlu daftar manual.
- Sesi WhatsApp: `sessions/` (atau `SESSION_DIR`). Menghapusnya = pairing ulang.
- Rantai AI terpusat di `lib/ai.js`; provider gagal mengembalikan `null`
  (tidak pernah throw), dan ada circuit breaker untuk 401/5xx.

## Hermes
- Hermes = aplikasi Python terpisah (`github.com/NousResearch/hermes-agent`).
  Bukan paket npm; tidak bisa `npm install` ke repo Node.
- API server OpenAI-compatible: `http://127.0.0.1:8642/v1`, kunci `API_SERVER_KEY`,
  header opsional `X-Hermes-Session-Id`. Bot menyambung lewat `lib/hermes.js`.
- Skill hidup di `~/.hermes/skills/<kategori>/<nama>/SKILL.md`; setiap skill
  otomatis jadi slash command `/<nama>`.
- Plugin: katalog resmi `hermes plugins install <nama>` (commit di-pin) lalu
  `hermes plugins enable <nama>` — **install ≠ enable**.
- Memori bawaan: `~/.hermes/MEMORY.md` + `~/.hermes/USER.md`; provider eksternal
  (Honcho/Mem0/Supermemory/Hindsight/OpenViking/Munin) hanya satu yang aktif.

## Aturan yang tidak boleh dilanggar
- Satu nomor WhatsApp = satu pemegang (bot ATAU Hermes, jangan keduanya).
- Rahasia (`.env`, `sessions/`, kunci API) tidak pernah masuk commit, log, atau
  chat; saat ditampilkan selalu disamarkan.
- Laporan bug harus berdasarkan uji nyata (`node tools/uji-*.js`), bukan dugaan.
- Jangan pernah menyalakan `HERMES_PEGANG_WA=1` tanpa memastikan bot memang
  sedang dimatikan.
