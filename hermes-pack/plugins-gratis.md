# Plugin & memori gratis untuk Hermes (yang layak dipasang)

Semua di bawah **diinstal lewat katalog resmi** (`hermes plugins install <nama>`),
yang berarti commit-nya di-pin dan sudah ditinjau — jauh lebih aman daripada
`hermes plugins install owner/repo` mentah. **Install ≠ aktif**: sesudah install
jalankan `hermes plugins enable <nama>` (atau `--enable` sekali jalan).

> Aturan penting: plugin berjalan dengan hak akses Hermes — termasuk tool
> terminal. Jangan pasang plugin yang tidak kamu baca manifest-nya. Untuk plugin
> komunitas, cek `plugin.yaml` (tool, hook, capability, env yang diminta).

## Memori (pilih SATU; memori bawaan MEMORY.md tetap aktif)
| Provider | Perintah | Biaya | Catatan |
|---|---|---|---|
| bawaan Hermes | (tidak perlu apa pun) | gratis | `~/.hermes/MEMORY.md` + `USER.md`; sudah cukup untuk kebanyakan orang |
| OpenViking | `hermes plugins install openviking` → `hermes memory setup` | gratis (AGPL-3.0, self-host) | perlu server OpenViking berjalan |
| Munin | `hermes plugins install bacnh85/hermes-plugins/munin` → `hermes config set memory.provider munin` | gratis | long-term memory E2EE + GraphRAG, REST stdlib |
| Mem0 | `hermes plugins install mem0` → `hermes memory setup` | gratis kalau self-host/OSS | butuh vector store + LLM |
| Supermemory / Honcho / Hindsight / Holographic / RetainDB / ByteRover | `hermes plugins install <nama>` → `hermes memory setup` | gratis untuk self-host, berbayar untuk cloud | paling cepat dicoba lewat katalog |
Cek keadaan: `hermes memory status`. Matikan: `hermes memory off`.

## Skill (gratis, tanpa risiko eksekusi kode)
Skill hanyalah markdown — tidak menjalankan apa pun sampai dipakai.
- Cari: `hermes skills search <topik>` · lihat: `hermes skills browse`
- Inspect dulu: `hermes skills inspect <identifier>`
- Pasang: `hermes skills install <identifier>` (atau `official/<kategori>/<nama>`)
- Dari GitHub: `hermes skills install owner/repo/skills/<nama-skill>`
- Skill buatan sendiri: taruh folder + `SKILL.md` di `~/.hermes/skills/<kategori>/<nama>/`
💡 Cara paling aman & paling relevan: pakai **pack lokal** di folder ini
(`hermes-pack/skills/`) — sudah disesuaikan dengan bot WhatsApp kamu dan tidak
butuh unduh apa pun:
```bash
node tools/pasang-hermes-pack.js --terapkan
```

## Plugin kategori lain yang aman dimulai
| Kategori | Contoh katalog | Kenapa |
|---|---|---|
| `tools` | `hermes plugins search file` / `search shell` | menambah tool berkas/terminal yang lebih rapi |
| `web` | `hermes plugins search browser` / `search fetch` | ambil halaman & riset web |
| `automation` | `hermes plugins search cron` | tugas terjadwal (ingat: cron butuh izin) |
| `voice` | `hermes plugins search tts` / `search stt` | suara masuk/keluar |
| `platforms` | `hermes plugins search whatsapp` | bridge WhatsApp — **wajib pakai nomor berbeda**, kalau nomor sama akan konflik sesi dengan bot Node |

## Yang saya sarankan TIDAK dipasang dulu
- Plugin `platforms/whatsapp` pada nomor yang sama dengan bot EYANVERS → konflik
  sesi (lihat `skills/whatsapp/handover-nomor`).
- Plugin `model-providers/*` yang di-install lewat CLI native: direktori
  penemuannya berbeda (`~/.hermes/plugins/model-providers/`) sehingga sering
  muncul "enabled" tapi tidak terpakai.
- Plugin ber-hook `pre_tool_call` / `transform_*` dari repo yang tidak kamu kenal.

## Memori: kapan pakai apa (ringkas)

| Situasi | Pilihan | Alasan |
|---|---|---|
| Bot kecil, satu owner | memori bawaan (`MEMORY.md`, `USER.md`) | gratis, tanpa dependensi, mudah dibaca |
| Ingin pencarian semantik mandiri | OpenViking (AGPL, self-host) | data tetap di server sendiri |
| Butuh graf hubungan antar-fakta | Munin (`bacnh85/hermes-plugins/munin`) | E2EE + GraphRAG, stdlib |
| Sudah pakai Mem0 di proyek lain | Mem0 (OSS) | konsisten dengan tooling lain |
| Tim/perusahaan | Supermemory / Honcho | kolaborasi & API stabil |
| Butuh jejak audit panjang | RetainDB / Hindsight | riwayat & pemulihan |

Aturan: **satu provider aktif** pada satu waktu. Menggabung dua provider memori
hanya membuat konteks ganda dan biaya naik. Sebelum mengganti, ekspor memori lama
(catat manual ke `MEMORY.md`) supaya tidak hilang.

## Cara menilai plugin sebelum enable

1. **Sumber**: repo aktif, ada commit terakhir 6 bulan, lisensi jelas.
2. **Izin**: butuh akses berkas? eksekusi perintah? jaringan ke mana?
3. **Ukuran**: satu plugin kecil (< 2000 baris) lebih mudah ditinjau.
4. **Konflik**: jangan dua plugin untuk hal yang sama (dua bridge WA, dua memori).
5. **Uji**: `HERMES_HOME=/tmp/uji hermes plugins install <nama>` dulu.
6. **Catat**: nama, versi, izin, cara melepas (`disable`/hapus folder).

## Jangan dipasang dulu (dan kenapa)

| Plugin/jenis | Alasan |
|---|---|
| bridge WhatsApp kedua | konflik sesi dengan bot Node di nomor yang sama |
| `model-provider` via CLI native | dipasang ke folder yang salah → gagal senyap |
| plugin yang membuka tool terminal tanpa batas | siapa pun yang chat bisa menjalankan perintah |
| plugin "auto-post" ke media sosial | risiko spam & pelanggaran ToS |
| apa pun yang meminta kunci utama bot | kunci harus tetap di `.env`, terpisah per layanan |
