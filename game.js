  // ========================================
// SWORD BATTLE 3D - MULTIPLAYER 10 PLAYER
// Memerlukan config.js sebelum game.js
// ========================================

let user = null, profile = null;
let scene, camera, renderer, clock;function shootArrow() {
  if (!running || gameEnded || attackCooldown>0) r  

  if (equippedWeapon === "fireBow") arrowColor = 0xff4515;
  if (equippedWeapon === "iceBow") arrowColor = 0x55ddff;

  const material = new THREE.MeshStandardMaterial({
    color: arrowColor,
    emissive: arrowColor,
    emissiveIntensity: .35,
    metalness: .45,
    roughness: .3
  });

  // Batang anak panah
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(.025, .025, 1.05, 8),
    material
  );

  arrow.add(shaft);

  // Ujung anak panah
  const head = new THREE.Mesh(
    new THREE.ConeGeometry(.075, .24, 8),
    material
  );

  head.position.y = .63;
  arrow.add(head);

  // Bulu ekor anak panah
  const featherMat = new THREE.MeshStandardMaterial({
    color: equippedWeapon === "fireBow" ? 0xff6a20 :
      equippedWeapon === "iceBow" ? 0x55ddff : 0xffffff
  });

  for (const side of [-1, 1]) {
    const feather = new THREE.Mesh(
      new THREE.BoxGeometry(.13, .22, .025),
      featherMat
    );

    feather.position.set(side * .055, -.40, 0);
    feather.rotation.z = side * .35;
    arrow.add(feather);
  }

  arrow.position.set(
    player.position.x + direction.x * .8,
    player.position.y + 1.5,
    player.position.z + direction.z * .8
  );

  arrow.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    direction
  );

  scene.add(arrow);

  projectiles.push({
    mesh: arrow,
    velocity: direction.multiplyScalar(28),
    life: 2.5,
    damage: equippedWeapon === "fireBow" ? 30 :
      equippedWeapon === "iceBow" ? 25 : 22
  });
}eturn;

  attackCooldown = .75;
  triggerKnightAttack(player,"side");
// ========================================
// MENERIMA POSISI PEMAIN LAIN
// ========================================

function receivePlayerPosition(p) {
  if (!p || !p.id || !scene || gameMode!=="multi") return;

  let r = remotePlayers[p.id];

  if (!r) {
    const mesh = makeKnight(0xa52d36);

    mesh.position.set(
      Number(p.x) || 0,
      Number(p.y) || 0,
      Number(p.z) || 0

    );

    mesh.rotation.y = Number(p.rotation) || 0;

    const labels = attachPlayerLabels(
      mesh,
      p.username || "Pemain"
    );

    scene.add(mesh);

    r = {
      mesh,
      tag:labels.nameTag,
      healthBar:labels.healthBar,
      username:p.username || "Pemain",
      slot:p.slot || 0,
      hp:100,
      targetX:Number(p.x) || 0,
      targetY:Number(p.y) || 0,
      targetZ:Number(p.z) || 0,
      targetRotation:Number(p.rotation) || 0
    };

    remotePlayers[p.id] = r;
  }

  r.targetX = Number(p.x) || 0;
  r.targetY = Number(p.y) || 0;
  r.targetZ = Number(p.z) || 0;
  r.targetRotation = Number(p.rotation) || 0;

  r.hp = Number(p.hp ?? 100);

  setHeadHealthBar(r.healthBar,r.hp);

  r.slot = p.slot || r.slot;

  if (p.username && p.username !== r.username) {
    r.username = p.username;

    if (r.tag) {
      r.mesh.remove(r.tag);

      if (r.tag.material.map) {
        r.tag.material.map.dispose();
      }

      r.tag.material.dispose();
    }

    r.tag = makeNameTag(r.username,"#ffffff");
    r.mesh.add(r.tag);
  }

  if ($("enemyName")) {
    $("enemyName").textContent = r.username;
  }
}

function removeRemotePlayer(id) {
  const r = remotePlayers[id];
  if (!r) return;

  if (scene) scene.remove(r.mesh);

  if (r.tag) {
    if (r.tag.material.map) r.tag.material.map.dispose();
    r.tag.material.dispose();
  }

  if (r.healthBar) {
    if (r.healthBar.material.map) {
      r.healthBar.material.map.dispose();
    }

    r.healthBar.material.dispose();
  }

  delete remotePlayers[id];

  if (gameMode==="multi") {
    enemyHP = 100;
    updateHealth();

    if ($("enemyName")) $("enemyName").textContent = "PEMAIN ONLINE";
    if ($("message")) $("message").textContent = "Teman keluar dari server.";
  }
}


  if (gameMode==="multi") {
    sendMultiplayerAttack("side");
    $("message").textContent = "🏹 MENEMBAK!";
    return;
  }

  const direction = new THREE.Vector3(
    Math.sin(player.rotation.y),
    0,
    Math.cos(player.rotation.y)
  ).normalize();

  const arrow = new THREE.Group();

  function createArena(). {
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(110,110),
    new THREE.MeshStandardMaterial({color:0x45634c})
  );

  ground.rotation.x = -Math.PI/2;
  ground.receiveShadow = true;
  scene.add(ground);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(22,64),
    new THREE.MeshStandardMaterial({color:0x77736b})
  );

  floor.rotation.x = -Math.PI/2;
  floor.position.y = .02;
  scene.add(floor);

  scene.add(new THREE.GridHelper(110,55,0x657b68,0x526752));

  for (let i=0;i<28;i++) {
    const a = i/28*Math.PI*2;
    const r = 28+(i%3)*4;
    const h = 2+Math.random()*4;
    const tree = new THREE.Group();

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(.25,.4,h,7),
      new THREE.MeshStandardMaterial({color:0x65452c})
    );

    trunk.position.y = h/2;
    tree.add(trunk);

    const leaves = new THREE.Mesh(
      new THREE.ConeGeometry(1.8,4,7),
      new THREE.MeshStandardMaterial({color:0x28583c})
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

function updateProjectiles(dt) {
  if (!enemy) return;

  for (let i=projectiles.length-1;i>=0;i--) {
    const p = projectiles[i];

    p.mesh.position.x += p.velocity.x*dt;
    p.mesh.position.y += p.velocity.y*dt;
    p.mesh.position.z += p.velocity.z*dt;
    p.life -= dt;

    const dx = p.mesh.position.x-enemy.position.x;
    const dz = p.mesh.position.z-enemy.position.z;

    if (Math.hypot(dx,dz)<1.15 && p.mesh.position.y<3.2) {
      enemyHP -= p.damage;
      enemy.userData.hitAnim = .2;
      updateHealth();

      scene.remove(p.mesh);
      projectiles.splice(i,1);

      if (enemyHP<=0) {
        enemyHP=0;
        enemy.userData.dead=true;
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

let player, enemy;
let running = false, gameEnded = false;
let playerHP = 100, enemyHP = 100;
let attackCooldown = 0, enemyCooldown = 0;
let jumpVelocity = 0;
let joystick = { x: 0, y: 0 };
let arenaLimit = 230;
let projectiles = [];
let gameMode = "solo";
let remotePlayers = {};
let playerSlot = 0;
let syncTimer = 0;
let attackSequence = 0;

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
  ["authScreen","menuScreen","multiScreen","gameScreen","shopScreen"]
    .forEach(x => {
      if ($(x)) $(x).classList.add("hidden");
    });

  if ($(id)) $(id).classList.remove("hidden");
}

// ========================================
// TOKO
// ========================================

const shopCatalog = [
  {id:"default",name:"Blue Knight",type:"skin",price:0,color:0x2879db,icon:"🔵"},
  {id:"dark",name:"Dark Knight",type:"skin",price:100,color:0x292929,icon:"⚫"},
  {id:"gold",name:"Golden Knight",type:"skin",price:200,color:0xffc928,icon:"🟡"},
  {id:"ice",name:"Ice Knight",type:"skin",price:250,color:0x55dfff,icon:"❄️"},
  {id:"forest",name:"Forest Knight",type:"skin",price:300,color:0x29964d,icon:"🌲"},
  {id:"fire",name:"Fire Knight",type:"skin",price:400,color:0xe64b24,icon:"🔥"},
  {id:"shadow",name:"Shadow Knight",type:"skin",price:500,color:0x542b80,icon:"🌑"},
  {id:"samurai",name:"Samurai",type:"skin",price:600,color:0xb72d39,icon:"🥷"},
  {id:"royal",name:"Royal Knight",type:"skin",price:700,color:0x8b65d6,icon:"👑"},
  {id:"demon",name:"Demon Knight",type:"skin",price:850,color:0x9d1734,icon:"😈"},
  {id:"diamond",name:"Diamond Knight",type:"skin",price:1000,color:0x75e9ef,icon:"💎"},
  {id:"sword",name:"Pedang Besi",type:"weapon",price:0,icon:"⚔️"},
  {id:"goldSword",name:"Pedang Emas",type:"weapon",price:250,icon:"🗡️"},
  {id:"bow",name:"Busur Biasa",type:"weapon",price:300,icon:"🏹"},
  {id:"fireBow",name:"Busur Api",type:"weapon",price:500,icon:"🔥"},
  {id:"iceBow",name:"Busur Es",type:"weapon",price:650,icon:"❄️"}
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

  const {data,error} = await sb
    .from("profiles")
    .select("*")
    .eq("id",user.id)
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
    const {data:sessionData,error:sessionError} =
      await sb.auth.getSession();

    if (sessionError) throw sessionError;

    let currentUser = sessionData.session?.user || null;

    if (!currentUser) {
      const {data,error} = await sb.auth.signInAnonymously({
        options:{data:{username,gender}}
      });

      if (error) throw error;
      currentUser = data.user;
    }

    user = currentUser;

    const {data:ownProfile,error:ownError} = await sb
      .from("profiles")
      .select("*")
      .eq("id",user.id)
      .maybeSingle();

    if (ownError) throw ownError;

    if (ownProfile) {
      const {data:updated,error:updateError} = await sb
        .from("profiles")
        .update({username,gender})
        .eq("id",user.id)
        .select()
        .single();

      if (updateError) throw updateError;
      profile = updated;
    } else {
      const {data:existing,error:searchError} = await sb
        .from("profiles")
        .select("id,username")
        .ilike("username",username)
        .maybeSingle();

      if (searchError) throw searchError;
      if (existing) throw new Error("Username sudah digunakan pemain lain.");

      const {data:newProfile,error:insertError} = await sb
        .from("profiles")
        .insert({
          id:user.id,
          username,
          gender,
          level:1,
          exp:0,
          coins:0,
          wins:0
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
    console.error(e);
    $("authMessage").textContent = e.message;
  } finally {
    $("authButton").disabled = false;
  }
};

// ========================================
// PULIHKAN SESI
// ========================================

sb.auth.getSession().then(async ({data,error}) => {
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
// INVENTARIS
// ========================================

function saveInventory() {
  if (!user) return;

  localStorage.setItem("swordInventory_" + user.id,JSON.stringify({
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
      const d = JSON.parse(saved);
      inventory = d.inventory || {skins:["default"],weapons:["sword"]};
      equippedSkin = d.equippedSkin || "default";
      equippedWeapon = d.equippedWeapon || "sword";
      shopWallet = Number(d.shopWallet ?? profile.coins);
      lastProfileCoins = Number(d.lastProfileCoins ?? profile.coins);
    } catch (e) {
      inventory = {skins:["default"],weapons:["sword"]};
      equippedSkin = "default";
      equippedWeapon = "sword";
      shopWallet = Number(profile.coins || 0);
      lastProfileCoins = Number(profile.coins || 0);
    }
  } else {
    inventory = {skins:["default"],weapons:["sword"]};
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

    if (newCoins > oldCoins) shopWallet += newCoins - oldCoins;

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
      : owned ? "PAKAI" : "BELI " + item.price + " KOIN";

    button.disabled = equipped;

    button.onclick = () => {
      if (equipped) return;

      if (!owned) {
        if (shopWallet < item.price) {
          alert("Koin kamu belum cukup!");
          return;
        }

        shopWallet -= item.price;

        if (item.type === "skin") inventory.skins.push(item.id);
        else inventory.weapons.push(item.id);
      }

      if (item.type === "skin") equippedSkin = item.id;
      else equippedWeapon = item.id;

      saveInventory();
      renderShop();
    };

    card.append(preview,name,type,button);
    container.appendChild(card);
  });
}

$("shopButton").onclick = showShop;
$("closeShop").onclick = () => {
  updateProfileUI();
  showScreen("menuScreen");
};

// ========================================
// KARAKTER
// ========================================

function makeKnight(color) {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color:color,
    roughness:.48,
    metalness:.12
  });

  const armMat = new THREE.MeshStandardMaterial({
    color:0x101722,
    roughness:.55,
    metalness:.15
  });

  const swordMat = new THREE.MeshStandardMaterial({
    color:0xdde8f5,
    metalness:.9,
    roughness:.18
  });

  const handleMat = new THREE.MeshStandardMaterial({
    color:0x80502b,
    roughness:.8
  });

  const darkMetal = new THREE.MeshStandardMaterial({
    color:0x273443,
    metalness:.65,
    roughness:.35
  });

  function addPart(parent,geometry,material,x,y,z) {
    const mesh = new THREE.Mesh(geometry,material);
    mesh.position.set(x,y,z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  const body = new THREE.Group();
  body.position.y = 1.48;
  group.add(body);

  addPart(body,new THREE.BoxGeometry(.96,1.16,.58),bodyMat,0,0,0);

  for (const x of [-.35,.35]) {
    for (const y of [-.43,.43]) {
      for (const z of [-.20,.20]) {
        addPart(
          body,
          new THREE.SphereGeometry(.13,12,12),
          bodyMat,
          x,y,z
        );
      }
    }
  }

  const head = addPart(
    body,
    new THREE.SphereGeometry(.43,32,24),
    bodyMat,
    0,.86,0
  );

  addPart(body,new THREE.CylinderGeometry(.16,.18,.18,16),bodyMat,0,.57,0);

  addPart(body,new THREE.SphereGeometry(.25,16,16),bodyMat,-.53,.42,0);
  addPart(body,new THREE.SphereGeometry(.25,16,16),bodyMat,.53,.42,0);

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-.25,-.57,0);
  body.add(leftLeg);

  addPart(
    leftLeg,
    new THREE.CapsuleGeometry(.21,.60,6,12),
    bodyMat,
    0,-.34,0
  );

  const rightLeg = new THREE.Group();
  rightLeg.position.set(.25,-.57,0);
  body.add(rightLeg);

  addPart(
    rightLeg,
    new THREE.CapsuleGeometry(.21,.60,6,12),
    bodyMat,
    0,-.34,0
  );

  const leftArm = new THREE.Group();
  leftArm.position.set(-.62,.35,0);
  body.add(leftArm);

  addPart(
    leftArm,
    new THREE.CapsuleGeometry(.22,.52,6,12),
    armMat,
    0,-.31,0
  );

  const rightArm = new THREE.Group();
  rightArm.position.set(.62,.35,0);
  body.add(rightArm);

  addPart(
    rightArm,
    new THREE.CapsuleGeometry(.22,.52,6,12),
    armMat,
    0,-.31,0
  );

  addPart(rightArm,new THREE.SphereGeometry(.19,16,16),armMat,0,-.62,.04);
  addPart(leftArm,new THREE.SphereGeometry(.19,16,16),armMat,0,-.62,.04);

  // PEDANG
  const sword = new THREE.Group();

  addPart(
    sword,
    new THREE.CylinderGeometry(.055,.065,.32,10),
    handleMat,
    0,-.10,0
  );

  addPart(
    sword,
    new THREE.BoxGeometry(.42,.075,.13),
    darkMetal,
    0,.09,0
  );

  addPart(
    sword,
    new THREE.BoxGeometry(.105,.95,.055),
    swordMat,
    0,.60,0
  );

  const tip = addPart(
    sword,
    new THREE.ConeGeometry(.075,.23,4),
    swordMat,
    0,1.18,0
  );

  tip.rotation.y = Math.PI/4;

  addPart(
    sword,
    new THREE.SphereGeometry(.085,12,12),
    darkMetal,
    0,-.29,0
  );

  sword.position.set(0,-.64,.16);
  rightArm.add(sword);

  // BUSUR
  const bow = new THREE.Group();

  const bowCurve = new THREE.Mesh(
    new THREE.TorusGeometry(.40,.045,8,24,Math.PI),
    new THREE.MeshStandardMaterial({color:0x9b572b})
  );

  bowCurve.rotation.z = Math.PI/2;
  bow.add(bowCurve);

  const bowString = new THREE.Mesh(
    new THREE.CylinderGeometry(.012,.012,.8,6),
    new THREE.MeshStandardMaterial({color:0xffffff})
  );

  bowString.position.x = .02;
  bow.add(bowString);

  bow.position.set(0,-.62,.18);
  bow.rotation.z = Math.PI/2;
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

  group.userData.walkTime = 0;
  group.userData.attackAnim = 0;
  group.userData.attackType = "side";
  group.userData.hitAnim = 0;
  group.userData.dead = false;
  group.userData.deathTime = 0;

// ========================================
// UPDATE 8A - BAGIAN CUSTOM SKIN
// ========================================

// MAHKOTA
const crown = new THREE.Group();

addPart(
  crown,
  new THREE.CylinderGeometry(.30,.38,.16,8),
  darkMetal,
  0,0,0
);

for (let i=0;i<5;i++) {
  const angle = i/5*Math.PI*2;

  addPart(
    crown,
    new THREE.ConeGeometry(.09,.30,5),
    swordMat,
    Math.cos(angle)*.25,
    .20,
    Math.sin(angle)*.25
  );
}

crown.position.set(0,1.30,0);
body.add(crown);

// TANDUK
const horns = new THREE.Group();

for (const side of [-1,1]) {
  const horn = addPart(
    horns,
    new THREE.ConeGeometry(.13,.48,8),
    swordMat,
    side*.30,.12,0
  );

  horn.rotation.z = -side*.45;
}

horns.position.set(0,1.12,0);
body.add(horns);

// SAYAP
const wings = new THREE.Group();

for (const side of [-1,1]) {
  const wing = addPart(
    wings,
    new THREE.BoxGeometry(.65,.85,.12),
    armMat,
    side*.48,0,0
  );

  wing.rotation.z = -side*.45;
}

wings.position.set(0,.25,-.30);
body.add(wings);

// DATA BAGIAN SKIN
group.userData.appearanceParts = {
  bodyMat: bodyMat,
  armorMat: armMat,
  crown: crown,
  horns: horns,
  wings: wings
};

group.userData.appearance = {...defaultAppearance};

crown.visible = defaultAppearance.accessory === "crown";
horns.visible = defaultAppearance.accessory === "horns";
wings.visible = defaultAppearance.accessory === "wings";

  return group;
}

// ========================================
// MEMULAI ANIMASI SERANGAN
// ========================================

function triggerKnightAttack(character,type="side") {
  if (!character) return;

  character.userData.attackAnim = .48;
  character.userData.attackType = type;

  // Reset posisi tangan sebelum animasi dimulai
  character.userData.rightArm.rotation.set(0,0,0);
}

// ========================================
// ANIMASI KARAKTER - DIPERBAIKI
// ========================================

function animateKnight(c,dt,moving) {
  if (!c) return;

  const d = c.userData;

  d.walkTime += dt * (moving ? 10 : 2);

  const swing = moving
    ? Math.sin(d.walkTime)*.55
    : Math.sin(d.walkTime)*.025;

  // Kaki berjalan
  d.leftLeg.rotation.x = swing;
  d.rightLeg.rotation.x = -swing;

  // Tangan kiri ikut bergerak saat berjalan
  d.leftArm.rotation.x = -swing*.45;
  d.leftArm.rotation.y = 0;
  d.leftArm.rotation.z = 0;

  // Badan hanya naik turun sedikit saat berjalan.
  // Tidak diputar ketika menyerang agar karakter tidak rebah.
  d.body.position.y = 1.48 +
    (moving ? Math.abs(Math.sin(d.walkTime*2))*.045 : 0);

  // ======================================
  // ANIMASI AYUNAN PEDANG
  // ======================================

  if (d.attackAnim > 0) {
    d.attackAnim = Math.max(0,d.attackAnim-dt);

    const duration = .48;
    const p = 1-(d.attackAnim/duration);

    const arm = d.rightArm;

    // Fase 1: tangan menarik pedang ke belakang
    // Fase 2: tangan mengayun pedang ke depan
    // Fase 3: tangan kembali ke posisi normal

    let angleZ = 0;
    let angleX = 0;
    let angleY = 0;

    if (p < .28) {
      // Tarik pedang ke belakang
      const t = p/.28;
      const smooth = t*t*(3-2*t);

      angleZ = -1.05*smooth;
      angleX = -.25*smooth;
      angleY = -.12*smooth;

    } else if (p < .68) {
      // Tebasan pedang dari belakang ke depan
      const t = (p-.28)/.40;
      const smooth = t*t*(3-2*t);

      angleZ = -1.05 + 1.85*smooth;
      angleX = -.25 + .45*smooth;
      angleY = -.12 + .20*smooth;

    } else {
      // Kembalikan tangan ke posisi awal
      const t = (p-.68)/.32;
      const smooth = t*t*(3-2*t);

      angleZ = .80*(1-smooth);
      angleX = .20*(1-smooth);
      angleY = .08*(1-smooth);
    }

    // Variasi jenis tebasan tanpa memutar badan
    if (d.attackType==="down") {
      angleX -= .35;
    } else if (d.attackType==="up") {
      angleX += .35;
    }

    arm.rotation.x = angleX;
    arm.rotation.y = angleY;
    arm.rotation.z = angleZ;

    // PENTING:
    // Badan tidak diputar saat serangan.
    d.body.rotation.set(0,0,0);

  } else {
    // Posisi tangan normal setelah serangan selesai
    d.rightArm.rotation.x = 0;
    d.rightArm.rotation.y = 0;
    d.rightArm.rotation.z = 0;

    d.body.rotation.set(0,0,0);
  }

  // Animasi terkena serangan hanya sedikit bergoyang.
  // Tidak mengubah kemiringan badan secara berlebihan.
  if (d.hitAnim > 0) {
    d.hitAnim = Math.max(0,d.hitAnim-dt);
    d.body.rotation.z = Math.sin(d.hitAnim/.2*Math.PI)*.08;
  } else if (!d.dead && d.attackAnim<=0) {
    d.body.rotation.z = 0;
  }
}

// ========================================
// NAMA PEMAIN DI ATAS KEPALA
// ========================================

function makeNameTag(text,color) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;

  const ctx = canvas.getContext("2d");

  ctx.font = "bold 48px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(String(text).slice(0,18),256,64);

  const texture = new THREE.CanvasTexture(canvas);

  const material = new THREE.SpriteMaterial({
    map:texture,
    transparent:true,
    depthTest:false
  });

  const sprite = new THREE.Sprite(material);
  sprite.scale.set(2.5,.62,1);
  sprite.position.y = 3.85;

  return sprite;
}

// ========================================
// BAR DARAH MERAH DI ATAS KEPALA
// ========================================

function makeHeadHealthBar() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 32;

  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#222222";
  ctx.fillRect(0,0,256,32);

  ctx.fillStyle = "#ff2020";
  ctx.fillRect(3,3,250,26);

  const texture = new THREE.CanvasTexture(canvas);

  const material = new THREE.SpriteMaterial({
    map:texture,
    transparent:true,
    depthTest:false
  });

  const sprite = new THREE.Sprite(material);
  sprite.scale.set(1.8,.23,1);
  sprite.position.y = 3.38;

  sprite.userData.canvas = canvas;
  sprite.userData.context = ctx;
  sprite.userData.texture = texture;

  return sprite;
}

function setHeadHealthBar(bar,hp) {
  if (!bar) return;

  const ctx = bar.userData.context;
  const canvas = bar.userData.canvas;

  if (!ctx || !canvas) return;

  const health = Math.max(0,Math.min(100,Number(hp)||0));

  ctx.clearRect(0,0,canvas.width,canvas.height);

  ctx.fillStyle = "#222222";
  ctx.fillRect(0,0,256,32);

  ctx.fillStyle = health > 30 ? "#ff2020" : "#ff0000";
  ctx.fillRect(3,3,250*(health/100),26);

  bar.userData.texture.needsUpdate = true;
}

function attachPlayerLabels(character,username) {
  const nameTag = makeNameTag(username,"#ffffff");
  const healthBar = makeHeadHealthBar();

  character.add(nameTag);
  character.add(healthBar);

  setHeadHealthBar(healthBar,100);

  character.userData.nameTag = nameTag;
  character.userData.healthBar = healthBar;

  return {nameTag,healthBar};
}


// ========================================
// UPDATE 7 - MAP SUPER LUAS
// ========================================

function createArena() {
  // TANAH UTAMA
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(500,500),
    new THREE.MeshStandardMaterial({
      color:0x45634c,
      roughness:.9
    })
  );

  ground.rotation.x = -Math.PI/2;
  ground.receiveShadow = true;
  scene.add(ground);

  // ARENA TENGAH
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(35,96),
    new THREE.MeshStandardMaterial({
      color:0x77736b,
      roughness:.8
    })
  );

  floor.rotation.x = -Math.PI/2;
  floor.position.y = .02;
  floor.receiveShadow = true;
  scene.add(floor);

  // GRID MAP
  scene.add(
    new THREE.GridHelper(
      500,
      100,
      0x657b68,
      0x526752
    )
  );

  // POHON DI SEKITAR MAP
  for (let i=0;i<140;i++) {
    const a = Math.random()*Math.PI*2;
    const r = 45+Math.random()*190;
    const h = 3+Math.random()*5;

    const tree = new THREE.Group();

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(.3,.5,h,8),
      new THREE.MeshStandardMaterial({
        color:0x65452c
      })
    );

    trunk.position.y = h/2;
    trunk.castShadow = true;
    tree.add(trunk);

    const leaves = new THREE.Mesh(
      new THREE.ConeGeometry(2.2,5,8),
      new THREE.MeshStandardMaterial({
        color:0x28583c
      })
    );

    leaves.position.y = h+2;
    leaves.castShadow = true;
    tree.add(leaves);

    tree.position.set(
      Math.cos(a)*r,
      0,
      Math.sin(a)*r
    );

    scene.add(tree);
  }

  // BATU HIASAN
  for (let i=0;i<90;i++) {
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(
        .5+Math.random()*1.5,
        0
      ),
      new THREE.MeshStandardMaterial({
        color:0x777b78,
        roughness:1
      })
    );

    const a = Math.random()*Math.PI*2;
    const r = 40+Math.random()*190;

    rock.position.set(
      Math.cos(a)*r,
      .5,
      Math.sin(a)*r
    );

    rock.rotation.set(
      Math.random(),
      Math.random(),
      Math.random()
    );

    rock.castShadow = true;
    scene.add(rock);
  }

  // CAHAYA
  scene.add(
    new THREE.HemisphereLight(
      0xcce5ff,
      0x45523b,
      2
    )
  );

  const sun = new THREE.DirectionalLight(
    0xffffff,
    2
  );

  sun.position.set(-40,80,40);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048,2048);
  scene.add(sun);
}

// ========================================
// THREE SETUP
// ========================================

function setupThree() {
  if (renderer) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x91b5d0);
  scene.fog = new THREE.Fog(0x91b5d0,45,105);

  camera = new THREE.PerspectiveCamera(
    65,innerWidth/innerHeight,.1,180
  );

  renderer = new THREE.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
  renderer.setSize(innerWidth,innerHeight);

  renderer.shadowMap.enabled = true;

  $("gameCanvas").appendChild(renderer.domElement);

  clock = new THREE.Clock();
  createArena();
  animate();
}

// ========================================
// MULAI GAME SOLO ATAU MABAR
// ========================================

function startGame(mode="solo") {
  if (!profile) return;

  gameMode = mode;
  $("result").classList.add("hidden");
  $("message").textContent = "";
  showScreen("gameScreen");

  loadInventory();
  setupThree();

  if (player) scene.remove(player);
  if (enemy) scene.remove(enemy);

  Object.values(remotePlayers).forEach(r => scene.remove(r.mesh));
  remotePlayers = {};

  projectiles.forEach(p => scene.remove(p.mesh));
  projectiles = [];

  const selectedSkin = shopCatalog.find(
    i => i.id===equippedSkin && i.type==="skin"
  );

  const color = selectedSkin ? selectedSkin.color : 0x2879db;
  player = makeKnight(color);
// TERAPKAN SKIN CUSTOM
loadCharacterAppearance();
applyCharacterAppearance(player, characterAppearance);
  const usingBow = ["bow","fireBow","iceBow"].includes(equippedWeapon);

  player.userData.sword.visible = !usingBow;
  player.userData.bow.visible = usingBow;

  if (equippedWeapon==="goldSword") {
    player.userData.sword.children.forEach(mesh => {
      if (mesh.material && mesh.material.color) {
        mesh.material.color.set(0xffd700);
      }
    });
  }

  if (equippedWeapon==="fireBow") {
    player.userData.bow.children[0].material.color.set(0xff4515);
  }

  if (equippedWeapon==="iceBow") {
    player.userData.bow.children[0].material.color.set(0x55ddff);
  }

  $("attackButton").classList.toggle("hidden",usingBow);
  $("shootButton").classList.toggle("hidden",!usingBow);

  if (gameMode==="multi") {
    const angle = ((playerSlot - 1) / 10) * Math.PI * 2;
    const radius = 8;

    player.position.set(
      Math.cos(angle) * radius,
      0,
      Math.sin(angle) * radius
    );

    player.rotation.y = Math.atan2(
      -player.position.x,
      -player.position.z
    );

    attachPlayerLabels(player,profile.username);

    enemy = null;

    $("playerName").textContent = profile.username;
    $("enemyName").textContent = "PEMAIN ONLINE";
    $("message").textContent = "";
  } else {
    player.position.set(0,0,5);
    player.rotation.y = Math.PI;

    enemy = makeKnight(0xa52d36);
    enemy.position.set(0,0,-5);
    scene.add(enemy);

    playerHP = 100;

    const difficulty = 1+Math.min(profile.wins,30)*.08;
    enemyHP = Math.round(100*difficulty);

    enemy.userData.speed = 1.6+Math.min(profile.wins,30)*.055;
    enemy.userData.damage = 8+Math.min(profile.wins,30)*.5;

    $("playerName").textContent = profile.username;
    $("enemyName").textContent = "AI LEVEL "+(profile.wins+1);
  }

  scene.add(player);

  playerHP = 100;

  if (gameMode==="multi") enemyHP = 100;

  attackCooldown = 0;
  enemyCooldown = 0;
  jumpVelocity = 0;
  syncTimer = 0;
  gameEnded = false;
  running = true;

  stopJoy();
  updateHealth();
}

// ========================================
// HEALTH
// ========================================

function updateHealth() {
  if (!$("playerHP")) return;

  $("playerHP").style.width = Math.max(0,playerHP)+"%";
  $("enemyHP").style.width = Math.max(0,enemyHP)+"%";

  $("playerHPText").textContent = Math.max(0,Math.ceil(playerHP))+" HP";
  $("enemyHPText").textContent = Math.max(0,Math.ceil(enemyHP))+" HP";

  if (player && player.userData.healthBar) {
    setHeadHealthBar(player.userData.healthBar,playerHP);
  }
}

// ========================================
// MULTIPLAYER
// ========================================

const MP = {
  channel:null,
  active:false,
  connecting:false,
  playerId:null,
  slot:0
};

function mpMessage(msg) {
  if ($("roomMessage")) $("roomMessage").textContent = msg;
}

async function joinMultiplayer() {
  if (!user || !profile) {
    alert("Silakan login terlebih dahulu!");
    return;
  }

  if (MP.active || MP.connecting) return;

  MP.connecting = true;
  MP.playerId = user.id;
  mpMessage("Mencari slot pemain...");

  try {
    const {data:slot,error} = await sb.rpc("join_game_server");

    if (error) throw error;

    MP.slot = Number(slot);
    playerSlot = MP.slot;

    if (MP.slot < 1 || MP.slot > 10) {
      throw new Error("Nomor pemain dari server tidak valid.");
    }

    mpMessage("Slot PLAYER "+MP.slot+" didapat. Menghubungkan...");

    const channel = sb.channel("sword-battle-main",{
      config:{
        broadcast:{self:false},
        presence:{key:user.id}
      }
    });

    MP.channel = channel;

    channel
      .on("broadcast",{event:"position"},({payload}) => {
        if (!payload || payload.id===MP.playerId) return;
        receivePlayerPosition(payload);
      })
      .on("broadcast",{event:"attack"},({payload}) => {
        if (!payload || payload.id===MP.playerId) return;

        const remote = remotePlayers[payload.id];

        if (remote && remote.mesh) {
          triggerKnightAttack(
            remote.mesh,
            payload.attackType || "side"
          );
        }

        receivePlayerAttack(payload);
      })
      .on("broadcast",{event:"leave"},({payload}) => {
        if (!payload) return;
        removeRemotePlayer(payload.id);
      })
      .on("presence",{event:"sync"},() => {
        const state = channel.presenceState();
        const onlineIds = Object.keys(state);

        Object.keys(remotePlayers).forEach(id => {
          if (!onlineIds.includes(id)) removeRemotePlayer(id);
        });
      });

    channel.subscribe(async status => {
      if (status==="SUBSCRIBED") {
        try {
          await channel.track({
            id:user.id,
            username:profile.username,
            slot:MP.slot
          });

          MP.active = true;
          MP.connecting = false;

          mpMessage("Server online • PLAYER "+MP.slot);
          startGame("multi");
          sendMyPosition();

        } catch (e) {
          console.error(e);
          mpMessage("Gagal masuk server: "+e.message);
          await leaveMultiplayer();
        }
      }

      if (status==="CHANNEL_ERROR" || status==="TIMED_OUT") {
        MP.active = false;
        MP.connecting = false;
        mpMessage("Gagal terhubung ke server.");
        releaseServerSlot();
      }

      if (status==="CLOSED") {
        MP.active = false;
        MP.connecting = false;
      }
    });

  } catch (e) {
    console.error("Multiplayer error:",e);
    MP.connecting = false;
    MP.active = false;

    if (String(e.message).includes("SERVER PENUH")) {
      mpMessage("SERVER PENUH • Maksimal 10 pemain");
    } else {
      mpMessage("Gagal masuk: "+e.message);
    }

    await releaseServerSlot();
  }
}

async function releaseServerSlot() {
  try {
    await sb.rpc("leave_game_server");
  } catch (e) {
    console.error("Gagal melepas slot:",e);
  }
}

async function leaveMultiplayer() {
  if (MP.channel && MP.active) {
    try {
      await MP.channel.send({
        type:"broadcast",
        event:"leave",
        payload:{id:MP.playerId}
      });
    } catch (e) {}
  }

  if (MP.channel) {
    try {
      await sb.removeChannel(MP.channel);
    } catch (e) {
      console.error(e);
    }
  }

  await releaseServerSlot();

  MP.channel = null;
  MP.active = false;
  MP.connecting = false;
  MP.slot = 0;
  playerSlot = 0;

  Object.keys(remotePlayers).forEach(removeRemotePlayer);
  remotePlayers = {};

  mpMessage("");
}
// ========================================
// UPDATE 8C - TERIMA SKIN PEMAIN LAIN
// ========================================

function receivePlayerPosition(p) {
  if (!p || !p.id || !scene || gameMode !== "multi") return;

  let r = remotePlayers[p.id];

  if (!r) {
    const mesh = makeKnight(0xa52d36);

    mesh.position.set(
      Number(p.x) || 0,
      Number(p.y) || 0,
      Number(p.z) || 0
    );

    mesh.rotation.y = Number(p.rotation) || 0;

    const labels = attachPlayerLabels(
      mesh,
      p.username || "Pemain"
    );

    scene.add(mesh);

    r = {
      mesh,
      tag: labels.nameTag,
      healthBar: labels.healthBar,
      username: p.username || "Pemain",
      slot: p.slot || 0,
      hp: 100,
      targetX: Number(p.x) || 0,
      targetY: Number(p.y) || 0,
      targetZ: Number(p.z) || 0,
      targetRotation: Number(p.rotation) || 0
    };

    remotePlayers[p.id] = r;
  }

  r.targetX = Number(p.x) || 0;
  r.targetY = Number(p.y) || 0;
  r.targetZ = Number(p.z) || 0;
  r.targetRotation = Number(p.rotation) || 0;

  r.hp = Number(p.hp ?? 100);

  setHeadHealthBar(r.healthBar, r.hp);

  r.slot = p.slot || r.slot;

  // TERAPKAN SKIN DARI PEMAIN LAIN
  if (p.appearance) {
    applyCharacterAppearance(r.mesh, p.appearance);
  }

  if (p.username && p.username !== r.username) {
    r.username = p.username;

    if (r.tag) {
      r.mesh.remove(r.tag);

      if (r.tag.material.map) {
        r.tag.material.map.dispose();
      }

      r.tag.material.dispose();
    }

    r.tag = makeNameTag(r.username, "#ffffff");
    r.mesh.add(r.tag);
  }

  if ($("enemyName")) {
    $("enemyName").textContent = r.username;
  }
}

console.log("Skin pemain multiplayer berhasil diterima!");

// ========================================
// UPDATE 8 - KIRIM SKIN CUSTOM MULTIPLAYER
// ========================================

function sendMyPosition() {
  if (!MP.active || !MP.channel || !player || !running) return;

  MP.channel.send({
    type: "broadcast",
    event: "position",
    payload: {
      id: MP.playerId,
      username: profile.username,
      slot: MP.slot,

      x: player.position.x,
      y: player.position.y,
      z: player.position.z,

      rotation: player.rotation.y,
      hp: playerHP,

      appearance: getCharacterAppearance()
    }
  });
}

console.log("Skin custom multiplayer aktif!");

// ========================================
// SERANGAN MULTIPLAYER
// ========================================

function sendMultiplayerAttack(type="side") {
  if (!MP.active || !MP.channel || !player) return;

  MP.channel.send({
    type:"broadcast",
    event:"attack",
    payload:{
      id:MP.playerId,
      x:player.position.x,
      z:player.position.z,
      rotation:player.rotation.y,
      weapon:equippedWeapon,
      attackType:type
    }
  });
}

function receivePlayerAttack(p) {
  if (!p || !player || !running || gameMode!=="multi") return;

  const dx = player.position.x-p.x;
  const dz = player.position.z-p.z;
  const dist = Math.hypot(dx,dz);

  const direction = Math.atan2(dx,dz);
  const diff = Math.atan2(
    Math.sin(direction-p.rotation),
    Math.cos(direction-p.rotation)
  );

  const bow = ["bow","fireBow","iceBow"].includes(p.weapon);

  let hit = false;

  if (bow) {
    hit = dist < 22 && Math.abs(diff)<.28;
  } else {
    hit = dist < 3.8 && Math.abs(diff)<1.35;
  }

  if (!hit) return;

  const damage = p.weapon==="fireBow" ? 30 :
    p.weapon==="iceBow" ? 25 :
    p.weapon==="bow" ? 22 : 25;

  playerHP = Math.max(0,playerHP-damage);
  player.userData.hitAnim = .2;

  $("message").textContent = "KAMU TERKENA SERANGAN!";
  updateHealth();

  sendMyPosition();

  if (playerHP<=0) {
    loseGame();
  }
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

  const attackTypes = ["side","down","up"];
  const attackType = attackTypes[attackSequence % attackTypes.length];
  attackSequence++;

  triggerKnightAttack(player,attackType);

  if (gameMode==="multi") {
    sendMultiplayerAttack(attackType);
    $("message").textContent = "MENYERANG!";
    return;
  }

  if (!enemy) return;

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
// PANAH
// ========================================


function shootArrow() {
  if (!running || gameEnded || attackCooldown > 0) return;

  attackCooldown = .75;

  triggerKnightAttack(player, "side");

  if (gameMode === "multi") {
    sendMultiplayerAttack("side");
    $("message").textContent = "🏹 MENEMBAK!";
    return;
  }

  const direction = new THREE.Vector3(
    Math.sin(player.rotation.y),
    0,
    Math.cos(player.rotation.y)
  ).normalize();

  const arrow = new THREE.Group();

function updateProjectiles(dt) {
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];

    p.mesh.position.x += p.velocity.x * dt;
    p.mesh.position.y += p.velocity.y * dt;
    p.mesh.position.z += p.velocity.z * dt;

    p.life -= dt;

    // Periksa tabrakan jika ada musuh solo
    if (enemy) {
      const dx = p.mesh.position.x - enemy.position.x;
      const dz = p.mesh.position.z - enemy.position.z;

      if (
        Math.hypot(dx, dz) < 1.15 &&
        p.mesh.position.y < 3.2
      ) {
        enemyHP -= p.damage;
        enemy.userData.hitAnim = .2;
        updateHealth();

        scene.remove(p.mesh);
        projectiles.splice(i, 1);

        if (enemyHP <= 0) {
          enemyHP = 0;
          enemy.userData.dead = true;
          winGame();
        }

        continue;
      }
    }

    // Hapus anak panah jika sudah jauh atau waktunya habis
    if (
      p.life <= 0 ||
      Math.abs(p.mesh.position.x) > arenaLimit ||
      Math.abs(p.mesh.position.z) > arenaLimit
    ) {
      scene.remove(p.mesh);
      projectiles.splice(i, 1);
    }
  }
}

// ========================================
// MENANG DAN KALAH
// ========================================

async function winGame() {
  if (gameEnded) return;

  gameEnded = true;
  running = false;

  $("resultTitle").textContent = "🏆 MENANG!";
  $("resultText").textContent = "Kamu mendapat 5 EXP dan 50 koin!";
  $("result").classList.remove("hidden");

  if (gameMode==="multi") return;

  try {
    const {error} = await sb.rpc("record_win");
    if (error) throw error;
    await loadProfile();
  } catch (e) {
    $("resultText").textContent =
      "Menang! Hadiah belum tersimpan: "+e.message;
  }
}

function loseGame() {
  if (gameEnded) return;

  gameEnded = true;
  running = false;

  if (player) player.userData.dead = true;

  $("resultTitle").textContent = "KALAH!";
  $("resultText").textContent =
    gameMode==="multi" ? "Kamu dikalahkan pemain lain!" : "Coba lagi dan kalahkan AI!";

  $("result").classList.remove("hidden");
}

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
// GAME LOOP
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
// UPDATE GAME DENGAN KAMERA BARU
// ========================================

updateGame = function(dt) {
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

  if (gameMode==="solo" && enemy) {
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

      const enemyAttackTypes = ["side","down","up"];
      const enemyAttackType =
        enemyAttackTypes[Math.floor(Math.random()*enemyAttackTypes.length)];

      triggerKnightAttack(enemy,enemyAttackType);

      playerHP -= enemy.userData.damage;
      player.userData.hitAnim=.2;

      updateHealth();

      if (playerHP<=0) {
        playerHP=0;
        updateHealth();
        loseGame();
      }
    }
  }

  // MULTIPLAYER
  if (gameMode==="multi") {
    syncTimer += dt;

    if (syncTimer>=.05) {
      syncTimer=0;
      sendMyPosition();
    }

    Object.values(remotePlayers).forEach(r => {
      const smooth = 1-Math.exp(-14*dt);

      const oldX = r.mesh.position.x;
      const oldZ = r.mesh.position.z;

      r.mesh.position.x +=
        (r.targetX-r.mesh.position.x)*smooth;

      r.mesh.position.y +=
        (r.targetY-r.mesh.position.y)*smooth;

      r.mesh.position.z +=
        (r.targetZ-r.mesh.position.z)*smooth;

      const diff = Math.atan2(
        Math.sin(r.targetRotation-r.mesh.rotation.y),
        Math.cos(r.targetRotation-r.mesh.rotation.y)
      );

      r.mesh.rotation.y += diff*smooth;

      const moving = Math.hypot(
        r.mesh.position.x-oldX,
        r.mesh.position.z-oldZ
      ) > .002;

      animateKnight(r.mesh,dt,moving);
    });
  }

  // SISTEM KAMERA 3 MODE

  const forwardX = Math.sin(player.rotation.y);
  const forwardZ = Math.cos(player.rotation.y);

  let desiredCamera;
  let lookTarget;

  // MODE 1: ORANG PERTAMA
  if (cameraMode === 1) {
    player.visible = false;

    desiredCamera = new THREE.Vector3(
      player.position.x,
      player.position.y + 1.65,
      player.position.z
    );

    lookTarget = new THREE.Vector3(
      player.position.x + forwardX * 10,
      player.position.y + 1.65,
      player.position.z + forwardZ * 10
    );
  }

  // MODE 2: ORANG KETIGA BELAKANG
  else if (cameraMode === 2) {
    player.visible = true;

    const distance = 8;

    desiredCamera = new THREE.Vector3(
      player.position.x - forwardX * distance,
      player.position.y + 4.2,
      player.position.z - forwardZ * distance
    );

    lookTarget = new THREE.Vector3(
      player.position.x,
      player.position.y + 1.5,
      player.position.z
    );
  }

  // MODE 3: ORANG KETIGA DEPAN
  else {
    player.visible = true;

    const distance = 8;

    desiredCamera = new THREE.Vector3(
      player.position.x + forwardX * distance,
      player.position.y + 3.5,
      player.position.z + forwardZ * distance
    );

    lookTarget = new THREE.Vector3(
      player.position.x,
      player.position.y + 1.5,
      player.position.z
    );
  }

  camera.position.lerp(
    desiredCamera,
    1-Math.pow(.001,dt)
  );

  camera.lookAt(lookTarget);
};

console.log("Kamera 3 mode seperti Minecraft aktif!");


  // MULTIPLAYER
  if (gameMode==="multi") {
    syncTimer += dt;

    if (syncTimer>=.05) {
      syncTimer=0;
      sendMyPosition();
    }

    Object.values(remotePlayers).forEach(r => {
      const smooth = 1-Math.exp(-14*dt);

      const oldX = r.mesh.position.x;
      const oldZ = r.mesh.position.z;

      r.mesh.position.x +=
        (r.targetX-r.mesh.position.x)*smooth;

      r.mesh.position.y +=
        (r.targetY-r.mesh.position.y)*smooth;

      r.mesh.position.z +=
        (r.targetZ-r.mesh.position.z)*smooth;

      const diff = Math.atan2(
        Math.sin(r.targetRotation-r.mesh.rotation.y),
        Math.cos(r.targetRotation-r.mesh.rotation.y)
      );

      r.mesh.rotation.y += diff*smooth;

      const moving = Math.hypot(
        r.mesh.position.x-oldX,
        r.mesh.position.z-oldZ
      ) > .002;

      animateKnight(r.mesh,dt,moving);
    });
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

  camera.position.lerp(desiredCamera,1-Math.pow(.001,dt));

  camera.lookAt(
    player.position.x,
    player.position.y+1.5,
    player.position.z
  );
}

// ========================================
// TOMBOL
// ========================================

$("playButton").onclick = () => startGame("solo");

$("againButton").onclick = () => {
  if (gameMode==="multi") startGame("multi");
  else startGame("solo");
};

$("menuButton").onclick = async () => {
  running=false;
  stopJoy();

  if (gameMode==="multi") {
    await leaveMultiplayer();
  }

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
// JOYSTICK
// ========================================

const joy = $("joystick");
const stick = $("stick");
let joyPointer = null;

function moveJoy(e) {
  const r = joy.getBoundingClientRect();

  let x=e.clientX-(r.left+r.width/2);
  let y=e.clientY-(r.top+r.height/2);

  const max=Math.min(r.width,r.height)*.34;
  const len=Math.hypot(x,y);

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

  try {
    joy.setPointerCapture(e.pointerId);
  } catch(error) {}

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
// TOMBOL MULTIPLAYER
// ========================================

$("multiButton").onclick = async () => {
  showScreen("multiScreen");
  await joinMultiplayer();
};

$("backMulti").onclick = async () => {
  await leaveMultiplayer();
  running=false;
  showScreen("menuScreen");
};

// ========================================
// HEARTBEAT SLOT DATABASE
// ========================================

setInterval(async () => {
  if (!MP.active) return;

  try {
    const {error} = await sb.rpc("heartbeat_game_server");
    if (error) console.error("Heartbeat error:",error);
  } catch (e) {
    console.error(e);
  }
},5000);

// ========================================
// PERKECIL TAMPILAN HUD
// ========================================

const hudSmallStyle = document.createElement("style");

hudSmallStyle.textContent = `
  #playerHP,
  #enemyHP {
    height: 6px !important;
    transition: width .15s linear;
  }

  #playerHPText,
  #enemyHPText {
    font-size: 10px !important;
  }

  #playerName,
  #enemyName {
    font-size: 11px !important;
  }
`;

document.head.appendChild(hudSmallStyle);

// ========================================
// LOGOUT
// ========================================

$("logoutButton").onclick = async () => {
  const yakin = confirm(
    "Keluar dari akun? Akun anonim ini tidak bisa dipulihkan hanya dengan username."
  );

  if (!yakin) return;

  running=false;
  await leaveMultiplayer();
  await sb.auth.signOut();

  user=null;
  profile=null;

  showScreen("authScreen");
  $("username").value="";
  $("authMessage").textContent =
    "Kamu sudah keluar. Sesi anonim lama tidak dapat dipulihkan hanya dengan username.";
};

// ========================================
// KELUAR SAAT TAB DITUTUP
// ========================================

window.addEventListener("beforeunload",() => {
  if (MP.active && MP.channel) {
    MP.channel.send({
      type:"broadcast",
      event:"leave",
      payload:{id:MP.playerId}
    });
  }
});

// ========================================
// HUD, PAUSE / PLAY DAN HOME
// ========================================

(function() {
  let gamePaused = false;

  function hideHealthPanel(nameId,hpId,textId) {
    const name = $(nameId);
    const hp = $(hpId);
    const hpText = $(textId);

    if (!name || !hp || !hpText) return;

    let node = hp;

    for (let i=0;i<6 && node;i++) {
      if (
        node.contains(name) &&
        node.contains(hp) &&
        node.contains(hpText)
      ) {
        node.style.display = "none";
        return;
      }

      node = node.parentElement;
    }

    name.style.display = "none";
    hp.style.display = "none";
    hpText.style.display = "none";
  }

  function hideTopHUD() {
    hideHealthPanel("playerName","playerHP","playerHPText");
    hideHealthPanel("enemyName","enemyHP","enemyHPText");
  }

  hideTopHUD();

  const oldShowScreen = showScreen;

  showScreen = function(id) {
    oldShowScreen(id);

    if (id==="gameScreen") {
      setTimeout(hideTopHUD,100);
      setTimeout(hideTopHUD,500);
    }
  };

  const controlStyle = document.createElement("style");

  controlStyle.textContent = `
    #extraGameControls {
      position: fixed;
      top: 12px;
      right: 12px;
      z-index: 99999;
      display: none;
      flex-direction: row;
      gap: 8px;
    }

    #extraGameControls button {
      border: 2px solid white;
      border-radius: 12px;
      padding: 10px 13px;
      background: #e5a52d;
      color: #171717;
      font-weight: bold;
      font-size: 13px;
      box-shadow: 0 3px 8px #0006;
    }

    #extraGameControls button:active {
      transform: scale(.94);
    }
  `;

  document.head.appendChild(controlStyle);

  const controls = document.createElement("div");
  controls.id = "extraGameControls";

  const pauseButton = document.createElement("button");
  pauseButton.textContent = "⏸ PAUSE";

  const homeButton = document.createElement("button");
  homeButton.textContent = "⌂ HOME";

  controls.append(pauseButton,homeButton);
  document.body.appendChild(controls);

  const previousShowScreen = showScreen;

  showScreen = function(id) {
    previousShowScreen(id);
    controls.style.display =
      id==="gameScreen" ? "flex" : "none";
  };

  pauseButton.onclick = function() {
    if (gameEnded || !player) return;

    if (!gamePaused) {
      gamePaused = true;
      running = false;
      stopJoy();

      pauseButton.textContent = "▶ PLAY";

      if ($("message")) {
        $("message").textContent = "GAME DIJEDA";
      }
    } else {
      gamePaused = false;
      running = true;

      pauseButton.textContent = "⏸ PAUSE";

      if ($("message")) {
        $("message").textContent = "";
      }
    }
  };

  homeButton.onclick = async function() {
    running = false;
    gamePaused = false;
    stopJoy();

    if (gameMode==="multi") {
      await leaveMultiplayer();
    }

    if ($("result")) {
      $("result").classList.add("hidden");
    }

    if ($("message")) {
      $("message").textContent = "";
    }

    pauseButton.textContent = "⏸ PAUSE";

    showScreen("menuScreen");
  };

  const originalStartGame = startGame;

  startGame = function(mode="solo") {
    originalStartGame(mode);
    gamePaused = false;
    pauseButton.textContent = "⏸ PAUSE";

    if ($("message")) {
      $("message").textContent = "";
    }
  };
})();

// ======================================================
// SWORD BATTLE 3D - CHIBI HD + CUSTOM CHARACTER
// TAMBAHKAN DI PALING BAWAH GAME.JS
// ======================================================

// ------------------------------
// PENGATURAN CUSTOM KARAKTER
// ------------------------------

const defaultAppearance = {
  bodyColor: "#2879db",
  armorColor: "#17283f",
  accessory: "crown"
};

let characterAppearance = {...defaultAppearance};

function loadCharacterAppearance() {
  if (!user) return;

  try {
    const saved = localStorage.getItem(
      "swordAppearance_" + user.id
    );

    characterAppearance = saved
      ? {...defaultAppearance, ...JSON.parse(saved)}
      : {...defaultAppearance};

  } catch (e) {
    characterAppearance = {...defaultAppearance};
  }
}

function saveCharacterAppearance() {
  if (!user) return;

  localStorage.setItem(
    "swordAppearance_" + user.id,
    JSON.stringify(characterAppearance)
  );
}

function getCharacterAppearance() {
  return {...characterAppearance};
}

// ------------------------------
// MODEL CHIBI BARU
// ------------------------------

function makeKnight(color, appearance = null) {
  const group = new THREE.Group();

  const look = {
    ...defaultAppearance,
    ...(appearance || {})
  };

  if (!appearance) {
    look.bodyColor = "#" + Number(color).toString(16).padStart(6,"0");
  }

  const bodyMat = new THREE.MeshStandardMaterial({
    color: look.bodyColor,
    roughness: .42,
    metalness: .12
  });

  const armorMat = new THREE.MeshStandardMaterial({
    color: look.armorColor,
    roughness: .38,
    metalness: .35
  });

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xffd0a5,
    roughness: .75
  });

  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: .25
  });

  const blackMat = new THREE.MeshStandardMaterial({
    color: 0x171717,
    roughness: .2
  });

  const swordMat = new THREE.MeshStandardMaterial({
    color: 0xe5f3ff,
    metalness: .95,
    roughness: .12
  });

  const handleMat = new THREE.MeshStandardMaterial({
    color: 0x80502b,
    roughness: .8
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffca35,
    metalness: .75,
    roughness: .22
  });

  function part(parent, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(
      geometry,
      material
    );

    mesh.position.set(x,y,z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    parent.add(mesh);
    return mesh;
  }

  // Badan chibi
  const body = new THREE.Group();
  body.position.y = 1.25;
  group.add(body);

  const torso = part(
    body,
    new THREE.SphereGeometry(.43,32,24),
    bodyMat,
    0,0,0
  );

  torso.scale.set(1.05,1.15,.78);

  // Armor dada
  const chest = part(
    body,
    new THREE.SphereGeometry(.34,24,20),
    armorMat,
    0,.02,.27
  );

  chest.scale.set(1.05,.85,.35);

  // Sabuk
  part(
    body,
    new THREE.BoxGeometry(.65,.12,.48),
    goldMat,
    0,-.30,0
  );

  // Kepala besar
  const head = part(
    body,
    new THREE.SphereGeometry(.57,40,32),
    skinMat,
    0,.83,.03
  );

  // Pipi
  for (const side of [-1,1]) {
    const cheek = part(
      body,
      new THREE.SphereGeometry(.105,16,16),
      new THREE.MeshStandardMaterial({
        color:0xffa5a5,
        roughness:.8
      }),
      side*.34,.68,.48
    );

    cheek.scale.set(1,.65,.25);
  }

  // Mata
  for (const side of [-1,1]) {
    part(
      body,
      new THREE.SphereGeometry(.095,20,20),
      whiteMat,
      side*.19,.91,.515
    );

    part(
      body,
      new THREE.SphereGeometry(.052,16,16),
      blackMat,
      side*.19,.91,.60
    );

    part(
      body,
      new THREE.SphereGeometry(.018,10,10),
      whiteMat,
      side*.17,.94,.645
    );
  }

  // Mulut
  const mouth = part(
    body,
    new THREE.SphereGeometry(.055,12,12),
    new THREE.MeshStandardMaterial({color:0x8c3d3d}),
    0,.70,.54
  );

  mouth.scale.set(1,.35,.25);

  // Helm
  const helmet = new THREE.Group();
  body.add(helmet);

  part(
    helmet,
    new THREE.SphereGeometry(.59,32,20,0,Math.PI*2,0,Math.PI*.53),
    armorMat,
    0,1.04,.02
  );

  part(
    helmet,
    new THREE.BoxGeometry(1.05,.12,.16),
    goldMat,
    0,1.03,.52
  );

  // Aksesori helm
  const crown = new THREE.Group();
  body.add(crown);

  part(
    crown,
    new THREE.CylinderGeometry(.06,.12,.35,8),
    goldMat,
    0,1.48,.02
  );

  part(
    crown,
    new THREE.SphereGeometry(.13,16,16),
    new THREE.MeshStandardMaterial({
      color:0xff3333,
      metalness:.3
    }),
    0,1.68,.02
  );

  const horns = new THREE.Group();
  body.add(horns);

  for (const side of [-1,1]) {
    const horn = part(
      horns,
      new THREE.ConeGeometry(.13,.48,8),
      new THREE.MeshStandardMaterial({
        color:0xe9e9e9,
        metalness:.35
      }),
      side*.43,1.40,.02
    );

    horn.rotation.z = side*.35;
  }

  const wings = new THREE.Group();
  body.add(wings);

  for (const side of [-1,1]) {
    const wing = part(
      wings,
      new THREE.SphereGeometry(.25,16,16),
      goldMat,
      side*.62,.97,-.15
    );

    wing.scale.set(.45,1.4,.35);
    wing.rotation.z = side*.5;
  }

  // Tampilkan aksesori sesuai pilihan
  crown.visible = look.accessory === "crown";
  horns.visible = look.accessory === "horns";
  wings.visible = look.accessory === "wings";

  // Kaki pendek
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-.20,-.34,0);
  body.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(.20,-.34,0);
  body.add(rightLeg);

  for (const leg of [leftLeg,rightLeg]) {
    part(
      leg,
      new THREE.CapsuleGeometry(.16,.34,6,12),
      armorMat,
      0,-.19,0
    );

    part(
      leg,
      new THREE.SphereGeometry(.19,16,12),
      blackMat,
      0,-.43,.08
    );
  }

  // Tangan pendek
  const leftArm = new THREE.Group();
  leftArm.position.set(-.43,.12,0);
  body.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(.43,.12,0);
  body.add(rightArm);

  for (const arm of [leftArm,rightArm]) {
    part(
      arm,
      new THREE.CapsuleGeometry(.14,.35,6,12),
      armorMat,
      0,-.18,0
    );

    part(
      arm,
      new THREE.SphereGeometry(.15,16,16),
      skinMat,
      0,-.40,.03
    );
  }

  // Pedang
  const sword = new THREE.Group();

  part(
    sword,
    new THREE.CylinderGeometry(.045,.055,.28,10),
    handleMat,
    0,-.10,0
  );

  part(
    sword,
    new THREE.BoxGeometry(.36,.07,.10),
    goldMat,
    0,.08,0
  );

  part(
    sword,
    new THREE.BoxGeometry(.085,.85,.045),
    swordMat,
    0,.53,0
  );

  const tip = part(
    sword,
    new THREE.ConeGeometry(.065,.20,4),
    swordMat,
    0,1.05,0
  );

  tip.rotation.y = Math.PI/4;

  sword.position.set(0,-.43,.13);
  rightArm.add(sword);

  // Busur
  const bow = new THREE.Group();

  const bowCurve = new THREE.Mesh(
    new THREE.TorusGeometry(.34,.04,8,24,Math.PI),
    new THREE.MeshStandardMaterial({
      color:0x9b572b
    })
  );

  bowCurve.rotation.z = Math.PI/2;
  bow.add(bowCurve);

  const bowString = new THREE.Mesh(
    new THREE.CylinderGeometry(.012,.012,.68,6),
    whiteMat
  );

  bowString.position.x = .02;
  bow.add(bowString);

  bow.position.set(0,-.43,.13);
  bow.rotation.z = Math.PI/2;
  rightArm.add(bow);

  bow.visible = false;

  // Simpan referensi animasi
  group.userData.sword = sword;
  group.userData.bow = bow;
  group.userData.body = body;
  group.userData.head = head;
  group.userData.leftLeg = leftLeg;
  group.userData.rightLeg = rightLeg;
  group.userData.leftArm = leftArm;
  group.userData.rightArm = rightArm;

  group.userData.walkTime = 0;
  group.userData.attackAnim = 0;
  group.userData.attackType = "side";
  group.userData.hitAnim = 0;
  group.userData.dead = false;
  group.userData.deathTime = 0;

  group.userData.appearance = {...look};

  group.userData.appearanceParts = {
    bodyMat,
    armorMat,
    helmet,
    crown,
    horns,
    wings
  };

  return group;
}

// ------------------------------
// MENERAPKAN CUSTOM KARAKTER
// ------------------------------

function applyCharacterAppearance(character, appearance) {
  if (!character || !appearance) return;

  const parts = character.userData.appearanceParts;
  if (!parts) return;

  const look = {
    ...defaultAppearance,
    ...appearance
  };

  parts.bodyMat.color.set(look.bodyColor);
  parts.armorMat.color.set(look.armorColor);

  parts.crown.visible = look.accessory === "crown";
  parts.horns.visible = look.accessory === "horns";
  parts.wings.visible = look.accessory === "wings";

  character.userData.appearance = {...look};
}

// ------------------------------
// ANIMASI CHIBI
// ------------------------------

animateKnight = function(c,dt,moving) {
  if (!c) return;

  const d = c.userData;

  d.walkTime += dt * (moving ? 10 : 2);

  const swing = moving
    ? Math.sin(d.walkTime)*.65
    : Math.sin(d.walkTime)*.025;

  d.leftLeg.rotation.x = swing;
  d.rightLeg.rotation.x = -swing;

  d.leftArm.rotation.x = -swing*.4;
  d.leftArm.rotation.y = 0;
  d.leftArm.rotation.z = 0;

  d.body.position.y =
    1.25 + (moving
      ? Math.abs(Math.sin(d.walkTime*2))*.045
      : 0);

  if (d.attackAnim > 0) {
    d.attackAnim = Math.max(0,d.attackAnim-dt);

    const p = 1-d.attackAnim/.48;

    let angle = 0;

    if (p < .3) {
      angle = -1.1*(p/.3);
    } else if (p < .7) {
      angle = -1.1 + 2*(p-.3)/.4;
    } else {
      angle = .9*(1-(p-.7)/.3);
    }

    d.rightArm.rotation.z = angle;

    if (d.attackType === "down") {
      d.rightArm.rotation.x = -.35;
    } else if (d.attackType === "up") {
      d.rightArm.rotation.x = .35;
    }

  } else {
    d.rightArm.rotation.set(0,0,0);
  }

  if (d.hitAnim > 0) {
    d.hitAnim = Math.max(0,d.hitAnim-dt);
    d.body.rotation.z =
      Math.sin(d.hitAnim/.2*Math.PI)*.08;
  } else if (!d.dead && d.attackAnim<=0) {
    d.body.rotation.z = 0;
  }
};

// ------------------------------
// CUSTOMIZER UI
// ------------------------------

(function createCustomizer() {
  if ($("customCharacterButton")) return;

  const style = document.createElement("style");

  style.textContent = `
    #customCharacterButton {
      margin-top:10px;
      background:linear-gradient(135deg,#8b5cf6,#4f46e5);
      color:white;
      border:2px solid #c4b5fd;
      border-radius:12px;
      padding:12px 18px;
      font-weight:bold;
      width:100%;
    }

    #characterCustomizer {
      position:fixed;
      inset:0;
      z-index:100000;
      display:none;
      align-items:center;
      justify-content:center;
      background:#000b;
      padding:15px;
    }

    #characterCustomizer .customBox {
      width:min(420px,100%);
      max-height:90vh;
      overflow:auto;
      background:#142338;
      border:2px solid #6687ad;
      border-radius:18px;
      padding:18px;
      color:white;
      box-shadow:0 10px 35px #0009;
    }

    #characterCustomizer h2 {
      text-align:center;
      margin:5px 0 18px;
    }

    #characterCustomizer label {
      display:block;
      margin:13px 0 7px;
      font-weight:bold;
    }

    #characterCustomizer input,
    #characterCustomizer select {
      width:100%;
      min-height:42px;
      border-radius:9px;
      border:1px solid #789;
      padding:6px;
    }

    #characterCustomizer button {
      border:0;
      border-radius:10px;
      padding:12px;
      font-weight:bold;
      margin-top:12px;
    }

    #saveCharacterAppearance {
      width:100%;
      background:#16a34a;
      color:white;
    }

    #closeCharacterCustomizer {
      width:100%;
      background:#475569;
      color:white;
    }

    #characterPreview {
      text-align:center;
      font-size:55px;
      padding:12px;
      background:#0b1727;
      border-radius:12px;
    }
  `;

  document.head.appendChild(style);

  const customButton = document.createElement("button");
  customButton.id = "customCharacterButton";
  customButton.textContent = "🎨 CUSTOM KARAKTER";

  const shopButton = $("shopButton");

  if (shopButton && shopButton.parentElement) {
    shopButton.insertAdjacentElement("afterend",customButton);
  } else {
    $("menuScreen")?.appendChild(customButton);
  }

  const panel = document.createElement("div");
  panel.id = "characterCustomizer";

  panel.innerHTML = `
    <div class="customBox">
      <h2>🎨 CUSTOM KARAKTER</h2>

      <div id="characterPreview">🛡️</div>

      <label>Warna badan</label>
      <input id="customBodyColor" type="color" value="#2879db">

      <label>Warna armor</label>
      <input id="customArmorColor" type="color" value="#17283f">

      <label>Aksesori kepala</label>
      <select id="customAccessory">
        <option value="none">Tanpa aksesori</option>
        <option value="crown">👑 Mahkota</option>
        <option value="horns">😈 Tanduk</option>
        <option value="wings">🪽 Sayap</option>
      </select>

      <button id="saveCharacterAppearance">
        SIMPAN & PAKAI
      </button>

      <button id="closeCharacterCustomizer">
        KEMBALI
      </button>
    </div>
  `;

  document.body.appendChild(panel);

  const bodyInput = $("customBodyColor");
  const armorInput = $("customArmorColor");
  const accessoryInput = $("customAccessory");

  function refreshPreview() {
    const preview = $("characterPreview");

    preview.style.border =
      "3px solid " + bodyInput.value;

    preview.style.color = armorInput.value;

    const icons = {
      none:"🛡️",
      crown:"👑",
      horns:"😈",
      wings:"🪽"
    };

    preview.textContent = icons[accessoryInput.value] || "🛡️";
  }

  customButton.onclick = () => {
    loadCharacterAppearance();

    bodyInput.value = characterAppearance.bodyColor;
    armorInput.value = characterAppearance.armorColor;
    accessoryInput.value = characterAppearance.accessory;

    refreshPreview();
    panel.style.display = "flex";
  };

  bodyInput.oninput = refreshPreview;
  armorInput.oninput = refreshPreview;
  accessoryInput.onchange = refreshPreview;

  $("closeCharacterCustomizer").onclick = () => {
    panel.style.display = "none";
  };

  $("saveCharacterAppearance").onclick = () => {
    characterAppearance = {
      bodyColor:bodyInput.value,
      armorColor:armorInput.value,
      accessory:accessoryInput.value
    };

    saveCharacterAppearance();

    if (player) {
      applyCharacterAppearance(
        player,
        characterAppearance
      );
    }

    panel.style.display = "none";

    alert("Custom karakter berhasil disimpan!");
  };
})();

// ------------------------------
// GRAFIS HD
// ------------------------------

const oldSetupThree = setupThree;

setupThree = function() {
  oldSetupThree();

  if (!renderer) return;

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1,1.8)
  );

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  if (scene) {
    scene.fog = new THREE.Fog(0x91b5d0,55,120);
  }
};

// ------------------------------
// LOAD CUSTOM SAAT LOGIN
// ------------------------------

const oldLoadInventory = loadInventory;

loadInventory = function() {
  oldLoadInventory();
  loadCharacterAppearance();
};

// ------------------------------
// PAKAI MODEL CHIBI SAAT MULAI
// ------------------------------

const oldStartGame = startGame;

startGame = function(mode="solo") {
  oldStartGame(mode);

  if (player) {
    applyCharacterAppearance(
      player,
      characterAppearance
    );
  }

  if (enemy) {
    applyCharacterAppearance(enemy,{
      bodyColor:"#a52d36",
      armorColor:"#35151d",
      accessory:"horns"
    });
  }

  if (player && player.userData.sword) {
    const usingBow = [
      "bow","fireBow","iceBow"
    ].includes(equippedWeapon);

    player.userData.sword.visible = !usingBow;
    player.userData.bow.visible = usingBow;
  }
};

// ------------------------------
// KIRIM TAMPILAN CUSTOM KE SERVER
// ------------------------------

const oldSendMyPosition = sendMyPosition;

sendMyPosition = function() {
  if (!MP.active || !MP.channel || !player || !running) return;

  MP.channel.send({
    type:"broadcast",
    event:"position",
    payload:{
      id:MP.playerId,
      username:profile.username,
      slot:MP.slot,
      x:player.position.x,
      y:player.position.y,
      z:player.position.z,
      rotation:player.rotation.y,
      hp:playerHP,
      appearance:getCharacterAppearance()
    }
  });
};

// ========================================
// UPDATE 8 - TERIMA SKIN CUSTOM MULTIPLAYER
// ========================================

function receivePlayerPosition(p) {
  if (!p || !p.id || !scene || gameMode !== "multi") return;

  let r = remotePlayers[p.id];

  if (!r) {
    const mesh = makeKnight(0xa52d36, p.appearance || null);

    mesh.position.set(
      Number(p.x) || 0,
      Number(p.y) || 0,
      Number(p.z) || 0
    );

    mesh.rotation.y = Number(p.rotation) || 0;

    const labels = attachPlayerLabels(
      mesh,
      p.username || "Pemain"
    );

    scene.add(mesh);

    r = {
      mesh,
      tag: labels.nameTag,
      healthBar: labels.healthBar,
      username: p.username || "Pemain",
      slot: p.slot || 0,
      hp: 100,
      targetX: Number(p.x) || 0,
      targetY: Number(p.y) || 0,
      targetZ: Number(p.z) || 0,
      targetRotation: Number(p.rotation) || 0
    };

    remotePlayers[p.id] = r;
  }

  r.targetX = Number(p.x) || 0;
  r.targetY = Number(p.y) || 0;
  r.targetZ = Number(p.z) || 0;
  r.targetRotation = Number(p.rotation) || 0;

  r.hp = Number(p.hp ?? 100);

  setHeadHealthBar(r.healthBar, r.hp);

  r.slot = p.slot || r.slot;

  // PERBARUI SKIN CUSTOM PEMAIN
  if (p.appearance) {
    applyCharacterAppearance(r.mesh, p.appearance);
  }

  if (p.username && p.username !== r.username) {
    r.username = p.username;

    if (r.tag) {
      r.mesh.remove(r.tag);

      if (r.tag.material.map) {
        r.tag.material.map.dispose();
      }

      r.tag.material.dispose();
    }

    r.tag = makeNameTag(r.username, "#ffffff");
    r.mesh.add(r.tag);
  }

  if ($("enemyName")) {
    $("enemyName").textContent = r.username;
  }
}


// ------------------------------
// PERBAIKAN LABEL DI ATAS KEPALA
// ------------------------------

makeNameTag = function(text,color) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;

  const ctx = canvas.getContext("2d");

  ctx.font = "bold 48px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.shadowColor = "#000000";
  ctx.shadowBlur = 8;

  ctx.fillStyle = color;
  ctx.fillText(String(text).slice(0,18),256,64);

  const texture = new THREE.CanvasTexture(canvas);

  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map:texture,
      transparent:true,
      depthTest:false
    })
  );

  sprite.scale.set(2.5,.62,1);
  sprite.position.y = 3.35;

  return sprite;
};

makeHeadHealthBar = function() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 32;

  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#222222";
  ctx.fillRect(0,0,256,32);

  ctx.fillStyle = "#ff2020";
  ctx.fillRect(3,3,250,26);

  const texture = new THREE.CanvasTexture(canvas);

  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map:texture,
      transparent:true,
      depthTest:false
    })
  );

  sprite.scale.set(1.8,.23,1);
  sprite.position.y = 2.98;

  sprite.userData.canvas = canvas;
  sprite.userData.context = ctx;
  sprite.userData.texture = texture;

  return sprite;
};

console.log(
  "Sword Battle: Chibi HD + Custom Character aktif!"
);

// ========================================
// UPDATE 1 - TOKO HANYA MENAMPILKAN SENJATA
// ========================================

shopCatalog.splice(
  0,
  shopCatalog.length,
  ...shopCatalog.filter(item => item.type === "weapon")
);

console.log("Toko skin dihapus, hanya senjata tersisa!");

// ========================================
// UPDATE 2 - LANGIT, AWAN, MATAHARI HD
// ========================================

function addBeautifulSky() {
  if (!scene || scene.userData.beautifulSkyAdded) return;

  scene.userData.beautifulSkyAdded = true;

  // LANGIT
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(350, 32, 24),
    new THREE.MeshBasicMaterial({
      color: 0x65baff,
      side: THREE.BackSide,
      depthWrite: false
    })
  );

  sky.renderOrder = -10;
  scene.add(sky);

  // MATAHARI
  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(5, 32, 32),
    new THREE.MeshBasicMaterial({
      color: 0xfff0a0
    })
  );

  sun.position.set(35, 55, -65);
  scene.add(sun);

  // CAHAYA MATAHARI
  const sunlight = new THREE.DirectionalLight(
    0xffedc2,
    2.2
  );

  sunlight.position.set(35, 55, -40);
  sunlight.castShadow = true;
  sunlight.shadow.mapSize.set(2048, 2048);

  scene.add(sunlight);

  const sunGlow = new THREE.PointLight(
    0xffd98a,
    1.5,
    180
  );

  sunGlow.position.copy(sun.position);
  scene.add(sunGlow);

  // AWAN
  const cloudMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 1
  });

  function createCloud(x, y, z, scale) {
    const cloud = new THREE.Group();

    const parts = [
      [-1.2, 0, 0, 1.2],
      [0, 0.35, 0, 1.5],
      [1.2, 0, 0, 1.1],
      [0.3, -0.2, 0.5, 1.1]
    ];

    for (const p of parts) {
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(p[3], 16, 12),
        cloudMaterial
      );

      puff.position.set(p[0], p[1], p[2]);
      puff.scale.y = 0.65;
      cloud.add(puff);
    }

    cloud.position.set(x, y, z);
    cloud.scale.setScalar(scale);

    scene.add(cloud);
  }

  createCloud(-35, 25, -30, 2.5);
  createCloud(20, 30, -45, 2.2);
  createCloud(45, 23, 15, 2.8);
  createCloud(-45, 32, 25, 2.4);
  createCloud(0, 38, 55, 2.5);
  createCloud(65, 35, -20, 2.6);

  // CAHAYA LINGKUNGAN
  const ambient = new THREE.HemisphereLight(
    0xc9e8ff,
    0x65704d,
    1.1
  );

  scene.add(ambient);

  console.log("Langit HD, awan dan matahari aktif!");
}

// PASANG KE SETUP THREE.JS
const previousSkySetup = setupThree;

setupThree = function() {
  previousSkySetup();

  addBeautifulSky();
};

// Jika scene sudah dibuat sebelumnya
addBeautifulSky();

// ========================================
// UPDATE 4 - ANIMASI MEMANAH RPG
// ========================================

const oldAnimateKnightBow = animateKnight;

animateKnight = function(c, dt, moving) {
  if (!c) return;

  oldAnimateKnightBow(c, dt, moving);

  const d = c.userData;

  if (!d.bow || !d.rightArm || !d.leftArm) return;

  const usingBow =
    c === player &&
    ["bow", "fireBow", "iceBow"].includes(equippedWeapon);

  if (!usingBow) return;

  // Posisi tangan saat memegang busur
  if (d.attackAnim > 0) {
    const progress = 1 - d.attackAnim / .48;

    // Mengangkat busur dan menarik tali
    if (progress < .25) {
      const p = progress / .25;

      d.rightArm.rotation.z = -.25 - p * .35;
      d.leftArm.rotation.z = .35 + p * .25;
      d.leftArm.rotation.x = -.45 * p;

    } else if (progress < .75) {
      d.rightArm.rotation.z = -.60;
      d.leftArm.rotation.z = .60;
      d.leftArm.rotation.x = -.45;

    } else {
      const p = (progress - .75) / .25;

      d.rightArm.rotation.z = -.60 * (1 - p);
      d.leftArm.rotation.z = .60 * (1 - p);
      d.leftArm.rotation.x = -.45 * (1 - p);
    }

  } else {
    d.rightArm.rotation.z = 0;
    d.leftArm.rotation.z = 0;
    d.leftArm.rotation.x = 0;
  }
};

// ========================================
// UPDATE POSISI SENJATA
// ========================================

const oldStartGameBowAnimation = startGame;

startGame = function(mode = "solo") {
  oldStartGameBowAnimation(mode);

  if (!player) return;

  const usingBow = [
    "bow",
    "fireBow",
    "iceBow"
  ].includes(equippedWeapon);

  if (player.userData.sword) {
    player.userData.sword.visible = !usingBow;
  }

  if (player.userData.bow) {
    player.userData.bow.visible = usingBow;
  }
};

console.log("Animasi memanah RPG aktif!");

// ========================================
// UPDATE 5 - ANIMASI PEDANG RPG
// ========================================

const oldTriggerKnightAttackRPG = triggerKnightAttack;

triggerKnightAttack = function(character, type = "side") {
  if (!character) return;

  oldTriggerKnightAttackRPG(character, type);

  const d = character.userData;

  d.attackType = type;
  d.attackAnim = .55;
};

// ========================================
// ANIMASI POSISI PEDANG
// ========================================

const oldAnimateKnightSword = animateKnight;

animateKnight = function(c, dt, moving) {
  if (!c) return;

  oldAnimateKnightSword(c, dt, moving);

  const d = c.userData;

  if (!d.rightArm || !d.sword) return;

  const usingBow =
    c === player &&
    ["bow", "fireBow", "iceBow"].includes(equippedWeapon);

  if (usingBow) return;

  // Posisi siap bertarung
  if (d.attackAnim <= 0 && !d.dead) {
    d.rightArm.rotation.x = -.12;
    d.rightArm.rotation.z = -.12;
  }

  // Animasi tebasan
  if (d.attackAnim > 0) {
    const progress = 1 - d.attackAnim / .55;

    if (d.attackType === "side") {
      d.rightArm.rotation.z =
        -.12 - Math.sin(progress * Math.PI) * 1.15;

      d.rightArm.rotation.y =
        Math.sin(progress * Math.PI) * .5;

    } else if (d.attackType === "down") {
      d.rightArm.rotation.x =
        -.12 - Math.sin(progress * Math.PI) * 1.2;

    } else if (d.attackType === "up") {
      d.rightArm.rotation.x =
        -.12 + Math.sin(progress * Math.PI) * 1.1;
    }
  }
};

// ========================================
// EFEK CAHAYA TEBASAN PEDANG
// ========================================

function createSwordSlashEffect(character) {
  if (!character || !scene) return;

  const slash = new THREE.Mesh(
    new THREE.TorusGeometry(
      .75,
      .035,
      8,
      32,
      Math.PI
    ),
    new THREE.MeshBasicMaterial({
      color: 0x9eeaff,
      transparent: true,
      opacity: .9
    })
  );

  slash.position.copy(character.position);
  slash.position.y += 1.6;
  slash.position.z += 1;

  scene.add(slash);

  let life = .25;

  function animateSlash() {
    life -= .025;

    slash.scale.multiplyScalar(1.06);
    slash.material.opacity = Math.max(0, life / .25);

    if (life > 0) {
      requestAnimationFrame(animateSlash);
    } else {
      scene.remove(slash);
      slash.geometry.dispose();
      slash.material.dispose();
    }
  }

  animateSlash();
}

const oldPlayerAttackSlash = playerAttack;

playerAttack = function(type = "side") {
  oldPlayerAttackSlash(type);

  if (player && running) {
    createSwordSlashEffect(player);
  }
};

console.log("Animasi pedang RPG aktif!");

// ========================================
// UPDATE 6 - TOMBOL 3 MODE KAMERA
// ========================================

let cameraMode = 1;

const cameraModeNames = [
  "👁 KAMERA 1",
  "📷 KAMERA 2",
  "🔄 KAMERA 3"
];

// TOMBOL KAMERA
(function createCameraButton() {
  if ($("cameraSwitchButton")) return;

  const style = document.createElement("style");

  style.textContent = `
    #cameraSwitchButton {
      position: fixed;
      top: 75px;
      right: 12px;
      z-index: 99998;
      padding: 12px 15px;
      border: 2px solid white;
      border-radius: 12px;
      background: #1d4ed8;
      color: white;
      font-weight: bold;
      font-size: 13px;
      box-shadow: 0 3px 8px #0008;
      display: none;
    }

    #cameraSwitchButton:active {
      transform: scale(.93);
    }
  `;

  document.head.appendChild(style);

  const button = document.createElement("button");

  button.id = "cameraSwitchButton";
  button.textContent = cameraModeNames[cameraMode - 1];

  document.body.appendChild(button);

  button.onclick = function() {
    cameraMode++;

    if (cameraMode > 3) {
      cameraMode = 1;
    }

    button.textContent =
      cameraModeNames[cameraMode - 1];

    if (player) {
      player.visible = cameraMode !== 1;
    }
  };

  const previousShowScreenCamera = showScreen;

  showScreen = function(id) {
    previousShowScreenCamera(id);

    button.style.display =
      id === "gameScreen" ? "block" : "none";
  };
})();

console.log("Tombol kamera aktif!");

