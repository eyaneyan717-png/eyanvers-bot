'use strict';
/* ============================================================================
 * PENEGAKAN SETELAN — kode yang MEMBACA setelan, bukan cuma menyimpannya.
 *
 * Dua fitur gelombang 4 sebelumnya hanya menyimpan nilai:
 *   1. `.banuser`    -> daftar `settings.bannedUsers`
 *   2. `.slowmode on`-> `group.slowmode` (detik)
 * Tanpa berkas ini, keduanya terlihat "ada" di menu padahal tidak berpengaruh.
 *
 * Dipakai index.js tepat sebelum perintah dijalankan, jadi perilakunya bisa
 * diuji terpisah (audit-penegakan.js) tanpa soket WhatsApp asli.
 * ========================================================================== */

const JEDA = new Map();            // `${chat}:${nomor}` -> waktu pesan terakhir
const ADMIN = new Map();           // `${chat}` -> { waktu, daftar:Set }

const nomorDari = (jid) => String(jid || '').split('@')[0].split(':')[0];

/** ambil daftar admin grup, di-cache 60 detik supaya tidak spam metadata */
async function adminGrup(sock, chat, sekarang) {
  const simpan = ADMIN.get(chat);
  if (simpan && sekarang - simpan.waktu < 60000) return simpan.daftar;
  let daftar = new Set();
  try {
    const meta = await sock.groupMetadata(chat);
    for (const p of (meta && meta.participants) || []) if (p.admin) daftar.add(nomorDari(p.id));
  } catch (_) { /* gagal ambil metadata -> anggap bukan admin */ }
  ADMIN.set(chat, { waktu: sekarang, daftar });
  return daftar;
}

/**
 * Periksa apakah pesan ini harus diblokir.
 * @param {{m:object, db:object, ownerMode:boolean, sock:object, sekarang?:number}} opsi
 * @returns {Promise<{blokir:boolean, jenis?:string, pesan?:string, reaksi?:string, hapus?:boolean}>}
 */
async function periksa({ m, db, ownerMode = false, sock, sekarang = Date.now() }) {
  const nomor = nomorDari(m.sender);

  /* ---------------- 1. PENGGUNA YANG DIBLOKIR (.banuser) ---------------- */
  if (!ownerMode) {
    let larangan = [];
    try {
      const s = db.settings();
      larangan = Array.isArray(s.bannedUsers) ? s.bannedUsers.map(String) : [];
    } catch (_) { larangan = []; }
    if (larangan.length && larangan.includes(nomor)) {
      return { blokir: true, jenis: 'ban', reaksi: '🚫' };   // diam saja, tanpa balasan
    }
  }

  /* ---------------- 2. SLOW MODE (.slowmode on <detik>) ---------------- */
  if (!ownerMode && m.isGroup) {
    let detik = 0;
    try { detik = Number((db.group(m.chat) || {}).slowmode) || 0; } catch (_) { detik = 0; }
    if (detik > 0) {
      const admin = await adminGrup(sock, m.chat, sekarang).catch(() => new Set());
      if (!admin.has(nomor)) {
        const kunci = `${m.chat}:${nomor}`;
        const terakhir = JEDA.get(kunci);
        const sisa = terakhir ? detik * 1000 - (sekarang - terakhir) : 0;
        if (terakhir && sisa > 0) {
          return {
            blokir: true, jenis: 'slowmode', hapus: true, reaksi: '🐢',
            pesan: `🐢 *SLOW MODE*\n\nTunggu ${Math.ceil(sisa / 1000)} detik lagi sebelum kirim perintah.`
          };
        }
        JEDA.set(kunci, sekarang);
        if (JEDA.size > 5000) {                    // jaga memori tetap kecil
          for (const [k, w] of JEDA) if (sekarang - w > 600000) JEDA.delete(k);
        }
      }
    }
  }

  return { blokir: false };
}

/** hanya untuk audit: bersihkan cache */
function resetCache() { JEDA.clear(); ADMIN.clear(); }

module.exports = { periksa, resetCache, nomorDari };
