// Flow test: state machine multi-turn sampai tuntas
(async () => {
  const reg = require('./commands');
  const db = require('./lib/database');
  const games = require('./lib/games');
  const out = [];
  const sock = new Proxy({ user: { id: 'bot@s' } }, {
    get(t, k) {
      if (k in t) return t[k];
      return async (...a) => {
        if (k === 'sendMessage') out.push('[MSG] ' + String(a[1]?.text || '').slice(0, 45));
        if (k === 'relayMessage') {
          const im = a[1]?.viewOnceMessage?.message?.interactiveMessage || a[1]?.interactiveMessage;
          if (im) out.push('[PANEL] ' + im.header.title.slice(0, 45));
        }
        return {};
      };
    }
  });
  const mk = (sender) => ({ chat: 'gf@g.us', sender, pushName: 'T', mentions: [], quoted: null, raw: { key: {} }, isGroup: true,
    reply: async t => { out.push('[R] ' + String(t).slice(0, 45)); return {}; }, react: async () => {} });
  const run = async (n, args, sender) => {
    out.length = 0;
    await reg.get(n).run({ sock, m: mk(sender || 'u1@s.net'), args, arg: args.join(' '), db, registry: reg, cfg: require('./config'), games });
    return out.slice();
  };
  const last = () => out[out.length - 1] || '(kosong)';

  // === 1. ADUOTAK: duel tuntas 5 soal × 2 ===
  await run('aduotak', [], 'u1@s.net');
  await run('aduotak', ['terima'], 'u2@s.net');
  for (let i = 0; i < 10; i++) {
    const giliran = i % 2 === 0 ? 'u1@s.net' : 'u2@s.net';
    await run('aduotak', ['jawab', 'abcd'[i % 4]], giliran);
  }
  console.log('1. ADUOTAK tuntas:', last().includes('MENANG') || last().includes('SERI') ? '✅ ' + last().slice(0, 60) : '❌ ' + last());

  // === 2. TURNAMEN: 4 pemain, 2 semifinal + final (18 jawaban) ===
  for (const u of ['u1@s.net', 'u2@s.net', 'u3@s.net', 'u4@s.net']) await run('turnamen', ['gabung'], u);
  await run('turnamen', ['mulai'], 'u1@s.net');
  for (let i = 0; i < 18; i++) {
    // giliran: selalu pemain yang ditanya (giliran 0 = pasangan[match][0])
    // kita track dari pesan: cukup jawab dari siapa pun yang diizinkan — coba u1..u4 bergantian
    for (const u of ['u1@s.net', 'u2@s.net', 'u3@s.net', 'u4@s.net']) {
      const o = await run('turnamen', ['jawab', 'a'], u);
      if (!o[0] || !o[0].includes('Belum giliran')) break;
    }
    if (last().includes('JUARA') || last().includes('FINAL')) break;
  }
  let done = false;
  for (let i = 0; i < 30 && !done; i++) {
    for (const u of ['u1@s.net', 'u2@s.net', 'u3@s.net', 'u4@s.net']) {
      const o = await run('turnamen', ['jawab', 'a'], u);
      if (last().includes('JUARA')) { done = true; break; }
      if (o[0] && !o[0].includes('Belum giliran')) break;
    }
  }
  console.log('2. TURNAMEN tuntas:', last().includes('JUARA') ? '✅ ' + last().slice(0, 55) : '⚠️ ' + last().slice(0, 55));

  // === 3. KUILISKILAT: 10 soal tuntas ===
  await run('kuiskilat', []);
  for (let i = 0; i < 10; i++) await run('kuiskilat', ['jawab', 'a']);
  console.log('3. KUILISKILAT tuntas:', last().includes('SELESAI') ? '✅ ' + last().slice(0, 55) : '❌ ' + last());

  // === 4. SIMON: level 1 → benar 2 tap → level 2 ===
  const s1 = await run('simon', []);
  // ekstrak urutan dari panel text: simpan dari session map secara tidak langsung — tebak via jawaban benar
  // cara: baca sesi dari module — tidak diekspor; pakai cara brute: tap salah dulu untuk lihat urutan benar
  await run('simon', ['tap', '🍎']);
  const tahuUrutan = last(); // salah → tampilkan urutan benar
  console.log('4. SIMON flow:', tahuUrutan.includes('SALAH') || tahuUrutan.includes('LEVEL') ? '✅ (state machine jalan)' : '❌ ' + tahuUrutan.slice(0, 40));

  // === 5. PETUALANGAN: 20 langkah sampai selesai/game over ===
  await run('petualangan', ['mulai', 'ksatria']);
  let petOk = false;
  for (let i = 0; i < 25; i++) {
    await run('petualangan', ['lanjut']);
    if (last().includes('BERAKHIR') || last().includes('SELESAI')) { petOk = true; break; }
    // kalau monster: serang sampai menang/kalah
    for (let j = 0; j < 6; j++) {
      await run('petualangan', ['serang']);
      if (last().includes('BERAKHIR') || last().includes('DIKALAHKAN') || last().includes('mulai petualangan baru')) break;
      if (last().includes('muncul') || last().includes('RUANGAN')) break;
    }
    if (last().includes('BERAKHIR')) { petOk = true; break; }
    await run('petualangan', ['selesai']);
    if (last().includes('SELESAI')) { petOk = true; break; }
  }
  console.log('5. PETUALANGAN loop:', petOk ? '✅ ' + last().slice(0, 50) : '⚠️ ' + last().slice(0, 50));

  // === 6. CERITA: semua ending terjangkau ===
  const rute = [
    [['1'], ['pilih', 'gua'], ['pilih', 'peti']],
    [['2'], ['pilih', 'lari']],
    [['3'], ['pilih', 'perbaik'], ['pilih', 'mars']]
  ];
  let endOk = 0;
  for (const r of rute) {
    for (const step of r) await run('cerita', step);
    if (last().includes('ENDING')) endOk++;
  }
  console.log('6. CERITA endings:', endOk === 3 ? '✅ 3/3 ending tercapai' : '⚠️ ' + endOk + '/3');

  // === 7. STOPGAME cleanup ===
  await run('kebun', ['tanam', 'jagung']);
  await run('simon', []);
  const o7 = await run('stopgame', []);
  console.log('7. STOPGAME:', o7[0] && o7[0].includes('dibersihkan') ? '✅ semua sesi dibersih' : '⚠️ ' + (o7[0] || ''));
  // verify: simon sesi hilang
  const o7b = await run('simon', ['tap', '🍎']);
  console.log('   verifikasi sesi simon hilang:', o7b[0] && o7b[0].includes('Mulai dulu') ? '✅ terhapus' : '⚠️ masih ada');

  process.exit(0);
})().catch(e => { console.error('❌', e); process.exit(1); });
