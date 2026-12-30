# PACK HERMES — katalog resmi (bukan skill karangan)

## Apa yang berubah

102 "skill" yang saya tulis sendiri untuk repo ini **sudah dihapus** (`hermes-pack/skills/`
tidak ada lagi). Itu bukan skill Hermes — itu catatan karangan saya. Yang benar:
skill Hermes dipasang dari katalog resmi dengan `hermes skills install`.

Isi folder `hermes-pack/` sekarang:

| Berkas | Isi |
|---|---|
| `katalog-resmi.json` | salinan resmi 43 skill bundled + 142 skill opsional (22 kategori), tiap entri ada perintah pasangnya |
| `KATALOG-RESMI.md` | versi baca-manusia dari katalog di atas |
| `pasang-skill-resmi.sh` | skrip berisi 142 baris `hermes skills install official/...` untuk dijalankan di mesin Anda |
| `memori/MEMORY.md`, `memori/USER.md` | memori untuk Hermes (fakta sistem + preferensi owner) |
| `plugins-gratis.md` | provider memori gratis + cara menilai plugin |

Sumber katalog (diambil 10 Des 2026):
<https://hermesagent.com/docs/reference/skills-catalog> ·
<https://hermesagent.com/docs/reference/optional-skills-catalog> ·
<https://hermesagent.com/docs/user-guide/features/skills>

## Kenapa saya tidak bisa memasangnya dari sini

Hermes **tidak ada di sandbox** ini. Hasil pengecekan agen (semua dijalankan, bukan dugaan):

| Yang dicek | Hasil |
|---|---|
| `command -v hermes` / `hermes-agent` / `hermes-cli` / `hctl` | tidak ada |
| `~/.hermes` | tidak ada |
| `pip list \| grep hermes` | 0 paket |
| `npm ls -g \| grep hermes` | 0 paket |
| proses `hermes` berjalan | 0 |
| port 8642 (API server Hermes) | tidak ada listener |

Jadi **`hermes skills install`, `hermes plugins install`, `hermes memory setup` tidak
bisa dijalankan dari sini.** Repo ini juga tidak pernah memanggil perintah `hermes`
(ada uji otomatis yang memastikan itu).

## Cara pasang di mesin Anda

```bash
# 1) lihat dulu keadaan Anda (skill bundled sudah ada di sini)
hermes skills list

# 2) pasang satu skill opsional resmi
hermes skills install official/devops/watchers

# 3) atau pasang semuanya sekaligus (142 skill opsional)
bash hermes-pack/pasang-skill-resmi.sh
```

Perintah lain yang berguna:

```bash
hermes skills browse                       # jelajahi hub
hermes skills search <kata>                # cari
hermes skills inspect official/research/rss-feeds
hermes skills uninstall <nama>
hermes skills audit                        # pindai ulang skill dari hub
hermes skills reset <nama> --restore       # kembalikan skill bundled yang terhapus
```

Skill baru aktif di **sesi baru** (atau pakai `/reset`). Setiap skill otomatis jadi
slash command: `/github`, `/pdf`, `/arxiv`, `/docker-management`, `/rss-feeds`, dst.

## Yang benar-benar relevan untuk bot WhatsApp ini

Dari katalog resmi, ini yang masuk akal dipakai bersama repo ini:

| Kebutuhan | Skill resmi | Pasang |
|---|---|---|
| PR/issue di GitHub | `github` (bundled) | sudah ada |
| PDF & dokumen | `pdf` (bundled) | sudah ada |
| Word/Excel/PowerPoint | `microsoft-office` (bundled) | sudah ada |
| Debug sistematis | `systematic-debugging` (bundled) | sudah ada |
| Review sebelum commit | `requesting-code-review` (bundled) | sudah ada |
| Perbaiki kode baru | `simplify-code` (bundled) | sudah ada |
| RSS/berita berkala | `rss-feeds`, `blogwatcher`, `watchers` | `hermes skills install official/research/rss-feeds` |
| Docker/VPS | `docker-management` | `hermes skills install official/devops/docker-management` |
| Tunnel lokal (uji webhook) | `pinggy-tunnel` | `hermes skills install official/devops/pinggy-tunnel` |
| Rahasia/1Password | `1password` | `hermes skills install official/security/1password` |
| Debug Node.js | `node-inspect-debugger` | `hermes skills install official/software-development/node-inspect-debugger` |
| Debug REST/GraphQL | `rest-graphql-debug` | `hermes skills install official/software-development/rest-graphql-debug` |
| Dokumen wiki kode | `code-wiki` | `hermes skills install official/software-development/code-wiki` |

Sisanya (mlops, finance, blockchain, creative, health, gaming, …) ada di katalog
lengkap; pakai kalau memang butuh.

## Aturan resmi yang perlu diketahui

1. **Bundled vs opsional**: 43 skill bundled otomatis ada; 142 opsional harus
   dipasang dengan path `official/<kategori>/<nama>`.
2. **Hermes berhenti mengambil dari skills.sh & ClawHub** (sejak v1.1.0). Pakai
   `official/...`, GitHub `owner/repo/skill`, URL SKILL.md, atau tap sendiri
   (`hermes skills tap add owner/repo`).
3. **Daftar 72 skill dicabut** (`revoked-skills.json`): instalasi/update-nya ditolak,
   dan skill yang sudah terpasang dinonaktifkan. `--force` tidak bisa melewatinya.
4. **Plugin: install ≠ enable** — setelah `hermes plugins install <nama>`, jalankan
   `hermes plugins enable <nama>`.
5. Batas `description` pada indeks skill = **60 karakter** (`skills.index_desc_limit`,
   bisa dinaikkan 60–1024). Ini juga alasan standar penulisan skill memakai ≤ 60.
6. Kalau skill bundled hilang dari `~/.hermes/skills/`, kembalikan dengan
   `hermes skills reset <nama> --restore`.

## Skill resmi yang punya sub-folder (id bertingkat)

Tujuh skill mlops disimpan di sub-folder, jadi id pasangnya bertingkat **tiga**:

```
official/mlops/training/axolotl              official/mlops/training/unsloth
official/mlops/research/dspy                 official/mlops/inference/llama-cpp
official/mlops/inference/serving-llms-vllm    official/mlops/models/segment-anything-model
official/mlops/evaluation/evaluating-llms-harness
```

⚠️ **Jangan pakai id pendek.** Diuji pada Hermes 0.19.0:
`hermes skills install official/mlops/axolotl` **diterima** — tapi yang terpasang
skill komunitas ClawHub "Axolotl Resilience / Axolotl dating for AI agents",
bukan skill resmi. Sumbernya baru ketahuan lewat `hermes skills inspect`
(`Source: clawhub`). Id bertingkat yang benar memasang skill resmi
(`name: axolotl`, "YAML LLM fine-tuning (LoRA, DPO, GRPO)").

Catatan lain dari uji nyata:

- Dokumentasi resmi **tidak** menampilkan sub-folder (tautannya `mlops-mlops-training-axolotl`).
  Jadi sumber kebenaran identifier = `hermes skills search <nama>` pada instalasi nyata.
- `hermes skills uninstall` **tidak punya** `--yes`; konfirmasinya lewat prompt,
  jadi pakai `yes | hermes skills uninstall <nama>`.
- `official/mlops/models/segment-anything-model`: `inspect` OK, tapi `install`
  gagal upstream ("Could not fetch … from any source") padahal berkasnya ada di repo.
  Cadangannya (salin manual dengan `curl`) sudah ditulis di `pasang-skill-resmi.sh`.
- `hermes skills install` butuh `GITHUB_TOKEN` (tanpa itu kena rate limit GitHub 60/jam).

## Verifikasi katalog — dua lapis

| Perintah | Yang diperiksa | Butuh |
|---|---|---|
| `npm run cek:katalog` | daftar skill & kategori sama dengan dokumentasi resmi (43 + 142) | internet |
| `npm run cek:id-skill` | **setiap** id pasang dikenali Hermes sebagai `official` (`hermes skills inspect`) | Hermes terpasang + `GITHUB_TOKEN` |

`cek:id-skill` boleh dianggap lulus kalau 142/142 id dikenali; kalau `hermes` tidak
ada di PATH, alat ini menulis "DILEWATI" (bukan lulus diam-diam). Kalau ada id yang
tidak dikenali, alat ini mencarikan id resmi yang benar dan bisa menuliskannya
langsung: `node tools/cek-id-skill.js --perbaiki`.

## Alat di repo ini

```bash
npm run hermes:pack                 # ringkasan katalog + perintah
node tools/pasang-hermes-pack.js --opsional
node tools/pasang-hermes-pack.js --kategori devops
node tools/pasang-hermes-pack.js --cari rss
node tools/pasang-hermes-pack.js --skrip        # tulis pasang-skill-resmi.sh
node tools/pasang-hermes-pack.js --periksa      # cek format SKILL.md di ~/.hermes
node tools/pasang-hermes-pack.js --memori --terapkan
npm run cek:katalog                 # bandingkan dengan dokumentasi resmi (butuh internet)
npm run cek:id-skill                # uji tiap id pasang ke Hermes sungguhan
npm run uji:pack                    # 59 pemeriksaan katalog & alat
```

`--periksa` berguna kalau Anda menulis skill sendiri: ia memeriksa `name` = nama
folder, `description` ≤ 60, `version`, `license`, `metadata.hermes.tags`, dan bagian
`## When to Use` / `## Pitfalls` / `## Verification`. Skill cacat → exit 1 beserta
alasannya.

## Memori Hermes

`--memori --terapkan` menyalin `MEMORY.md` dan `USER.md` ke `~/.hermes/`. Memori Anda
**tidak pernah ditimpa**: kalau sudah ada, versi pack disimpan sebagai
`MEMORY.usulan.md` / `USER.usulan.md` untuk digabungkan sendiri.

## Membersihkan berkas lama (tetap berlaku)

```bash
npm run bersih:lama                 # laporan saja
node tools/bersih-lama.js --terapkan
```

Kode usang dihapus (masih ada di riwayat git), dokumen lama dipindah ke
`dokumen-lama/`, sampah runtime (`tmp/`, pratinjau) dibuang. Aset bot
(`assets/`, `data/`, `sessions/`, `database/`, `voices/`) tidak disentuh.
