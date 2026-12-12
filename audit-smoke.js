// Audit smoke: semua perintah × 9 pola argumen
(async () => {
  process.env.AUDIT_MODE = '1';
  global.fetch = () => Promise.reject(new Error('offline-audit'));
  const reg = require('./commands');
  const db = require('./lib/database');
  const games = require('./lib/games');
  const sock = new Proxy({ user: { id: 'bot@s' } }, {
    get: (t, k) => (k in t ? t[k] : async () => {
      if (k === 'groupMetadata') return { subject: 'T', creation: 0, participants: [{ id: 'u1@s.net', admin: 'admin' }, { id: '6285783678277@s.net', admin: 'superadmin' }] };
      return {};
    })
  });
  const mk = (sender) => ({ chat: 'ga@g.us', sender, pushName: 'T', text: '', arg: '', args: [], mentions: [], quoted: null, isGroup: true,
    raw: { key: { id: 'x', remoteJid: 'ga@g.us', fromMe: false }, message: {} }, reply: async () => ({}), react: async () => {} });
  const pola = [[], ['a'], ['jawab', 'a'], ['on'], ['mulai', '100'], ['buka'], ['1'], ['set', '25-12'], ['help']];
  const errMap = new Map();
  const seen = new Set();
  let total = 0;
  for (const [, c] of reg) {
    if (seen.has(c.name)) continue;
    seen.add(c.name);
    for (const args of pola) {
      total++;
      try {
        await c.run({ sock, m: mk(c.owner ? '6285783678277@s.net' : 'u1@s.net'), args, arg: args.join(' '), db, registry: reg, cfg: require('./config'), games, tools: require('./lib/tools'), ai: require('./lib/ai') });
      } catch (e) {
        if (!errMap.has(c.name)) errMap.set(c.name, []);
        errMap.get(c.name).push('[' + args.join(',') + '] ' + e.message.slice(0, 70));
      }
    }
  }
  console.log('Total percobaan:', total, '| perintah bermasalah:', errMap.size);
  for (const [k, v] of errMap) {
    console.log('X', k, ':', v[0], v.length > 1 ? '(+' + (v.length - 1) + ' pola lain)' : '');
  }
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
