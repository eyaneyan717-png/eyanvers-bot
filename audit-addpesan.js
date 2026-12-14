/* =====================================================================
 * AUDIT PERINTAH OWNER: .addpesan <teks>
 *
 * Fungsi: owner mengirim teks langsung sebagai bot ke chat tempat perintah
 * digunakan. Tidak menyimpan teks ke database dan tidak mengutip perintah.
 *
 * Jalankan: AUDIT_MODE=1 node audit-addpesan.js
 * ===================================================================== */
process.env.AUDIT_MODE = '1';

let gagal = 0;
const cek = (nama, ok, ket) => {
  console.log((ok ? '  OK   ' : '  GAGAL') + ' | ' + nama + (ket ? '  <' + String(ket).slice(0, 70) + '>' : ''));
  if (!ok) gagal++;
};

function buat() {
  const out = [];
  const balas = [];
  const sock = {
    sendMessage: async (jid, content, options) => {
      out.push({ jid, content, options });
      return { key: { id: 'mock-' + out.length, remoteJid: jid, fromMe: true } };
    }
  };
  const m = {
    chat: '120363000000000000@g.us',
    reply: async (teks) => { balas.push(String(teks)); return {}; }
  };
  return { sock, m, out, balas };
}

(async () => {
  console.log('== REGISTRY & OWNER-ONLY ==');
  const reg = require('./commands');
  const cmd = reg.get('addpesan');
  cek('.addpesan terdaftar & owner:true', !!cmd && cmd.owner === true && typeof cmd.run === 'function');
  cek('usage menjelaskan format <teks>', !!cmd && /addpesan <teks>/.test(cmd.usage || ''));

  console.log('\n== KIRIM TEKS KE CHAT INI ==');
  {
    const { sock, m, out, balas } = buat();
    const teks = 'Halo semua!\nAda info penting dari owner.';
    await cmd.run({ sock, m, arg: teks, args: teks.split(' ') });
    cek('mengirim satu pesan ke chat saat ini', out.length === 1 && out[0].jid === m.chat);
    cek('isi dan baris baru tetap utuh', out[0]?.content?.text === teks);
    cek('pesan dikirim sebagai teks biasa (tanpa quote)', out[0]?.options === undefined);
    cek('tidak ada pesan tambahan/pengakuan yang mengganggu', balas.length === 0);
  }

  console.log('\n== VALIDASI INPUT ==');
  {
    const { sock, m, out, balas } = buat();
    await cmd.run({ sock, m, arg: '  \n  ', args: [] });
    cek('arg kosong -> tidak mengirim, tampilkan panduan', out.length === 0 && balas.length === 1 && /addpesan/.test(balas[0]));
  }
  {
    const { sock, m, out, balas } = buat();
    await cmd.run({ sock, m, arg: 'x'.repeat(4001), args: [] });
    cek('lebih dari 4.000 karakter -> ditolak, tidak mengirim', out.length === 0 && balas.length === 1 && /terlalu panjang/i.test(balas[0]));
  }
  {
    const { sock, m, out, balas } = buat();
    await cmd.run({ sock, m, arg: '  Pesan singkat  ', args: [] });
    cek('spasi tepi dibersihkan', out.length === 1 && out[0].content.text === 'Pesan singkat' && balas.length === 0);
  }

  console.log('\n' + (gagal === 0 ? '✅ SEMUA LULUS' : '❌ GAGAL: ' + gagal + ' butir'));
  process.exit(gagal === 0 ? 0 : 1);
})().catch((e) => { console.error('FATAL', e.stack.slice(0, 600)); process.exit(1); });
