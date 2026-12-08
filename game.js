 
// ========================================
// SWORD BATTLE 3D - GAME.JS
// ========================================
// Pastikan config.js dimuat sebelum game.js.

let user = null, profile = null;
let scene, camera, renderer, clock;
let player, enemy;
let running = false, gameEnded = false;
let playerHP = 100, enemyHP = 100;
let attackCooldown = 0, enemyCooldown = 0;
let attackAnim = 0, jumpVelocity = 0;
let joystick = { x: 0, y: 0 };
let arenaLimit = 45;
let projectiles = [];

let inventory = {
  skins: ["default"],
  weapons: ["sword"]
};

let equippedSkin = "default";
let equippedWeapon = "sword";
let shopWallet = 0;
let lastProfileCoins = 0;

const $ = id => document.getElementById(id);

function expNeeded(level) {
  return level * 50;
}

function showScreen(id) {
  ["authScreen", "menuScreen", "multiScreen", "gameScreen", "shopScreen"].forEach(x => {
    $(x).classList.add("hidden");
  });
  $(id).classList.remove("hidden");
}

// ========================================
// DATA TOKO
// ========================================

const shopCatalog = [
  { id:"default", name:"Blue Knight", type:"skin", price:0, color:0x2879db, icon:"🔵" },
  { id:"dark", name:"Dark Knight", type:"skin", price:100, color:0x292929, icon:"⚫" },
  { id:"gold", name:"Golden Knight", type:"skin", price:200, color:0xffc928, icon:"🟡" },
  { id:"ice", name:"Ice Knight", type:"skin", price:250, color:0x55dfff, icon:"❄️" },
  { id:"forest", name:"Forest Knight", type:"skin", price:300, color:0x29964d, icon:"🌲" },
  { id:"fire", name:"Fire Knight", type:"skin", price:400, color:0xe64b24, icon:"🔥" },
  { id:"shadow", name:"Shadow Knight", type:"skin", price:500, color:0x542b80, icon:"🌑" },
  { id:"samurai", name:"Samurai", type:"skin", price:600, color:0xb72d39, icon:"🥷" },
  { id:"royal", name:"Royal Knight", type:"skin", price:700, color:0x8b65d6, icon:"👑" },
  { id:"demon", name:"Demon Knight", type:"skin", price:850, color:0x9d1734, icon:"😈" },
  { id:"diamond", name:"Diamond Knight", type:"skin", price:1000, color:0x75e9ef, icon:"💎" },
  { id:"sword", name:"Pedang Besi", type:"weapon", price:0, icon:"⚔️" },
  { id:"goldSword", name:"Pedang Emas", type:"weapon", price:250, icon:"🗡️" },
  { id:"bow", name:"Busur Biasa", type:"weapon", price:300, icon:"🏹" },
  { id:"fireBow", name:"Busur Api", type:"weapon", price:500, icon:"🔥" },
  { id:"iceBow", name:"Busur Es", type:"weapon", price:650, icon:"❄️" }
];

// ========================================
// LOGIN
// ========================================

if ($("password")) $("password").remove();
if ($("switchAuth")) $("switchAuth").style.display = "none";
if ($("genderBox")) $("genderBox").style.display = "block";
if ($("authTitle")) $("authTitle").textContent = "MASUK / DAFTAR";
if ($("authButton")) $("authButton").textContent = "MASUK";

async function loadProfile() {
  if (!user) throw new Error("Akun belum tersedia.");

  const { data, error } = await sb
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new Error("Profil akun tidak ditemukan.");

  profile = data;
  updateProfileUI();
}

function updateProfileUI() {
  if (!profile) return;

  $("welcome").textContent = "Halo, " + profile.username;
  $("levelText").textContent = profile.level;

  $("expText").textContent =
    profile.level >= 1000
      ? "MAX"
      : profile.exp + " / " + expNeeded(profile.level);

  $("coinText").textContent = profile.coins;
  $("winText").textContent = profile.wins;
  $("levelHUD").textContent = "LEVEL " + profile.level;

  $("xpFill").style.width =
    (profile.level >= 1000
      ? 100
      : profile.exp / expNeeded(profile.level) * 100) + "%";

  syncShopWallet();
}

$("authButton").onclick = async () => {
  const username = $("username").value.trim();
  const gender = $("gender").value;

  if (!/^[a-zA-Z0-9_]{3,18}$/.test(username)) {
    $("authMessage").textContent =
      "Username 3-18 karakter. Gunakan huruf, angka atau _";
    return;
  }

  $("authButton").disabled = true;
  $("authMessage").textContent = "Memproses...";

  try {
    const { data: sessionData, error: sessionError } =
      await sb.auth.getSession();

    if (sessionError) throw sessionError;

    let currentUser = sessionData.session?.user || null;

    if (!currentUser) {
      const { data, error } = await sb.auth.signInAnonymously({
        options: {
          data: { username, gender }
        }
      });

      if (error) throw error;
      currentUser = data.user;
    }

    user = currentUser;

    const { data: ownProfile, error: ownError } = await sb
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    if (ownError) throw ownError;

    if (ownProfile) {
      if (
        ownProfile.username.toLowerCase() !== username.toLowerCase() ||
        ownProfile.gender !== gender
      ) {
        const { data: updated, error: updateError } = await sb
          .from("profiles")
          .update({ username, gender })
          .eq("id", user.id)
          .select()
          .single();

        if (updateError) throw updateError;
        profile = updated;
      } else {
        profile = ownProfile;
      }
    } else {
      const { data: existing, error: searchError } = await sb
        .from("profiles")
        .select("id,username")
        .ilike("username", username)
        .maybeSingle();

      if (searchError) throw searchError;
      if (existing) throw new Error("Username sudah digunakan pemain lain.");

      const { data: newProfile, error: insertError } = await sb
        .from("profiles")
        .insert({
          id: user.id,
          username,
          gender,
          level: 1,
          exp: 0,
          coins: 0,
          wins: 0
        })
        .select()
        .single();

      if (insertError) throw insertError;
      profile = newProfile;
    }

    loadInventory();
    updateProfileUI();

    $("authMessage").textContent = "";
    showScreen("menuScreen");

  } catch (e) {
    console.error("Login error:", e);
    $("authMessage").textContent = e.message;
  } finally {
    $("authButton").disabled = false;
  }
};

// ========================================
// PULIHKAN SESI
// ========================================

sb.auth.getSession().then(async ({ data, error }) => {
  if (error) {
    console.error(error);
    return;
  }

  if (data.session) {
    user = data.session.user;

    try {
      await loadProfile();
      loadInventory();
      updateProfileUI();
      showScreen("menuScreen");
    } catch (e) {
      console.error(e);
      showScreen("authScreen");
    }
  }
});

// ========================================
// LOGOUT
// ========================================

$("logoutButton").onclick = async () => {
  const yakin = confirm(
    "Keluar dari akun? Akun anonim ini tidak bisa dipulihkan hanya dengan username."
  );

  if (!yakin) return;

  await leaveMultiplayer();
  await sb.auth.signOut();

  user = null;
  profile = null;

  showScreen("authScreen");
  $("username").value = "";
  $("authMessage").textContent =
    "Kamu sudah keluar. Sesi anonim lama tidak dapat dipulihkan hanya dengan username.";
};

// ========================================
// INVENTARIS DAN KOIN
// ========================================

function saveInventory() {
  if (!user) return;

  localStorage.setItem("swordInventory_" + user.id, JSON.stringify({
    inventory,
    equippedSkin,
    equippedWeapon,
    shopWallet,
    lastProfileCoins
  }));
}

function loadInventory() {
  if (!user || !profile) return;

  const saved = localStorage.getItem("swordInventory_" + user.id);

  if (saved) {
    try {
      const data = JSON.parse(saved);

      inventory = data.inventory || {
        skins: ["default"],
        weapons: ["sword"]
      };

      equippedSkin = data.equippedSkin || "default";
      equippedWeapon = data.equippedWeapon || "sword";
      shopWallet = Number(data.shopWallet ?? profile.coins);
      lastProfileCoins = Number(data.lastProfileCoins ?? profile.coins);
    } catch (e) {
      console.error("Inventaris rusak:", e);
      inventory = { skins:["default"], weapons:["sword"] };
      equippedSkin = "default";
      equippedWeapon = "sword";
      shopWallet = Number(profile.coins || 0);
      lastProfileCoins = Number(profile.coins || 0);
    }
  } else {
    inventory = { skins:["default"], weapons:["sword"] };
    equippedSkin = "default";
    equippedWeapon = "sword";
    shopWallet = Number(profile.coins || 0);
    lastProfileCoins = Number(profile.coins || 0);
  }

  if (!Array.isArray(inventory.skins)) inventory.skins = ["default"];
  if (!Array.isArray(inventory.weapons)) inventory.weapons = ["sword"];

  if (!inventory.skins.includes("default")) inventory.skins.push("default");
  if (!inventory.weapons.includes("sword")) inventory.weapons.push("sword");

  if (!inventory.skins.includes(equippedSkin)) equippedSkin = "default";
  if (!inventory.weapons.includes(equippedWeapon)) equippedWeapon = "sword";

  saveInventory();
}

function syncShopWallet() {
  if (!profile || !user) return;

  const saved = localStorage.getItem("swordInventory_" + user.id);

  if (!saved) {
    loadInventory();
  } else {
    const oldCoins = Number(lastProfileCoins || 0);
    const newCoins = Number(profile.coins || 0);

    if (newCoins > oldCoins) {
      shopWallet += newCoins - oldCoins;
    }

    lastProfileCoins = newCoins;
    saveInventory();
  }

  if ($("shopCoins")) $("shopCoins").textContent = shopWallet;
}

// ========================================
// TOKO
// ========================================

function showShop() {
  if (!profile) return;

  loadInventory();
  syncShopWallet();
  renderShop();
  showScreen("shopScreen");
}

function renderShop() {
  const container = $("shopItems");
  if (!container) return;

  $("shopCoins").textContent = shopWallet;
  container.innerHTML = "";

  shopCatalog.forEach(item => {
    const owned = item.type === "skin"
      ? inventory.skins.includes(item.id)
      : inventory.weapons.includes(item.id);

    const equipped = item.type === "skin"
      ? equippedSkin === item.id
      : equippedWeapon === item.id;

    const card = document.createElement("div");
    card.className = "shopItem";

    const preview = document.createElement("div");
    preview.className = "shopPreview";
    preview.textContent = item.icon;

    const name = document.createElement("h3");
    name.textContent = item.name;

    const type = document.createElement("p");
    type.textContent = item.type === "skin" ? "SKIN" : "SENJATA";

    const button = document.createElement("button");

    button.textContent = equipped
      ? "DIGUNAKAN"
      : owned
        ? "PAKAI"
        : "BELI " + item.price + " KOIN";

    button.disabled = equipped;

    button.onclick = () => {
      if (equipped) return;

      if (!owned) {
        if (shopWallet < item.price) {
          alert("Koin kamu belum cukup!");
          return;
        }

        shopWallet -= item.price;

        if (item.type === "skin") {
          inventory.skins.push(item.id);
        } else {
          inventory.weapons.push(item.id);
        }
      }

      if (item.type === "skin") {
        equippedSkin = item.id;
      } else {
        equippedWeapon = item.id;
      }

      saveInventory();
      renderShop();
    };

    card.append(preview, name, type, button);
    container.appendChild(card);
  });
}

$("shopButton").onclick = showShop;

$("closeShop").onclick = () => {
  updateProfileUI();
  showScreen("menuScreen");
};

// ========================================
// MEMBUAT KARAKTER
// ========================================

function makeKnight(color) {
  const group = new THREE.Group();

  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: .65,
    metalness: .25
  });

  const dark = new THREE.MeshStandardMaterial({
    color: 0x263344,
    metalness: .5,
    roughness: .4
  });

  const skin = new THREE.MeshStandardMaterial({ color:0xd7a17c });

  function part(parent, geo, material, x, y, z) {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    m.castShadow = true;
    parent.add(m);
    return m;
  }

  const body = new THREE.Group();
  body.position.y = 1.4;
  group.add(body);

  part(body, new THREE.BoxGeometry(.85,1,.48), mat, 0,0,0);

  const head = part(
    body,
    new THREE.SphereGeometry(.32,16,16),
    mat, 0,.75,0
  );

  part(body, new THREE.BoxGeometry(.12,.1,.1), skin, 0,.73,.28);

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-.22,-.5,0);
  body.add(leftLeg);
  part(leftLeg,new THREE.BoxGeometry(.32,.8,.35),mat,0,-.4,0);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(.22,-.5,0);
  body.add(rightLeg);
  part(rightLeg,new THREE.BoxGeometry(.32,.8,.35),mat,0,-.4,0);

  const leftArm = new THREE.Group();
  leftArm.position.set(-.55,.25,0);
  body.add(leftArm);
  part(leftArm,new THREE.BoxGeometry(.28,.65,.3),dark,0,-.25,0);

  const rightArm = new THREE.Group();
  rightArm.position.set(.55,.25,0);
  body.add(rightArm);
  part(rightArm,new THREE.BoxGeometry(.28,.65,.3),dark,0,-.25,0);

  const sword = new THREE.Group();

  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(.09,1.15,.045),
    new THREE.MeshStandardMaterial({
      color:0xdde8f5,
      metalness:.85,
      roughness:.2
    })
  );

  blade.position.y = .65;
  sword.add(blade);

  const guard = new THREE.Mesh(
    new THREE.BoxGeometry(.42,.09,.12),
    dark
  );

  sword.add(guard);

  const handle = new THREE.Mesh(
    new THREE.BoxGeometry(.11,.35,.11),
    new THREE.MeshStandardMaterial({ color:0x80502b })
  );

  handle.position.y = -.18;
  sword.add(handle);

  sword.position.set(.05,-.35,.16);
  rightArm.add(sword);

  const bow = new THREE.Group();

  const bowMaterial = new THREE.MeshStandardMaterial({
    color:0x9b572b,
    metalness:.35,
    roughness:.5
  });

  const bowCurve = new THREE.Mesh(
    new THREE.TorusGeometry(.48,.045,8,24,Math.PI),
    bowMaterial
  );

  bowCurve.rotation.z = Math.PI / 2;
  bow.add(bowCurve);

  const bowString = new THREE.Mesh(
    new THREE.CylinderGeometry(.012,.012,.9,6),
    new THREE.MeshStandardMaterial({ color:0xffffff })
  );

  bowString.position.x = .02;
  bow.add(bowString);

  bow.position.set(.05,-.35,.2);
  bow.rotation.z = Math.PI / 2;
  rightArm.add(bow);
  bow.visible = false;

  group.userData.sword = sword;
  group.userData.bow = bow;
  group.userData.body = body;
  group.userData.head = head;
  group.userData.leftLeg = leftLeg;
  group.userData.rightLeg = rightLeg;
  group.userData.leftArm = leftArm;
  group.userData.rightArm = rightArm;

  group.userData.walkTime = Math.random() * 5;
  group.userData.attackAnim = 0;
  group.userData.hitAnim = 0;
  group.userData.dead = false;
  group.userData.deathTime = 0;

  return group;
}

// ========================================
// ANIMASI KARAKTER
// ========================================

function animateKnight(character, dt, moving) {
  if (!character) return;

  const data = character.userData;
  data.walkTime += dt * (moving ? 10 : 2);

  const swing = moving
    ? Math.sin(data.walkTime) * .65
    : Math.sin(data.walkTime) * .035;

  data.leftLeg.rotation.x = swing;
  data.rightLeg.rotation.x = -swing;
  data.leftArm.rotation.x = -swing * .7;
  data.rightArm.rotation.x = swing * .7;

  data.body.position.y =
    1.4 + (moving ? Math.abs(Math.sin(data.walkTime * 2)) * .06 : 0);

  if (data.attackAnim > 0) {
    data.attackAnim = Math.max(0,data.attackAnim-dt);
    const progress = 1-data.attackAnim/.42;
    const swingAttack = Math.sin(progress*Math.PI);
    data.rightArm.rotation.x = -swingAttack*2;
    data.rightArm.rotation.z = -swingAttack;
  } else {
    data.rightArm.rotation.z = 0;
  }

  if (data.hitAnim > 0) {
    data.hitAnim = Math.max(0,data.hitAnim-dt);
    const hitProgress = data.hitAnim/.2;
    data.body.rotation.z = Math.sin(hitProgress*Math.PI)*.3;
  } else if (!data.dead) {
    data.body.rotation.z = 0;
  }
}

// ========================================
// ARENA
// ========================================

function createArena() {
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(110,110),
    new THREE.MeshStandardMaterial({ color:0x45634c })
  );

  ground.rotation.x = -Math.PI/2;
  ground.receiveShadow = true;
  scene.add(ground);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(22,64),
    new THREE.MeshStandardMaterial({ color:0x77736b })
  );

  floor.rotation.x = -Math.PI/2;
  floor.position.y = .02;
  scene.add(floor);

  const grid = new THREE.GridHelper(110,55,0x657b68,0x526752);
  grid.position.y = .035;
  scene.add(grid);

  for (let i=0;i<28;i++) {
    const a = i/28*Math.PI*2;
    const r = 28+(i%3)*4;
    const h = 2+Math.random()*4;
    const tree = new THREE.Group();

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(.25,.4,h,7),
      new THREE.MeshStandardMaterial({ color:0x65452c })
    );

    trunk.position.y = h/2;
    tree.add(trunk);

    const leaves = new THREE.Mesh(
      new THREE.ConeGeometry(1.8,4,7),
      new THREE.MeshStandardMaterial({ color:0x28583c })
    );

    leaves.position.y = h+1.5;
    tree.add(leaves);

    tree.position.set(Math.cos(a)*r,0,Math.sin(a)*r);
    scene.add(tree);
  }

  scene.add(new THREE.HemisphereLight(0xcce5ff,0x45523b,2));

  const sun = new THREE.DirectionalLight(0xffffff,2);
  sun.position.set(-12,25,12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048,2048);
  scene.add(sun);
}

// ========================================
// MULAI GAME AI
// ========================================

function startGame() {
  if (!profile) return;

  $("result").classList.add("hidden");
  $("message").textContent = "";
  $("gameScreen").classList.remove("hidden");
  $("menuScreen").classList.add("hidden");
  $("multiScreen").classList.add("hidden");

  loadInventory();

  if (!renderer) {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x91b5d0);
    scene.fog = new THREE.Fog(0x91b5d0,45,105);

    camera = new THREE.PerspectiveCamera(
      65,innerWidth/innerHeight,.1,180
    );

    renderer = new THREE.WebGLRenderer({ antialias:true });
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
    renderer.setSize(innerWidth,innerHeight);
    renderer.shadowMap.enabled = true;

    $("gameCanvas").appendChild(renderer.domElement);

    clock = new THREE.Clock();
    createArena();
    animate();
  }

  if (player) scene.remove(player);
  if (enemy) scene.remove(enemy);

  projectiles.forEach(p => scene.remove(p.mesh));
  projectiles = [];

  const selectedSkin = shopCatalog.find(
    item => item.id === equippedSkin && item.type === "skin"
  );

  player = makeKnight(selectedSkin ? selectedSkin.color : 0x2879db);
  enemy = makeKnight(0xa52d36);

  const usingBow = ["bow","fireBow","iceBow"].includes(equippedWeapon);

  player.userData.sword.visible = !usingBow;
  player.userData.bow.visible = usingBow;

  if (equippedWeapon === "goldSword") {
    player.userData.sword.children[0].material.color.set(0xffd700);
  }

  if (equippedWeapon === "fireBow") {
    player.userData.bow.children[0].material.color.set(0xff4515);
  }

  if (equippedWeapon === "iceBow") {
    player.userData.bow.children[0].material.color.set(0x55ddff);
  }

  $("attackButton").classList.toggle("hidden",usingBow);
  $("shootButton").classList.toggle("hidden",!usingBow);

  player.position.set(0,0,5);
  enemy.position.set(0,0,-5);
  player.rotation.y = Math.PI;

  scene.add(player,enemy);

  playerHP = 100;

  const difficulty = 1+Math.min(profile.wins,30)*.08;
  enemyHP = Math.round(100*difficulty);

  enemy.userData.speed = 1.6+Math.min(profile.wins,30)*.055;
  enemy.userData.damage = 8+Math.min(profile.wins,30)*.5;

  attackCooldown = 0;
  enemyCooldown = 0;
  attackAnim = 0;
  jumpVelocity = 0;
  gameEnded = false;
  running = true;

  stopJoy();
  updateHealth();

  $("playerName").textContent = profile.username;
  $("enemyName").textContent = "AI LEVEL "+(profile.wins+1);
}

// ========================================
// HEALTH
// ========================================

function updateHealth() {
  $("playerHP").style.width = Math.max(0,playerHP)+"%";

  $("enemyHP").style.width =
    Math.max(0,enemyHP /
    Math.max(100,100+Math.min(profile.wins,30)*8)*100)+"%";

  $("playerHPText").textContent = Math.max(0,Math.ceil(playerHP))+" HP";
  $("enemyHPText").textContent = Math.max(0,Math.ceil(enemyHP))+" HP";
}

// ========================================
// SERANG PEDANG
// ========================================

function playerAttack() {
  if (!running || gameEnded || attackCooldown>0) return;

  if (["bow","fireBow","iceBow"].includes(equippedWeapon)) {
    shootArrow();
    return;
  }

  attackCooldown = .55;
  attackAnim = .42;
  player.userData.attackAnim = .42;

  const dx = enemy.position.x-player.position.x;
  const dz = enemy.position.z-player.position.z;
  const dist = Math.hypot(dx,dz);

  if (dist<3.5) {
    const dir = Math.atan2(dx,dz);

    const diff = Math.atan2(
      Math.sin(dir-player.rotation.y),
      Math.cos(dir-player.rotation.y)
    );

    if (Math.abs(diff)<1.35) {
      enemyHP -= 25;
      enemy.userData.hitAnim = .2;
      $("message").textContent = "TEBAS!";

      setTimeout(() => {
        if ($("message").textContent==="TEBAS!") {
          $("message").textContent="";
        }
      },300);

      updateHealth();

      if (enemyHP<=0) {
        enemyHP=0;
        enemy.userData.dead=true;
        winGame();
      }
    }
  }
}

// ========================================
// TEMBAK PANAH
// ========================================

function shootArrow() {
  if (!running || gameEnded || attackCooldown>0) return;

  attackCooldown = .75;
  player.userData.attackAnim = .3;

  const direction = new THREE.Vector3(
    Math.sin(player.rotation.y),
    0,
    Math.cos(player.rotation.y)
  ).normalize();

  const arrow = new THREE.Group();

  let arrowColor = 0xd9d9d9;
  if (equippedWeapon==="fireBow") arrowColor=0xff4515;
  if (equippedWeapon==="iceBow") arrowColor=0x55ddff;

  const material = new THREE.MeshStandardMaterial({
    color:arrowColor,
    emissive:arrowColor,
    emissiveIntensity:.25
  });

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(.025,.025,.9,8),
    material
  );

  arrow.add(shaft);

  const head = new THREE.Mesh(
    new THREE.ConeGeometry(.09,.25,8),
    material
  );

  head.position.y=.55;
  arrow.add(head);

  arrow.position.set(
    player.position.x+direction.x*.8,
    player.position.y+1.5,
    player.position.z+direction.z*.8
  );

  arrow.quaternion.setFromUnitVectors(
    new THREE.Vector3(0,1,0),
    direction
  );

  scene.add(arrow);

  projectiles.push({
    mesh:arrow,
    velocity:direction.multiplyScalar(24),
    life:2.5,
    damage:equippedWeapon==="fireBow" ? 30 :
      equippedWeapon==="iceBow" ? 25 : 22
  });

  $("message").textContent = "🏹 TEMBAK!";

  setTimeout(() => {
    if ($("message").textContent==="🏹 TEMBAK!") {
      $("message").textContent="";
    }
  },250);
}

// ========================================
// UPDATE ANAK PANAH
// ========================================

function updateProjectiles(dt) {
  for (let i=projectiles.length-1;i>=0;i--) {
    const p = projectiles[i];

    p.mesh.position.x += p.velocity.x*dt;
    p.mesh.position.y += p.velocity.y*dt;
    p.mesh.position.z += p.velocity.z*dt;

    p.life -= dt;

    const dx = p.mesh.position.x-enemy.position.x;
    const dz = p.mesh.position.z-enemy.position.z;
    const distance = Math.hypot(dx,dz);

    if (distance<1.15 && p.mesh.position.y<3.2) {
      enemyHP -= p.damage;
      enemy.userData.hitAnim = .2;

      $("message").textContent = "🏹 PANAH MENGENAI MUSUH!";
      updateHealth();

      scene.remove(p.mesh);
      projectiles.splice(i,1);

      if (enemyHP<=0) {
        enemyHP=0;
        enemy.userData.dead=true;
        updateHealth();
        winGame();
      }
      continue;
    }

    if (
      p.life<=0 ||
      Math.abs(p.mesh.position.x)>arenaLimit ||
      Math.abs(p.mesh.position.z)>arenaLimit
    ) {
      scene.remove(p.mesh);
      projectiles.splice(i,1);
    }
  }
}

// ========================================
// MENANG
// ========================================

async function winGame() {
  if (gameEnded) return;

  gameEnded = true;
  running = false;

  $("resultTitle").textContent = "🏆 MENANG!";
  $("resultText").textContent = "Kamu mendapat 5 EXP dan 50 koin!";
  $("result").classList.remove("hidden");

  try {
    const { error } = await sb.rpc("record_win");
    if (error) throw error;

    await loadProfile();
  } catch (e) {
    $("resultText").textContent =
      "Menang! Hadiah belum tersimpan: "+e.message;
  }
}

// ========================================
// KALAH
// ========================================

function loseGame() {
  if (gameEnded) return;

  gameEnded = true;
  running = false;
  player.userData.dead = true;

  $("resultTitle").textContent = "KALAH!";
  $("resultText").textContent = "Coba lagi dan kalahkan AI!";
  $("result").classList.remove("hidden");
}

// ========================================
// ANIMASI JATUH
// ========================================

function updateDeathAnimation(dt) {
  if (enemy && enemy.userData.dead) {
    enemy.userData.deathTime += dt;
    enemy.rotation.z = Math.min(Math.PI/2,enemy.userData.deathTime*3);
  }

  if (player && player.userData.dead) {
    player.userData.deathTime += dt;
    player.rotation.z = -Math.min(Math.PI/2,player.userData.deathTime*3);
  }
}

// ========================================
// LOOP GAME
// ========================================

function animate() {
  requestAnimationFrame(animate);
  if (!renderer) return;

  const dt = Math.min(clock.getDelta(),.04);

  if (running) updateGame(dt);
  if (gameEnded) updateDeathAnimation(dt);

  renderer.render(scene,camera);
}

// ========================================
// PERGERAKAN DAN AI
// ========================================

function updateGame(dt) {
  attackCooldown = Math.max(0,attackCooldown-dt);
  enemyCooldown = Math.max(0,enemyCooldown-dt);

  const speed = 7;
  const turnSpeed = 2.8;

  const forward = joystick.y;
  const turn = joystick.x;

  if (Math.abs(turn)>.05) {
    player.rotation.y -= turn*turnSpeed*dt;
  }

  if (Math.abs(forward)>.05) {
    player.position.x += Math.sin(player.rotation.y)*forward*speed*dt;
    player.position.z += Math.cos(player.rotation.y)*forward*speed*dt;
  }

  const moving = Math.abs(forward)>.05 || Math.abs(turn)>.05;
  animateKnight(player,dt,moving);

  if (jumpVelocity!==0 || player.position.y>0) {
    player.position.y += jumpVelocity*dt;
    jumpVelocity -= 18*dt;

    if (player.position.y<0) {
      player.position.y=0;
      jumpVelocity=0;
    }
  }

  player.position.x = THREE.MathUtils.clamp(
    player.position.x,-arenaLimit,arenaLimit
  );

  player.position.z = THREE.MathUtils.clamp(
    player.position.z,-arenaLimit,arenaLimit
  );

  const dx = player.position.x-enemy.position.x;
  const dz = player.position.z-enemy.position.z;
  const dist = Math.hypot(dx,dz);

  const enemyMoving = dist>2.1;

  if (enemyMoving && !enemy.userData.dead) {
    enemy.position.x += dx/dist*enemy.userData.speed*dt;
    enemy.position.z += dz/dist*enemy.userData.speed*dt;
  }

  enemy.rotation.y = Math.atan2(dx,dz);
  animateKnight(enemy,dt,enemyMoving);

  updateProjectiles(dt);

  if (dist<2.5 && enemyCooldown<=0 && !enemy.userData.dead) {
    enemyCooldown=1.1;
    enemy.userData.attackAnim=.42;

    playerHP -= enemy.userData.damage;
    player.userData.hitAnim=.2;

    updateHealth();

    if (playerHP<=0) {
      playerHP=0;
      updateHealth();
      loseGame();
    }
  }

  const cameraDistance=8;
  const cameraHeight=4.2;

  const behindX=-Math.sin(player.rotation.y);
  const behindZ=-Math.cos(player.rotation.y);

  const desiredCamera = new THREE.Vector3(
    player.position.x+behindX*cameraDistance,
    player.position.y+cameraHeight,
    player.position.z+behindZ*cameraDistance
  );

  camera.position.lerp(
    desiredCamera,
    1-Math.pow(.001,dt)
  );

  camera.lookAt(
    player.position.x,
    player.position.y+1.5,
    player.position.z
  );
}

// ========================================
// TOMBOL MENU DAN PERTARUNGAN
// ========================================

$("playButton").onclick = startGame;
$("againButton").onclick = startGame;

$("menuButton").onclick = () => {
  running=false;
  stopJoy();
  $("result").classList.add("hidden");
  showScreen("menuScreen");
};

$("attackButton").addEventListener("pointerdown",e => {
  e.preventDefault();
  playerAttack();
});

$("shootButton").addEventListener("pointerdown",e => {
  e.preventDefault();
  shootArrow();
});

$("jumpButton").addEventListener("pointerdown",e => {
  e.preventDefault();

  if (running && player && player.position.y<=0) {
    jumpVelocity=8;
  }
});

// ========================================
// ANALOG / JOYSTICK
// ========================================

const joy = $("joystick");
const stick = $("stick");
let joyPointer = null;

function moveJoy(e) {
  const r = joy.getBoundingClientRect();

  let x = e.clientX-(r.left+r.width/2);
  let y = e.clientY-(r.top+r.height/2);

  const max = Math.min(r.width,r.height)*.34;
  const len = Math.hypot(x,y);

  if (len>max) {
    x=x/len*max;
    y=y/len*max;
  }

  stick.style.transform=`translate(${x}px,${y}px)`;
  joystick.x=x/max;
  joystick.y=-y/max;
}

function stopJoy() {
  joyPointer=null;
  joystick.x=0;
  joystick.y=0;

  if (stick) stick.style.transform="translate(0px,0px)";
}

joy.addEventListener("pointerdown",e => {
  e.preventDefault();
  if (!running) return;

  joyPointer=e.pointerId;

  try { joy.setPointerCapture(e.pointerId); } catch(error) {}

  moveJoy(e);
});

joy.addEventListener("pointermove",e => {
  if (e.pointerId===joyPointer) {
    e.preventDefault();
    moveJoy(e);
  }
});

joy.addEventListener("pointerup",e => {
  if (e.pointerId===joyPointer) stopJoy();
});

joy.addEventListener("pointercancel",stopJoy);
joy.addEventListener("lostpointercapture",stopJoy);
window.addEventListener("blur",stopJoy);

// ========================================
// KEYBOARD
// ========================================

window.addEventListener("keydown",e => {
  if (e.key==="w" || e.key==="ArrowUp") joystick.y=1;
  if (e.key==="s" || e.key==="ArrowDown") joystick.y=-1;
  if (e.key==="a" || e.key==="ArrowLeft") joystick.x=-1;
  if (e.key==="d" || e.key==="ArrowRight") joystick.x=1;
  if (e.code==="Space") playerAttack();
});

window.addEventListener("keyup",e => {
  if (["w","ArrowUp","s","ArrowDown"].includes(e.key)) joystick.y=0;
  if (["a","ArrowLeft","d","ArrowRight"].includes(e.key)) joystick.x=0;
});

// ========================================
// RESIZE
// ========================================

window.addEventListener("resize",() => {
  if (camera && renderer) {
    camera.aspect=innerWidth/innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth,innerHeight);
  }
});

// ========================================
// MULTIPLAYER - SATU SERVER
// MASUK MAP TANPA MENUNGGU 2 ORANG
// ========================================

const MP = {
  channel: null,
  players: {},
  active: false,
  connecting: false,
  playerId: null
};

async function joinMultiplayer() {
  if (!user || !profile) {
    alert("Silakan login terlebih dahulu!");
    return;
  }

  if (MP.active || MP.connecting) return;

  MP.connecting = true;
  MP.playerId = user.id;

  $("roomMessage").textContent = "Menghubungkan ke server...";

  MP.channel = sb.channel("sword-battle-main", {
    config: {
      presence: {
        key: user.id
      }
    }
  });

  MP.channel
    .on("presence", { event: "sync" }, () => {
      const state = MP.channel.presenceState();
      MP.players = {};

      Object.keys(state).forEach(id => {
        if (id !== MP.playerId && state[id][0]) {
          MP.players[id] = state[id][0];
        }
      });

      updateMultiplayerPlayers();
    })
    .on("broadcast", { event: "position" }, ({ payload }) => {
      if (!payload || payload.id === MP.playerId) return;

      MP.players[payload.id] = payload;
      updateMultiplayerPlayers();
    });

  MP.channel.subscribe(async status => {
    if (status === "SUBSCRIBED") {
      try {
        await MP.channel.track({
          id: MP.playerId,
          username: profile.username
        });

        MP.active = true;
        MP.connecting = false;

        updateMultiplayerPlayers();

        // LANGSUNG MASUK MAP MESKIPUN SENDIRIAN
        startGame();

      } catch (error) {
        console.error("Gagal masuk server:", error);
        MP.active = false;
        MP.connecting = false;
        $("roomMessage").textContent = "Gagal masuk server.";
      }
    }

    if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
      MP.active = false;
      MP.connecting = false;

      $("roomMessage").textContent =
        "Gagal terhubung. Periksa koneksi internet dan Supabase Realtime.";
    }

    if (status === "CLOSED") {
      MP.active = false;
      MP.connecting = false;
    }
  });
}

function updateMultiplayerPlayers() {
  if (!MP.active) return;

  const total = Object.keys(MP.players).length + 1;

  if ($("roomMessage")) {
    $("roomMessage").textContent =
      "Server online • Pemain: " + total;
  }
}

async function leaveMultiplayer() {
  if (MP.channel) {
    try {
      await sb.removeChannel(MP.channel);
    } catch (e) {
      console.error("Gagal keluar server:", e);
    }
  }

  MP.channel = null;
  MP.active = false;
  MP.connecting = false;
  MP.players = {};

  if ($("roomMessage")) {
    $("roomMessage").textContent = "";
  }
}

// TOMBOL MULTIPLAYER
$("multiButton").onclick = async () => {
  showScreen("multiScreen");
  await joinMultiplayer();
};

// TOMBOL KEMBALI
$("backMulti").onclick = async () => {
  await leaveMultiplayer();
  running = false;
  showScreen("menuScreen");
};

// KIRIM POSISI PEMAIN KE SERVER
setInterval(async () => {
  if (!MP.active || !MP.channel || !running || !player) return;

  try {
    await MP.channel.send({
      type: "broadcast",
      event: "position",
      payload: {
        id: MP.playerId,
        username: profile.username,
        x: player.position.x,
        y: player.position.y,
        z: player.position.z,
        rotation: player.rotation.y
      }
    });
  } catch (e) {
    console.error("Gagal mengirim posisi:", e);
  }
}, 150);
