
// =====================================================
// SWORD BATTLE 3D
// GAME ENGINE + LOGIN + PROFILE + SHOP + COMBAT
// Kompatibel dengan index.html dan style.css pengguna
// =====================================================

// ================= GLOBAL =============================

var $ = id => document.getElementById(id);

var sb = window.sb || null;

var user = null;
var profile = {
  username: "Player",
  gender: "male",
  level: 1,
  exp: 0,
  coins: 0,
  wins: 0
};

var scene, camera, renderer, clock;
var player = null;
var enemy = null;
var running = false;
var gameEnded = false;

var playerHP = 100;
var enemyHP = 100;

var projectiles = [];

var equippedSkin = "default";
var equippedWeapon = "sword";

var inventory = {
  skins: ["default"],
  weapons: ["sword"]
};

var joystickX = 0;
var joystickY = 0;
var jumpPressed = false;
var attackPressed = false;
var shootPressed = false;

var verticalSpeed = 0;
var onGround = true;
var attackCooldown = 0;
var enemyAttackCooldown = 0;
var shootCooldown = 0;
var gameMode = "solo";

var playerModel = null;
var enemyModel = null;

var gameObjects = [];
var gameFrame = null;

var lastPlayerPosition = 0;

// ================= PROFILE ============================

function expNeeded(level) {
  return level * 50;
}

function showScreen(name) {

  const screens = [
    "authScreen",
    "menuScreen",
    "multiScreen",
    "shopScreen",
    "gameScreen"
  ];

  screens.forEach(id => {
    if ($(id)) $(id).classList.add("hidden");
  });

  if ($(name)) $(name).classList.remove("hidden");

  if (name !== "gameScreen") {
    running = false;
  }
}

async function loadProfile() {

  if (!sb || !user) return;

  try {

    const { data, error } = await sb
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    if (error) throw error;

    if (data) {

      profile = {
        username: data.username || "Player",
        gender: data.gender || "male",
        level: Number(data.level) || 1,
        exp: Number(data.exp) || 0,
        coins: Number(data.coins) || 0,
        wins: Number(data.wins) || 0
      };

    } else {

      const username = user.user_metadata?.username || "Player";

      profile = {
        username,
        gender: user.user_metadata?.gender || "male",
        level: 1,
        exp: 0,
        coins: 0,
        wins: 0
      };

      const { error: insertError } = await sb
        .from("profiles")
        .insert({
          id: user.id,
          username: profile.username,
          gender: profile.gender,
          level: 1,
          exp: 0,
          coins: 0,
          wins: 0
        });

      if (insertError) console.error(insertError);
    }

    updateProfileUI();

  } catch (error) {
    console.error("Gagal memuat profil:", error);
  }
}

async function saveProfile() {

  if (!sb || !user) return;

  try {

    const { error } = await sb
      .from("profiles")
      .upsert({
        id: user.id,
        username: profile.username,
        gender: profile.gender,
        level: profile.level,
        exp: profile.exp,
        coins: profile.coins,
        wins: profile.wins
      }, {
        onConflict: "id"
      });

    if (error) console.error(error);

  } catch (error) {
    console.error(error);
  }
}

function updateProfileUI() {

  if ($("welcome"))
    $("welcome").textContent = "Halo, " + profile.username;

  if ($("levelText"))
    $("levelText").textContent = profile.level;

  if ($("expText"))
    $("expText").textContent =
      profile.exp + " / " + expNeeded(profile.level);

  if ($("coinText"))
    $("coinText").textContent = profile.coins;

  if ($("winText"))
    $("winText").textContent = profile.wins;

  if ($("xpFill")) {

    const percent =
      profile.exp / expNeeded(profile.level) * 100;

    $("xpFill").style.width =
      Math.min(100, percent) + "%";
  }
}

async function addReward(exp, coins) {

  profile.exp += exp;
  profile.coins += coins;

  while (profile.exp >= expNeeded(profile.level)) {

    profile.exp -= expNeeded(profile.level);
    profile.level++;

    showMessage("LEVEL NAIK! LEVEL " + profile.level);
  }

  updateProfileUI();
  await saveProfile();
}

// ================= LOGIN ==============================

async function loginGame() {

  const username = $("username").value.trim();
  const gender = $("gender").value;

  if (username.length < 3) {

    $("authMessage").textContent =
      "Username minimal 3 karakter!";

    return;
  }

  $("authMessage").textContent = "Menghubungkan...";

  try {

    if (!sb) throw new Error("Supabase belum terhubung.");

    let { data, error } = await sb.auth.getSession();

    if (error) throw error;

    if (data.session) {

      user = data.session.user;

    } else {

      const result = await sb.auth.signInAnonymously({
        options: {
          data: {
            username,
            gender
          }
        }
      });

      if (result.error) throw result.error;

      user = result.data.user;
    }

    if (!user) throw new Error("Gagal membuat akun.");

    const { data: existing } = await sb
      .from("profiles")
      .select("id")
      .eq("id", user.id)
      .maybeSingle();

    if (!existing) {

      const { error: insertError } = await sb
        .from("profiles")
        .insert({
          id: user.id,
          username,
          gender,
          level: 1,
          exp: 0,
          coins: 0,
          wins: 0
        });

      if (insertError) throw insertError;

    } else {

      const { error: updateError } = await sb
        .from("profiles")
        .update({
          username,
          gender
        })
        .eq("id", user.id);

      if (updateError) throw updateError;
    }

    await loadProfile();

    $("authMessage").textContent = "";

    showScreen("menuScreen");

  } catch (error) {

    console.error(error);

    $("authMessage").textContent =
      error.message || "Gagal masuk.";
  }
}

// ================= AUTO LOGIN =========================

async function restoreSession() {

  if (!sb) {

    $("authMessage").textContent =
      "Supabase belum terhubung. Periksa config.js";

    return;
  }

  try {

    const { data, error } = await sb.auth.getSession();

    if (error) throw error;

    if (data.session) {

      user = data.session.user;

      await loadProfile();

      showScreen("menuScreen");

    } else {

      showScreen("authScreen");
    }

  } catch (error) {

    console.error(error);
    showScreen("authScreen");
  }
}

// ================= INVENTORY ==========================

function loadInventory() {

  try {

    const saved = JSON.parse(
      localStorage.getItem("sword_inventory")
    );

    if (saved) inventory = saved;

    equippedSkin =
      localStorage.getItem("sword_skin") || "default";

    equippedWeapon =
      localStorage.getItem("sword_weapon") || "sword";

  } catch (error) {
    console.error(error);
  }
}

function saveInventory() {

  localStorage.setItem(
    "sword_inventory",
    JSON.stringify(inventory)
  );

  localStorage.setItem("sword_skin", equippedSkin);
  localStorage.setItem("sword_weapon", equippedWeapon);
}

// ================= SHOP ===============================

var shopCatalog = [

  {
    id: "default",
    name: "Prajurit",
    icon: "🛡️",
    price: 0,
    type: "skin"
  },

  {
    id: "red",
    name: "Ksatria Merah",
    icon: "🟥",
    price: 100,
    type: "skin"
  },

  {
    id: "gold",
    name: "Ksatria Emas",
    icon: "👑",
    price: 300,
    type: "skin"
  },

  {
    id: "sword",
    name: "Pedang Biasa",
    icon: "⚔️",
    price: 0,
    type: "weapon"
  },

  {
    id: "fire",
    name: "Pedang Api",
    icon: "🔥",
    price: 200,
    type: "weapon"
  },

  {
    id: "ice",
    name: "Pedang Es",
    icon: "❄️",
    price: 350,
    type: "weapon"
  }
];

function openShop() {

  $("shopCoins").textContent = profile.coins;

  const container = $("shopItems");

  container.innerHTML = "";

  shopCatalog.forEach(item => {

    const owned =
      item.type === "skin"
        ? inventory.skins.includes(item.id)
        : inventory.weapons.includes(item.id);

    const equipped =
      item.type === "skin"
        ? equippedSkin === item.id
        : equippedWeapon === item.id;

    const card = document.createElement("div");

    card.className = "shopItem";

    card.innerHTML = `
      <div class="shopPreview">${item.icon}</div>
      <h3>${item.name}</h3>
      <p>${item.price === 0 ? "GRATIS" : item.price + " KOIN"}</p>
      <button>${equipped ? "DIPAKAI" : owned ? "PAKAI" : "BELI"}</button>
    `;

    card.querySelector("button").onclick = () => {

      if (equipped) return;

      if (!owned) {

        if (profile.coins < item.price) {

          showMessage("KOIN TIDAK CUKUP!");
          return;
        }

        profile.coins -= item.price;

        if (item.type === "skin")
          inventory.skins.push(item.id);
        else
          inventory.weapons.push(item.id);
      }

      if (item.type === "skin")
        equippedSkin = item.id;
      else
        equippedWeapon = item.id;

      saveInventory();
      saveProfile();
      updateProfileUI();
      openShop();
    };

    container.appendChild(card);
  });
}

// ================= 3D ENGINE ==========================

function createScene() {

  const container = $("gameCanvas");

  container.innerHTML = "";

  scene = new THREE.Scene();

  scene.background = new THREE.Color(0x8bc5ee);
  scene.fog = new THREE.Fog(0x8bc5ee, 35, 110);

  camera = new THREE.PerspectiveCamera(
    65,
    container.clientWidth / container.clientHeight,
    0.1,
    500
  );

  renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false
  });

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 1.5)
  );

  renderer.setSize(
    container.clientWidth,
    container.clientHeight
  );

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  container.appendChild(renderer.domElement);

  clock = new THREE.Clock();

  const ambient = new THREE.HemisphereLight(
    0xffffff,
    0x526070,
    2
  );

  scene.add(ambient);

  const sunlight = new THREE.DirectionalLight(
    0xffffff,
    2
  );

  sunlight.position.set(15, 30, 15);
  sunlight.castShadow = true;

  scene.add(sunlight);

  createArena();
}

// ================= ARENA ===============================

function createArena() {

  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x58677b
  });

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(45, 1, 45),
    floorMat
  );

  floor.position.y = -0.5;
  floor.receiveShadow = true;

  scene.add(floor);

  const colors = [
    0x263d56,
    0x354c67,
    0x425c77
  ];

  for (let i = 0; i < 12; i++) {

    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(1, 3, 1),
      new THREE.MeshStandardMaterial({
        color: colors[i % colors.length]
      })
    );

    const angle = i / 12 * Math.PI * 2;

    wall.position.set(
      Math.cos(angle) * 19,
      1,
      Math.sin(angle) * 19
    );

    scene.add(wall);
  }

  // TIANG ARENA
  for (let i = 0; i < 4; i++) {

    const pillar = new THREE.Mesh(
      new THREE.BoxGeometry(2, 5, 2),
      new THREE.MeshStandardMaterial({
        color: 0x25394f
      })
    );

    pillar.position.set(
      i < 2 ? -14 : 14,
      2,
      i % 2 === 0 ? -14 : 14
    );

    scene.add(pillar);
  }

  // SPAWN MARKER
  const spawn = new THREE.Mesh(
    new THREE.TorusGeometry(2, 0.1, 10, 40),
    new THREE.MeshStandardMaterial({
      color: 0x00ff99,
      emissive: 0x00aa55
    })
  );

  spawn.rotation.x = Math.PI / 2;
  spawn.position.y = 0.08;

  scene.add(spawn);
}

// ================= KARAKTER ============================

function makeKnight(color, weaponColor) {

  const model = new THREE.Group();

  const armor = new THREE.MeshStandardMaterial({
    color: color
  });

  const dark = new THREE.MeshStandardMaterial({
    color: 0x202a39
  });

  const skin = new THREE.MeshStandardMaterial({
    color: 0xd39b70
  });

  const swordMat = new THREE.MeshStandardMaterial({
    color: weaponColor,
    metalness: 0.7,
    roughness: 0.25,
    emissive: weaponColor,
    emissiveIntensity: 0.15
  });

  function part(w, h, d, x, y, z, mat) {

    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      mat
    );

    mesh.position.set(x, y, z);
    mesh.castShadow = true;

    model.add(mesh);

    return mesh;
  }

  part(.7, .9, .4, 0, 1.2, 0, armor);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(.27, 16, 16),
    skin
  );

  head.position.y = 1.9;
  model.add(head);

  part(.75, .16, .5, 0, 2.05, 0, dark);

  const legLeft = part(
    .24, .65, .28, -.2, .48, 0, dark
  );

  const legRight = part(
    .24, .65, .28, .2, .48, 0, dark
  );

  const armLeft = part(
    .2, .7, .23, -.48, 1.2, 0, armor
  );

  const armRight = part(
    .2, .7, .23, .48, 1.2, 0, armor
  );

  const sword = new THREE.Group();

  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(.12, 1.25, .09),
    swordMat
  );

  blade.position.y = .7;
  sword.add(blade);

  const handle = new THREE.Mesh(
    new THREE.BoxGeometry(.17, .35, .17),
    dark
  );

  handle.position.y = .02;
  sword.add(handle);

  sword.position.set(.52, 1.1, -.1);
  sword.rotation.z = -.2;

  model.add(sword);

  model.userData = {
    legLeft,
    legRight,
    armLeft,
    armRight,
    sword,
    head
  };

  return model;
}

function getSkinColor() {

  const colors = {
    default: 0x2466b5,
    red: 0xd52d3e,
    gold: 0xd9a51d
  };

  return colors[equippedSkin] || colors.default;
}

function getWeaponColor() {

  const colors = {
    sword: 0xcbd8e6,
    fire: 0xff4b16,
    ice: 0x44d9ff
  };

  return colors[equippedWeapon] || colors.sword;
}

// ================= PLAYER ==============================

function createPlayer() {

  player = new THREE.Group();

  playerModel = makeKnight(
    getSkinColor(),
    getWeaponColor()
  );

  player.add(playerModel);

  player.position.set(0, 0, 7);

  scene.add(player);
}

// ================= ENEMY AI ============================

function createEnemy() {

  enemy = new THREE.Group();

  enemyModel = makeKnight(0xc92e3b, 0xffdddd);

  enemy.add(enemyModel);

  enemy.position.set(0, 0, -7);

  scene.add(enemy);
}

// ================= GAME START ==========================

function startGame(mode) {

  if (typeof mode === "string") {
    gameMode = mode;
  } else {
    gameMode = "solo";
  }

  showScreen("gameScreen");

  if (renderer) {

    if (gameFrame) cancelAnimationFrame(gameFrame);

    renderer.dispose();

    $("gameCanvas").innerHTML = "";
  }

  running = false;
  gameEnded = false;

  playerHP = 100;
  enemyHP = 100;

  verticalSpeed = 0;
  onGround = true;

  attackCooldown = 0;
  enemyAttackCooldown = 0;
  shootCooldown = 0;

  projectiles = [];

  createScene();
  createPlayer();
  createEnemy();

  $("playerName").textContent =
    profile.username.toUpperCase();

  $("enemyName").textContent =
    gameMode === "multi" ? "LAWAN ONLINE" : "BOT MUSUH";

  $("message").textContent = "MULAI BERTARUNG!";

  $("shootButton").classList.remove("hidden");

  updateHealth();

  camera.position.set(0, 5, 15);
  camera.lookAt(0, 1, 0);

  running = true;

  clock.start();

  animateGame();
}

// ================= HEALTH ==============================

function updateHealth() {

  $("playerHP").style.width =
    Math.max(0, playerHP) + "%";

  $("enemyHP").style.width =
    Math.max(0, enemyHP) + "%";

  $("playerHPText").textContent =
    Math.max(0, playerHP) + " HP";

  $("enemyHPText").textContent =
    Math.max(0, enemyHP) + " HP";
}

// ================= MESSAGE =============================

function showMessage(message) {

  if (!$("message")) return;

  $("message").textContent = message;

  setTimeout(() => {

    if ($("message").textContent === message) {
      $("message").textContent = "";
    }

  }, 1800);
}

// ================= ATTACK ==============================

function attackEnemy() {

  if (!running || gameEnded) return;

  if (attackCooldown > 0) return;

  attackCooldown = .65;

  if (playerModel && playerModel.userData) {

    const sword = playerModel.userData.sword;

    sword.rotation.x = -1.8;

    setTimeout(() => {
      sword.rotation.x = 0;
    }, 180);
  }

  if (gameMode === "multi") {

    if (typeof window.sendMultiplayerAttack === "function") {
      window.sendMultiplayerAttack();
    }

    return;
  }

  const distance = player.position.distanceTo(enemy.position);

  if (distance < 3.5) {

    enemyHP -= equippedWeapon === "fire" ? 30 : 20;

    enemyHP = Math.max(0, enemyHP);

    updateHealth();

    if (enemyHP <= 0) {
      endGame(true);
    }
  }
}

// ================= PROJECTILE ==========================

function shootProjectile() {

  if (!running || gameEnded || shootCooldown > 0) return;

  shootCooldown = .8;

  const projectile = new THREE.Mesh(
    new THREE.SphereGeometry(.16, 12, 12),
    new THREE.MeshStandardMaterial({
      color: getWeaponColor(),
      emissive: getWeaponColor(),
      emissiveIntensity: 1
    })
  );

  projectile.position.copy(player.position);
  projectile.position.y += 1.3;

  const direction = new THREE.Vector3(0, 0, -1);

  direction.applyQuaternion(player.quaternion);

  projectile.userData.velocity = direction.multiplyScalar(18);

  scene.add(projectile);

  projectiles.push(projectile);
}

// ================= ENEMY AI =============================

function updateEnemy(dt) {

  if (!enemy || gameMode === "multi") return;

  const distance = enemy.position.distanceTo(player.position);

  const direction = new THREE.Vector3()
    .subVectors(player.position, enemy.position);

  direction.y = 0;

  if (distance > 1.8) {

    direction.normalize();

    enemy.position.addScaledVector(direction, dt * 2.5);

    enemy.rotation.y = Math.atan2(
      direction.x,
      direction.z
    );
  }

  if (distance < 2.2 && enemyAttackCooldown <= 0) {

    enemyAttackCooldown = 1.3;

    playerHP -= 10;

    playerHP = Math.max(0, playerHP);

    updateHealth();

    if (playerHP <= 0) {
      endGame(false);
    }
  }
}

// ================= PROJECTILE UPDATE ===================

function updateProjectiles(dt) {

  for (let i = projectiles.length - 1; i >= 0; i--) {

    const p = projectiles[i];

    p.position.addScaledVector(
      p.userData.velocity,
      dt
    );

    if (
      gameMode === "solo" &&
      p.position.distanceTo(enemy.position) < 1
    ) {

      enemyHP -= 15;

      updateHealth();

      if (enemyHP <= 0) {
        endGame(true);
      }

      scene.remove(p);
      projectiles.splice(i, 1);

      continue;
    }

    if (p.position.length() > 80) {

      scene.remove(p);
      projectiles.splice(i, 1);
    }
  }
}

// ================= PLAYER MOVEMENT =====================

function updatePlayer(dt) {

  if (!player) return;

  const move = new THREE.Vector3(
    joystickX,
    0,
    joystickY
  );

  if (move.length() > 1) move.normalize();

  const speed = 6;

  player.position.x += move.x * speed * dt;
  player.position.z += move.z * speed * dt;

  player.position.x = THREE.MathUtils.clamp(
    player.position.x, -19, 19
  );

  player.position.z = THREE.MathUtils.clamp(
    player.position.z, -19, 19
  );

  if (move.length() > .1) {

    player.rotation.y = Math.atan2(
      move.x,
      move.z
    );

    const t = performance.now() * .012;

    playerModel.userData.legLeft.rotation.x =
      Math.sin(t) * .6;

    playerModel.userData.legRight.rotation.x =
      -Math.sin(t) * .6;
  }

  if (jumpPressed && onGround) {

    verticalSpeed = 9;
    onGround = false;
  }

  verticalSpeed -= 20 * dt;

  player.position.y += verticalSpeed * dt;

  if (player.position.y <= 0) {

    player.position.y = 0;

    verticalSpeed = 0;
    onGround = true;
  }
}

// ================= CAMERA ==============================

function updateCamera(dt) {

  if (!player) return;

  const target = new THREE.Vector3(
    player.position.x,
    player.position.y + 5,
    player.position.z + 9
  );

  camera.position.lerp(
    target,
    Math.min(1, dt * 5)
  );

  camera.lookAt(
    player.position.x,
    player.position.y + 1,
    player.position.z - 1
  );
}

// ================= GAME LOOP ===========================

function animateGame() {

  if (!running) return;

  gameFrame = requestAnimationFrame(animateGame);

  const dt = Math.min(clock.getDelta(), .05);

  if (attackCooldown > 0) attackCooldown -= dt;
  if (enemyAttackCooldown > 0) enemyAttackCooldown -= dt;
  if (shootCooldown > 0) shootCooldown -= dt;

  updatePlayer(dt);
  updateEnemy(dt);
  updateProjectiles(dt);
  updateCamera(dt);

  renderer.render(scene, camera);
}

// ================= RESULT ==============================

async function endGame(win) {

  if (gameEnded) return;

  gameEnded = true;
  running = false;

  $("result").classList.remove("hidden");

  if (win) {

    $("resultTitle").textContent = "KEMENANGAN!";
    $("resultText").textContent = "Kamu memenangkan pertandingan!";

    profile.wins++;

    await addReward(25, 50);

  } else {

    $("resultTitle").textContent = "KALAH!";
    $("resultText").textContent = "Coba lagi dan jadilah lebih kuat.";

    await addReward(5, 10);
  }
}

// ================= MULTIPLAYER ATTACK =================

function showMultiplayerAttack(attackerId) {

  showMessage("PEMAIN MENYERANG!");

  // Dipanggil multiplayer.js saat pemain lain menyerang.
}

// ================= JOYSTICK ============================

function setupJoystick() {

  const joystick = $("joystick");
  const stick = $("stick");

  let pointerId = null;

  function move(e) {

    const rect = joystick.getBoundingClientRect();

    let x = e.clientX - (rect.left + rect.width / 2);
    let y = e.clientY - (rect.top + rect.height / 2);

    const max = 35;

    const length = Math.hypot(x, y);

    if (length > max) {

      x = x / length * max;
      y = y / length * max;
    }

    joystickX = x / max;
    joystickY = y / max;

    stick.style.left = `calc(50% + ${x}px)`;
    stick.style.top = `calc(50% + ${y}px)`;
  }

  joystick.addEventListener("pointerdown", e => {

    e.preventDefault();

    pointerId = e.pointerId;

    joystick.setPointerCapture(pointerId);

    move(e);
  });

  joystick.addEventListener("pointermove", e => {

    if (e.pointerId === pointerId) move(e);
  });

  function reset(e) {

    if (e.pointerId !== pointerId) return;

    pointerId = null;

    joystickX = 0;
    joystickY = 0;

    stick.style.left = "31px";
    stick.style.top = "31px";
  }

  joystick.addEventListener("pointerup", reset);
  joystick.addEventListener("pointercancel", reset);
}

// ================= BUTTON CONTROLS =====================

function setupButtons() {

  $("jumpButton").addEventListener("pointerdown", e => {
    e.preventDefault();
    jumpPressed = true;
  });

  ["pointerup", "pointercancel", "pointerleave"].forEach(event => {
    $("jumpButton").addEventListener(event, () => {
      jumpPressed = false;
    });
  });

  $("attackButton").addEventListener("pointerdown", e => {
    e.preventDefault();
    attackEnemy();
  });

  $("shootButton").addEventListener("pointerdown", e => {
    e.preventDefault();
    shootProjectile();
  });
}

// ================= MENU BUTTONS ========================

function setupMenu() {

  $("authButton").onclick = loginGame;

  $("playButton").onclick = () => {
    $("result").classList.add("hidden");
    startGame("solo");
  };

  // Tombol multiplayer dikelola oleh multiplayer.js.
  // Jangan tambahkan event kedua di sini.

  $("shopButton").onclick = () => {
    openShop();
    showScreen("shopScreen");
  };

  $("closeShop").onclick = () => {
    showScreen("menuScreen");
  };

  $("logoutButton").onclick = async () => {

    if (sb) await sb.auth.signOut();

    user = null;

    showScreen("authScreen");
  };

  $("againButton").onclick = () => {

    $("result").classList.add("hidden");

    startGame(gameMode);
  };

  $("menuButton").onclick = () => {

    $("result").classList.add("hidden");

    running = false;

    showScreen("menuScreen");
  };
}

// ================= RESIZE ==============================

window.addEventListener("resize", () => {

  if (!renderer || !camera) return;

  const container = $("gameCanvas");

  if (!container.clientWidth || !container.clientHeight) return;

  camera.aspect =
    container.clientWidth / container.clientHeight;

  camera.updateProjectionMatrix();

  renderer.setSize(
    container.clientWidth,
    container.clientHeight
  );
});

// ================= INITIALIZE ==========================

function initializeGame() {

  loadInventory();

  setupJoystick();
  setupButtons();
  setupMenu();

  restoreSession();
}

initializeGame();

// =====================================================
// END GAME.JS
// =====================================================
