// Maps are laid out in this order. A boss seals every map exit until defeated.
window.GAME_MAPS = [
  { key:'snail', name:'Snail Meadow', enemy:'snail', boss:'Shellcrusher', bossFace:'shellcrusher.svg', pattern:'acid-floor', hp:90, interval:5.0, shots:0 },
  { key:'crab', name:'Crab Coast', enemy:'crab', boss:'Clawbreaker', bossFace:'clawbreaker.svg', pattern:'claw-rush', hp:115, interval:3.2, shots:0 },
  { key:'beetle', name:'Beetle Woods', enemy:'beetle', boss:'Iron Roller', bossFace:'iron-roller.svg', pattern:'roll-charge', hp:140, interval:4.0, shots:0 },
  { key:'bat', name:'Bat Mountains', enemy:'bat', boss:'Bat King', bossFace:'bat-king.svg', pattern:'bat-volley', hp:180, interval:2.2, shots:3, flying:true },
  { key:'bee', name:'Bee Meadow', enemy:'bee', boss:'Queen Stinger', bossFace:'queen-stinger.svg', pattern:'sting-dive', hp:210, interval:2.8, shots:0, flying:true },
  { key:'spider', name:'Webbed Hollow', enemy:'spider', boss:'Grand Weaver', bossFace:'grand-weaver.svg', pattern:'web-shot', hp:250, interval:3.0, shots:1 },
  { key:'ghost', name:'Moonlit Graveyard', enemy:'ghost', boss:'The Wailer', bossFace:'the-wailer.svg', pattern:'speed-dash', hp:285, interval:3.8, shots:0, flying:true },
  { key:'mushroom', name:'Mushroom Marsh', enemy:'mushroom', boss:'Sporeback', bossFace:'sporeback.svg', pattern:'spore-cloud', hp:330, interval:5.5, shots:0 },
  { key:'skeleton', name:'Bone Ruins', enemy:'skeleton', boss:'Bone Marshal', bossFace:'bone-marshal.svg', pattern:'bone-shot', hp:380, interval:2.5, shots:1 },
  { key:'golem', name:'Ember Crags', enemy:'golem', boss:'Cinder Titan', bossFace:'cinder-titan.svg', pattern:'ground-slam', hp:460, interval:4.5, shots:2 }
];
window.GAME_MAP_LENGTH = 5000;
