// Enemy definitions shared by the level spawner, combat, and canvas renderer.
window.GAME_ENEMIES = {
  snail:    { hp: 3,   xp: 6,    coins: 2,    speed: 36, asset: 'snail.svg',    size: [44, 43] },
  spider:   { hp: 7,   xp: 14,   coins: 12,   speed: 64, asset: 'spider.svg',   size: [50, 44] },
  crab:     { hp: 4,   xp: 25,   coins: 40,   speed: 38, asset: 'crab.svg',     size: [56, 42] },
  ghost:    { hp: 10,  xp: 55,   coins: 72,   speed: 55, flying: true, asset: 'ghost.svg', size: [52, 58] },
  beetle:   { hp: 5,   xp: 60,   coins: 100,  speed: 42, asset: 'beetle.svg',   size: [52, 42] },
  mushroom: { hp: 16,  xp: 110,  coins: 160,  speed: 24, asset: 'mushroom.svg', size: [55, 56] },
  bat:      { hp: 4,   xp: 120,  coins: 200,  speed: 48, flying: true, asset: 'bat.svg', size: [58, 44] },
  skeleton: { hp: 22,  xp: 200,  coins: 300,  speed: 46, asset: 'skeleton.svg', size: [48, 64] },
  bee:      { hp: 4,   xp: 220,  coins: 400,  speed: 52, flying: true, asset: 'bee.svg', size: [52, 43] },
  golem:    { hp: 38,  xp: 420,  coins: 650,  speed: 20, asset: 'golem.svg', size: [68, 70] },
  boss:     { hp: 180, xp: 1800, coins: 2500, speed: 32, asset: 'boss.svg', size: [250, 230], boss: true }
};
