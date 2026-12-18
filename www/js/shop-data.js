// Gear catalog. Each item belongs to exactly one vendor inventory.
window.GAME_SHOP_ITEMS = {
  guard:{price:10,character:'guard',market:'snail'}, scout:{price:25,character:'scout',market:'snail'}, medic:{price:45,character:'medic',market:'snail'},
  heavy:{price:40,gun:'heavy',class:'gunner',market:'snail'}, rapid:{price:60,gun:'rapid',class:'gunner',market:'snail'}, pulse:{price:90,gun:'pulse',class:'gunner',market:'snail'},
  bronzeSword:{price:110,melee:'bronze-sword',class:'fighter',market:'snail'}, ironSwordSnail:{price:75,melee:'iron-sword',class:'fighter',market:'snail'}, steelSwordSnail:{price:95,melee:'steel-sword',class:'fighter',market:'snail'},
  summonWarden:{price:80,summon:'soldier',class:'summoner',market:'snail'}, summonArcher:{price:120,summon:'archer',class:'summoner',market:'snail'}, summonMageSnail:{price:200,summon:'mage',class:'summoner',market:'snail'},
  ranger:{price:180,character:'ranger',market:'bat'}, shadow:{price:260,character:'shadow',market:'bat'}, sonic:{price:220,gun:'sonic',class:'gunner',market:'bat'}, arc:{price:350,gun:'arc',class:'gunner',market:'bat'}, ironSword:{price:180,melee:'iron-sword',class:'fighter',market:'bat'}, steelSword:{price:320,melee:'steel-sword',class:'fighter',market:'bat'}, flameSword:{price:500,melee:'flame-sword',class:'fighter',market:'bat'},
  summonArcherBat:{price:220,summon:'archer',class:'summoner',market:'bat'}, summonMage:{price:260,summon:'mage',class:'summoner',market:'bat'}, summonKnight:{price:420,summon:'knight',class:'summoner',market:'bat'},
  tech:{price:420,character:'tech',market:'bat'}, vanguard:{price:600,character:'vanguard',market:'bat'}, phantom:{price:850,character:'phantom',market:'bat'},
  ember:{price:480,gun:'ember',class:'gunner',market:'bat'}, frost:{price:650,gun:'frost',class:'gunner',market:'bat'}, rocket:{price:900,gun:'rocket',class:'gunner',market:'bat'}, storm:{price:1250,gun:'storm',class:'gunner',market:'bat'}, nova:{price:1700,gun:'nova',class:'gunner',market:'bat'},
  weaver:{price:1400,character:'weaver',market:'spider'}, silkguard:{price:1900,character:'silkguard',market:'spider'}, webcaster:{price:1600,gun:'webcaster',class:'gunner',market:'spider'}, venom:{price:2400,gun:'venom',class:'gunner',market:'spider'}, spiderFrost:{price:2800,gun:'frost',class:'gunner',market:'spider'}, crystalSword:{price:650,melee:'crystal-sword',class:'fighter',market:'spider'}, shadowBlade:{price:1000,melee:'shadow-blade',class:'fighter',market:'spider'}, dragonSword:{price:1500,melee:'dragon-sword',class:'fighter',market:'spider'},
  summonMageSpider:{price:650,summon:'mage',class:'summoner',market:'spider'}, summonKnightSpider:{price:750,summon:'knight',class:'summoner',market:'spider'}, summonAssassin:{price:900,summon:'assassin',class:'summoner',market:'spider'}, spiderPhantom:{price:1100,character:'phantom',market:'spider'}
};
// Bonuses are applied directly to movement speed, max HP, and projectile damage.
window.GAME_CHARACTER_STATS = {
  runner:{speed:0,hp:0,defense:0}, guard:{speed:0,hp:0,defense:.5}, scout:{speed:35,hp:0,defense:.25}, medic:{speed:0,hp:50,defense:.35},
  ranger:{speed:35,hp:50,defense:.45}, shadow:{speed:60,hp:0,defense:.6}, tech:{speed:25,hp:50,defense:.4}, vanguard:{speed:0,hp:100,defense:.7},
  phantom:{speed:55,hp:50,defense:.55}, weaver:{speed:45,hp:25,defense:.3}, silkguard:{speed:15,hp:100,defense:.55}
};
window.GAME_GUN_DAMAGE = {starter:25,heavy:100,rapid:60,pulse:150,sonic:180,arc:240,ember:220,frost:260,rocket:500,storm:380,nova:650,webcaster:320,venom:500};
window.GAME_MELEE_DAMAGE = {'wood-sword':60,'bronze-sword':90,'iron-sword':125,'steel-sword':175,'flame-sword':250,'crystal-sword':320,'shadow-blade':410,'dragon-sword':520};
window.GAME_SUMMONS = {
  soldier:{name:'Warden',damage:18,speed:260,cooldown:.75,range:42,color:'#547c78',head:'#e3c894',skill:'Rune Slash'},
  archer:{name:'Archer',damage:14,speed:245,cooldown:.95,range:220,color:'#5f7a52',head:'#e2c7a0',skill:'Arrow'},
  mage:{name:'Mage',damage:20,speed:235,cooldown:1.15,range:180,color:'#6a5a94',head:'#dfc8a8',skill:'Magic Bolt'},
  knight:{name:'Knight',damage:24,speed:220,cooldown:.9,range:40,color:'#7a6a55',head:'#d8c2a4',skill:'Heavy Slash'},
  assassin:{name:'Assassin',damage:18,speed:320,cooldown:.55,range:30,color:'#4b4f5f',head:'#d7c0a2',skill:'Quick Strike'}
};
