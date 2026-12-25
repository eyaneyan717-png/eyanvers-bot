# LAPORAN GELOMBANG 6 — 66 fitur baru dari ide sendiri

Tanggal: 10 Desember 2026 · Berkas: `commands/ide2.js` (satu modul, 8 kelompok) ·
Audit: `audit-ide2.js` **134/134 lulus**

Gelombang ini **tidak memanen nama dari bot lain** (itu gelombang 3–5). Semua
perintah di bawah dirancang sendiri: masalah nyata pengguna WhatsApp Indonesia
(tagihan, cicilan, agenda, jadwal tidur, denda, gizi, listrik/elektronika,
jaringan, desain warna), lalu ditulis lengkap dengan logika hitung yang benar —
**tanpa API luar**, jadi tidak bisa mati karena kuota/limit.

## Ringkasan angka

| Ukuran | Sebelum gelombang 6 | Sesudah |
|---|---|---|
| Kunci di registry | 3.526 | **3.720** |
| Perintah unik | 1.690 | **1.756** |
| Fitur tampil di menu | 1.543 | **1.609** |
| Modul perintah | — | +`commands/ide2.js` |
| Audit baru | — | `audit-ide2.js` (134 cek) |

Kategori yang bertambah: **tools +32**, **info +14**, **ekonomi +13**,
**grup +4**, **fun +3**. Menu (`.menu`) membaca angka dari registry, jadi
tampilan otomatis ikut naik tanpa mengubah gambar menu.

## Prinsip yang dipegang

1. **Bukan tempelan nama.** Setiap perintah punya perhitungan/logika sendiri.
   Contoh: `.resistor merah merah coklat emas` = 220 Ω ±5% (kode warna dihitung
   betul), `.ipcalc 10.0.0.1/30` = 2 host tersedia, `.kontras #000 #fff` = 21:1.
2. **Data pengguna tersimpan** di `db.user()`: agenda, catatan, rencana, jurnal,
   syukur, hutang, cicilan, daftar belanja, riwayat ukur badan. Data grup
   (antrian) di `db.group()`.
3. **Tahan input salah.** 18 perintah diuji dengan argumen ngawur (tanggal
   99-99-9999, IP 999.1.1.1, pembagian nol, teks kosong) — semuanya menjawab
   rapi dengan petunjuk pemakaian, tidak ada yang crash atau diam.
4. **Tidak duplikat.** 66 nama dicek dulu dengan `reg.get(nama) === undefined`
   sebelum ditulis; setelah registrasi: `duplikatAktif = 0`, tidak ada perintah
   baru yang tersembunyi karena kalah oleh perintah lama.
5. **Tanpa API luar.** Tidak ada bagian yang bergantung pada situs pihak ketiga,
   jadi tidak ikut mati saat layanan luar down.

### A. Waktu & Produktif (11 fitur)

| Perintah | Fungsi | Cara pakai | Alias |
|---|---|---|---|
| `.deadline` | Sisa waktu menuju tanggal tertentu | `.deadline 31-12-2026 [nama]` | sisadeadline, hitungdeadline |
| `.selisihhari` | Selisih dua tanggal (termasuk hari kerja) | `.selisihhari 01-01-2026 31-12-2026` | bedahari, jaraktanggal |
| `.pekanini` | Kalender minggu ini (Senin–Minggu) | `.pekanini` | mingguini, kalenderminggu |
| `.agendaku` | Agenda & acara tersimpan + hitung mundur | `.agendaku tambah <tgl> <nama> | list | hapus <nomor>` | acara, agendaku2, acaraku |
| `.tidur` | Jam tidur ideal dari jam bangun (siklus 90 menit) | `.tidur 05:30` | jamtidur, siklustidur, kalkulatortidur |
| `.catatanku` | Catatan cepat pribadi (maks 20) | `.catatanku <isi> | list | hapus <nomor>` | catatanku2, notesku, catatanpribadi |
| `.rencanaku` | Rencana harian (maks 3 prioritas) | `.rencanaku <rencana> | selesai <nomor> | reset` | rencana, prioritashari |
| `.rotasi` | Rotasi tugas adil dari daftar nama | `.rotasi Andi, Budi, Citra` | rotasitugas, giliran |
| `.juara` | Peringkat pengguna berdasarkan EXP | `.juara [jumlah]` | juaraexp, topexp |
| `.jurnal` | Jurnal harian pribadi + rekap | `.jurnal <isi> | list | hapus <nomor>` | jurnalku, diary |
| `.syukur` | Catat 3 hal yang disyukuri hari ini | `.syukur <hal> | list` | syukurku, rasasyukur |

### B. Uang (12 fitur)

| Perintah | Fungsi | Cara pakai | Alias |
|---|---|---|---|
| `.hutang` | Catat hutang & piutang | `.hutang tambah <hutang|piutang> <nama> <jumlah> | lunas <no> | list` | utang, hutangpiutang |
| `.inflasi` | Nilai uang di masa depan (efek inflasi) | `.inflasi <jumlah> <tahun> [inflasi%]` | dayabeli, nilaiduit |
| `.anggaran` | Aturan anggaran 50/30/20 dari pemasukan | `.anggaran <pemasukan bulanan>` | budgetku, poskeuangan |
| `.kembalian` | Hitung kembalian + pecahan uang paling efisien | `.kembalian <harga> <dibayar>` | uangkembali, hitungkembalian |
| `.ppn` | Hitung PPN / pajak dari harga | `.ppn <harga> [persen]` | hitungppn, pajaktambah |
| `.denda` | Hitung denda keterlambatan | `.denda <pokok> <persen per hari> <hari>` | dendatelat, hitungdenda |
| `.targetdana` | Setoran bulanan untuk mencapai target dana | `.targetdana <target> <tahun> [bunga%]` | targetdanaku, rencanadana |
| `.bagihasil` | Bagi hasil usaha sesuai modal | `.bagihasil <laba> <modal1,modal2,...>` | bagimodal, bagilaba |
| `.uangjajan` | Jatah jajan harian dari uang bulanan | `.uangjajan <uang bulanan> [hari]` | jatahharian, jajanharian |
| `.dompetku` | Ringkasan catatan uang pribadi | `.dompetku` | ringkasdompet, saldoku |
| `.cicilanku` | Simpan daftar cicilan + total per bulan | `.cicilanku tambah <nama> <pokok> <bunga%> <bulan> | list | hapus <no>` | daftarcicilan, cicilanku2 |
| `.belanjaku` | Daftar belanja + centang yang sudah dibeli | `.belanjaku tambah <barang> <harga> | beli <no> | list | bersih` | daftarbelanjaku, listbelanja |

### C. Kesehatan (9 fitur)

| Perintah | Fungsi | Cara pakai | Alias |
|---|---|---|---|
| `.protein` | Kebutuhan protein harian dari berat badan | `.protein <berat kg> [aktif|atlet|diet]` | kebutuhanprotein, proteinmu |
| `.lemak` | Batas lemak harian dari kebutuhan kalori | `.lemak <kalori harian>` | kebutuhanlemak, lemakharian |
| `.serat` | Kebutuhan serat harian | `.serat <kalori> [L/P]` | kebuthanserat, seratharian |
| `.kafein` | Batas kafein harian & setara gelas kopi | `.kafein <berat kg>` | bataskafein, kafeinku |
| `.detakjantung` | Zona detak jantung latihan dari umur | `.detakjantung <umur>` | zonadetak, heartrate |
| `.langkah` | Target langkah & kalori terbakar | `.langkah <berat kg> [langkah]` | targetlangkah, jalankaki |
| `.napas` | Panduan pernapasan 4-7-8 (tenang cepat) | `.napas [putaran]` | pernapasan, napastenang |
| `.stretching` | Rutinitas peregangan 5 menit di meja | `.stretching` | peregangan, stretch |
| `.ukur` | Catat berat & lingkar perut + progres | `.ukur <berat kg> [lingkar cm]` | catatberat, progresberat |

### D. Hitung (10 fitur)

| Perintah | Fungsi | Cara pakai | Alias |
|---|---|---|---|
| `.statistika` | Mean, median, modus, simpangan dari daftar angka | `.statistika 5 7 7 9 12` | statistik, meanmedian |
| `.peluang` | Kombinasi & permutasi (nCr / nPr) | `.peluang <kombinasi|permutasi> <n> <r>` | kombinasi, permutasi |
| `.pecahan` | Operasi pecahan (hasil disederhanakan) | `.pecahan 1/2 + 1/3` | hitungpecahan, fraction |
| `.fpbkpk` | FPB & KPK dari beberapa angka | `.fpbkpk 12 18 24` | kpkfpb, fpbkpk2 |
| `.skala` | Hitung jarak nyata dari skala peta | `.skala <cm di peta> <skala, mis. 100000>` | skalapeta, jarakpeta |
| `.luas` | Luas bangun datar & keliling | `.luas <persegi|pp|segitiga|lingkaran|trapesium> <angka...>` | hitungluas, luasbangun |
| `.kecepatan` | Hitung kecepatan / jarak / waktu | `.kecepatan <jarak km> <waktu jam>` | hitungkecepatan, kecepatan2 |
| `.ukurandata` | Konversi ukuran data (B→TB) | `.ukurandata <jumlah> <dari> <ke>` | sizedata, konversidata |
| `.suhu` | Konversi suhu C/F/K/R | `.suhu <angka> <c|f|k|r> <c|f|k|r>` | konversisuhu, temperatur |
| `.urutkan` | Urutkan angka/teks naik/turun | `.urutkan <angka...> | desc` | sortir, urut |

### E. Teks & Desain (8 fitur)

| Perintah | Fungsi | Cara pakai | Alias |
|---|---|---|---|
| `.caesar` | Sandi Caesar (geser huruf) | `.caesar <geser> <teks>` | sandicaesar, caesarcipher |
| `.palindrom` | Cek kata/frasa palindrom | `.palindrom <teks>` | cekpalindrom, palindrome |
| `.singkat` | Buat akronim dari kalimat panjang | `.singkat <kalimat>` | akronim, singkatan |
| `.hitungspasi` | Statistik teks: kata, kalimat, waktu baca | `.hitungspasi <teks>` | statteks, analisateks |
| `.gantikata` | Ganti kata dalam teks | `.gantikata <teks> | <lama> | <baru>` | replacetext, gantiteks |
| `.gradien` | Buat CSS linear-gradient dari 2 warna | `.gradien <warna1> <warna2> [derajat]` | cssgradient, gradiencss |
| `.bayangan` | Buat CSS box-shadow rapi | `.bayangan <x> <y> <blur> [#warna]` | cssshadow, boxshadow |
| `.kontras` | Cek kontras teks WCAG (AA/AAA) | `.kontras <warna teks> <warna latar>` | kontraswarna, wcag |

### F. Keputusan & Grup (7 fitur)

| Perintah | Fungsi | Cara pakai | Alias |
|---|---|---|---|
| `.spin` | Putar roda untuk memilih opsi | `.spin <opsi1> <opsi2> ...` | rodaputar, spinroda |
| `.tim` | Bagi nama ke beberapa tim secara adil | `.tim <jumlah tim> <nama1,nama2,...>` | bagitim, kelompokkan |
| `.pilihacak` | Ambil N nama acak dari daftar | `.pilihacak <jumlah> <nama1,nama2,...>` | acakpilih, pilihrandom |
| `.undi` | Undi pemenang dari tag atau daftar nama | `.undi @a @b | .undi Andi, Budi` | undipemenang, kocokpemenang |
| `.antrian` | Ambil nomor antrian di grup | `.antrian ambil [keperluan] | lihat | reset` | nomorantrian, queue |
| `.keputusan` | Bantu putuskan ya/tidak + alasan | `.keputusan <pertanyaan>` | putuskan, yaitidak |
| `.papanperingkat` | Peringkat EXP lengkap dengan level & progres | `.papanperingkat [jumlah]` | leaderboard, peringkat |

### G. Teknis (4 fitur)

| Perintah | Fungsi | Cara pakai | Alias |
|---|---|---|---|
| `.resistor` | Hitung nilai resistor dari kode warna | `.resistor merah merah coklat emas` | koderesistor, resistorwarna |
| `.tabelperiodik` | Info unsur kimia (32 unsur utama) | `.tabelperiodik <simbol|nomor>` | unsur, kimiaunsur |
| `.ipcalc` | Hitung network/broadcast dari IP & CIDR | `.ipcalc 192.168.1.10/24` | subnet, hitungip |
| `.lorem` | Teks dummy (lorem ipsum) untuk desain | `.lorem [jumlah kalimat]` | teksdummy, dummytext |

### H. Harian (5 fitur)

| Perintah | Fungsi | Cara pakai | Alias |
|---|---|---|---|
| `.palet` | 5 warna turunan dari satu warna dasar | `.palet #3366ff` | paletwarna, warnaturunan |
| `.motivasihari` | Kutipan harian (sama sepanjang hari) | `.motivasihari` | kutipanharian, semangathari |
| `.targetbaca` | Hitung halaman baca per hari | `.targetbaca <total halaman> <hari> [jam/hari]` | targetbacaan, bacabuku |
| `.daftarbelanja` | Checklist belanja tanpa harga | `.daftarbelanja tambah <barang> | hapus <no> | list | bersih` | checklistbelanja, daftarbarang |
| `.cekemoji` | Analisis emoji dalam teks | `.cekemoji <teks>` | analisaemoji, hitungemoji |

## Bug yang ditemukan audit (dan sudah diperbaiki)

Audit gelombang ini tidak sekadar "jalan tanpa error" — ia membandingkan hasil
hitung dengan jawaban yang benar, sehingga menemukan 3 bug nyata:

| Bug | Gejala sebelum diperbaiki | Perbaikan |
|---|---|---|
| `.resistor` membuang warna pertama | `merah merah coklat emas` → **2,1 Ω** (salah 100×) | destructuring `const [w1,w2,w3,w4]` — sekarang **220 Ω ±5%** |
| Pemisah daftar nama rusak | `.spin sate bakso nasi` dianggap 1 opsi → "minimal 2 opsi" | helper `daftarArgs()`: koma / baris baru / spasi |
| Alias salah ketik | `.sikdustidur` (tidak pernah bisa dipanggil) | jadi `.siklustidur` |

## Hasil audit

| Berkas audit | Cakupan | Hasil |
|---|---|---|
| `audit-ide2.js` | 66 perintah baru + batas/persistensi/input aneh | **134 lulus, 0 gagal** |
| `audit-ide.js` | 61 cek fitur ide gelombang sebelumnya | 61 lulus |
| `audit-menu-zireku.js` | tampilan menu gaya Zireku | 36 lulus |
| `audit-duplikat.js` | anti-duplikat menu | semua lulus |
| `audit-menu.js`, `audit-visual.js`, `audit-saluran.js`, `audit-fitur-lain.js` | menu, visual, saluran, fitur lain | semua lulus |
| `audit-batchlain4.js` | 98 fitur panen bot lain | 98 lulus |
| `audit-penegakan.js` | aturan grup | 16 lulus |
| `audit-semua.js` (`HANYA=` 66 nama) | 66 perintah baru di harness penuh | 0 rusak, 0 gantung, 0 diam, 0 LID bocor |
| `audit-semua.js` (penuh, `BATAS=5000`) | **1.609 perintah tampil** | 0 rusak, 0 gantung, 0 diam, 0 LID bocor |

## Contoh keluaran nyata

```
.pecahan 1/2 + 1/3      → Hasil: *5/6*
.fpbkpk 12 18           → FPB: *6* · KPK: *36*
.suhu 30 c f            → 86 °F
.ipcalc 192.168.1.10/24 → Network 192.168.1.0 · Broadcast 192.168.1.255 · 254 host
.resistor merah merah coklat emas → 220 Ω ±5% (209–231 Ω)
.kontras #000000 #ffffff → 21:1 (lolos AAA)
.kembalian 47000 100000 → Kembalian *Rp53.000* (2×20.000 + 10.000 + 2.000 + 1.000)
.detakjantung 25        → Max 195 bpm, zona 4 mulai 156 bpm
.kafein 65              → aman ≤390 mg/hari, batas 400 mg/hari
.dompetku               → rekap .uang (masuk/keluar bulan ini), beda dari .dompet
```

## Catatan pembeda yang penting

`.dompetku` sering dikira kembar dengan `.dompet`. Bukan: `.dompet` = dompet riil
(saldo, top up, angpao, tombol panel), sedangkan `.dompetku` = rekap catatan
masuk/keluar yang kamu tulis lewat `.uang`. Keduanya sekarang saling menyebut di
teks balasan supaya pengguna tidak bingung.

## Cara mencoba

```
.menu                → daftar kategori (angka di kanan ikut naik)
.menu ekonomi        → semua fitur uang, termasuk 12 perintah baru
.agendaku tambah 24-12-2027 acara keluarga
.tidur 05:30
.resistor merah merah coklat emas
```
