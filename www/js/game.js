window.startGame = function startGame() {
    if (window.gameStarted) return;
    window.gameStarted = true;
    const canvas = document.getElementById('game');
    const ctx = canvas.getContext('2d');
    const runnerSprite = new Image(); runnerSprite.src = 'assets/characters/runner.svg';
    const guardSprite = new Image(); guardSprite.src = 'assets/characters/guard.svg';
    const scoutSprite = new Image(); scoutSprite.src = 'assets/characters/scout.svg';
    const medicSprite = new Image(); medicSprite.src = 'assets/characters/medic.svg';
    const rangerSprite = new Image(); rangerSprite.src = 'assets/characters/ranger.svg';
    const shadowSprite = new Image(); shadowSprite.src = 'assets/characters/shadow.svg';
    const techSprite = new Image(); techSprite.src = 'assets/characters/tech.svg';
    const vanguardSprite = new Image(); vanguardSprite.src = 'assets/characters/vanguard.svg';
    const phantomSprite = new Image(); phantomSprite.src = 'assets/characters/phantom.svg';
    const weaverSprite = new Image(); weaverSprite.src = 'assets/characters/weaver.svg';
    const silkguardSprite = new Image(); silkguardSprite.src = 'assets/characters/silkguard.svg';
    const vendorSprite = new Image(); vendorSprite.src = 'assets/vendors/vendor.svg';
    const batVendorSprite = new Image(); batVendorSprite.src = 'assets/vendors/bat-vendor.svg';
    const spiderVendorSprite = new Image(); spiderVendorSprite.src = 'assets/vendors/spider-vendor.svg';
    const gunSprites = {};
    for (const [name, file] of Object.entries({starter:'starter-blaster.svg',heavy:'heavy-blaster.svg',rapid:'rapid-blaster.svg',pulse:'pulse-blaster.svg',sonic:'sonic-blaster.svg',arc:'arc-cannon.svg',ember:'ember-blaster.svg',frost:'frost-blaster.svg',rocket:'rocket-launcher.svg',storm:'storm-cannon.svg',nova:'nova-cannon.svg',webcaster:'webcaster.svg',venom:'venom-rifle.svg'})) {
      gunSprites[name] = new Image(); gunSprites[name].src = `assets/weapons/${file}`;
    }
    const enemySprites = {};
    for (const [type, definition] of Object.entries(GAME_ENEMIES)) {
      enemySprites[type] = new Image(); enemySprites[type].src = `assets/enemies/${definition.asset}`;
    }
    const bossSprites = GAME_MAPS.map(map => {
      const sprite = new Image(); sprite.src = `assets/bosses/${map.bossFace}`; return sprite;
    });
    const keys = new Set(), lastTap = { a: 0, d: 0 };
    let runDirection = 0, camera = 0, lastTime = 0, elapsed = 0, fireCooldown = 0, ammoInClip = 10, reloadTimer = 0, multiplayerTimer = 0;
    const vendorX = 2250, batVendorX = GAME_MAP_LENGTH * 3 + 1250, spiderVendorX = GAME_MAP_LENGTH * 5 + 1550, shopPanel = document.getElementById('shopPanel'), bankPanel = document.getElementById('bankPanel');
    let activeMarket = 'snail', dropThroughPlatform = null;
    const bossesSpawned = GAME_MAPS.map(() => false), bossesDefeated = GAME_MAPS.map(() => false);
    const bossRespawnTimers = GAME_MAPS.map(() => null), mapMobsCreated = GAME_MAPS.map(() => false), mobRespawns = [];
    const bullets = [], bossShots = [], floorHazards = [], enemies = [], coins = [];
    const playerClass = ['fighter','summoner'].includes(window.PLAYER_CLASS) ? window.PLAYER_CLASS : 'gunner';
    const player = { x: 80, y: -60, vx: 0, vy: 0, w: 32, h: 54, grounded: false, facing: 1, crouching: false, walkPhase: 0, invulnerable: 0, hp: 100, maxHp: 100, coins: 0, bankCoins: 0, xp: 0, xpToNext: 30, level: 1, character: 'runner', defense: 0, gun: 'starter', meleeWeapon: 'wood-sword', summonType: 'soldier', attackTimer: 0, damage: GAME_GUN_DAMAGE.starter };
    const summonedSoldiers = [];
    const summonDefs = window.GAME_SUMMONS || {
      soldier:{name:'Warden',damage:18,speed:260,cooldown:.75,range:42,color:'#547c78',head:'#e3c894',skill:'Rune Slash'},
      archer:{name:'Archer',damage:14,speed:245,cooldown:.95,range:220,color:'#5f7a52',head:'#e2c7a0',skill:'Arrow'},
      mage:{name:'Mage',damage:20,speed:235,cooldown:1.15,range:180,color:'#6a5a94',head:'#dfc8a8',skill:'Bolt'},
      knight:{name:'Knight',damage:24,speed:220,cooldown:.9,range:40,color:'#7a6a55',head:'#d8c2a4',skill:'Heavy Slash'},
      assassin:{name:'Assassin',damage:18,speed:320,cooldown:.55,range:30,color:'#4b4f5f',head:'#d7c0a2',skill:'Quick Strike'}
    };
    const ownedShopItems = new Set();
    let audioContext = null, soundEnabled = true;
    const soundButton = document.getElementById('soundToggle');
    const soundToggleLabel = document.getElementById('soundToggleLabel');
    function enableAudio() {
      if (!soundEnabled) return;
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      if (!audioContext) audioContext = new AudioContextClass();
      if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
    }
    function playSound(kind, detail = '') {
      if (!soundEnabled) return;
      enableAudio(); if (!audioContext) return;
      const now = audioContext.currentTime, osc = audioContext.createOscillator(), gain = audioContext.createGain();
      const settings = {
        shot: [({starter:420,heavy:170,rapid:720,pulse:330,sonic:880,arc:250,ember:520,frost:610,rocket:105,storm:210,nova:960,webcaster:290,venom:190})[detail] || 360, ({starter:170,heavy:55,rapid:510,pulse:85,sonic:380,arc:70,ember:180,frost:1180,rocket:35,storm:780,nova:120,webcaster:920,venom:45})[detail] || 150, ({starter:.1,heavy:.24,rapid:.13,pulse:.19,sonic:.11,arc:.3,ember:.16,frost:.18,rocket:.42,storm:.25,nova:.32,webcaster:.24,venom:.37})[detail] || .12, ({starter:'square',heavy:'sawtooth',rapid:'square',pulse:'triangle',sonic:'sine',arc:'sawtooth',ember:'sawtooth',frost:'sine',rocket:'sawtooth',storm:'square',nova:'triangle',webcaster:'triangle',venom:'sawtooth'})[detail] || 'sawtooth'],
        hit: [180, 75, .09, 'square'], kill: [280, 620, .22, 'triangle'], bossKill: [90, 720, .65, 'sawtooth'],
        coin: [760, 1180, .13, 'sine'], hurt: [150, 55, .24, 'sawtooth'], jump: [240, 520, .16, 'triangle'],
        mobAttack: [220, 85, .16, 'square'], bossAcid: [130, 65, .55, 'sawtooth'], bossSpore: [420, 120, .48, 'triangle'], bossRush: [100, 260, .3, 'sawtooth'],
        bossClaw: [180, 65, .24, 'square'], bossRoll: [75, 210, .38, 'sawtooth'], bossDash: [440, 110, .22, 'triangle'],
        bossDive: [620, 120, .34, 'square'], bossSlam: [75, 38, .45, 'square'], bossShot: [520, 180, .22, 'sawtooth'], bossWeb: [260, 110, .3, 'triangle'], bossBone: [780, 250, .16, 'square'], bossVolley: [560, 230, .22, 'sawtooth'],
        shop: [460, 700, .12, 'sine'], buy: [600, 980, .2, 'triangle'], swing: [260, 90, .18, 'sawtooth']
      };
      let [start,end,duration,wave] = settings[kind] || settings.hit;
      const creaturePitch = {snail:.82,crab:1.08,beetle:.72,bat:1.38,bee:1.62,spider:1.18,ghost:1.48,mushroom:.92,skeleton:1.24,golem:.58};
      const pitch = creaturePitch[detail];
      if (pitch && (kind === 'hit' || kind === 'kill' || kind === 'mobAttack')) { start *= pitch; end *= pitch; }
      if (kind === 'bossShot') {
        const shotSound = detail === 'web-shot' ? 'bossWeb' : detail === 'bone-shot' ? 'bossBone' : 'bossVolley';
        [start,end,duration,wave] = settings[shotSound];
      }
      if (kind === 'bossRush') {
        const rushSound = detail === 'claw-rush' ? 'bossClaw' : detail === 'roll-charge' ? 'bossRoll' : detail === 'speed-dash' ? 'bossDash' : 'bossRush';
        [start,end,duration,wave] = settings[rushSound];
      }
      if (kind === 'buy') { const buyPitch = detail === 'gun' ? 1.35 : detail === 'character' ? .85 : 1; start *= buyPitch; end *= buyPitch; }
      osc.type = wave; osc.frequency.setValueAtTime(start,now); osc.frequency.exponentialRampToValueAtTime(Math.max(1,end),now+duration);
      gain.gain.setValueAtTime(.0001,now); gain.gain.exponentialRampToValueAtTime(kind === 'bossSlam' || kind === 'bossKill' ? .19 : .09,now+.012); gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
      osc.connect(gain); gain.connect(audioContext.destination); osc.start(now); osc.stop(now+duration+.02);
    }
    soundButton?.addEventListener('click', () => {
      soundEnabled = !soundEnabled;
      soundToggleLabel.textContent = soundEnabled ? 'Sound: On' : 'Sound: Off';
      soundButton.setAttribute('aria-pressed', String(soundEnabled));
      if (soundEnabled) { enableAudio(); playSound('shop'); }
    });
    window.addEventListener('pointerdown', enableAudio, {once:true});
    window.addEventListener('keydown', enableAudio, {once:true});
    function mapIndexAt(x) { return Math.min(GAME_MAPS.length - 1, Math.floor(Math.max(0, x) / GAME_MAP_LENGTH)); }
    // Floating platforms vary in size and height; some sections have a pair.
    const platforms = [], ladders = [];
    const sectionGap = 1200;
    for (let section = -1; section < 100; section++) {
      const baseX = section * sectionGap + 420;
      const count = Math.abs(Math.sin(section * 8.71 + 2.4)) > .38 ? 2 : 1;
      let priorY = 0;
      for (let index = 0; index < count; index++) {
        const width = 230 + Math.floor(Math.abs(Math.sin(section * 13.7 + index * 4.8)) * 190);
        const lift = 100 + Math.floor(Math.abs(Math.sin(section * 9.3 + index * 3.2 + 1)) * 105);
        const y = index ? Math.max(65, priorY + (Math.sin(section + index) > 0 ? 42 : -42)) : lift;
        const x = baseX + index * (width + 105);
        platforms.push({ x, y: -y, w: width, height: 28 });
        if (index === 0) ladders.push({ x: x - 17, y: -y, width: 34 });
        priorY = y;
      }
    }
    player.y = -player.h;
    let lastSaveTime = -Infinity, loadedProgress = false, loadedMapIndex = 0;
    function xpRequirementForLevel(level) {
      let required = 30;
      for (let currentLevel = 1; currentLevel < level; currentLevel++) required += Math.ceil(required / 2);
      return required;
    }
    function saveProgress(force = false) {
      if (!force && elapsed - lastSaveTime < 2) return;
      try {
        const snapshot = {version:5,playerClass,x:player.x,footY:player.y+player.h,camera,hp:player.hp,maxHp:player.maxHp,coins:player.coins,bankCoins:player.bankCoins,xp:player.xp,xpToNext:player.xpToNext,level:player.level,character:player.character,gun:player.gun,meleeWeapon:player.meleeWeapon,summonType:player.summonType,ammoInClip,reloadTimer,defense:player.defense,damage:player.damage,vx:player.vx,vy:player.vy,facing:player.facing,ownedShopItems:[...ownedShopItems],bossesSpawned,bossesDefeated,bossRespawnTimers,mapMobsCreated,mobRespawns,enemies:enemies.map(({type,mapIndex,spawnId,bossName,bossPattern,bossInterval,bossShots:shots,reward,x,y,baseY,surfaceY,flying,w,h,minX,maxX,hp,maxHp,speed,direction,phase,attackTimer,chargeTimer,jumpVelocity,diveTimer,slamPending})=>({type,mapIndex,spawnId,bossName,bossPattern,bossInterval,shots,reward,x,y,baseY,surfaceY,flying,w,h,minX,maxX,hp,maxHp,speed,direction,phase,attackTimer,chargeTimer,jumpVelocity,diveTimer,slamPending})),coinDrops:coins,bossAttacks:bossShots,floorHazards};
        window.saveCloudProgress?.(snapshot, force);
        lastSaveTime = elapsed;
      } catch (_) { const status = document.getElementById('saveStatus'); if (status) status.textContent = 'Cloud save unavailable'; }
    }
    try {
      const saved = window.CLOUD_SAVE;
      if (saved && [1,2,3,4,5].includes(saved.version)) {
        const number = (value, fallback, min, max) => Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;
        player.x = number(saved.x, 80, 0, GAME_MAP_LENGTH * GAME_MAPS.length - 80);
        player.hp = number(saved.hp, player.hp, 1, 1000); player.maxHp = number(saved.maxHp, 100, 1, 1000);
        player.hp = Math.min(player.hp, player.maxHp);
        player.coins = number(saved.coins, 0, 0, 1e9); player.bankCoins = number(saved.bankCoins, 0, 0, 1e9); player.level = number(saved.level, 1, 1, 1000);
        player.xpToNext = saved.version === 1 ? xpRequirementForLevel(player.level) : number(saved.xpToNext, 30, 1, 1e9);
        player.xp = number(saved.xp, 0, 0, 1e9);
        while (player.xp >= player.xpToNext) { player.xp -= player.xpToNext; player.level++; player.xpToNext += Math.ceil(player.xpToNext / 2); }
        if (['runner','guard','scout','medic','ranger','shadow','tech','vanguard','phantom','weaver','silkguard'].includes(saved.character)) player.character = saved.character;
        if (['starter','heavy','rapid','pulse','sonic','arc','ember','frost','rocket','storm','nova','webcaster','venom'].includes(saved.gun)) player.gun = saved.gun;
        if (saved.meleeWeapon === 'normal-sword' || saved.meleeWeapon === 'stick') player.meleeWeapon = 'wood-sword';
        else if (Object.prototype.hasOwnProperty.call(GAME_MELEE_DAMAGE, saved.meleeWeapon)) player.meleeWeapon = saved.meleeWeapon;
        else if (Object.prototype.hasOwnProperty.call(GAME_MELEE_DAMAGE, saved.meleeWeapon)) player.meleeWeapon = saved.meleeWeapon;
        if (typeof saved.summonType === 'string' && (window.GAME_SUMMONS || summonDefs)[saved.summonType]) player.summonType = saved.summonType;
        if (ammoInClip === 0 && reloadTimer === 0) reloadTimer = 6;
        if (Array.isArray(saved.ownedShopItems)) saved.ownedShopItems.forEach(id => { if (GAME_SHOP_ITEMS[id]) ownedShopItems.add(id); });
        for (const [id, item] of Object.entries(GAME_SHOP_ITEMS)) {
          if ((item.character && item.character === player.character) || (item.gun && item.gun === player.gun) || (item.melee && item.melee === player.meleeWeapon) || (item.summon && item.summon === player.summonType)) ownedShopItems.add(id);
        }
        player.defense = GAME_CHARACTER_STATS[player.character].defense;
        player.maxHp = 100 + GAME_CHARACTER_STATS[player.character].hp; player.hp = Math.min(player.hp,player.maxHp);
        player.damage = GAME_GUN_DAMAGE[player.gun] || GAME_GUN_DAMAGE.starter;
        player.vx = number(saved.vx, 0, -2000, 2000); player.vy = number(saved.vy, 0, -2000, 2000); player.facing = saved.facing === -1 ? -1 : 1;
        if (Array.isArray(saved.bossesDefeated)) saved.bossesDefeated.forEach((v,i)=>{ if(i<bossesDefeated.length) bossesDefeated[i]=!!v; });
        if (Array.isArray(saved.bossesSpawned)) saved.bossesSpawned.forEach((v,i)=>{ if(i<bossesSpawned.length) bossesSpawned[i]=!!v; });
        if (Array.isArray(saved.bossRespawnTimers)) saved.bossRespawnTimers.forEach((v,i)=>{ if(i<bossRespawnTimers.length) bossRespawnTimers[i]=Number.isFinite(v)?Math.max(0,v):null; });
        if (Array.isArray(saved.mapMobsCreated)) saved.mapMobsCreated.forEach((v,i)=>{ if(i<mapMobsCreated.length) mapMobsCreated[i]=!!v; });
        if (Array.isArray(saved.mobRespawns)) mobRespawns.push(...saved.mobRespawns.slice(0,200).filter(item=>item && Number.isFinite(item.x) && GAME_ENEMIES[item.type]).map(item=>({...item,timer:Math.max(0,Number(item.timer)||0)})));
        if (Array.isArray(saved.enemies)) for (const item of saved.enemies.slice(0,250)) {
          if (!item || !Number.isFinite(item.x) || !Number.isInteger(item.mapIndex) || item.mapIndex<0 || item.mapIndex>=GAME_MAPS.length || (item.type!=='boss' && !GAME_ENEMIES[item.type])) continue;
          const enemy = makeEnemy(item.x, Number(item.surfaceY)||0, Number(item.minX)||0, Number(item.maxX)||item.x+100, item.type, item.mapIndex, String(item.spawnId||''));
          for (const key of ['y','baseY','hp','maxHp','speed','phase','attackTimer','chargeTimer','jumpVelocity','diveTimer']) if (Number.isFinite(item[key])) enemy[key] = item[key];
          if (item.type==='boss') { enemy.bossPattern = GAME_MAPS[item.mapIndex].pattern; enemy.bossName = GAME_MAPS[item.mapIndex].boss; }
          enemy.direction = item.direction===-1 ? -1 : 1; enemy.slamPending = !!item.slamPending;
          addEnemyOnce(enemy);
        }
        const savedCoinDrops = Array.isArray(saved.coinDrops) ? saved.coinDrops : Array.isArray(saved.coins) ? saved.coins : [];
        coins.push(...savedCoinDrops.slice(0,300).filter(item=>item && Number.isFinite(item.x) && Number.isFinite(item.y)).map(item=>({...item})));
        if (Array.isArray(saved.bossAttacks)) bossShots.push(...saved.bossAttacks.slice(0,100).filter(item=>item && Number.isFinite(item.x) && Number.isFinite(item.y)).map(item=>({...item})));
        if (Array.isArray(saved.floorHazards)) floorHazards.push(...saved.floorHazards.slice(0,100).filter(item=>item && Number.isFinite(item.x) && ['acid','spores'].includes(item.type)).map(item=>({...item})));
        bossRespawnTimers.forEach((timer,i)=>{ if(timer!==null) bossesSpawned[i]=true; });
        loadedMapIndex = mapIndexAt(player.x); camera = number(saved.camera, Math.max(0,player.x-300), 0, player.x);
        const footY = number(saved.footY, 0, -600, 0); player.y = footY-player.h;
        player.grounded = Math.abs(footY) < 2 || platforms.some(p=>Math.abs(footY-p.y)<2 && player.x+player.w>p.x && player.x<p.x+p.w);
        if(player.grounded) player.y = (Math.abs(footY)<2 ? 0 : platforms.find(p=>Math.abs(footY-p.y)<2 && player.x+player.w>p.x && player.x<p.x+p.w).y)-player.h;
        loadedProgress = true;
        // A boss in a fight when the page closed returns when its gate is approached.
      }
    } catch (_) {}
    window.addEventListener('pagehide', () => saveProgress(true));
    window.addEventListener('beforeunload', () => saveProgress(true));
    function resize() {
      const rect = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * dpr); canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    window.addEventListener('resize', resize); resize();
    function normalizeKey(key) {
      key = key.toLowerCase();
      if (key === 'arrowleft') return 'a'; if (key === 'arrowright') return 'd';
      if (key === 'arrowup' || key === ' ') return key === ' ' ? 'f' : 'w';
      if (key === 'arrowdown') return 's'; return key;
    }
    function ladderNearby() { return ladders.find(ladder => Math.abs(player.x + player.w / 2 - (ladder.x + ladder.width / 2)) < 34 && player.y + player.h >= ladder.y - player.h && player.y <= 0); }
    function shoot() {
      if (playerClass === 'summoner') return;
      if (fireCooldown > 0 || reloadTimer > 0 || ammoInClip <= 0) return;
      const cooldown = {heavy:.42,arc:.42,rocket:.62,nova:.34,rapid:.13,sonic:.13,storm:.16,ember:.18,frost:.22,webcaster:.2,venom:.45};
      const velocity = {heavy:650,arc:790,rocket:530,nova:820,sonic:760,storm:810,frost:690,webcaster:680,venom:570};
      fireCooldown = cooldown[player.gun] || .24;
      bullets.push({ x: player.x + (player.facing > 0 ? 65 : -33), y: player.y + (player.crouching ? 13 : 20), vx: player.facing * (velocity[player.gun] || 720), damage: player.damage, life: 1.1 });
      ammoInClip--;
      playSound('shot', player.gun);
      if (ammoInClip === 0) { reloadTimer = 6; saveProgress(true); }
    }
    function currentSummonDef() { return summonDefs[player.summonType] || summonDefs.soldier; }
    function spawnSummonedSoldiers() {
      summonedSoldiers.length = 0;
      const offsets = [-68, -36, -4];
      const def = currentSummonDef();
      for (let i = 0; i < 3; i++) summonedSoldiers.push({ x: player.x + offsets[i], y: player.y, vx:0, vy:0, w:26, h:48, grounded:false, facing:player.facing, walkPhase:Math.random()*2, attackCooldown: .3 + i * .15, attackTimer:0, type:player.summonType, hp:60, maxHp:60, skillTimer:0 });
      window.currentSummonName = def.name;
    }
    function enemyInPlayerView(enemy, visibleWorld) {
      const margin = 120;
      return enemy.x + enemy.w >= camera - margin && enemy.x <= camera + visibleWorld + margin;
    }
    function updateSummonedSoldiers(dt, visibleWorld) {
      if (playerClass !== 'summoner') { summonedSoldiers.length = 0; return; }
      if (summonedSoldiers.length !== 3 || summonedSoldiers.some(s => s.type !== player.summonType)) spawnSummonedSoldiers();
      const def = currentSummonDef();
      for (let i = 0; i < summonedSoldiers.length; i++) {
        const soldier = summonedSoldiers[i];
        soldier.attackCooldown = Math.max(0, soldier.attackCooldown - dt);
        const target = enemies
          .filter(enemy => enemyInPlayerView(enemy, visibleWorld))
          .map(enemy => ({ enemy, d: Math.hypot((enemy.x + enemy.w / 2) - (soldier.x + soldier.w / 2), (enemy.y - enemy.h / 2) - (soldier.y + soldier.h / 2)) }))
          .sort((a,b) => a.d - b.d)[0]?.enemy || null;
        const anchorX = player.x - 44 - i * 34;
        const desiredX = target ? (target.x + target.w / 2 < soldier.x + soldier.w / 2 ? target.x + target.w + 8 : target.x - soldier.w - 8) : anchorX;
        const dx = desiredX - soldier.x;
        soldier.facing = target ? (target.x + target.w / 2 >= soldier.x + soldier.w / 2 ? 1 : -1) : player.facing;
        const speed = target ? def.speed : Math.max(180, def.speed - 25);
        if (Math.abs(dx) > 6) { soldier.vx += (Math.sign(dx) * speed - soldier.vx) * Math.min(1, dt * 8); soldier.walkPhase += dt * 10; }
        else soldier.vx *= Math.max(0, 1 - dt * 10);
        soldier.x += soldier.vx * dt;
        soldier.vy += 1550 * dt; soldier.y += soldier.vy * dt; soldier.grounded = false;
        const bottom = soldier.y + soldier.h;
        let landingTop = bottom >= 0 ? 0 : null;
        if (soldier.vy >= 0) for (const platform of platforms) {
          if (soldier.x + soldier.w > platform.x && soldier.x < platform.x + platform.w) {
            const oldBottom = bottom - soldier.vy * dt;
            if (oldBottom <= platform.y && bottom >= platform.y) landingTop = landingTop === null ? platform.y : Math.min(landingTop, platform.y);
          }
        }
        if (landingTop !== null && soldier.vy >= 0 && bottom >= landingTop) { soldier.y = landingTop - soldier.h; soldier.vy = 0; soldier.grounded = true; }
        if (soldier.y > 650) { soldier.x = anchorX; soldier.y = player.y; soldier.vy = 0; }
        if (target && soldier.attackCooldown <= 0) {
          const inRangeX = Math.abs((target.x + target.w / 2) - (soldier.x + soldier.w / 2)) < (def.range + target.w / 2);
          const overlapY = soldier.y < target.y && soldier.y + soldier.h > target.y - target.h;
          const closeEnough = def.range > 60 ? inRangeX : (soldier.facing > 0 ? (target.x - (soldier.x + soldier.w)) < def.range : (soldier.x - (target.x + target.w)) < def.range);
          if (closeEnough && overlapY && Math.abs(dx) < def.range + 120) {
            soldier.attackCooldown = def.cooldown;
            soldier.attackTimer = .22;
            const damage = def.damage + Math.floor(player.level * 1.5);
            if (def.range > 60) {
              bullets.push({ x: soldier.x + (soldier.facing > 0 ? 24 : 2), y: soldier.y + 20, vx: soldier.facing * (def.range > 180 ? 760 : 620), damage, life: 1.1, summon:true });
            } else {
              damageEnemy(target, damage);
            }
            playSound('swing');
          }
        }
        soldier.attackTimer = Math.max(0, (soldier.attackTimer || 0) - dt);
      }
    }
    function damageEnemy(enemy, damage) {
      if (!enemies.includes(enemy)) return;
      enemy.hp -= damage;
      playSound('hit', enemy.type);
      if (enemy.hp > 0) return;
      playSound(enemy.type === 'boss' ? 'bossKill' : 'kill', enemy.type);
      if (enemy.type === 'boss') { bossesDefeated[enemy.mapIndex] = true; bossRespawnTimers[enemy.mapIndex] = 50; bossShots.length = 0; }
      else if (enemy.spawnId && !mobRespawns.some(respawn => respawn.spawnId === enemy.spawnId)) mobRespawns.push({spawnId:enemy.spawnId,type:enemy.type,mapIndex:enemy.mapIndex,x:enemy.x,surfaceY:enemy.surfaceY,minX:enemy.minX,maxX:enemy.maxX,timer:7});
      enemies.splice(enemies.indexOf(enemy), 1);
      awardEnemyXP(enemy.reward.xp);
      coins.push({x:enemy.x+enemy.w/2,y:enemy.y-24,value:enemy.reward.coins,vx:(Math.random()-.5)*150,vy:-240,spin:Math.random()*6,life:12});
      saveProgress(true);
    }
    function meleeAttack() {
      if (fireCooldown > 0) return;
      fireCooldown = .48;
      player.attackTimer = .32;
      playSound('swing');
      const damage = GAME_MELEE_DAMAGE[player.meleeWeapon] || GAME_MELEE_DAMAGE['wood-sword'];
      const playerCenterX = player.x + player.w / 2;
      const visibleWorld = canvas.clientWidth / (canvas.clientHeight / 680);
      const target = enemies.filter(enemy => {
        if (!enemyInPlayerView(enemy, visibleWorld)) return false;
        const enemyCenterX = enemy.x + enemy.w / 2;
        const inFront = (enemyCenterX - playerCenterX) * player.facing > -player.w * .4;
        const edgeGap = player.facing > 0 ? enemy.x - (player.x + player.w) : player.x - (enemy.x + enemy.w);
        const verticalOverlap = player.y < enemy.y && player.y + player.h > enemy.y - enemy.h;
        return inFront && edgeGap < 115 && verticalOverlap;
      }).sort((a,b) => Math.abs(a.x+a.w/2-playerCenterX)-Math.abs(b.x+b.w/2-playerCenterX))[0];
      if (target) damageEnemy(target, damage);
    }
    function awardEnemyXP(amount) {
      player.xp += amount;
      while (player.xp >= player.xpToNext) {
        player.xp -= player.xpToNext; player.level++; player.xpToNext += Math.ceil(player.xpToNext / 2);
      }
    }
    function enemyTypeAt(x) {
      return GAME_MAPS[mapIndexAt(x)].enemy;
    }
    function addEnemyOnce(enemy) {
      if (enemy.spawnId && enemies.some(existing => existing.spawnId === enemy.spawnId)) return false;
      enemies.push(enemy); return true;
    }
    function makeEnemy(x, surfaceY, minX, maxX, forcedType, mapIndex = mapIndexAt(x), spawnId = '') {
      const type = forcedType || enemyTypeAt(x), data = GAME_ENEMIES[type], [width,height] = data.size;
      const bossMap = type === 'boss' ? GAME_MAPS[mapIndex] : null;
      const flying = bossMap ? !!bossMap.flying : !!data.flying;
      const y = surfaceY - (flying ? Math.floor(height * .72) : 0);
      const hp = bossMap ? bossMap.hp * 20 : data.hp * 40;
      return { type, mapIndex, spawnId, bossName:bossMap?.boss, bossPattern:bossMap?.pattern, bossInterval:bossMap?.interval, bossShots:bossMap?.shots || 0, reward:{xp:bossMap ? 1800 + mapIndex * 300 : data.xp,coins:bossMap ? 2500 + mapIndex * 700 : data.coins}, x, y, baseY:y, surfaceY, flying, w:width, h:height, minX, maxX, hp, maxHp:hp, speed:bossMap ? 36 + mapIndex * 2 : data.speed, direction:Math.random() < .5 ? -1 : 1, phase:Math.random() * 6, attackTimer:bossMap?.interval || 1.1, chargeTimer:0, jumpVelocity:0, diveTimer:0, slamPending:false };
    }
    function spawnMapMob(mapIndex, desiredX, forcedType, spawnId) {
      const mapStart = mapIndex * GAME_MAP_LENGTH, mapEnd = mapStart + GAME_MAP_LENGTH;
      const spawnX = Math.max(mapStart + 80, Math.min(mapEnd - 180, desiredX));
      const platform = platforms.find(candidate => candidate.x < spawnX + 70 && candidate.x + candidate.w > spawnX - 70);
      const x = platform ? Math.max(platform.x + 28, Math.min(platform.x + platform.w - 40, spawnX)) : spawnX;
      const surfaceY = platform ? platform.y : 0;
      const minX = platform ? platform.x + 25 : Math.max(mapStart + 20, x - 120);
      const maxX = platform ? platform.x + platform.w - 38 : Math.min(mapEnd - 60, x + 120);
      addEnemyOnce(makeEnemy(x, surfaceY, minX, Math.max(minX + 20, maxX), forcedType, mapIndex, spawnId));
    }
    function launchBossAttack(boss, shockwave = false) {
      const pattern = boss.bossPattern, targetX = player.x + player.w / 2, targetY = player.y + player.h / 2;
      const fromX = boss.x + boss.w / 2, fromY = boss.y - boss.h * .55;
      const aim = Math.atan2(targetY - fromY, targetX - fromX);
      const count = shockwave ? 2 : boss.bossShots;
      const spread = pattern === 'bat-volley' ? .48 : 0;
      const speed = pattern === 'web-shot' ? 190 : pattern === 'bone-shot' ? 360 : shockwave ? 280 : 270;
      playSound(shockwave ? 'bossSlam' : 'bossShot', pattern);
      for (let i = 0; i < count; i++) {
        const angle = shockwave ? (i === 0 ? 0 : Math.PI) : aim + (count < 2 ? 0 : (i / (count - 1) - .5) * spread);
        bossShots.push({x:fromX,y:fromY,vx:Math.cos(angle) * speed,vy:Math.sin(angle) * speed,damage:shockwave ? 22 : 18,life:5,mapIndex:boss.mapIndex,pattern});
      }
    }
    function performBossSkill(boss) {
      const pattern = boss.bossPattern;
      if (pattern === 'acid-floor' || pattern === 'spore-cloud') {
        playSound(pattern === 'acid-floor' ? 'bossAcid' : 'bossSpore');
        const targetX = Math.max(boss.minX, Math.min(boss.maxX, player.x + player.w / 2 + player.vx * .45));
        floorHazards.push({type:pattern === 'acid-floor' ? 'acid' : 'spores',x:targetX,y:pattern === 'acid-floor' ? 0 : -42,radius:pattern === 'acid-floor' ? 96 : 118,life:pattern === 'acid-floor' ? 8 : 6,tick:0,mapIndex:boss.mapIndex});
      } else if (pattern === 'claw-rush' || pattern === 'roll-charge' || pattern === 'speed-dash') {
        playSound('bossRush', pattern);
        boss.direction = player.x + player.w / 2 >= boss.x + boss.w / 2 ? 1 : -1;
        boss.chargeTimer = pattern === 'speed-dash' ? 1.1 : pattern === 'roll-charge' ? 1.2 : .8;
      } else if (pattern === 'sting-dive') {
        playSound('bossDive');
        boss.direction = player.x + player.w / 2 >= boss.x + boss.w / 2 ? 1 : -1;
        boss.diveTimer = 1.1;
      } else if (pattern === 'ground-slam') {
        playSound('bossSlam');
        if (boss.jumpVelocity === 0) { boss.jumpVelocity = -760; boss.slamPending = true; }
      } else if (pattern === 'bat-volley' || pattern === 'web-shot' || pattern === 'bone-shot') launchBossAttack(boss);
    }
    function hurtPlayer(incomingDamage = 20, sourceType = '') {
      if (player.invulnerable > 0) return;
      if (sourceType) playSound('mobAttack', sourceType);
      playSound('hurt');
      player.hp = Math.max(0, player.hp - Math.max(1, Math.round(incomingDamage * (1 - player.defense)))); player.vx = -player.facing * 230; player.vy = -310; player.grounded = false; player.invulnerable = 1;
      if (player.hp === 0) {
        let spawnX = Math.max(80, camera + 80);
        const blocked = platforms.find(platform => spawnX + player.w > platform.x && spawnX < platform.x + platform.w);
        if (blocked) spawnX = blocked.x + blocked.w + 16;
        player.x = spawnX;
        player.y = -player.h; player.vx = 0; player.vy = 0; player.hp = player.maxHp; player.invulnerable = 1.8;
      }
    }
    function nearVendor() {
      const mapIndex = mapIndexAt(player.x);
      if (mapIndex === 3) return Math.abs(player.x + player.w / 2 - batVendorX) < 110 ? 'bat' : null;
      if (mapIndex === 5) return Math.abs(player.x + player.w / 2 - spiderVendorX) < 110 ? 'spider' : null;
      return mapIndex === 0 && Math.abs(player.x + player.w / 2 - vendorX) < 95 ? 'snail' : null;
    }
    function bankWorldX(market) { return market === 'bat' ? batVendorX + 125 : market === 'spider' ? spiderVendorX + 125 : vendorX + 125; }
    function nearBank() {
      const mapIndex = mapIndexAt(player.x);
      const market = mapIndex === 3 ? 'bat' : mapIndex === 5 ? 'spider' : mapIndex === 0 ? 'snail' : null;
      return market && Math.abs(player.x + player.w / 2 - bankWorldX(market)) < 105 ? market : null;
    }
    const shopItems = GAME_SHOP_ITEMS;
    const characterNames = {runner:'Runner',guard:'Trail Guard',scout:'Quick Scout',medic:'Field Medic',ranger:'Night Ranger',shadow:'Shadow Runner',tech:'Signal Tech',vanguard:'Iron Vanguard',phantom:'Phantom',weaver:'Web Weaver',silkguard:'Silkguard'};
    const gunNames = {starter:'Starter Blaster',heavy:'Heavy Blaster',rapid:'Rapid Blaster',pulse:'Pulse Cannon',sonic:'Sonic Blaster',arc:'Arc Cannon',ember:'Ember Blaster',frost:'Frost Blaster',rocket:'Rocket Launcher',storm:'Storm Cannon',nova:'Nova Cannon',webcaster:'Web Caster',venom:'Venom Rifle'};
    const meleeNames = {'wood-sword':'Wooden Sword','bronze-sword':'Bronze Sword','iron-sword':'Iron Sword','steel-sword':'Steel Sword','flame-sword':'Flame Sword','crystal-sword':'Crystal Sword','shadow-blade':'Shadow Blade','dragon-sword':'Dragon Sword'};
    function shopItemAvailable(type, item) {
      if (!item || (item.class && item.class !== playerClass)) return false;
      const characterChoices = {
        snail:['guard','scout','medic'], bat:['ranger','shadow','tech'], spider:['weaver','silkguard','spiderPhantom']
      };
      const classChoices = {
        gunner:{snail:['heavy','rapid','pulse'],bat:['sonic','arc','ember'],spider:['webcaster','venom','spiderFrost']},
        fighter:{snail:['bronzeSword','ironSwordSnail','steelSwordSnail'],bat:['ironSword','steelSword','flameSword'],spider:['crystalSword','shadowBlade','dragonSword']},
        summoner:{snail:['summonWarden','summonArcher','summonMageSnail'],bat:['summonArcherBat','summonMage','summonKnight'],spider:['summonMageSpider','summonKnightSpider','summonAssassin']}
      };
      if (item.character) return characterChoices[item.market]?.includes(type) || false;
      return classChoices[playerClass]?.[item.market]?.includes(type) || false;
    }
    function shopItemOwned(type, item) {
      if (ownedShopItems.has(type)) return true;
      const equippedKey = item.summon ? 'summon' : item.character ? 'character' : item.gun ? 'gun' : item.melee ? 'melee' : null;
      if (!equippedKey) return false;
      return [...ownedShopItems].some(ownedId => shopItems[ownedId]?.[equippedKey] === item[equippedKey]);
    }
    function refreshShop() {
      document.getElementById('shopCoins').textContent = player.coins;
      const market = nearVendor() || activeMarket;
      document.querySelectorAll('[data-purchase]').forEach(button => {
        const type = button.dataset.purchase, item = shopItems[type];
        if (!item) { button.closest('.shop-item').hidden = true; button.disabled = true; return; }
        const visible = !shopPanel.hidden && item.market === market && shopItemAvailable(type, item);
        const row = button.closest('.shop-item'); row.hidden = !visible;
        const equipped = (item.character && item.character === player.character) || (item.gun && item.gun === player.gun) || (item.melee && item.melee === player.meleeWeapon) || (item.summon && item.summon === player.summonType);
        const owned = shopItemOwned(type, item);
        const shortfall = Math.max(0, item.price - player.coins);
        button.textContent = equipped ? 'Equipped' : owned ? 'Equip' : shortfall ? `Need ${shortfall} more` : `${item.price} coins`;
        button.disabled = !visible || equipped || (!owned && shortfall > 0);
      });
      document.querySelectorAll('[data-market-section], [data-shop-class]').forEach(section => {
        const classes = section.dataset.shopClass?.split(/[\s,]+/).filter(Boolean);
        section.hidden = (!!section.dataset.marketSection && section.dataset.marketSection !== activeMarket) || (!!classes?.length && !classes.includes(playerClass));
      });
    }
    function closeShop() { shopPanel.hidden = true; }
    function closeBank() { bankPanel.hidden = true; }
    function refreshBank() {
      document.getElementById('bankWallet').textContent = player.coins.toLocaleString();
      document.getElementById('bankBalance').textContent = player.bankCoins.toLocaleString();
    }
    function transferCoins(direction, all = false) {
      const input = document.getElementById('bankAmount');
      const message = document.getElementById('bankMessage');
      const requested = all ? (direction === 'deposit' ? player.coins : player.bankCoins) : Math.floor(Number(input.value));
      if (!Number.isSafeInteger(requested) || requested < 1) { message.textContent = 'Enter a coin amount of at least 1.'; return; }
      if (direction === 'deposit') {
        if (requested > player.coins) { message.textContent = 'You do not have that many wallet coins.'; return; }
        player.coins -= requested; player.bankCoins += requested;
      } else {
        if (requested > player.bankCoins) { message.textContent = 'You do not have that many bank coins.'; return; }
        player.bankCoins -= requested; player.coins += requested;
      }
      message.textContent = `${requested.toLocaleString()} coins ${direction === 'deposit' ? 'deposited' : 'withdrawn'}.`;
      input.value = '';
      refreshBank(); refreshShop(); saveProgress(true); playSound('coin');
    }
    function toggleBank() {
      const market = nearBank();
      if (bankPanel.hidden && market) { closeShop(); bankPanel.hidden = false; document.getElementById('bankMessage').textContent = ''; refreshBank(); keys.clear(); }
      else closeBank();
      playSound('shop');
    }
    function toggleShop() {
      const market = nearVendor();
      if (shopPanel.hidden && market) { closeBank(); activeMarket = market; shopPanel.hidden = false; document.getElementById('shopTitle').textContent = market === 'bat' ? 'Bat Cave Outfitter' : market === 'spider' ? 'Webbed Hollow Workshop' : 'Snail Supply'; keys.clear(); }
      else closeShop();
      playSound('shop');
      refreshShop();
    }
    function buyItem(type) {
      const item = shopItems[type];
      if (!item) return;
      const alreadyOwned = shopItemOwned(type, item);
      if (!shopItemAvailable(type, item) || (!alreadyOwned && player.coins < item.price)) return;
      if (!alreadyOwned) { player.coins -= item.price; ownedShopItems.add(type); playSound('buy', item.gun ? 'gun' : item.summon ? 'summon' : 'character'); }
      if (item.summon) {
        player.summonType = item.summon;
        spawnSummonedSoldiers();
      } else if (item.character) {
        const stats = GAME_CHARACTER_STATS[item.character] || GAME_CHARACTER_STATS.runner;
        player.character = item.character;
        player.defense = stats.defense;
        player.maxHp = 100 + stats.hp;
        player.hp = Math.min(player.maxHp, player.hp + stats.hp);
      }
      if (item.gun) { player.gun = item.gun; player.damage = GAME_GUN_DAMAGE[item.gun] || GAME_GUN_DAMAGE.starter; }
      if (item.melee) player.meleeWeapon = item.melee;
      refreshShop();
      saveProgress(true);
    }
    document.getElementById('shopClose').addEventListener('click', closeShop);
    document.getElementById('bankClose').addEventListener('click', closeBank);
    document.getElementById('bankDeposit').addEventListener('click', () => transferCoins('deposit'));
    document.getElementById('bankWithdraw').addEventListener('click', () => transferCoins('withdraw'));
    document.getElementById('bankDepositAll').addEventListener('click', () => transferCoins('deposit', true));
    document.getElementById('bankWithdrawAll').addEventListener('click', () => transferCoins('withdraw', true));
    document.querySelectorAll('[data-purchase]').forEach(button => button.addEventListener('click', () => buyItem(button.dataset.purchase)));
    function keyDown(e) {
      const key = normalizeKey(e.key);
      if (!['a','d','w','s','f','e','b'].includes(key)) return;
      if (e.target?.id === 'bankAmount') return;
      e.preventDefault();
      if (key === 'e') { if (!keys.has('e')) toggleShop(); keys.add('e'); return; }
      if (key === 'b') { if (!keys.has('b')) toggleBank(); keys.add('b'); return; }
      if (!shopPanel.hidden || !bankPanel.hidden) return;
      if (!keys.has(key) && (key === 'a' || key === 'd')) {
        const now = performance.now(); if (now - lastTap[key] < 300) runDirection = key === 'a' ? -1 : 1; lastTap[key] = now;
      }
      if (key === 'w' && !keys.has('w') && player.grounded && !ladderNearby()) { player.vy = -710; player.grounded = false; playSound('jump'); }
      if (key === 'f' && !keys.has('f')) {
        if (playerClass === 'fighter') meleeAttack();
        else if (playerClass === 'summoner') spawnSummonedSoldiers();
        else shoot();
      }
      keys.add(key);
    }
    function keyUp(e) {
      const key = normalizeKey(e.key); keys.delete(key);
      if (key === 'a' && runDirection === -1 || key === 'd' && runDirection === 1) runDirection = 0;
    }
    window.addEventListener('keydown', keyDown); window.addEventListener('keyup', keyUp);
    window.addEventListener('blur', () => { keys.clear(); runDirection = 0; });
    document.querySelectorAll('.touch button').forEach(button => {
      const key = button.dataset.key;
      const down = e => { e.preventDefault(); button.classList.add('on'); keyDown({ key, preventDefault() {} }); };
      const up = e => { e.preventDefault(); button.classList.remove('on'); keyUp({ key }); };
      button.addEventListener('pointerdown', down); button.addEventListener('pointerup', up); button.addEventListener('pointercancel', up); button.addEventListener('pointerleave', up);
    });
    function drawBackground(w, h, horizon, sx, biome) {
      const coast = biome === 1;
      const sky = ctx.createLinearGradient(0, 0, 0, horizon);
      const skyColors = [
        ['#73c9d5','#b8e69a','#e3f0a5'], ['#75d5e2','#b2edf0','#f8d89d'], ['#367a67','#9bcf83','#d9e99b'],
        ['#638fb7','#bde3f0','#f1fbff'], ['#d9ae4d','#f1d985','#fff4bd'], ['#17213a','#374957','#6d6573'],
        ['#201c37','#514768','#b394a0'], ['#315958','#6b8874','#d1ca86'], ['#5e3d43','#9c6961','#e3b87a'],
        ['#351f2e','#873c3d','#e57c4c']
      ][biome];
      sky.addColorStop(0, skyColors[0]); sky.addColorStop(.58, skyColors[1]); sky.addColorStop(1, skyColors[2]);
      ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = biome === 3 ? '#f4ffff' : biome === 4 ? '#ffc16c' : biome === 6 ? '#e4d2c8' : biome === 9 ? '#ff9a59' : '#fff0b3'; ctx.globalAlpha = .8; ctx.beginPath(); ctx.arc(w * .78, h * .19, (biome === 6 ? 39 : 32) * sx, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      // Soft clouds drift behind the scenery.
      for (let i = 0; i < 5; i++) {
        const x = ((i * 287 - camera * .08) % (w + 180 * sx) + w + 180 * sx) % (w + 180 * sx) - 80 * sx;
        const y = (70 + (i % 3) * 45) * sx; ctx.fillStyle = biome >= 5 ? '#8c88a477' : '#ffffffa8';
        ctx.beginPath(); ctx.ellipse(x, y, 42 * sx, 12 * sx, 0, 0, Math.PI * 2); ctx.ellipse(x - 20 * sx, y - 5 * sx, 18 * sx, 13 * sx, 0, 0, Math.PI * 2); ctx.ellipse(x + 8 * sx, y - 8 * sx, 22 * sx, 16 * sx, 0, 0, Math.PI * 2); ctx.fill();
      }
      if (coast) {
        const seaY = horizon - 170 * sx;
        ctx.fillStyle = '#53bdc4'; ctx.fillRect(0, seaY, w, horizon - seaY);
        ctx.fillStyle = '#319aa7'; ctx.beginPath(); ctx.moveTo(0, seaY + 16 * sx);
        for (let x = 0; x <= w + 20; x += 20 * sx) ctx.lineTo(x, seaY + (Math.sin(x / (65 * sx) + elapsed * 1.5) * 4 + 18) * sx);
        ctx.lineTo(w, horizon); ctx.lineTo(0, horizon); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#d6f4d9aa'; ctx.lineWidth = 2 * sx;
        for (let i = 0; i < 5; i++) { const y = seaY + (35 + i * 23) * sx; ctx.beginPath(); ctx.moveTo((i * 133 - camera * .15) % w, y); ctx.lineTo(w, y + 3 * sx); ctx.stroke(); }
        // Palm silhouettes mark the new shore biome.
        for (let i = 0; i < 4; i++) {
          const x = ((i * 330 - camera * .22) % (w + 200 * sx) + w + 200 * sx) % (w + 200 * sx) - 80 * sx, base = seaY + 10 * sx;
          ctx.strokeStyle = '#527953'; ctx.lineWidth = 8 * sx; ctx.beginPath(); ctx.moveTo(x, base); ctx.quadraticCurveTo(x + 8 * sx, base - 44 * sx, x - 3 * sx, base - 82 * sx); ctx.stroke();
          ctx.strokeStyle = '#356e4c'; ctx.lineWidth = 5 * sx;
          for (let j = 0; j < 5; j++) { const a = (j / 5) * Math.PI - Math.PI * .1; ctx.beginPath(); ctx.moveTo(x - 3 * sx, base - 82 * sx); ctx.quadraticCurveTo(x + Math.cos(a) * 30 * sx, base - (92 + Math.sin(a) * 25) * sx, x + Math.cos(a) * 48 * sx, base - (82 + Math.sin(a) * 14) * sx); ctx.stroke(); }
        }
      } else if (biome === 0) {
        // Rolling green hills and oversized snails make the opening area feel like a snail meadow.
        ctx.fillStyle = '#7bbb65'; ctx.beginPath(); ctx.moveTo(0, horizon);
        for (let x = 0; x <= w + 20; x += 20 * sx) ctx.lineTo(x, horizon - (44 + Math.sin((x / sx + camera * .2) / 180) * 30) * sx);
        ctx.lineTo(w, horizon); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#559456'; ctx.beginPath(); ctx.moveTo(0, horizon);
        for (let x = 0; x <= w + 20; x += 20 * sx) ctx.lineTo(x, horizon - (20 + Math.sin((x / sx + camera * .12) / 250 + 1) * 19) * sx);
        ctx.lineTo(w, horizon); ctx.closePath(); ctx.fill();
        const start = Math.floor(camera * .18 / 440) * 440;
        for (let worldX = start; worldX < camera * .18 + w / sx + 440; worldX += 440) {
          const x = (worldX - camera * .18) * sx, base = horizon - 7 * sx;
          ctx.fillStyle = '#4d8050'; ctx.beginPath(); ctx.ellipse(x, base - 17 * sx, 47 * sx, 19 * sx, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#a5a665'; ctx.beginPath(); ctx.arc(x - 8 * sx, base - 43 * sx, 27 * sx, Math.PI, Math.PI * 2); ctx.lineTo(x + 18 * sx, base - 13 * sx); ctx.lineTo(x - 34 * sx, base - 13 * sx); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = '#73794e'; ctx.lineWidth = 3 * sx; ctx.beginPath(); ctx.arc(x - 8 * sx, base - 43 * sx, 15 * sx, 0, Math.PI * 2); ctx.arc(x - 8 * sx, base - 43 * sx, 7 * sx, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = '#4d8050'; ctx.lineWidth = 4 * sx; ctx.beginPath(); ctx.moveTo(x + 27 * sx, base - 18 * sx); ctx.lineTo(x + 31 * sx, base - 38 * sx); ctx.lineTo(x + 38 * sx, base - 40 * sx); ctx.moveTo(x + 30 * sx, base - 34 * sx); ctx.lineTo(x + 24 * sx, base - 39 * sx); ctx.stroke();
          ctx.fillStyle = '#fff4d0'; ctx.beginPath(); ctx.arc(x + 38 * sx, base - 40 * sx, 3 * sx, 0, Math.PI * 2); ctx.arc(x + 24 * sx, base - 39 * sx, 3 * sx, 0, Math.PI * 2); ctx.fill();
        }
      } else if (biome === 2) {
        ctx.fillStyle = '#477957'; ctx.beginPath(); ctx.moveTo(0, horizon);
        for (let x = 0; x <= w + 20; x += 20 * sx) ctx.lineTo(x, horizon - (65 + Math.sin((x / sx + camera * .18) / 210) * 28) * sx);
        ctx.lineTo(w, horizon); ctx.closePath(); ctx.fill();
        for (let i = 0; i < 8; i++) {
          const x = ((i * 190 - camera * .28) % (w + 200 * sx) + w + 200 * sx) % (w + 200 * sx) - 80 * sx, base = horizon - (i % 3) * 20 * sx;
          ctx.fillStyle = i % 2 ? '#27563e' : '#326b48'; ctx.fillRect(x - 7 * sx, base - 70 * sx, 14 * sx, 75 * sx);
          for (let layer = 0; layer < 3; layer++) { const y = base - (54 - layer * 21) * sx; ctx.beginPath(); ctx.moveTo(x, y - 26 * sx); ctx.lineTo(x - (25 - layer * 4) * sx, y + 10 * sx); ctx.lineTo(x + (25 - layer * 4) * sx, y + 10 * sx); ctx.closePath(); ctx.fill(); }
        }
      } else if (biome === 3) {
        ctx.fillStyle = '#8db9d1'; ctx.beginPath(); ctx.moveTo(0, horizon);
        for (let x = 0; x <= w + 40; x += 40 * sx) ctx.lineTo(x, horizon - (100 + Math.sin((x / sx + camera * .12) / 260) * 48) * sx);
        ctx.lineTo(w, horizon); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#eefaff'; ctx.beginPath(); ctx.moveTo(0, horizon);
        for (let x = 0; x <= w + 40; x += 40 * sx) { const peak = horizon - (100 + Math.sin((x / sx + camera * .12) / 260) * 48) * sx; ctx.lineTo(x, peak); ctx.lineTo(x + 18 * sx, peak + 30 * sx); }
        ctx.lineTo(w, horizon); ctx.closePath(); ctx.fill();
      } else if (biome === 5) {
        ctx.fillStyle = '#263a43'; ctx.beginPath(); ctx.moveTo(0,horizon);
        for (let x=0;x<=w+30;x+=30*sx) ctx.lineTo(x,horizon-(80+Math.sin((x/sx+camera*.14)/170)*28)*sx);
        ctx.lineTo(w,horizon);ctx.closePath();ctx.fill();
        for(let i=0;i<9;i++){const x=((i*171-camera*.22)%(w+160*sx)+w+160*sx)%(w+160*sx)-60*sx;ctx.fillStyle='#172a35';ctx.beginPath();ctx.moveTo(x-26*sx,0);ctx.lineTo(x,42*sx);ctx.lineTo(x+23*sx,0);ctx.fill();ctx.strokeStyle='#b7c8ba88';ctx.lineWidth=2*sx;ctx.beginPath();ctx.moveTo(x-30*sx,horizon-45*sx);ctx.lineTo(x,horizon-72*sx);ctx.lineTo(x+30*sx,horizon-43*sx);ctx.stroke();}
      } else if (biome === 6) {
        ctx.fillStyle='#3d3652';ctx.beginPath();ctx.moveTo(0,horizon);for(let x=0;x<=w+30;x+=30*sx)ctx.lineTo(x,horizon-(70+Math.sin((x/sx+camera*.12)/190)*25)*sx);ctx.lineTo(w,horizon);ctx.closePath();ctx.fill();
        for(let i=0;i<8;i++){const x=((i*190-camera*.25)%(w+180*sx)+w+180*sx)%(w+180*sx)-60*sx, base=horizon-(i%2)*12*sx;ctx.fillStyle='#2b2b40';ctx.fillRect(x-4*sx,base-85*sx,8*sx,90*sx);ctx.beginPath();ctx.arc(x,base-76*sx,18*sx,Math.PI,Math.PI*2);ctx.fill();ctx.fillStyle='#b5a678';ctx.fillRect(x-20*sx,base-19*sx,40*sx,16*sx);ctx.fillRect(x-15*sx,base-28*sx,30*sx,9*sx);}
      } else if (biome === 7) {
        ctx.fillStyle='#426b58';ctx.beginPath();ctx.moveTo(0,horizon);for(let x=0;x<=w+30;x+=30*sx)ctx.lineTo(x,horizon-(65+Math.sin((x/sx+camera*.12)/180)*24)*sx);ctx.lineTo(w,horizon);ctx.closePath();ctx.fill();
        for(let i=0;i<8;i++){const x=((i*185-camera*.2)%(w+180*sx)+w+180*sx)%(w+180*sx)-60*sx, mh=(35+i%3*12)*sx;ctx.fillStyle='#d48668';ctx.beginPath();ctx.ellipse(x,horizon-53*sx-mh/3,24*sx,21*sx,0,Math.PI,Math.PI*2);ctx.fill();ctx.fillRect(x-16*sx,horizon-53*sx-mh/3,32*sx,mh);ctx.fillStyle='#ffe0a0';for(let j=0;j<3;j++){ctx.beginPath();ctx.arc(x+(j-1)*11*sx,horizon-58*sx-mh/3,3*sx,0,Math.PI*2);ctx.fill();}}
      } else if (biome === 8) {
        ctx.fillStyle='#76534c';ctx.beginPath();ctx.moveTo(0,horizon);for(let x=0;x<=w+40;x+=40*sx)ctx.lineTo(x,horizon-(95+Math.sin((x/sx+camera*.1)/210)*32)*sx);ctx.lineTo(w,horizon);ctx.closePath();ctx.fill();
        for(let i=0;i<7;i++){const x=((i*215-camera*.18)%(w+200*sx)+w+200*sx)%(w+200*sx)-70*sx, ht=(70+i%3*22)*sx;ctx.fillStyle='#66504e';ctx.fillRect(x-12*sx,horizon-ht,24*sx,ht);ctx.fillRect(x-20*sx,horizon-ht-8*sx,40*sx,10*sx);ctx.fillStyle='#9c7863';ctx.fillRect(x-7*sx,horizon-ht+12*sx,4*sx,ht-15*sx);}
      } else if (biome === 9) {
        ctx.fillStyle='#713b40';ctx.beginPath();ctx.moveTo(0,horizon);for(let x=0;x<=w+35;x+=35*sx)ctx.lineTo(x,horizon-(115+Math.sin((x/sx+camera*.1)/200)*38)*sx);ctx.lineTo(w,horizon);ctx.closePath();ctx.fill();
        ctx.fillStyle='#f18b4e';for(let i=0;i<7;i++){const x=((i*210-camera*.16)%(w+190*sx)+w+190*sx)%(w+190*sx)-60*sx;ctx.beginPath();ctx.ellipse(x,horizon-4*sx,36*sx,7*sx,0,0,Math.PI*2);ctx.fill();ctx.fillRect(x-25*sx,horizon-4*sx,50*sx,12*sx);}
      } else {
        ctx.fillStyle = '#c4a249'; ctx.beginPath(); ctx.moveTo(0, horizon);
        for (let x = 0; x <= w + 30; x += 30 * sx) ctx.lineTo(x, horizon - (58 + Math.sin((x / sx + camera * .16) / 190) * 32) * sx);
        ctx.lineTo(w, horizon); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#8f9b58'; ctx.beginPath(); ctx.moveTo(0, horizon);
        for (let x = 0; x <= w + 30; x += 30 * sx) ctx.lineTo(x, horizon - (24 + Math.sin((x / sx + camera * .12) / 240 + 1) * 16) * sx);
        ctx.lineTo(w, horizon); ctx.closePath(); ctx.fill();
        for (let i = 0; i < 12; i++) {
          const x = ((i * 127 - camera * .2) % (w + 140 * sx) + w + 140 * sx) % (w + 140 * sx) - 50 * sx, flowerY = horizon - (20 + i % 4 * 12) * sx;
          ctx.strokeStyle = '#52774a'; ctx.lineWidth = 3 * sx; ctx.beginPath(); ctx.moveTo(x, horizon - 5 * sx); ctx.lineTo(x, flowerY); ctx.stroke();
          ctx.fillStyle = i % 2 ? '#f6bb55' : '#f28fbd';
          for (let petal = 0; petal < 5; petal++) { const angle = petal * Math.PI * 2 / 5; ctx.beginPath(); ctx.arc(x + Math.cos(angle) * 7 * sx, flowerY + Math.sin(angle) * 7 * sx, 5 * sx, 0, Math.PI * 2); ctx.fill(); }
          ctx.fillStyle = '#ffe883'; ctx.beginPath(); ctx.arc(x, flowerY, 4 * sx, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    function drawGround(w, h, sx, sy, horizon, biome) {
      const palettes = [
        { dirt:'#446343', top:'#59bd76', light:'#91df86', block:'#526a4c', face:'#6e8756', seam:'#344b38' },
        { dirt:'#aa8056', top:'#dfc26d', light:'#fff0a1', block:'#987351', face:'#b99165', seam:'#72583e' },
        { dirt:'#304e3b', top:'#4c9455', light:'#92cb64', block:'#3b6343', face:'#527e4b', seam:'#274233' },
        { dirt:'#71889a', top:'#b4e4ed', light:'#eefcff', block:'#657d98', face:'#839ab2', seam:'#40556b' },
        { dirt:'#725146', top:'#e5bf68', light:'#fff2a7', block:'#745a66', face:'#936d76', seam:'#593f51' },
        { dirt:'#352f42', top:'#68856d', light:'#a9c17a', block:'#4c4559', face:'#63566c', seam:'#292b3a' },
        { dirt:'#292c35', top:'#66706a', light:'#bdcba1', block:'#404750', face:'#59616b', seam:'#252b30' },
        { dirt:'#342c3e', top:'#8e7c88', light:'#d9c2b5', block:'#51445a', face:'#6e5d75', seam:'#302a3a' },
        { dirt:'#40534b', top:'#8b9870', light:'#d2cf8a', block:'#586253', face:'#748064', seam:'#35443e' },
        { dirt:'#594344', top:'#b18b69', light:'#e4c38b', block:'#705857', face:'#937467', seam:'#49393d' },
        { dirt:'#482d32', top:'#b85f49', light:'#ffb660', block:'#653e43', face:'#8d4c48', seam:'#3c262f' }
      ][biome];
      ctx.fillStyle = palettes.dirt; ctx.fillRect(0, horizon, w, h - horizon);
      ctx.fillStyle = palettes.top; ctx.fillRect(0, horizon - 7 * sy, w, 9 * sy);
      ctx.fillStyle = palettes.light; ctx.fillRect(0, horizon - 7 * sy, w, 2 * sy);
      const tileW = 42 * sx, tileH = 30 * sy, offset = -((camera * sx) % tileW);
      ctx.strokeStyle = palettes.seam + '88'; ctx.lineWidth = Math.max(1, sx);
      for (let row = 0; row * tileH < h - horizon; row++) {
        const y = horizon + row * tileH;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
        const rowOffset = offset + (row % 2 ? tileW / 2 : 0);
        for (let x = rowOffset; x < w; x += tileW) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + tileH); ctx.stroke(); }
      }
      for (const platform of platforms) {
        const x = (platform.x - camera) * sx, y = horizon + platform.y * sy, pw = platform.w * sx, ph = platform.height * sy;
        if (x + pw < 0 || x > w) continue;
        ctx.fillStyle = palettes.block; ctx.fillRect(x, y, pw, ph);
        ctx.fillStyle = palettes.face; ctx.fillRect(x + 3 * sx, y + 8 * sy, Math.max(0, pw - 6 * sx), Math.max(0, ph - 8 * sy));
        ctx.strokeStyle = palettes.seam; ctx.lineWidth = Math.max(1, sx);
        for (let bx = x + 42 * sx; bx < x + pw; bx += 42 * sx) { ctx.beginPath(); ctx.moveTo(bx, y); ctx.lineTo(bx, y + ph); ctx.stroke(); }
        ctx.beginPath(); ctx.moveTo(x, y + ph / 2); ctx.lineTo(x + pw, y + ph / 2); ctx.stroke();
        ctx.fillStyle = palettes.top; ctx.fillRect(x - 3 * sx, y - 6 * sy, pw + 6 * sx, 8 * sy);
        ctx.fillStyle = palettes.light; ctx.fillRect(x - 3 * sx, y - 6 * sy, pw + 6 * sx, 2 * sy);
      }
      if (camera < 30) {
        const edgeX = -camera * sx;
        ctx.fillStyle = palettes.block; ctx.fillRect(edgeX, horizon - 138 * sy, 16 * sx, 138 * sy);
        ctx.fillStyle = palettes.top; ctx.fillRect(edgeX - 4 * sx, horizon - 142 * sy, 24 * sx, 8 * sy);
        ctx.fillStyle = palettes.seam; ctx.fillRect(edgeX + 1 * sx, horizon - 95 * sy, 14 * sx, 2 * sy);
      }
      // Ladders connect the main floating platforms to the ground.
      for (const ladder of ladders) {
        const x = (ladder.x - camera) * sx, center = x + ladder.width * sx / 2, top = horizon + ladder.y * sy;
        if (x + ladder.width * sx < -30 || x > w + 30) continue;
        ctx.strokeStyle = '#8b6848'; ctx.lineWidth = 7 * sx; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(center - 9 * sx, horizon); ctx.lineTo(center - 9 * sx, top + 4 * sy); ctx.moveTo(center + 9 * sx, horizon); ctx.lineTo(center + 9 * sx, top + 4 * sy); ctx.stroke();
        ctx.strokeStyle = '#f0c27c'; ctx.lineWidth = 4 * sx;
        for (let rungY = top + 8 * sy; rungY < horizon - 3; rungY += 22 * sy) { ctx.beginPath(); ctx.moveTo(center - 10 * sx, rungY); ctx.lineTo(center + 10 * sx, rungY); ctx.stroke(); }
      }
    }
    function drawRunner(sx, sy, horizon) {
      const screenX = (player.x - camera) * sx, footY = horizon + (player.y + player.h) * sy;
      const playerSprite = ({guard:guardSprite,scout:scoutSprite,medic:medicSprite,ranger:rangerSprite,shadow:shadowSprite,tech:techSprite,vanguard:vanguardSprite,phantom:phantomSprite,weaver:weaverSprite,silkguard:silkguardSprite})[player.character] || runnerSprite;
      const heldGun = gunSprites[player.gun] || gunSprites.starter;
      ctx.save(); ctx.translate(screenX + 16 * sx, footY); ctx.scale(player.facing * sx, sy);
      const moving = player.grounded && Math.abs(player.vx) > 28 && !player.crouching;
      const swing = moving ? Math.sin(player.walkPhase) * 11 : 0;
      ctx.globalAlpha = player.grounded ? .23 : .12; ctx.fillStyle = '#101522'; ctx.beginPath(); ctx.ellipse(0, 2, player.crouching ? 28 : 19, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      if (player.crouching) {
        ctx.strokeStyle = '#343b46'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-7, -9); ctx.lineTo(-14, -2); ctx.lineTo(-22, -2); ctx.moveTo(7, -9); ctx.lineTo(13, -2); ctx.lineTo(21, -2); ctx.stroke();
        if (playerSprite.complete && playerSprite.naturalWidth) ctx.drawImage(playerSprite, -16, -34, 32, 34);
        ctx.strokeStyle = '#343b46'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(9, -24); ctx.lineTo(22, -22); ctx.stroke();
        if (playerClass === 'gunner' && heldGun.complete && heldGun.naturalWidth) ctx.drawImage(heldGun, 18, -29, 30, 17);
      } else {
        ctx.strokeStyle = '#343b46'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath();
        ctx.moveTo(-7, -18); ctx.lineTo(-9 + swing * .55, -9); ctx.lineTo(-11 + swing, -2);
        ctx.moveTo(7, -18); ctx.lineTo(9 - swing * .55, -9); ctx.lineTo(11 - swing, -2); ctx.stroke();
        ctx.fillStyle = '#303640'; ctx.beginPath(); ctx.ellipse(-13 + swing, -1, 5, 2, 0, 0, Math.PI*2); ctx.ellipse(13 - swing, -1, 5, 2, 0, 0, Math.PI*2); ctx.fill();
        ctx.strokeStyle = '#343b46'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-12, -43); ctx.lineTo(-16 - swing * .65, -32); ctx.moveTo(11, -42); ctx.lineTo(19, -34); ctx.stroke();
        if (playerSprite.complete && playerSprite.naturalWidth) ctx.drawImage(playerSprite, -21, -70, 42, 70);
        ctx.fillStyle = '#f1c49e'; ctx.beginPath(); ctx.arc(19, -34, 2.5, 0, Math.PI*2); ctx.fill();
        if (playerClass === 'gunner' && heldGun.complete && heldGun.naturalWidth) ctx.drawImage(heldGun, 18, -43, 34, 20);
      }
      if (playerClass === 'fighter') drawMeleeWeapon();
      ctx.restore();
      const username = String(window.PLAYER_USERNAME || 'Player').slice(0,24);
      const labelX = screenX + 16 * sx, labelY = footY + 9 * sy;
      ctx.save(); ctx.font = `bold ${12 * sx}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      const labelWidth = ctx.measureText(username).width + 12 * sx;
      ctx.fillStyle = '#101522d9'; ctx.fillRect(labelX - labelWidth / 2, labelY, labelWidth, 18 * sy);
      ctx.strokeStyle = '#ffffff55'; ctx.lineWidth = Math.max(1, sx); ctx.strokeRect(labelX - labelWidth / 2, labelY, labelWidth, 18 * sy);
      ctx.fillStyle = '#fff3be'; ctx.fillText(username, labelX, labelY + 2 * sy); ctx.restore();
    }
    function drawMeleeWeapon(weapon = player.meleeWeapon, attackTimer = player.attackTimer) {
      const progress = attackTimer > 0 ? 1 - attackTimer / .32 : 0;
      ctx.save(); ctx.translate(17, -39); ctx.rotate(attackTimer > 0 ? -1.05 + progress * 2.1 : -.18);
      const lengths = {'wood-sword':70,'bronze-sword':74,'iron-sword':78,'steel-sword':82,'flame-sword':86,'crystal-sword':88,'shadow-blade':92,'dragon-sword':98};
      const colors = {'wood-sword':'#bd854d','bronze-sword':'#d69a58','iron-sword':'#cbd5df','steel-sword':'#dce8f0','flame-sword':'#ff7043','crystal-sword':'#98e5e9','shadow-blade':'#a888ec','dragon-sword':'#df5654'};
      const length = lengths[weapon] || 62, half = weapon === 'dragon-sword' ? 8 : 6;
      const blade = colors[weapon] || '#d5e2e8';
      if (weapon === 'flame-sword' || weapon === 'crystal-sword') { ctx.shadowColor = blade; ctx.shadowBlur = 12; }
      ctx.strokeStyle = '#61452f'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 3); ctx.lineTo(0, -10); ctx.stroke();
      ctx.fillStyle = blade; ctx.strokeStyle = '#364653'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-half, -9); ctx.lineTo(-half * .72, -length + 14); ctx.lineTo(0, -length); ctx.lineTo(half * .72, -length + 14); ctx.lineTo(half, -9); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = weapon === 'shadow-blade' ? '#d5c1ff' : '#f2d47c'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-11, -8); ctx.lineTo(11, -8); ctx.stroke();
      ctx.fillStyle = '#66452d'; ctx.beginPath(); ctx.arc(0, 1, 4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    function drawRemotePlayers(sx, sy, horizon, w) {
      const currentWorld = mapIndexAt(player.x);
      const spriteFor = {guard:guardSprite,scout:scoutSprite,medic:medicSprite,ranger:rangerSprite,shadow:shadowSprite,tech:techSprite,vanguard:vanguardSprite,phantom:phantomSprite,weaver:weaverSprite,silkguard:silkguardSprite};
      const summonDefFor = type => (window.GAME_SUMMONS || summonDefs)[type] || (window.GAME_SUMMONS || summonDefs).soldier;
      for (const other of window.remotePlayers?.values?.() || []) {
        if (other.world !== currentWorld || !Number.isFinite(other.x) || !Number.isFinite(other.y)) continue;
        const screenX = (other.x - camera) * sx, footY = horizon + (other.y + player.h) * sy;
        if (screenX < -100 || screenX > w + 100) continue;
        const sprite = spriteFor[other.character] || runnerSprite;
        ctx.save(); ctx.globalAlpha = .86; ctx.translate(screenX + 16 * sx, footY); ctx.scale((other.facing === -1 ? -1 : 1) * sx, sy);
        if (sprite.complete && sprite.naturalWidth) ctx.drawImage(sprite, -21, -70, 42, 70);
        else { ctx.fillStyle = '#86d9ff'; ctx.fillRect(-14, -48, 28, 48); }
        if (other.playerClass === 'fighter') drawMeleeWeapon(other.weapon || 'wood-sword');
        else if (other.playerClass !== 'summoner') {
          const otherGun = gunSprites[other.weapon] || gunSprites.starter;
          if (otherGun.complete && otherGun.naturalWidth) ctx.drawImage(otherGun, 18, -43, 34, 20);
          else { ctx.fillStyle = '#ffe184'; ctx.fillRect(18, -43, 28, 13); }
        }
        ctx.restore();
        if (other.playerClass === 'summoner') {
          const def = summonDefFor(other.weapon);
          const offsets = [-68, -36, -4];
          for (let i = 0; i < 3; i++) {
            const sX = (other.x + offsets[i] - camera) * sx, sFoot = horizon + (other.y + player.h) * sy;
            if (sX < -120 || sX > w + 120) continue;
            ctx.save(); ctx.globalAlpha = .82; ctx.translate(sX + 13 * sx, sFoot); ctx.scale((other.facing === -1 ? -1 : 1) * sx, sy);
            ctx.fillStyle = def.color; ctx.fillRect(-12, -42, 24, 42);
            ctx.fillStyle = def.head; ctx.fillRect(-8, -54, 16, 14);
            ctx.fillStyle = '#2f3e52'; ctx.fillRect(-14, -28, 28, 6);
            ctx.restore();
          }
        }
        const username = String(other.username || 'Player').slice(0,24), labelX = screenX + 16 * sx, labelY = footY + 9 * sy;
        ctx.save(); ctx.font = `bold ${12 * sx}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        const labelWidth = ctx.measureText(username).width + 12 * sx;
        ctx.fillStyle = '#101522e8'; ctx.fillRect(labelX - labelWidth/2, labelY, labelWidth, 18 * sy);
        ctx.fillStyle = '#a9e2ff'; ctx.fillText(username, labelX, labelY + 2 * sy); ctx.restore();
      }
    }
    function frame(time) {
      const dt = Math.min((time - lastTime) / 1000 || 0, .032); lastTime = time; elapsed += dt; fireCooldown = Math.max(0, fireCooldown - dt); player.attackTimer = Math.max(0, player.attackTimer - dt); player.invulnerable = Math.max(0, player.invulnerable - dt);
      if (reloadTimer > 0) { reloadTimer = Math.max(0, reloadTimer - dt); if (reloadTimer === 0) ammoInClip = 10; }
      const w = canvas.clientWidth, h = canvas.clientHeight, sx = h / 680, sy = sx, visibleWorld = w / sx, horizon = h * .76;
      const previousX = player.x, oldBottom = player.y + player.h, oldHeight = player.h;
      const oldGrounded = player.grounded, ladder = ladderNearby();
      const standingPlatform = oldGrounded && platforms.find(platform => Math.abs(oldBottom - platform.y) < 2 && player.x + player.w > platform.x && player.x < platform.x + platform.w);
      const droppingThrough = keys.has('s') && standingPlatform;
      const wantsClimb = ladder && (keys.has('w') || keys.has('s')) && !droppingThrough;
      player.crouching = keys.has('s') && oldGrounded && !wantsClimb && !droppingThrough; player.h = player.crouching ? 34 : 54;
      if (player.h !== oldHeight && oldGrounded) player.y = oldBottom - player.h;
      if (droppingThrough) { dropThroughPlatform = standingPlatform; player.grounded = false; player.vy = Math.max(player.vy, 75); player.y += 3; }
      const direction = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0);
      if (direction) player.facing = direction;
      const movementBonus = GAME_CHARACTER_STATS[player.character].speed;
      const sprint = runDirection !== 0 && direction === runDirection, speed = player.crouching ? 110 : sprint ? 510 + movementBonus : 285 + movementBonus;
      if (wantsClimb) {
        player.x = ladder.x + ladder.width / 2 - player.w / 2; player.vx = 0;
        player.vy = keys.has('w') ? -230 : 230; player.y += player.vy * dt; player.grounded = false;
        const topStand = ladder.y - player.h, bottomStand = -player.h;
        if (keys.has('w') && player.y <= topStand) { player.y = topStand; player.vy = 0; player.grounded = true; }
        if (keys.has('s') && player.y >= bottomStand) { player.y = bottomStand; player.vy = 0; player.grounded = true; }
      } else {
        player.vx += (direction * speed - player.vx) * Math.min(1, dt * (direction ? 12 : 16)); player.x += player.vx * dt;
        if (player.x < 0) { player.x = 0; player.vx = Math.max(0, player.vx); }
        if (Math.abs(player.vx) > 28) player.walkPhase += dt * (sprint ? 18 : 11);
        player.vy += 1550 * dt; player.y += player.vy * dt; player.grounded = false;
        const bottom = player.y + player.h;
        let landingTop = oldBottom <= 0 && bottom >= 0 ? 0 : null;
        if (player.vy >= 0) for (const platform of platforms) {
          if (platform === dropThroughPlatform) continue;
          if (oldBottom <= platform.y && bottom >= platform.y && player.x + player.w > platform.x && player.x < platform.x + platform.w) {
            if (landingTop === null || platform.y < landingTop) landingTop = platform.y;
          }
        }
        if (dropThroughPlatform && player.y > dropThroughPlatform.y + dropThroughPlatform.height) dropThroughPlatform = null;
        if (landingTop !== null && player.vy >= 0) { player.y = landingTop - player.h; player.vy = 0; player.grounded = true; }
        for (const platform of platforms) {
          const overlapsX = player.x + player.w > platform.x && player.x < platform.x + platform.w;
          const platformBottom = platform.y + platform.height;
          const overlapsBody = player.y + player.h > platform.y + 2 && player.y < platformBottom;
          if (!overlapsX || !overlapsBody) continue;
          if (player.vx > 0 && previousX + player.w <= platform.x + 2) { player.x = platform.x - player.w; player.vx = 0; }
          else if (player.vx < 0 && previousX >= platform.x + platform.w - 2) { player.x = platform.x + platform.w; player.vx = 0; }
        }
      }
      if (player.y > 650) { player.x = Math.max(80, camera + 80); player.y = -player.h; player.vy = 0; player.invulnerable = 1.2; }
      const activeMapIndex = mapIndexAt(player.x), activeGateX = (activeMapIndex + 1) * GAME_MAP_LENGTH;
      if (!bossesDefeated[activeMapIndex] && player.x + player.w > activeGateX) { player.x = activeGateX - player.w; player.vx = 0; }
      camera += (Math.max(0, player.x - visibleWorld * .36) - camera) * Math.min(1, dt * 4);

      const mapIndex = mapIndexAt(player.x), gateX = (mapIndex + 1) * GAME_MAP_LENGTH;
      if (!mapMobsCreated[mapIndex]) {
        const mapStart = mapIndex * GAME_MAP_LENGTH;
        const spawnBase = loadedProgress && mapIndex === loadedMapIndex ? player.x : mapStart;
        for (let slot = 0; slot < 7; slot++) spawnMapMob(mapIndex, Math.max(mapStart+420,spawnBase + 420 + slot * 650), undefined, `map-${mapIndex}-route-${slot}`);
        for (let groundSlot = 0; groundSlot < 4; groundSlot++) {
          const offset = [500,1650,2950,4250][groundSlot];
          const x = loadedProgress && mapIndex === loadedMapIndex ? Math.max(mapStart+offset,player.x+offset-500) : mapStart + offset;
          addEnemyOnce(makeEnemy(x, 0, Math.max(mapStart + 20, x - 130), Math.min(gateX - 60, x + 130), undefined, mapIndex, `map-${mapIndex}-ground-${groundSlot}`));
        }
        mapMobsCreated[mapIndex] = true;
      }
      for (let i = mobRespawns.length - 1; i >= 0; i--) {
        const respawn = mobRespawns[i]; respawn.timer -= dt;
        const nearbyAgain = respawn.x >= camera - 120 && respawn.x <= camera + visibleWorld + 180;
        if (respawn.timer <= 0 && nearbyAgain) {
          addEnemyOnce(makeEnemy(respawn.x, respawn.surfaceY, respawn.minX, respawn.maxX, respawn.type, respawn.mapIndex, respawn.spawnId));
          mobRespawns.splice(i, 1);
        }
      }
      for (let i = 0; i < bossRespawnTimers.length; i++) {
        if (bossRespawnTimers[i] === null) continue;
        bossRespawnTimers[i] = Math.max(0, bossRespawnTimers[i] - dt);
        if (bossRespawnTimers[i] === 0) {
          const bossGate = (i + 1) * GAME_MAP_LENGTH;
          if (!enemies.some(enemy => enemy.type === 'boss' && enemy.mapIndex === i)) addEnemyOnce(makeEnemy(bossGate - 610, 0, bossGate - 820, bossGate - 280, 'boss', i, `boss-${i}`));
          bossesSpawned[i] = true;
          bossRespawnTimers[i] = null;
        }
      }
      if (!bossesSpawned[mapIndex] && player.x > gateX - 1300) {
        if (!enemies.some(enemy => enemy.type === 'boss' && enemy.mapIndex === mapIndex)) addEnemyOnce(makeEnemy(gateX - 610, 0, gateX - 820, gateX - 280, 'boss', mapIndex, `boss-${mapIndex}`));
        bossesSpawned[mapIndex] = true;
      }
      for (const enemy of enemies) {
        enemy.phase += dt * 4;
        if (enemy.type === 'boss') {
          const pattern = enemy.bossPattern;
          enemy.attackTimer -= dt;
          if (enemy.attackTimer <= 0) { performBossSkill(enemy); enemy.attackTimer = enemy.bossInterval; }
          enemy.chargeTimer = Math.max(0, enemy.chargeTimer - dt);
          enemy.diveTimer = Math.max(0, enemy.diveTimer - dt);
          if (pattern === 'sting-dive' && enemy.diveTimer > 0) {
            const targetY = player.y + player.h / 2 - enemy.h * .4;
            enemy.y += (targetY - enemy.y) * Math.min(1, dt * 2.4);
          } else if (enemy.flying) enemy.y = enemy.baseY + Math.sin(enemy.phase * 1.35) * 36;
          if (enemy.jumpVelocity !== 0) {
            enemy.y += enemy.jumpVelocity * dt; enemy.jumpVelocity += 1450 * dt;
            if (enemy.y >= enemy.baseY) {
              enemy.y = enemy.baseY; enemy.jumpVelocity = 0;
              if (enemy.slamPending) { launchBossAttack(enemy, true); enemy.slamPending = false; }
            }
          }
          const bossSpeed = enemy.chargeTimer > 0 ? (pattern === 'roll-charge' ? 420 : pattern === 'speed-dash' ? 560 : pattern === 'sting-dive' ? 380 : 300) : enemy.speed;
          enemy.x += bossSpeed * enemy.direction * dt;
        } else enemy.x += enemy.speed * enemy.direction * dt;
        if (enemy.x < enemy.minX) { enemy.x = enemy.minX; enemy.direction = 1; }
        if (enemy.x > enemy.maxX) { enemy.x = enemy.maxX; enemy.direction = -1; }
      }
      for (let i = enemies.length - 1; i >= 0; i--) {
        const enemy = enemies[i];
        const enemyCenter = enemy.x + enemy.w / 2;
        if (player.invulnerable <= 0 && Math.abs(player.x + player.w / 2 - enemyCenter) < (player.w + enemy.w) / 2 && Math.abs(player.y + player.h - enemy.y) < Math.max(32, enemy.h * .4)) hurtPlayer(enemy.type === 'boss' ? 26 : 20, enemy.type);
        if (enemy.type !== 'boss' && enemy.x + enemy.w < camera - 100) enemies.splice(i, 1);
      }
      for (let i = bullets.length - 1; i >= 0; i--) {
        const bullet = bullets[i]; bullet.x += bullet.vx * dt; bullet.life -= dt; let hit = false;
        for (let j = enemies.length - 1; j >= 0; j--) {
          const enemy = enemies[j];
          if (!bullet.summon && !enemyInPlayerView(enemy, visibleWorld)) continue;
          if (Math.abs(bullet.x - (enemy.x + enemy.w / 2)) < Math.max(30, enemy.w * .42) && Math.abs(bullet.y - enemy.y) < Math.max(42, enemy.h * .42)) {
            damageEnemy(enemy, bullet.damage); hit = true;
            break;
          }
        }
        if (hit || bullet.life <= 0 || Math.abs(bullet.x - camera) > 1250) bullets.splice(i, 1);
      }
      updateSummonedSoldiers(dt, visibleWorld);
      for (let i = bossShots.length - 1; i >= 0; i--) {
        const shot = bossShots[i]; shot.x += shot.vx * dt; shot.y += shot.vy * dt; shot.life -= dt;
        const dx = shot.x - (player.x + player.w / 2), dy = shot.y - (player.y + player.h / 2);
        if (player.invulnerable <= 0 && Math.abs(dx) < player.w / 2 + 13 && Math.abs(dy) < player.h / 2 + 13) {
          hurtPlayer(shot.damage); bossShots.splice(i, 1);
        } else if (shot.life <= 0 || shot.x < camera - 100 || shot.x > camera + visibleWorld + 100) bossShots.splice(i, 1);
      }
      for (let i = floorHazards.length - 1; i >= 0; i--) {
        const hazard = floorHazards[i]; hazard.life -= dt; hazard.tick -= dt;
        const overlapsX = player.x + player.w > hazard.x - hazard.radius && player.x < hazard.x + hazard.radius;
        const overlapsY = hazard.type === 'acid' ? Math.abs(player.y + player.h) < 8 : Math.abs(player.y + player.h / 2 - hazard.y) < 48;
        if (overlapsX && overlapsY && player.invulnerable <= 0 && hazard.tick <= 0) {
          hurtPlayer(hazard.type === 'acid' ? 14 : 12); hazard.tick = 1.15;
        }
        if (hazard.life <= 0) floorHazards.splice(i, 1);
      }
      for (let i = coins.length - 1; i >= 0; i--) {
        const coin = coins[i]; coin.x += coin.vx * dt; coin.y += coin.vy * dt; coin.vy += 720 * dt; coin.spin += dt * 8; coin.life -= dt;
        let restingY = -10;
        for (const platform of platforms) if (coin.x >= platform.x && coin.x <= platform.x + platform.w && platform.y < 0 && platform.y - 10 < restingY) restingY = platform.y - 10;
        if (coin.y > restingY) { coin.y = restingY; coin.vy = Math.min(0, -coin.vy * .28); coin.vx *= .72; }
        const dx = coin.x - (player.x + player.w / 2), dy = coin.y - (player.y + player.h / 2);
        if (Math.hypot(dx, dy) < 42) { player.coins += coin.value; coins.splice(i, 1); saveProgress(true); }
        else if (coin.life <= 0 || coin.x < camera - 100) coins.splice(i, 1);
      }

      const biome = mapIndexAt(player.x);
      drawBackground(w, h, horizon, sx, biome); drawGround(w, h, sx, sy, horizon, biome);
      if (biome === 0 || biome === 3 || biome === 5) {
        const isBatShop = biome === 3, isSpiderShop = biome === 5;
        const worldX = isBatShop ? batVendorX : isSpiderShop ? spiderVendorX : vendorX;
        const x = (worldX - camera) * sx, y = horizon;
        // Bright awning, wood counter, and vendor make the shop easy to spot from a distance.
        ctx.fillStyle = '#744a32'; ctx.fillRect(x - 58 * sx, y - 42 * sy, 116 * sx, 42 * sy);
        ctx.fillStyle = '#bc8050'; ctx.fillRect(x - 58 * sx, y - 39 * sy, 116 * sx, 29 * sy);
        ctx.fillStyle = '#ffe08a'; ctx.fillRect(x - 62 * sx, y - 46 * sy, 124 * sx, 8 * sy);
        ctx.fillStyle = isBatShop ? '#47366f' : isSpiderShop ? '#633a72' : '#a74439'; ctx.fillRect(x - 59 * sx, y - 111 * sy, 118 * sx, 13 * sy);
        for (let stripe = 0; stripe < 5; stripe++) {
          ctx.fillStyle = isBatShop ? (stripe % 2 ? '#d4c5ff' : '#68529a') : isSpiderShop ? (stripe % 2 ? '#d8b2ed' : '#71428a') : (stripe % 2 ? '#fff0c0' : '#d65b48');
          ctx.fillRect(x + (-56 + stripe * 24) * sx, y - 111 * sy, 12 * sx, 30 * sy);
        }
        ctx.fillStyle = '#fff4cc'; ctx.fillRect(x - 35 * sx, y - 133 * sy, 70 * sx, 18 * sy);
        ctx.fillStyle = '#5e4527'; ctx.font = `bold ${9 * sx}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(isBatShop ? 'BAT OUTFITTER' : isSpiderShop ? 'WEB WORKSHOP' : 'SNAIL SHOP', x, y - 124 * sy);
        const vendorImage = isBatShop ? batVendorSprite : isSpiderShop ? spiderVendorSprite : vendorSprite;
        if (vendorImage.complete && vendorImage.naturalWidth) ctx.drawImage(vendorImage, x - 23 * sx, y - 94 * sy, 46 * sx, 62 * sy);
        ctx.fillStyle = '#fff0a1'; ctx.font = `bold ${9 * sx}px sans-serif`; ctx.fillText('VENDO', x, y - 26 * sy);
        const bankX = (worldX + 125 - camera) * sx;
        ctx.fillStyle = '#60452f'; ctx.fillRect(bankX - 28 * sx, y - 39 * sy, 56 * sx, 38 * sy);
        ctx.fillStyle = '#9b7043'; ctx.fillRect(bankX - 25 * sx, y - 36 * sy, 50 * sx, 32 * sy);
        ctx.fillStyle = '#e7c76e'; ctx.fillRect(bankX - 6 * sx, y - 33 * sy, 12 * sx, 25 * sy);
        ctx.fillStyle = '#fff0a1'; ctx.fillRect(bankX - 25 * sx, y - 55 * sy, 50 * sx, 14 * sy);
        ctx.fillStyle = '#4a3828'; ctx.font = `bold ${8 * sx}px sans-serif`; ctx.fillText('BANK', bankX, y - 48 * sy);
      }
      if (!bossesDefeated[biome]) {
        const gateX = ((biome + 1) * GAME_MAP_LENGTH - camera) * sx;
        ctx.fillStyle = '#372448'; ctx.fillRect(gateX - 13 * sx, horizon - 280 * sy, 26 * sx, 280 * sy);
        ctx.fillStyle = '#a456c5'; ctx.fillRect(gateX - 7 * sx, horizon - 275 * sy, 14 * sx, 275 * sy);
        ctx.fillStyle = '#f7d58a'; ctx.font = `bold ${12 * sx}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('BOSS', gateX, horizon - 292 * sy);
      }
      const mapStart = biome * GAME_MAP_LENGTH;
      if (camera < mapStart + 650) {
        const signX = (mapStart + 230 - camera) * sx;
        ctx.fillStyle = '#302940'; ctx.fillRect(signX - 4 * sx, horizon - 82 * sy, 8 * sx, 82 * sy);
        ctx.fillStyle = '#d8c789'; ctx.fillRect(signX - 112 * sx, horizon - 128 * sy, 224 * sx, 45 * sy);
        ctx.strokeStyle = '#584765'; ctx.lineWidth = 3 * sx; ctx.strokeRect(signX - 112 * sx, horizon - 128 * sy, 224 * sx, 45 * sy);
        ctx.fillStyle = '#322b48'; ctx.font = `bold ${11 * sx}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText(GAME_MAPS[biome].name.toUpperCase(), signX, horizon - 108 * sy);
        ctx.font = `bold ${8 * sx}px sans-serif`; ctx.fillText('MOBS RETURN 7s / BOSS 50s', signX, horizon - 91 * sy);
      }
      for (const hazard of floorHazards) {
        const x = (hazard.x - camera) * sx, y = horizon + hazard.y * sy;
        ctx.save(); ctx.globalAlpha = Math.min(.82, .35 + hazard.life * .07);
        if (hazard.type === 'acid') {
          ctx.fillStyle = '#73d84f'; ctx.shadowColor = '#7cff4c'; ctx.shadowBlur = 18 * sx;
          ctx.beginPath(); ctx.ellipse(x, horizon - 4 * sy, hazard.radius * sx, 11 * sy, 0, 0, Math.PI * 2); ctx.fill();
          ctx.shadowBlur = 0; ctx.fillStyle = '#d4ff89';
          for (let bubble = 0; bubble < 4; bubble++) { const bx = x + Math.sin(elapsed * 3 + bubble * 7) * hazard.radius * sx * .65; ctx.beginPath(); ctx.arc(bx, horizon - (8 + bubble % 3 * 4) * sy, (2 + bubble % 2) * sx, 0, Math.PI * 2); ctx.fill(); }
        } else {
          ctx.fillStyle = '#9ed65a'; ctx.shadowColor = '#b4f06d'; ctx.shadowBlur = 16 * sx;
          for (let puff = 0; puff < 5; puff++) { const px = x + Math.sin(puff * 4 + elapsed) * hazard.radius * sx * .48, py = y + Math.cos(puff * 2 + elapsed) * 13 * sy; ctx.beginPath(); ctx.arc(px, py, (16 + puff % 3 * 4) * sx, 0, Math.PI * 2); ctx.fill(); }
        }
        ctx.restore();
      }
      const vendorNearby = nearVendor(), bankNearby = nearBank();
      document.getElementById('shopPrompt').textContent = vendorNearby === 'bat' ? 'E: Bat Cave Outfitter / B: Bank' : vendorNearby === 'spider' ? 'E: Webbed Hollow Workshop / B: Bank' : 'E: Shop / B: Bank';
      document.getElementById('shopPrompt').hidden = !((vendorNearby || bankNearby) && shopPanel.hidden && bankPanel.hidden);
      if (!vendorNearby && !shopPanel.hidden) closeShop();
      if (!bankNearby && !bankPanel.hidden) closeBank();
      for (const enemy of enemies) {
        const x = (enemy.x - camera) * sx, y = horizon + enemy.y * sy;
        const sprite = enemy.type === 'boss' ? bossSprites[enemy.mapIndex] : enemySprites[enemy.type], [spriteW,spriteH] = GAME_ENEMIES[enemy.type].size;
        if (sprite.complete && sprite.naturalWidth) {
          ctx.drawImage(sprite, x, y - spriteH * sy + Math.sin(enemy.phase) * (enemy.type === 'boss' ? 0 : 1.5 * sx), spriteW * sx, spriteH * sy);
        }
        const barW = Math.max(38 * sx, spriteW * sx * .78), barX = x + (spriteW * sx - barW) / 2, barY = y - spriteH * sy - 9 * sy;
        ctx.fillStyle = '#182431'; ctx.fillRect(barX, barY, barW, (enemy.type === 'boss' ? 9 : 5) * sy);
        ctx.fillStyle = enemy.type === 'boss' ? '#f04468' : enemy.type === 'ghost' ? '#9ce9e5' : enemy.type === 'skeleton' ? '#d9cbab' : enemy.type === 'golem' ? '#9bc86d' : enemy.type === 'crab' ? '#f07855' : enemy.type === 'bee' ? '#f3c542' : enemy.type === 'bat' ? '#a99ad5' : enemy.type === 'beetle' ? '#70aa54' : '#ef6b65';
        ctx.fillRect(barX + 1, barY + 1, (barW - 2) * enemy.hp / enemy.maxHp, (enemy.type === 'boss' ? 7 : 3) * sy);
        if (enemy.type === 'boss') { ctx.fillStyle = '#fff0dc'; ctx.font = `bold ${12 * sx}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`${enemy.bossName.toUpperCase()} ${Math.max(0, Math.ceil(enemy.hp))}/${enemy.maxHp}`, x + spriteW * sx / 2, barY - 5 * sy); }
      }
      for (const coin of coins) {
        const x = (coin.x - camera) * sx, y = horizon + coin.y * sy;
        const radius = 8 + Math.min(10, Math.log2(coin.value) * 1.4), scale = Math.min(sx, sy);
        ctx.save(); ctx.translate(x, y); ctx.scale(Math.max(.3, Math.abs(Math.cos(coin.spin))), 1);
        ctx.fillStyle = '#f7bd45'; ctx.shadowColor = '#ffdc70'; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.arc(0, 0, radius * scale, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
        ctx.strokeStyle = '#fff1a6'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#795124'; ctx.font = `bold ${Math.max(7, Math.min(11, radius * .72) * scale)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(coin.value, 0, 1);
        ctx.restore();
      }
      for (const shot of bossShots) {
        const x = (shot.x - camera) * sx, y = horizon + shot.y * sy;
        const colors = ['#e79d45','#ed7654','#a5d05b','#bb8be4','#f3d451','#c881db','#a6e7ec','#9fe16d','#e9d6ad','#ff6d45'];
        ctx.save(); ctx.shadowColor = '#ed347f'; ctx.shadowBlur = 20 * sx;
        ctx.fillStyle = colors[shot.mapIndex]; ctx.beginPath();
        if (shot.pattern === 'web-shot') ctx.ellipse(x, y, 9 * sx, 17 * sy, Math.atan2(shot.vy, shot.vx), 0, Math.PI * 2);
        else if (shot.pattern === 'bone-shot') ctx.ellipse(x, y, 15 * sx, 7 * sy, Math.atan2(shot.vy, shot.vx), 0, Math.PI * 2);
        else ctx.arc(x, y, (shot.pattern === 'ground-slam' ? 15 : 11) * sx, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff0bd'; ctx.beginPath(); ctx.arc(x - 2 * sx, y - 2 * sy, 4 * sx, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
      for (const bullet of bullets) { const x = (bullet.x - camera) * sx, y = horizon + bullet.y * sy; ctx.fillStyle = bullet.summon ? '#b7ffcf' : bullet.damage > 1 ? '#c4a5ff' : '#f9d878'; ctx.shadowColor = bullet.summon ? '#7dffb0' : bullet.damage > 1 ? '#ab78ff' : '#ffc95e'; ctx.shadowBlur = 12; ctx.beginPath(); ctx.ellipse(x, y, (bullet.damage > 1 ? 9 : 7) * sx, 3 * sy, 0, 0, Math.PI*2); ctx.fill(); ctx.shadowBlur = 0; }
      if (playerClass === 'summoner') {
        const def = currentSummonDef();
        for (const soldier of summonedSoldiers) {
          const screenX = (soldier.x - camera) * sx, footY = horizon + (soldier.y + soldier.h) * sy;
          if (screenX < -120 || screenX > w + 120) continue;
          ctx.save(); ctx.translate(screenX + soldier.w / 2 * sx, footY); ctx.scale((soldier.facing === -1 ? -1 : 1) * sx, sy);
          ctx.fillStyle = def.color; ctx.fillRect(-12, -42, 24, 42);
          ctx.fillStyle = def.head; ctx.fillRect(-8, -54, 16, 14);
          ctx.fillStyle = '#2f3e52'; ctx.fillRect(-14, -28, 28, 6);
          if (player.summonType === 'archer') {
            ctx.strokeStyle = '#b8915e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(12, -30, 12, -1.2, 1.2); ctx.stroke();
          } else if (player.summonType === 'mage') {
            ctx.strokeStyle = '#bca8e8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(12, -26); ctx.lineTo(12, -58); ctx.stroke();
            ctx.fillStyle = '#e4d8ff'; ctx.shadowColor = '#b99aff'; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(12, -60, 5, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
          } else if (player.summonType === 'knight') {
            ctx.fillStyle = '#c2a96d'; ctx.fillRect(-17, -52, 34, 5); ctx.fillStyle = '#9bafbc'; ctx.fillRect(-20, -35, 8, 18);
          } else if (player.summonType === 'assassin') {
            ctx.fillStyle = '#3a354d'; ctx.beginPath(); ctx.moveTo(-10, -41); ctx.lineTo(0, -49); ctx.lineTo(10, -41); ctx.lineTo(7, -20); ctx.lineTo(-7, -20); ctx.fill();
            ctx.strokeStyle = '#d4c3ed'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-13, -30); ctx.lineTo(-19, -42); ctx.moveTo(13, -30); ctx.lineTo(19, -42); ctx.stroke();
          } else {
            ctx.fillStyle = '#b7d7bd'; ctx.fillRect(-15, -50, 30, 4);
            ctx.fillStyle = '#e7d78c'; ctx.beginPath(); ctx.arc(0, -34, 3, 0, Math.PI * 2); ctx.fill();
          }
          if (player.summonType !== 'archer' && player.summonType !== 'mage' && player.summonType !== 'assassin') {
            ctx.save(); ctx.translate(11, -30); ctx.rotate((soldier.attackTimer || 0) > 0 ? -.9 : -.2); ctx.strokeStyle = '#d9dfcf'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(0, -24); ctx.stroke(); ctx.restore();
          }
          ctx.restore();
        }
      }
      drawRemotePlayers(sx, sy, horizon, w);
      if (player.invulnerable <= 0 || Math.floor(elapsed * 14) % 2 === 0) drawRunner(sx, sy, horizon);
      document.getElementById('hpText').textContent = `${player.hp}/${player.maxHp}`;
      document.getElementById('hpFill').style.width = `${100 * player.hp / player.maxHp}%`;
      document.getElementById('coins').textContent = player.coins;
      document.getElementById('ammoHud').hidden = playerClass !== 'gunner';
      document.getElementById('ammoText').textContent = reloadTimer > 0 ? `Reloading ${reloadTimer.toFixed(1)}s` : `${ammoInClip} / 10`;
      document.getElementById('level').textContent = player.level;
      document.getElementById('xpText').textContent = `${player.xp}/${player.xpToNext}`;
      document.getElementById('xpFill').style.width = `${100 * player.xp / player.xpToNext}%`;
      const characterStats = GAME_CHARACTER_STATS[player.character], activeBiome = mapIndexAt(player.x);
      document.getElementById('statClass').textContent = playerClass === 'fighter' ? 'Fighter' : playerClass === 'summoner' ? 'Summoner' : 'Gunner';
      document.getElementById('statCharacter').textContent = characterNames[player.character] || 'Runner';
      document.getElementById('statSpeed').textContent = `${285 + characterStats.speed} / ${510 + characterStats.speed} run`;
      document.getElementById('statHealth').textContent = `${player.hp} / ${player.maxHp}`;
      document.getElementById('statDefense').textContent = `${Math.round(player.defense * 100)}% less damage`;
      const summonDef = currentSummonDef();
      document.getElementById('statGun').textContent = playerClass === 'fighter' ? meleeNames[player.meleeWeapon] || 'Wooden Sword' : playerClass === 'summoner' ? `${summonDef.name} x3 (${summonDef.skill})` : gunNames[player.gun] || 'Starter Blaster';
      document.getElementById('statPowerLabel').textContent = playerClass === 'fighter' ? 'Melee' : playerClass === 'summoner' ? 'Summon' : 'Power';
      document.getElementById('statPower').textContent = playerClass === 'fighter' ? `${GAME_MELEE_DAMAGE[player.meleeWeapon] || GAME_MELEE_DAMAGE['wood-sword']} / swing` : playerClass === 'summoner' ? `${summonDef.damage + Math.floor(player.level * 1.5)} damage / ${summonDef.speed} speed` : `${player.damage} / shot`;
      document.getElementById('currentMapName').textContent = GAME_MAPS[activeBiome].name;
      document.getElementById('mapNumber').textContent = `Map ${activeBiome + 1} / ${GAME_MAPS.length}`;
      const mapOffset = Math.min(GAME_MAP_LENGTH, Math.max(0, player.x - activeBiome * GAME_MAP_LENGTH));
      document.getElementById('mapPosition').textContent = `${Math.round(mapOffset).toLocaleString()} / ${GAME_MAP_LENGTH.toLocaleString()}`;
      document.getElementById('mapMarker').style.left = `${Math.min(99, 100 * (player.x + GAME_MAP_LENGTH / 2) / (GAME_MAP_LENGTH * GAME_MAPS.length))}%`;
      document.querySelectorAll('[data-map-stop]').forEach(stop => {
        const stopIndex = Number(stop.dataset.mapStop);
        stop.classList.toggle('active', stopIndex === activeBiome);
        stop.classList.toggle('cleared', stopIndex < activeBiome);
      });
      saveProgress();
      refreshShop();
      multiplayerTimer += dt;
      if (multiplayerTimer >= .1) {
        multiplayerTimer = 0;
        window.sendMultiplayerState?.({world:mapIndexAt(player.x),x:player.x,y:player.y,facing:player.facing,character:player.character,playerClass,weapon:playerClass === 'fighter' ? player.meleeWeapon : playerClass === 'summoner' ? player.summonType : player.gun});
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
};
