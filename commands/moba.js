/* ============ MOBA MODULE: MABAR ONLINE + MOBILE LEGENDS ============ */
const GAMES_MABAR = {
  ml: { nama: 'Mobile Legends', emoji: '⚔️', rank: ['Warrior', 'Elite', 'Master', 'Grandmaster', 'Epic', 'Legend', 'Mythic', 'Mythical Glory', 'Immortal'] },
  ff: { nama: 'Free Fire', emoji: '🔥', rank: ['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Heroic', 'Grandmaster', 'Master'] },
  pubg: { nama: 'PUBG Mobile', emoji: '🪖', rank: ['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Crown', 'Ace', 'Conqueror'] },
  valorant: { nama: 'Valorant', emoji: '🎯', rank: ['Iron', 'Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Ascendant', 'Immortal', 'Radiant'] },
  genshin: { nama: 'Genshin Impact', emoji: '✨', rank: ['World 1', 'World 3', 'World 5', 'World 6', 'World 8', 'World 9', 'AR 60'] },
  codm: { nama: 'Call of Duty Mobile', emoji: '💥', rank: ['Rookie', 'Veteran', 'Elite', 'Pro', 'Master', 'Grandmaster', 'Legendary'] },
};
const HERO = {
  layla: { role: 'Marksman', lane: 'Gold', tipe: 'Late-game hyper', plus: 'Damage jarak jauh, sakit di late', minus: 'Tidak ada escape, lemah early', combo: 'Skill 1 + Ult jarak jauh', build: ['Swift Boots', 'Windtalker', 'Scarlet Phantom', 'Berserker\'s Fury', 'Haas\'s Claws', 'Malefic Roar'], emblem: 'Marksman (Swift + Weapon Master)', spell: 'Flicker / Inspire' },
  alucard: { role: 'Fighter', lane: 'Jungle', tipe: 'Lifesteal sustain', plus: 'Lifesteal gila, snowball cepat', minus: 'Mudah di-CC, butuh farm', combo: 'Skill 1 dash + Ult + Skill 2', build: ['Tough Boots', 'War Axe', 'Endless Battle', 'Queen\'s Wings', 'Malefic Roar', 'Immortality'], emblem: 'Fighter (Festival of Blood)', spell: 'Retribution' },
  miya: { role: 'Marksman', lane: 'Gold', tipe: 'Attack speed', plus: 'Attack speed tinggi, Ult hilangkan CC', minus: 'Lemah burst, butuh item', combo: 'Skill 1 + Inspire + Ult kabur', build: ['Swift Boots', 'Corrosion Scythe', 'Demon Hunter Sword', 'Golden Staff', 'Wind of Nature', 'Malefic Roar'], emblem: 'Marksman (Swift)', spell: 'Inspire' },
  tigreal: { role: 'Tank', lane: 'Roam', tipe: 'Crowd control', plus: 'CC massal, inisiator kuat', minus: 'Ult mudah dibatalkan', combo: 'Skill 2 dorong + Ult + Flicker', build: ['Tough Boots', 'Athena\'s Shield', 'Antique Cuirass', 'Dominance Ice', 'Immortality', 'Blade Armor'], emblem: 'Tank (Firmness + Brave Smite)', spell: 'Flicker / Petrify' },
  eudora: { role: 'Mage', lane: 'Mid', tipe: 'Burst magic', plus: 'Burst satu combo kill', minus: 'Cooldown panjang, skillshot', combo: 'Skill 2 stun + Skill 1 + Ult', build: ['Magic Shoes', 'Lightning Truncheon', 'Holy Crystal', 'Divine Glaive', 'Blood Wings', 'Genius Wand'], emblem: 'Mage (Rupture + Lethal Ignition)', spell: 'Flicker' },
  zilong: { role: 'Fighter', lane: 'Exp', tipe: 'Push & pick-off', plus: 'Push cepat, anti-backdoor', minus: 'Lemah teamfight', combo: 'Skill 2 flip + Ult + serang', build: ['Warrior Boots', 'Corrosion Scythe', 'Demon Hunter Sword', 'Golden Staff', 'Malefic Roar', 'Wind of Nature'], emblem: 'Fighter (Swift)', spell: 'Inspire / Sprint' },
  saber: { role: 'Assassin', lane: 'Jungle', tipe: 'Single-target burst', plus: 'Lock satu target, kill pasti', minus: 'Lemah vs banyak musuh', combo: 'Skill 1 + Skill 2 + Ult', build: ['Magic Shoes', 'Blade of the Heptaseas', 'Hunter Strike', 'Malefic Roar', 'Blade of Despair', 'Immortality'], emblem: 'Assassin (Killing Spree)', spell: 'Retribution' },
  nana: { role: 'Mage', lane: 'Mid', tipe: 'Poke & crowd control', plus: 'Molina mengubah musuh, revive passive', minus: 'Damage tipis tanpa item', combo: 'Skill 1 + Molina + Ult', build: ['Magic Shoes', 'Ice Queen Wand', 'Glowing Wand', 'Holy Crystal', 'Divine Glaive', 'Blood Wings'], emblem: 'Mage (Rupture)', spell: 'Flameshot / Flicker' },
  franco: { role: 'Tank', lane: 'Roam', tipe: 'Hook pick-off', plus: 'Hook mematikan, zoning kuat', minus: 'Hook sering meleset = useless', combo: 'Hook + Skill 2 slow + Ult suppress', build: ['Rapid Boots', 'Athena\'s Shield', 'Antique Cuirass', 'Dominance Ice', 'Immortality', 'Blade Armor'], emblem: 'Tank (Firmness)', spell: 'Flicker / Petrify' },
  chou: { role: 'Fighter', lane: 'Exp', tipe: 'Pick-off & peel', plus: 'Fleksibel, kick musuh ke tim', minus: 'Butuh mekanik tinggi', combo: 'Skill 1 3x + Skill 2 + Ult kick', build: ['Tough Boots', 'Blade of the Heptaseas', 'War Axe', 'Malefic Roar', 'Blade of Despair', 'Immortality'], emblem: 'Fighter (Killing Spree)', spell: 'Flicker' },
  gusion: { role: 'Assassin', lane: 'Jungle', tipe: 'Burst combo', plus: 'Burst luar biasa, mobilitas', minus: 'Sulit, butuh latihan', combo: 'Skill 1 + Skill 2 + Ult + Skill 2 balik', build: ['Magic Shoes', 'Starlium Scythe', 'Holy Crystal', 'Divine Glaive', 'Blood Wings', 'Immortality'], emblem: 'Assassin (Killing Spree)', spell: 'Retribution' },
  kagura: { role: 'Mage', lane: 'Mid', tipe: 'Poke & burst', plus: 'Mobilitas + damage, sulit dibunuh', minus: 'Kombo panjang, sulit', combo: 'Skill 1 payung + Ult + Skill 2 ke payung', build: ['Magic Shoes', 'Clock of Destiny', 'Lightning Truncheon', 'Holy Crystal', 'Divine Glaive', 'Blood Wings'], emblem: 'Mage (Rupture)', spell: 'Flicker' },
  fanny: { role: 'Assassin', lane: 'Jungle', tipe: 'High-mobility', plus: 'Cable spam, tidak tertangkap', minus: 'Sulitnya minta ampun, counter CC', combo: 'Cable wall + Skill 1 spam', build: ['Magic Shoes', 'War Axe', 'Blade of the Heptaseas', 'Malefic Roar', 'Blade of Despair', 'Immortality'], emblem: 'Assassin (Killing Spree)', spell: 'Retribution' },
  lancelot: { role: 'Assassin', lane: 'Jungle', tipe: 'Burst & iframe', plus: 'Iframe skill 2, mobilitas', minus: 'Butuh stack & timing', combo: 'Skill 1 dash bertumpuk + Ult + Skill 2', build: ['Magic Shoes', 'Starlium Scythe', 'Blade of the Heptaseas', 'Malefic Roar', 'Blade of Despair', 'Immortality'], emblem: 'Assassin (Killing Spree)', spell: 'Retribution' },
  ling: { role: 'Assassin', lane: 'Jungle', tipe: 'Wall-jump burst', plus: 'Ult area, mobilitas dinding', minus: 'Lemah awal, butuh energi', combo: 'Skill 2 lompat + Ult + Skill 1', build: ['Magic Shoes', 'Starlium Scythe', 'Blade of the Heptaseas', 'Malefic Roar', 'Blade of Despair', 'Immortality'], emblem: 'Assassin (Killing Spree)', spell: 'Retribution' },
  hayabusa: { role: 'Assassin', lane: 'Jungle', tipe: 'Single-target pick', plus: 'Ult invincible, split push', minus: 'Lemah vs hero tebal', combo: 'Skill 2 shadow + Skill 1 + Ult', build: ['Magic Shoes', 'Starlium Scythe', 'Blade of the Heptaseas', 'Malefic Roar', 'Blade of Despair', 'Immortality'], emblem: 'Assassin (Killing Spree)', spell: 'Retribution' },
  yuzhong: { role: 'Fighter', lane: 'Exp', tipe: 'Sustain fighter', plus: 'Dragon form menakutkan, sustain', minus: 'Mudah di-kite', combo: 'Skill 1 + Skill 2 + Ult dragon', build: ['Tough Boots', 'War Axe', 'Queen\'s Wings', 'Brute Force Breastplate', 'Malefic Roar', 'Immortality'], emblem: 'Fighter (Festival of Blood)', spell: 'Vengeance' },
  esmeralda: { role: 'Mage/Tank', lane: 'Exp', tipe: 'Shield absorber', plus: 'Menyerap shield musuh, tebal', minus: 'Lemah anti-shield & true damage', combo: 'Skill 2 + Ult + Skill 1 regen', build: ['Tough Boots', 'Clock of Destiny', 'Starlium Scythe', 'Queen\'s Wings', 'Dominance Ice', 'Immortality'], emblem: 'Mage (Festival of Blood)', spell: 'Vengeance' },
  khufra: { role: 'Tank', lane: 'Roam', tipe: 'Anti-dash initiator', plus: 'Skill 2 blokir dash, Ult CC', minus: 'Butuh timing, cooldown panjang', combo: 'Skill 1 jump + Ult + Skill 2', build: ['Tough Boots', 'Athena\'s Shield', 'Antique Cuirass', 'Dominance Ice', 'Immortality', 'Blade Armor'], emblem: 'Tank (Firmness)', spell: 'Flicker' },
  atlas: { role: 'Tank', lane: 'Roam', tipe: 'Teamfight initiator', plus: 'Ult tarik 5 orang = teamfight menang', minus: 'Ult bisa diinterupsi', combo: 'Skill 2 + Ult + Flicker', build: ['Rapid Boots', 'Athena\'s Shield', 'Antique Cuirass', 'Dominance Ice', 'Immortality', 'Blade Armor'], emblem: 'Tank (Firmness)', spell: 'Flicker' },
  mathilda: { role: 'Support', lane: 'Roam', tipe: 'Mobility support', plus: 'Dash tim, shield, damage tak terduga', minus: 'Lemah tanpa koordinasi', combo: 'Skill 1 + Skill 2 dash bersama + Ult', build: ['Magic Shoes', 'Flask of the Oasis', 'Dominance Ice', 'Athena\'s Shield', 'Immortality', 'Oracle'], emblem: 'Support (Agility)', spell: 'Flicker / Sprint' },
  angela: { role: 'Support', lane: 'Roam', tipe: 'Global heal & shield', plus: 'Ult masuk tubuh teman = 2v1', minus: 'Lemah jika tim kalah semua lane', combo: 'Ult ke hero carry + Skill 1 heal', build: ['Magic Shoes', 'Flask of the Oasis', 'Fleeting Time', 'Dominance Ice', 'Athena\'s Shield', 'Immortality'], emblem: 'Support (Agility)', spell: 'Sprint' },
  estes: { role: 'Support', lane: 'Roam', tipe: 'Sustain healer', plus: 'Heal massal, sustain teamfight', minus: 'Tidak ada CC keras, dibenci anti-heal', combo: 'Skill 1 + Ult heal + ikut tim', build: ['Magic Shoes', 'Flask of the Oasis', 'Dominance Ice', 'Athena\'s Shield', 'Oracle', 'Immortality'], emblem: 'Support (Agility)', spell: 'Flicker' },
  diggie: { role: 'Support', lane: 'Roam', tipe: 'Anti-CC disruptor', plus: 'Ult hilangkan CC tim, telur ganggu', minus: 'Lemah damage langsung', combo: 'Bom stack + Ult save tim', build: ['Magic Shoes', 'Flask of the Oasis', 'Fleeting Time', 'Dominance Ice', 'Athena\'s Shield', 'Immortality'], emblem: 'Support (Agility)', spell: 'Sprint' },
  claude: { role: 'Marksman', lane: 'Gold', tipe: 'AoE DPS', plus: 'Ult area mematikan, mobilitas', minus: 'Butuh item, lemah awal', combo: 'Skill 1 + Skill 2 masuk + Ult', build: ['Swift Boots', 'Demon Hunter Sword', 'Golden Staff', 'Corrosion Scythe', 'Malefic Roar', 'Wind of Nature'], emblem: 'Marksman (Swift)', spell: 'Inspire' },
  karrie: { role: 'Marksman', lane: 'Gold', tipe: 'Tank killer', plus: 'True damage, hancurkan tank', minus: 'Jarak pendek, butuh positioning', combo: 'Skill 2 + Skill 1 + Ult', build: ['Swift Boots', 'Demon Hunter Sword', 'Golden Staff', 'Corrosion Scythe', 'Malefic Roar', 'Wind of Nature'], emblem: 'Marksman (Swift)', spell: 'Inspire' },
  granger: { role: 'Marksman', lane: 'Gold', tipe: 'Burst marksman', plus: 'Burst kritikal, Ult jarak jauh', minus: 'Reload, skillshot', combo: 'Skill 1 burst + Ult jarak jauh', build: ['Magic Shoes', 'Blade of the Heptaseas', 'Berserker\'s Fury', 'Malefic Roar', 'Blade of Despair', 'Immortality'], emblem: 'Marksman (Weakness Finder)', spell: 'Flicker' },
  beatrix: { role: 'Marksman', lane: 'Gold', tipe: 'Versatile gunner', plus: '4 senjata, adaptif', minus: 'Sulit, ganti senjata repot', combo: 'Renner snipe / Bennett nuke', build: ['Magic Shoes', 'Blade of the Heptaseas', 'Berserker\'s Fury', 'Malefic Roar', 'Blade of Despair', 'Wind of Nature'], emblem: 'Marksman (Weakness Finder)', spell: 'Flicker' },
  wanwan: { role: 'Marksman', lane: 'Gold', tipe: 'Break & jump', plus: 'Ult area setelah break, kebal', minus: 'Butuh break semua titik', combo: 'Skill 1 + break + Ult', build: ['Swift Boots', 'Corrosion Scythe', 'Demon Hunter Sword', 'Berserker\'s Fury', 'Malefic Roar', 'Wind of Nature'], emblem: 'Marksman (Swift)', spell: 'Inspire' },
  brody: { role: 'Marksman', lane: 'Gold', tipe: 'Burst & slow', plus: 'Slow kuat, burst stack', minus: 'Attack speed lambat', combo: 'Skill 1 + mark + Ult execute', build: ['Magic Shoes', 'Blade of the Heptaseas', 'Berserker\'s Fury', 'Malefic Roar', 'Blade of Despair', 'Wind of Nature'], emblem: 'Marksman (Weakness Finder)', spell: 'Flicker' },
  paquito: { role: 'Fighter', lane: 'Exp', tipe: 'Combo burst', plus: 'Combo cepat, shield, mobilitas', minus: 'Combo salah = tidak berguna', combo: 'Skill 1 + Skill 2 + Ult + jab', build: ['Tough Boots', 'Blade of the Heptaseas', 'War Axe', 'Malefic Roar', 'Blade of Despair', 'Immortality'], emblem: 'Fighter (Killing Spree)', spell: 'Flicker' },
  aamon: { role: 'Assassin', lane: 'Jungle', tipe: 'Shard burst', plus: 'Invisible, burst shard', minus: 'Lemah vs vision/kontrol area', combo: 'Skill 1 + Skill 2 shard + Ult', build: ['Magic Shoes', 'Starlium Scythe', 'Holy Crystal', 'Divine Glaive', 'Blood Wings', 'Immortality'], emblem: 'Assassin (Killing Spree)', spell: 'Retribution' },
  valentina: { role: 'Mage', lane: 'Mid', tipe: 'Ult stealer', plus: 'Curry ult musuh = fleksibel', minus: 'Bergantung musuh, mekanik', combo: 'Skill 1 + Skill 2 + Ult musuh', build: ['Magic Shoes', 'Clock of Destiny', 'Lightning Truncheon', 'Holy Crystal', 'Divine Glaive', 'Blood Wings'], emblem: 'Mage (Rupture)', spell: 'Flicker' },
  joy: { role: 'Assassin', lane: 'Exp', tipe: 'Rhythm dash', plus: 'Dash beruntun, kebal saat Ult', minus: 'Sulit timing irama', combo: 'Skill 2 dash 3x + Ult', build: ['Magic Shoes', 'Starlium Scythe', 'Holy Crystal', 'Divine Glaive', 'Blood Wings', 'Immortality'], emblem: 'Assassin (Killing Spree)', spell: 'Retribution' },
  fredrinn: { role: 'Fighter/Tank', lane: 'Jungle', tipe: 'Bruiser tank', plus: 'Sangat tebal, damage dari HP', minus: 'Lambat, mudah di-kite', combo: 'Skill 1 + Skill 2 + Ult nuke', build: ['Tough Boots', 'War Axe', 'Queen\'s Wings', 'Brute Force Breastplate', 'Malefic Roar', 'Immortality'], emblem: 'Fighter (Festival of Blood)', spell: 'Retribution' },
  arlott: { role: 'Fighter', lane: 'Exp', tipe: 'CC & dash', plus: 'CC dash, sustain, fleksibel', minus: 'Butuh mark untuk reset', combo: 'Skill 2 dash mark + Ult', build: ['Tough Boots', 'War Axe', 'Malefic Roar', 'Queen\'s Wings', 'Blade of Despair', 'Immortality'], emblem: 'Fighter (Festival of Blood)', spell: 'Vengeance' },
  nolan: { role: 'Assassin', lane: 'Jungle', tipe: 'Portal burst', plus: 'Burst portal, mobilitas', minus: 'Sulit, cooldown management', combo: 'Skill 1 + Skill 2 portal + Ult', build: ['Magic Shoes', 'Starlium Scythe', 'Blade of the Heptaseas', 'Malefic Roar', 'Blade of Despair', 'Immortality'], emblem: 'Assassin (Killing Spree)', spell: 'Retribution' },
  floryn: { role: 'Support', lane: 'Roam', tipe: 'Global healer', plus: 'Heal global, mudah dipakai', minus: 'Lemah CC, butuh tim', combo: 'Skill 1 heal + Ult global', build: ['Magic Shoes', 'Flask of the Oasis', 'Fleeting Time', 'Dominance Ice', 'Athena\'s Shield', 'Immortality'], emblem: 'Support (Agility)', spell: 'Sprint' },
  edith: { role: 'Tank/Marksman', lane: 'Exp', tipe: 'Transform', plus: 'Tank di awal, MM di Ult', minus: 'Ult timing krusial', combo: 'Skill 1 + Skill 2 + Ult mode MM', build: ['Tough Boots', 'Thunder Belt', 'Corrosion Scythe', 'Demon Hunter Sword', 'Malefic Roar', 'Immortality'], emblem: 'Tank (Firmness)', spell: 'Vengeance' },
  melissa: { role: 'Marksman', lane: 'Gold', tipe: 'Poke & doll', plus: 'Boneka anti-dash, poke jarak jauh', minus: 'Lemah burst langsung', combo: 'Skill 1 doll + Skill 2 jarum + Ult', build: ['Swift Boots', 'Corrosion Scythe', 'Demon Hunter Sword', 'Golden Staff', 'Malefic Roar', 'Wind of Nature'], emblem: 'Marksman (Swift)', spell: 'Inspire' },
};
const ITEM = {
  'blade of despair': ['Attack +160', 'Item attack tertinggi! +25% dmg ke musuh HP<50%'],
  'malefic roar': ['Physical Pen +40%', 'Wajib vs hero tebal & turret'],
  'berserker\'s fury': ['Crit +25%, Crit DMG +40%', 'Core semua MM kritikal'],
  'demon hunter sword': ['Attack Speed +35%', 'Damage % HP musuh — tank killer'],
  'golden staff': ['Attack Speed +35%', 'Konversi krit ke attack speed — pasangan DHS'],
  'wind of nature': ['Active: kebal fisik 2s', 'Penyelamat MM vs assassin!'],
  'holy crystal': ['Magic Power +185', 'Burst mage core, +21% magic power'],
  'divine glaive': ['Magic Pen +40%', 'Wajib vs Athena/anti-magic'],
  'lightning truncheon': ['Magic Power +75', 'Damage area berantai — mage poke'],
  'clock of destiny': ['Mana + HP + Magic', 'Scaling item untuk mage'],
  'blood wings': ['Magic Power +150 + Shield', 'Item mage paling sakit di late'],
  'starlium scythe': ['Magic Power +7%', 'True damage pasca-skill — assassin mage'],
  'war axe': ['Attack +40, Stack pen', 'Fighter core, makin lama makin sakit'],
  'endless battle': ['True damage pasca-skill', 'Hybrid stat, bagus untuk Chou/Benedetta'],
  'queen\'s wings': ['Damage reduction saat sekarat', 'Sustain fighter wajib'],
  'athena\'s shield': ['Magic defense +90', 'Anti burst mage — wajib tank'],
  'antique cuirass': ['Physical defense +88', 'Reduksi attack musuh — vs fighter/assassin'],
  'dominance ice': ['Anti attack speed + anti heal', 'Wajib vs MM & healer'],
  'blade armor': ['Reflect 30% damage fisik', 'Counter MM kritikal'],
  'immortality': ['Revive sekali', 'Nyawa kedua untuk semua role'],
  'oracle': ['+30% heal & shield diterima', 'Pasangan healer/self-heal'],
  'flask of the oasis': ['Heal & shield tim', 'Core support healer'],
  'tough boots': ['Magic def +22, CC reduction', 'Sepatu vs mage/CC'],
  'swift boots': ['Attack speed +15%', 'Sepatu MM standar'],
};
const META = {
  gold: ['S: Wanwan, Claude, Karrie, Beatrix', 'A: Brody, Melissa, Granger, Layla', 'B: Miya, Hanabi, Irithel'],
  jungle: ['S: Nolan, Ling, Lancelot, Hayabusa', 'A: Fanny, Gusion, Aamon, Fredrinn', 'B: Alucard, Saber, Yin'],
  mid: ['S: Valentina, Kagura, Novaria, Yve', 'A: Eudora, Nana, Lylia, Pharsa', 'B: Aurora, Odette, Eudora'],
  exp: ['S: Paquito, Yu Zhong, Arlott, Joy', 'A: Chou, Esmeralda, Edith, Benedetta', 'B: Zilong, Alucard, Balmond'],
  roam: ['S: Mathilda, Khufra, Atlas, Franco', 'A: Tigreal, Diggie, Angela, Kaja', 'B: Rafaela, Estes, Lolita'],
};
const COUNTER = {
  fanny: ['Khufra (blokir dash)', 'Saber (lock Ult)', 'Kaja (suppress)', 'Franco (hook+suppress)'],
  ling: ['Khufra', 'Franco', 'Kaja', 'Saber'],
  lancelot: ['Khufra (Skill 2)', 'Franco', 'Ruby (lifesteal+CC)', 'Saber'],
  gusion: ['Saber', 'Kaja', 'Helcurt (silence)', 'Franco'],
  layla: ['Saber', 'Gusion', 'Fanny', 'Lancelot (semua assassin gap-closer)'],
  miya: ['Saber', 'Chou (kick)', 'Franco', 'Atlas'],
  eudora: ['Kadita (immune)', 'Lancelot (iframe)', 'Wanwan (kebal Ult)', 'Benedetta'],
  chou: ['Esmeralda (shield)', 'Khufra', 'Yu Zhong', 'Ruby'],
  yuzhong: ['Valir (knockback)', 'Diggie (anti-CC)', 'Lunox (true dmg)', 'Karrie (true dmg)'],
  esmeralda: ['Karrie (true damage)', 'Baxia (anti-heal)', 'Lunox', 'X.Borg (true dmg)'],
  franco: ['Diggie (Ult save)', 'Mathilda (dash tim)', 'Lolita (blokir skill)', 'Kaja'],
  tigreal: ['Diggie (Ult)', 'Valir (dorong)', 'Kaja', 'Wanwan (immune Ult)'],
  claude: ['Saber', 'Kaja', 'Atlas', 'Franco'],
  karrie: ['Saber', 'Gusion', 'Fanny', 'Chou'],
  atlas: ['Diggie (Ult anti-CC)', 'Kaja', 'Valir', 'Wanwan'],
  angela: ['Baxia (anti-heal)', 'Luo Yi (pisahkan)', 'Saber (kill cepat)', 'Kaja'],
  gusion2: [],
  saber: ['Tigreal', 'Khufra', 'Atlas (CC massal)', 'Ruby'],
  kagura: ['Lancelot', 'Gusion', 'Saber', 'Fanny'],
  paquito: ['Esmeralda', 'Ruby', 'Yu Zhong', 'Valir'],
  joy: ['Khufra', 'Franco', 'Saber', 'Kaja'],
};
const PATCH = [
  '⚔️ *PATCH 1.9.42 (Desember 2026) — HIGHLIGHTS*',
  '',
  '🟢 *HERO BUFF:*',
  '• Layla: Skill 1 damage naik +10%, jarak bertambah',
  '• Alucad: Lifesteal Ult naik 5% → 8%',
  '• Tigreal: Ult casting time lebih cepat',
  '',
  '🔴 *HERO NERF:*',
  '• Fanny: Energi cost Skill 2 naik 15%',
  '• Nolan: Ult damage turun 8%',
  '• Mathilda: Shield Skill 2 menurun',
  '',
  '⚖️ *ADJUSTMENT:*',
  '• Item: Wind of Nature cooldown 60s → 70s',
  '• Emblem: Killing Spree heal 15% → 12%',
  '• Retribution: Damage ke creep +5%',
  '',
  '🗺️ *SISTEM:*',
  '• Matchmaking Mythic+ lebih akurat',
  '• Report sistem: sanksi AFK lebih berat',
  '• Skin baru: "Celestial Reckoning" series',
];
const EMBLEM = {
  jungle: ['Assassin: Killing Spree', 'Rupture + Seasoned Hunter + Lethal Ignition', 'Prioritas: Adaptive Pen + Movement'],
  gold: ['Marksman: Swift / Weakness Finder', 'Swift + Weapon Master + Quantum Charge', 'Prioritas: Attack Speed + Crit'],
  mid: ['Mage: Rupture', 'Rupture + Wilderness Blessing + Lethal Ignition', 'Prioritas: Magic Pen + Movement'],
  exp: ['Fighter: Festival of Blood', 'Festival of Blood + Brave Smite + Brave Smite', 'Prioritas: Spell Vamp + HP'],
  roam: ['Tank: Firmness / Support: Agility', 'Firmness + Brave Smite + Tenacity', 'Prioritas: HP + Physical/Magic Def'],
};
const RANK_TIERS = '🥉 Warrior → 🥈 Elite → 🥇 Master → 💎 Grandmaster → 💠 Epic → 🏆 Legend → 👑 Mythic → 🌟 Mythical Glory → 🔥 Immortal\n\n📈 Naik tier: menang = +★, MVP bonus ★, kalah = -★ (di bawah Mythic)';
const TIPS_UMUM = [
  '🎯 *Map awareness:* cek minimap tiap 5 detik — selamatkan dari gank!',
  '💰 *Last hit minion:* gold ekstra = item lebih cepat',
  '🐢 *Jangan feed:* kalau kalah lane, farm di bawah tower saja',
  '🔮 *Warding:* taruh mata di bush river & jungle musuh',
  '⚡ *Rotasi:* bantu mid/roam setelah clear wave',
  '🏥 *Recall timing:* recall saat wave sudah clear, bukan saat sekarat di depan musuh',
  '🎯 *Fokus target:* bunuh carry (MM/Mage) dulu di teamfight',
  '🛡️ *Purify/Flicker:* simpan untuk CC berat, bukan kabur biasa',
  '📊 *Cek build musuh:* beli counter item (Athena vs mage, Blade Armor vs MM)',
  '⏰ *Late game:* satu kematian = Lord/End — main aman',
];
const TIPS_ROLE = {
  jungle: ['🐆 Clear jungle seefisien mungkin, jangan buang waktu', '🎯 Gank lane yang overextend', '🐲 Prioritas Lord/Turtle untuk tim'],
  gold: ['💰 Farm adalah segalanya — jangan ikut teamfight sebelum 2 item', '🛡️ Jaga posisi di belakang tank', '⚔️ Fokus satu target di teamfight'],
  mid: ['🌊 Clear wave cepat lalu rotasi', '👁️ Beri visi untuk jungle', '💥 Burst carry musuh dari belakang'],
  exp: ['🛡️ Kuasai lane 1v1, bantu teamfight saat Ult siap', '🔄 Split push saat tim butuh waktu', '⚔️ Ganggu backline musuh'],
  roam: ['👁️ Beri visi & lindungi carry', '🎯 Inisiasi teamfight dengan timing tepat', '💖 Roaming bantu semua lane'],
};
const mabarState = new Map();

function fmtMabar(s, cfg, db) {
  const g = GAMES_MABAR[s.game];
  const anggota = s.members.map(x => {
    const ml = db ? (db.user(x).ml || null) : null;
    return ml
      ? '  • @' + x.split('@')[0] + ' — 🆔 ' + ml.id + ' | ' + ml.nama + ' | ' + (ml.rank || '-') + (ml.role ? ' | ' + ml.role : '')
      : '  • @' + x.split('@')[0] + ' — ⚠️ belum register ML (*' + cfg.prefix[0] + 'mlreg*)';
  }).join('\n');
  return '🎮 *MABAR ' + g.nama.toUpperCase() + '*\n\n' + g.emoji + ' Game: ' + g.nama + '\n🏅 Rank sesi: ' + (s.rank || 'bebas') + '\n👥 Butuh: ' + s.need + ' orang\n👑 Host: @' + s.host.split('@')[0] + '\n\n✅ *Anggota (' + s.members.length + '):*\n' + anggota + '\n\nKetik *' + cfg.prefix[0] + 'mabar gabung* untuk bergabung!';
}
async function relayTeks(sock, m, judul, teks) {
  return require('../lib/panel').sendInteractive(sock, m.chat, { title: judul, text: teks, footer: 'EYANVERS • MOBA', buttons: [{ id: require('../config').prefix[0] + 'menu', text: '🏠 Menu Utama' }] }, m.raw);
}
/** Kirim/pindah lobi mabar jadi panel tap-able (tombol + nomor cadangan).
 *  WhatsApp akun biasa sering tidak merender tombol nativeFlow, jadi
 *  lib/panel juga menyiapkan baris angka 1/2/3 yang dibalas user. */
async function kirimLobi(sock, m, st, cfg, db, catatan = '') {
  const teks = fmtMabar(st, cfg, db) + catatan;
  const p = cfg.prefix[0];
  try {
    return await require('../lib/panel').sendInteractive(sock, m.chat, {
      title: '🎮 LOBI MABAR',
      text: teks,
      footer: 'EYANVERS • MOBA',
      buttons: [
        { id: p + 'mabar gabung', text: '✅ Gabung Tim' },
        { id: p + 'mabar tim', text: '👥 Lihat Tim' },
        { id: p + 'mabar batal', text: '🚪 Tutup Lobi' },
      ],
    }, m.raw);
  } catch (_) {
    return sock.sendMessage(m.chat, { text: teks, mentions: st.members }, { quoted: m.raw });
  }
}

module.exports = {
  category: 'game',
  commands: [
    {
      name: 'mabar', desc: '🎮 Mabar online! Cari tim Mobile Legends, FF, PUBG, Valorant & lainnya', usage: 'mabar mulai ml | Legend | 3 / mabar gabung / mabar tim',
      alias: ['mainbareng', 'caritim', 'mabaronline'],
      async run({ sock, m, args, arg, db, cfg }) {
        const sub = (args[0] || '').toLowerCase();
        /* `.mabar dino` → game mabar dino (lari bareng), bukan cari tim ML */
        if (sub === 'dino' || sub === 'dinomabar') {
          const dino = require('./mabar-dino').commands[0];
          return dino.run({ sock, m, args: args.slice(1), arg: args.slice(1).join(' '), db, cfg });
        }
        const s = mabarState.get(m.chat);
        if (sub === 'mulai') {
          /* Dulu `mabar mulai` ditolak total kalau belum `.mlreg` — user merasa
             fitur "tidak jalan". Sekarang lobi tetap dibuka; profil ML hanya
             memperkaya tampilan tim. */
          const tanpaMl = !db.user(m.sender).ml;
          const parts = String(arg || '').split('|').map(x => x.trim());
          const gameKey = (parts[0] || '').split(/\s+/).slice(1).join(' ').toLowerCase().replace(/\s+/g, '') || (args[1] || 'ml').toLowerCase();
          const game = GAMES_MABAR[gameKey];
          if (!game) return m.reply('Game tidak dikenal. Pilihan: *' + Object.keys(GAMES_MABAR).join(', ') + '*\nContoh: *mabar mulai ml | Legend | 3*');
          const st = { game: gameKey, rank: parts[1] || 'bebas', need: parseInt(parts[2]) || 4, host: m.sender, members: [m.sender] };
          mabarState.set(m.chat, st);
          return kirimLobi(sock, m, st, cfg, db,
            tanpaMl ? '\n\n💡 Biar tim lihat ID & rank-mu: *' + cfg.prefix[0] + 'mlreg <ID> | <Nama ML>* (opsional)' : '');
        }
        if (sub === 'gabung') {
          if (!s) return m.reply('Belum ada sesi mabar. Mulai: *mabar mulai ml | rank | butuh*');
          /* gabung tidak lagi diblokir karena belum `.mlreg` */
          if (s.members.includes(m.sender)) return m.reply('Kamu sudah di tim!');
          if (s.members.length > s.need) return m.reply('Tim sudah penuh!');
          s.members.push(m.sender);
          const penuh = s.members.length >= s.need + 1;
          return kirimLobi(sock, m, s, cfg, db, penuh ? '\n\n🎉 *TIM PENUH! Saatnya push rank!*' : '');
        }
        if (sub === 'tim') {
          if (!s) return m.reply('Belum ada sesi mabar. Buka dulu: *' + cfg.prefix[0] + 'mabar mulai ml | Legend | 3*');
          return kirimLobi(sock, m, s, cfg, db);
        }
        if (sub === 'selesai') {
          if (!s) return m.reply('Belum ada sesi mabar.');
          if (s.host !== m.sender) return m.reply('Hanya host yang bisa menutup sesi.');
          mabarState.delete(m.chat);
          return m.reply('✅ Sesi mabar ditutup. GG! 🎮');
        }
        if (s) return kirimLobi(sock, m, s, cfg, db);
        const daftar = Object.entries(GAMES_MABAR).map(([k, g]) => g.emoji + ' *' + k + '* — ' + g.nama).join('\n');
        return m.reply('🎮 *MABAR ONLINE*\n\n🆔 Register dulu: *' + cfg.prefix[0] + 'mlreg <ID> | <Nama>*\n👤 Lihat profil: *' + cfg.prefix[0] + 'mlprofil @user*\n\n▶️ *mabar mulai <game> | <rank> | <butuh>*\n👥 *mabar gabung* — ikut tim\n📋 *mabar tim* — lihat tim\n🏁 *mabar selesai* — tutup sesi\n\n*Game tersedia:*\n' + daftar + '\n\nContoh: *mabar mulai ml | Legend | 3*');
      }
    },
    {
      name: 'mlreg', desc: '🆔 Register akun Mobile Legends-mu (wajib sebelum mabar!)', usage: 'mlreg 12345678 (9012) | NamaML | Legend | Gold',
      alias: ['regml', 'mldaftar', 'daftarml'],
      async run({ sock, m, arg, db, cfg }) {
        const parts = String(arg || '').split('|').map(x => x.trim());
        const contoh = 'Contoh: *' + cfg.prefix[0] + 'mlreg 12345678 (9012) | BudiGaming | Legend | Gold*';
        if (!parts[0]) return m.reply('Format: *' + cfg.prefix[0] + 'mlreg <ID> [(server)] | <Nama ML> | [rank] | [role]*\n' + contoh + '\n\n🆔 ID ada di profil game (avatar).\nRole: gold / jungle / mid / exp / roam');
        const mm = parts[0].match(/(\d{4,12})\s*(?:\((\d{3,6})\)|[- ](\d{3,6}))?/);
        if (!mm) return m.reply('❌ ID tidak valid! ID ML berupa angka 4-12 digit.\n' + contoh);
        const nama = parts[1];
        if (!nama) return m.reply('Nama in-game wajib diisi!\nFormat: *' + cfg.prefix[0] + 'mlreg <ID> | <Nama ML>*');
        const roleRaw = (parts[3] || '').toLowerCase();
        const roleValid = ['gold', 'jungle', 'mid', 'exp', 'roam'];
        const ml = {
          id: mm[1] + ((mm[2] || mm[3]) ? ' (' + (mm[2] || mm[3]) + ')' : ''),
          nama: nama.slice(0, 24),
          rank: parts[2] ? parts[2].slice(0, 20) : '-',
          role: roleValid.includes(roleRaw) ? roleRaw[0].toUpperCase() + roleRaw.slice(1) : (parts[3] || '-'),
          sejak: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
        };
        db.user(m.sender).ml = ml;
        db.saveNow();
        const teks = '✅ *AKUN ML TERDAFTAR!*\n\n🆔 ID: *' + ml.id + '*\n📛 Nama: *' + ml.nama + '*\n🏅 Rank: ' + ml.rank + '\n🎯 Role: ' + ml.role + '\n📅 Terdaftar: ' + ml.sejak + '\n\n🎮 Sekarang kamu bisa *' + cfg.prefix[0] + 'mabar*!\nTim bisa lihat profilmu via *' + cfg.prefix[0] + 'mlprofil*';
        return sock.sendMessage(m.chat, { text: teks }, { quoted: m.raw });
      }
    },
    {
      name: 'mlprofil', desc: '👤 Lihat profil akun ML (sebelum mabar bareng!)', usage: 'mlprofil / mlprofil @user / mlprofil hapus',
      alias: ['profilml', 'cekml', 'mlprofile'],
      async run({ sock, m, args, db, cfg }) {
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'hapus') {
          const u0 = db.user(m.sender);
          if (!u0.ml) return m.reply('Kamu belum punya profil ML.');
          delete u0.ml;
          db.saveNow();
          return m.reply('🗑️ Profil ML dihapus. Daftar lagi: *' + cfg.prefix[0] + 'mlreg*');
        }
        let target = m.sender;
        const ment = (m.mentions || [])[0];
        if (ment) target = ment;
        else if (args[0] && /\d/.test(args[0]) && sub !== 'hapus') {
          const num = String(args[0]).replace(/\D/g, '');
          if (num.length >= 8) target = num + '@s.whatsapp.net';
        }
        const u = db.user(target);
        const ml = u.ml;
        const label = target === m.sender ? (m.pushName || 'Kamu') : '@' + String(target).split('@')[0];
        const men = target !== m.sender ? [target] : [];
        if (!ml) {
          return sock.sendMessage(m.chat, { text: '❌ *' + label + '* belum register akun ML.\n\nDaftar: *' + cfg.prefix[0] + 'mlreg <ID> | <Nama ML> | <rank> | <role>*', mentions: men }, { quoted: m.raw });
        }
        const teks = '👤 *PROFIL AKUN ML — ' + label + '*\n\n🆔 ID: *' + ml.id + '*\n📛 Nama in-game: *' + ml.nama + '*\n🏅 Rank: ' + ml.rank + '\n🎯 Role favorit: ' + ml.role + '\n📅 Terdaftar: ' + ml.sejak + '\n\n🎮 Siap mabar! Ketik *' + cfg.prefix[0] + 'mabar*';
        return sock.sendMessage(m.chat, { text: teks, mentions: men }, { quoted: m.raw });
      }
    },
    {
      name: 'mlhero', desc: '⚔️ Database hero Mobile Legends — role, lane, combo & build', usage: 'mlhero gusion / mlhero list',
      alias: ['heroml', 'heromlbb'],
      async run({ sock, m, arg, cfg }) {
        const q = String(arg || '').trim().toLowerCase().replace(/\s+/g, '');
        if (!q || q === 'list') {
          return m.reply('⚔️ *Hero Database (' + Object.keys(HERO).length + ' hero):*\n' + Object.keys(HERO).join(', ') + '\n\nCek: *' + cfg.prefix[0] + 'mlhero <nama>*');
        }
        let key = Object.keys(HERO).find(k => k === q);
        if (!key) key = Object.keys(HERO).find(k => k.includes(q) || q.includes(k));
        if (!key) {
          try {
            const { chatAI } = require('../lib/ai');
            const ai = await chatAI('Jelaskan hero Mobile Legends "' + arg + '": role, lane, kelebihan, kelemahan, combo skill, dan build rekomendasi. Format ringkas dengan bullet.', { system: 'Kamu analis Mobile Legends profesional. Bahasa Indonesia.' });
            return relayTeks(sock, m, '⚔️ HERO: ' + String(arg).toUpperCase(), String(ai || '-').slice(0, 1300));
          } catch (e) { return m.reply('Hero tidak ada di database & AI sibuk.'); }
        }
        const h = HERO[key];
        return relayTeks(sock, m, '⚔️ HERO: ' + key.toUpperCase(), '⚔️ *' + key.toUpperCase() + '* — ' + h.role + ' (' + h.lane + ')\n\n🎯 Tipe: ' + h.tipe + '\n✅ Kelebihan: ' + h.plus + '\n❌ Kelemahan: ' + h.minus + '\n🔗 Combo: ' + h.combo + '\n\n🛒 *Build Core:*\n' + h.build.map((b, i) => (i + 1) + '. ' + b).join('\n') + '\n\n💠 Emblem: ' + h.emblem + '\n⚡ Battle Spell: ' + h.spell);
      }
    },
    {
      name: 'mlbuild', desc: '🛠️ Analisis build ML — rekomendasi core ATAU analisis build-mu!', usage: 'mlbuild gusion / mlbuild gusion | holy crystal, divine glaive',
      alias: ['buildml', 'buildhero'],
      async run({ sock, m, arg }) {
        const parts = String(arg || '').split('|').map(x => x.trim());
        const heroQ = (parts[0] || '').trim().toLowerCase().replace(/\s+/g, '');
        if (!heroQ) return m.reply('Format:\n• *mlbuild <hero>* — build rekomendasi\n• *mlbuild <hero> | item1, item2, ...* — analisis build-mu');
        let key = Object.keys(HERO).find(k => k === heroQ) || Object.keys(HERO).find(k => k.includes(heroQ) || heroQ.includes(k));
        if (!key) return m.reply('Hero tidak ada. *mlhero list* untuk daftar.');
        const h = HERO[key];
        if (!parts[1]) {
          return relayTeks(sock, m, '🛠️ BUILD: ' + key.toUpperCase(), '🛠️ *Build Rekomendasi — ' + key.toUpperCase() + '*\n(' + h.role + ' • ' + h.lane + ')\n\n🛒 *Core Build:*\n' + h.build.map((b, i) => (i + 1) + '. ' + b).join('\n') + '\n\n💠 Emblem: ' + h.emblem + '\n⚡ Spell: ' + h.spell + '\n🔗 Combo: ' + h.combo + '\n\n💡 Analisis build custom: *mlbuild ' + key + ' | item1, item2*');
        }
        await m.reply('🛠️ *Menganalisis build-mu...*');
        try {
          const { chatAI } = require('../lib/ai');
          const ai = await chatAI('Hero: ' + key + ' (' + h.role + ', ' + h.tipe + '). Build pemain: ' + parts[1] + '. Build meta: ' + h.build.join(', ') + '.\n\nAnalisis: (1) kekuatan build pemain, (2) kelemahan/titik rawan, (3) saran perbaikan item (ganti/tambah), (4) skor build 1-10. Singkat & tajam.', { system: 'Kamu analis build Mobile Legends level turnamen. Bahasa Indonesia, pakai bullet.' });
          return relayTeks(sock, m, '🛠️ ANALISIS BUILD', '🛠️ *' + key.toUpperCase() + ' — Build-mu:*\n' + parts[1] + '\n\n' + String(ai || '-').slice(0, 1300));
        } catch (e) { return m.reply('⚠️ AI sedang sibuk. Coba lagi.'); }
      }
    },
    {
      name: 'mlpatch', desc: '📜 Catatan patch Mobile Legends terbaru!', usage: 'mlpatch',
      alias: ['patchml', 'catatanpatch'],
      async run({ sock, m }) {
        return relayTeks(sock, m, '📜 PATCH ML TERBARU', PATCH.join('\n') + '\n\n_Ingin analisis dampak patch? Tanya AI: *tanya bagaimana dampak patch 1.9.42 untuk Fanny*_');
      }
    },
    {
      name: 'mlmeta', desc: '🏆 Tier list meta hero ML per role (patch terbaru)', usage: 'mlmeta / mlmeta jungle',
      alias: ['metaml', 'tierlist', 'tierlistml'],
      async run({ sock, m, args, arg, cfg }) {
        const role = (args[0] || '').toLowerCase();
        if (!role) {
          const t = '🏆 *META TIER LIST — PATCH 1.9.42*\n\n' + Object.entries(META).map(([k, v]) => '*' + k.toUpperCase() + ':*\n' + v[0]).join('\n\n') + '\n\nDetail: *' + cfg.prefix[0] + 'mlmeta <role>* (gold/jungle/mid/exp/roam)';
          return relayTeks(sock, m, '🏆 META TIER LIST', t);
        }
        const v = META[role];
        if (!v) return m.reply('Role tidak dikenal. Pilihan: gold, jungle, mid, exp, roam');
        return relayTeks(sock, m, '🏆 META: ' + role.toUpperCase(), '🏆 *Tier List — ' + role.toUpperCase() + '* (Patch 1.9.42)\n\n' + v.join('\n') + '\n\n💡 Build & counter: *mlhero <nama>* / *mlcounter <nama>*');
      }
    },
    {
      name: 'mlcounter', desc: '🛡️ Counter pick hero Mobile Legends!', usage: 'mlcounter fanny',
      alias: ['counterhero', 'counterml'],
      async run({ sock, m, arg, cfg }) {
        const q = String(arg || '').trim().toLowerCase().replace(/\s+/g, '');
        if (!q) return m.reply('Masukkan hero. Contoh: *' + cfg.prefix[0] + 'mlcounter fanny*');
        let key = Object.keys(COUNTER).find(k => k === q) || Object.keys(COUNTER).find(k => k.includes(q) || q.includes(k));
        if (!key || !COUNTER[key] || !COUNTER[key].length) {
          try {
            const { chatAI } = require('../lib/ai');
            const ai = await chatAI('Hero Mobile Legends "' + arg + '" sering bikin susah. Sebutkan 4 hero counter terbaik + alasan singkat masing-masing + 2 item counter.', { system: 'Kamu analis Mobile Legends. Bahasa Indonesia, bullet.' });
            return relayTeks(sock, m, '🛡️ COUNTER: ' + String(arg).toUpperCase(), String(ai || '-').slice(0, 1100));
          } catch (e) { return m.reply('Data counter tidak ada & AI sibuk.'); }
        }
        return relayTeks(sock, m, '🛡️ COUNTER: ' + key.toUpperCase(), '🛡️ *Counter untuk ' + key.toUpperCase() + ':*\n\n' + COUNTER[key].map((c, i) => (i + 1) + '. ' + c).join('\n') + '\n\n🛒 Item counter umum: Athena\'s Shield (vs mage), Blade Armor (vs MM), Dominance Ice (anti heal/AS)');
      }
    },
    {
      name: 'mlitem', desc: '🛒 Database item Mobile Legends', usage: 'mlitem wind of nature / mlitem list',
      alias: ['itemml', 'itemhero'],
      async run({ sock, m, arg, cfg }) {
        const q = String(arg || '').trim().toLowerCase();
        if (!q || q === 'list') {
          return m.reply('🛒 *Item Database (' + Object.keys(ITEM).length + '):*\n' + Object.keys(ITEM).join(', ') + '\n\nCek: *' + cfg.prefix[0] + 'mlitem <nama>*');
        }
        let key = Object.keys(ITEM).find(k => k === q);
        if (!key) key = Object.keys(ITEM).find(k => k.includes(q) || q.includes(k));
        if (!key) return m.reply('Item tidak ada. *mlitem list*');
        const it = ITEM[key];
        return relayTeks(sock, m, '🛒 ITEM: ' + key.toUpperCase(), '🛒 *' + key.toUpperCase() + '*\n\n📊 ' + it[0] + '\n✨ ' + it[1]);
      }
    },
    {
      name: 'mlemblem', desc: '💠 Rekomendasi emblem per role ML', usage: 'mlemblem jungle',
      alias: ['emblemml', 'emblem'],
      async run({ sock, m, args, arg, cfg }) {
        const role = (args[0] || '').toLowerCase();
        if (!role) return m.reply('Pilih role: *' + cfg.prefix[0] + 'mlemblem jungle/gold/mid/exp/roam*');
        const e = EMBLEM[role];
        if (!e) return m.reply('Role tidak dikenal. Pilihan: jungle, gold, mid, exp, roam');
        return relayTeks(sock, m, '💠 EMBLEM: ' + role.toUpperCase(), '💠 *Emblem Set — ' + role.toUpperCase() + '*\n\n🏅 ' + e[0] + '\n🔧 ' + e[1] + '\n🎯 ' + e[2]);
      }
    },
    {
      name: 'mlrole', desc: '🗺️ Panduan role Mobile Legends', usage: 'mlrole roam',
      alias: ['roleml', 'peranml'],
      async run({ sock, m, args, arg, cfg }) {
        const role = (args[0] || '').toLowerCase();
        const tugas = { jungle: 'Farm hutan, gank, objektif (Turtle/Lord)', gold: 'Carry late-game, farm aman, damage dealer utama', mid: 'Wave clear, rotasi, burst mage', exp: 'Offlaner 1v1, frontliner, split push', roam: 'Support/tank, visi, inisiator, lindungi carry' };
        if (!role) {
          return m.reply('🗺️ *Role di ML:*\n' + Object.entries(tugas).map(([k, v]) => '• *' + k + '* — ' + v).join('\n') + '\n\nDetail: *' + cfg.prefix[0] + 'mlrole <role>*');
        }
        if (!tugas[role]) return m.reply('Role tidak dikenal. Pilihan: jungle, gold, mid, exp, roam');
        const tips = TIPS_ROLE[role] || [];
        return relayTeks(sock, m, '🗺️ ROLE: ' + role.toUpperCase(), '🗺️ *' + role.toUpperCase() + '*\n\n📌 Tugas: ' + tugas[role] + '\n\n💡 *Tips:*\n' + tips.map(t => '• ' + t).join('\n'));
      }
    },
    {
      name: 'mltip', desc: '💡 Tips & trik Mobile Legends', usage: 'mltip',
      alias: ['tipml', 'tipsml'],
      async run({ sock, m }) {
        const acak = [...TIPS_UMUM].sort(() => Math.random() - 0.5).slice(0, 5);
        return relayTeks(sock, m, '💡 TIPS MOBILE LEGENDS', '💡 *Tips Push Rank:*\n\n' + acak.map((t, i) => (i + 1) + '. ' + t).join('\n'));
      }
    },
    {
      name: 'mlrank', desc: '🏅 Info tier rank Mobile Legends', usage: 'mlrank',
      alias: ['rankml', 'tierml'],
      async run({ sock, m }) {
        return relayTeks(sock, m, '🏅 TIER RANK ML', '🏅 *Jenjang Rank ML:*\n\n' + RANK_TIERS + '\n\n💡 Naik cepat: fokus 2-3 hero, pakai meta (*mlmeta*), jangan toxic!');
      }
    },
  ]
};
