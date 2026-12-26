# Spotify Live — penyiapan & batas tier

Fitur: `.spotifylive <judul>` · `.spotifylive <nomor>` · `.spotifylive <tautan lagu>`

## 1. Cek tier app kamu dulu

1. Buka <https://developer.spotify.com/dashboard>
2. Pilih app kamu
3. Lihat kolom **Web API** — isinya **Personal** atau **Business**

Client ID saja **tidak** menunjukkan tier. Kalau belum tahu, anggap **Personal**.

**Tier app kamu: Business** (dikonfirmasi pemilik 2026-12-26) → `SPOTIFY_TIER=business`.

| | Personal | Business |
|---|---|---|
| Pemakaian | pribadi, non-komersial; pemilik + maks 5 user di User Management | lebih luas / komersial |
| `preview_url` (audio 30 dtk) | **tidak ada** | ada |
| Kuota | dibagi satu akun developer, ketat | lebih besar |
| Syarat | pemilik app wajib Spotify Premium (kalau tidak: 403) | — |

Kalau butuh komersial/audiens luas: <https://developer.spotify.com/business/apply>

## 2. Isi kunci (jangan lewat chat)

Di file `.env` (sudah ada placeholder-nya):

```
SPOTIFY_ID=...
SPOTIFY_SECRET=...
SPOTIFY_TIER=personal      # atau business
```

Lalu `node tools/spotify-cek.js`. Kunci tidak pernah dibaca dari chat dan tidak
pernah dikirim ke sisi klien.

## 3. Yang bot pakai (hanya endpoint resmi)

- `GET /search?q=&type=track&market=ID&limit=1..10`
- `GET /tracks/{id}`

Client Credentials (data publik). Tidak ada endpoint karangan dan tidak ada
pengikisan halaman HTML. Spec: `open-api-schema-personal.yaml`.

## 4. Penanganan galat

| Kode | Perilaku bot |
|---|---|
| 401 | ambil token baru sekali, ulangi sekali, lalu berhenti |
| 403 | pesan: pemilik app bukan Premium / user di luar allowlist / scope kurang |
| 429 `QUOTA_EXCEEDED` | berhenti memanggil endpoint itu, **tidak** diulang otomatis |
| 429 lain | tunggu `Retry-After`, ulangi maksimal 2× |
| 400/404/5xx | pesan jelas ke pengguna |

Cache: pencarian 5 menit, lagu 30 menit, maksimal 120 entri — hanya untuk
menampilkan hasil, tidak untuk apa pun lain dan tidak untuk melatih model AI.

## 4b. Audio 30 detik

- `preview_url` ada (tier Business, lagu yang punya preview) → audio resmi Spotify.
- `preview_url` kosong → bot mengambil potongan 30 detik dari **katalog pengganti**
  dan menulis catatan itu di keterangan, supaya tidak menyesatkan. Judul, artis,
  dan sampul tetap dari Spotify.

## 5. Atribusi

Setiap kartu memuat **Powered by Spotify** dan tautan lagu resmi
(`open.spotify.com/track/...`), sesuai Design Guidelines.

## 6. Kalau nanti butuh data pengguna / playback

Perlu **Authorization Code + PKCE** (atau Authorization Code bila ada backend
aman) dan scope seperlunya. Redirect URI wajib HTTPS, kecuali loopback seperti
`http://127.0.0.1:8888/callback` — **jangan** `localhost` atau wildcard.
Tambahkan URI itu di dashboard: pilih app → **Redirect URIs** → Save.
