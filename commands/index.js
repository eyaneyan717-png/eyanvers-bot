'use strict';
/* ================= REGISTRY PERINTAH ================= */
const modules = [
  require('./menu'),
  require('./info2'),
  require('./ai'),
  require('./game'),
  require('./game2'),
  require('./game3'),
  require('./game4'),
  require('./sticker'),
  require('./maker'),
  require('./zireku1'),
  require('./zireku2'),
  require('./zireku3'),
  require('./zireku4'),
  require('./saluran'),
  require('./sticker2'),
  require('./downloader'),
  require('./group'),
  require('./economy'),
  require('./fun'),
  require('./fun2'),
  require('./niche'),
  require('./niche2'),
  require('./lengkapi'),
  require('./game5'),
  require('./plus'),
  require('./niche4'),
  require('./plus2'),
  require('./game6'),
  require('./plus4'),
  require('./plus5'),
  require('./game7'),
  require('./plus7'),
  require('./moba'),
  require('./niche5'),
  require('./niche6'),
  require('./util'),
  require('./owner'),
  require('./kustomisasi'),
  require('./batch1'),
  require('./batch2'),
  require('./batch3'),
  require('./batch4'),
  require('./batch5'),
  require('./batch6'),
  require('./batch7'),
  require('./batch8'),
  require('./batch9'),
  require('./batch10'),
  require('./batch11'),
  require('./batch12'),
  require('./batch13'),
  require('./batch14'),
  require('./batch15'),
  require('./update')
];

const registry = new Map();

for (const mod of modules) {
  for (const group of [mod.commands || {}, mod.animeCommands || {}]) {
    for (const [key, cmd] of Object.entries(group)) {
      if (typeof cmd?.run !== 'function') continue;
      cmd.name = cmd.name || key;
      cmd.category = cmd.category || mod.category || 'lainnya';
      registry.set(cmd.name, cmd);
      for (const a of cmd.alias || []) registry.set(a, cmd);
    }
  }
}

module.exports = registry;
