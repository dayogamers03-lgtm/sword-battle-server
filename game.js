 
// ==========================================
// SWORD BATTLE 3D - FULL VERSION
// LOGIN + SHOP + COINS + OWNER + ANIMATION
// ==========================================

// ==========================================
// AKUN LOKAL
// ==========================================

const STORAGE_KEY = "swordBattleAccounts";
const SESSION_KEY = "swordBattleCurrentUser";

function getAccounts() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

function saveAccounts(accounts) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(accounts));
}

let currentUsername = localStorage.getItem(SESSION_KEY);
let currentAccount = null;
let registerMode = false;

const OWNER_USERNAME = "owner";
const OWNER_PASSWORD = "swordowner123";

const items = [
  { id:"basic", name:"Pedang Besi", price:0, color:0xddeeff },
  { id:"gold", name:"Pedang Emas", price:100, color:0xffcc00 },
  { id:"fire", name:"Pedang Api", price:200, color:0xff4400 },
  { id:"ice", name:"Pedang Es", price:300, color:0x33ddff }
];

function saveCurrentAccount() {
  if (!currentUsername || !currentAccount) return;
  const accounts = getAccounts();
  accounts[currentUsername] = currentAccount;
  saveAccounts(accounts);
}

function showScreen(id) {
  document.querySelectorAll(".screen").forEach(s => {
    s.classList.remove("active");
  });
  if (id) document.getElementById(id).classList.add("active");
}

function updateCoins() {
  if (!currentAccount) return;
  document.getElementById("coinText").textContent = currentAccount.coins;
  document.getElementById("shopCoinText").textContent = currentAccount.coins;
}

// ==========================================
// LOGIN DAN DAFTAR
// ==========================================

const authButton = document.getElementById("authButton");
const switchAuth = document.getElementById("switchAuth");
const authMessage = document.getElementById("authMessage");

function setAuthMode(register) {
  registerMode = register;

  document.getElementById("authTitle").textContent =
    register ? "BUAT AKUN BARU" : "MASUK GAME";

  document.getElementById("genderArea").style.display =
    register ? "block" : "none";

  authButton.textContent = register ? "DAFTAR AKUN" : "MASUK";
  switchAuth.textContent = register ? "KEMBALI KE LOGIN" : "BUAT AKUN BARU";

  authMessage.textContent = register
    ? "Buat username dan password baru."
    : "Masuk dengan akun yang sudah dibuat.";
}

switchAuth.addEventListener("click", () => {
  setAuthMode(!registerMode);
  authMessage.style.color = "white";
});

function enterGameMenu(username) {
  currentUsername = username;
  localStorage.setItem(SESSION_KEY, username);

  const accounts = getAccounts();
  currentAccount = accounts[username];

  document.getElementById("profileName").textContent = "👤 " + username;
  document.getElementById("welcomeText").textContent =
    "Selamat datang, " + username + "!";

  updateCoins();
  showScreen("menuScreen");
}

authButton.addEventListener("click", () => {
  const username = document.getElementById("usernameInput").value.trim();
  const password = document.getElementById("passwordInput").value;
  const gender = document.getElementById("genderInput").value;

  if (username.length < 3 || password.length < 4) {
    authMessage.textContent =
      "Username minimal 3 karakter dan password minimal 4 karakter.";
    authMessage.style.color = "#ff7777";
    return;
  }

  const accounts = getAccounts();

  if (registerMode) {
    if (username.toLowerCase() === OWNER_USERNAME) {
      authMessage.textContent = "Username tersebut tidak bisa digunakan.";
      authMessage.style.color = "#ff7777";
      return;
    }

    if (accounts[username]) {
      authMessage.textContent = "Username sudah digunakan!";
      authMessage.style.color = "#ff7777";
      return;
    }

    accounts[username] = {
      password,
      gender,
      coins: 0,
      owned: ["basic"],
      equipped: "basic"
    };

    saveAccounts(accounts);
    enterGameMenu(username);

  } else {
    if (!accounts[username] || accounts[username].password !== password) {
      authMessage.textContent = "Username atau password salah!";
      authMessage.style.color = "#ff7777";
      return;
    }

    const account = accounts[username];

    if (typeof account.coins !== "number") account.coins = 0;
    if (!Array.isArray(account.owned)) account.owned = ["basic"];
    if (!account.owned.includes("basic")) account.owned.push("basic");
    if (!account.equipped) account.equipped = "basic";

    saveAccounts(accounts);
    enterGameMenu(username);
  }
});

// AUTO LOGIN
if (currentUsername) {
  const accounts = getAccounts();

  if (accounts[currentUsername]) {
    currentAccount = accounts[currentUsername];

    if (typeof currentAccount.coins !== "number") currentAccount.coins = 0;
    if (!Array.isArray(currentAccount.owned)) currentAccount.owned = ["basic"];
    if (!currentAccount.owned.includes("basic")) currentAccount.owned.push("basic");
    if (!currentAccount.equipped) currentAccount.equipped = "basic";

    enterGameMenu(currentUsername);
  } else {
    localStorage.removeItem(SESSION_KEY);
    currentUsername = null;
  }
}

// LOGOUT
document.getElementById("logoutButton").addEventListener("click", () => {
  localStorage.removeItem(SESSION_KEY);
  currentUsername = null;
  currentAccount = null;

  document.getElementById("usernameInput").value = "";
  document.getElementById("passwordInput").value = "";

  setAuthMode(false);
  showScreen("authScreen");
});

// ==========================================
// SHOP
// ==========================================

function renderShop() {
  const container = document.getElementById("shopItems");
  container.innerHTML = "";

  items.forEach(item => {
    const owned = currentAccount.owned.includes(item.id);
    const equipped = currentAccount.equipped === item.id;

    const box = document.createElement("div");
    box.className = "shopItem";

    const name = document.createElement("strong");
    name.textContent = "⚔️ " + item.name;

    const price = document.createElement("p");
    price.textContent = item.price === 0
      ? "Gratis" : "Harga: " + item.price + " koin";

    const button = document.createElement("button");

    if (equipped) {
      button.textContent = "DIPAKAI";
      button.disabled = true;
    } else if (owned) {
      button.textContent = "PAKAI";
      button.className = "green";
    } else {
      button.textContent = "BELI";
      button.className = "gold";
    }

    button.addEventListener("click", () => {
      if (owned) {
        currentAccount.equipped = item.id;
        saveCurrentAccount();
        renderShop();
        updateCoins();
        return;
      }

      if (currentAccount.coins < item.price) {
        alert("Koin kamu belum cukup!");
        return;
      }

      currentAccount.coins -= item.price;
      currentAccount.owned.push(item.id);
      currentAccount.equipped = item.id;

      saveCurrentAccount();
      updateCoins();
      renderShop();
    });

    box.append(name, button, price);
    container.appendChild(box);
  });
}

document.getElementById("shopButton").addEventListener("click", () => {
  updateCoins();
  renderShop();
  showScreen("shopScreen");
});

document.getElementById("backShop").addEventListener("click", () => {
  showScreen("menuScreen");
});

// ==========================================
// THREE.JS
// ==========================================

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);

const camera = new THREE.PerspectiveCamera(
  75, innerWidth / innerHeight, 0.1, 1000
);
camera.position.set(0, 7, 10);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

document.getElementById("gameWorld").appendChild(renderer.domElement);

const sunlight = new THREE.DirectionalLight(0xffffff, 1.5);
sunlight.position.set(5, 10, 5);
scene.add(sunlight);
scene.add(new THREE.AmbientLight(0xffffff, 0.6));

// ==========================================
// ARENA
// ==========================================

const floor = new THREE.Mesh(
  new THREE.BoxGeometry(14, 0.4, 14),
  new THREE.MeshStandardMaterial({ color: 0x399447 })
);
floor.position.y = -0.2;
scene.add(floor);

const grid = new THREE.GridHelper(14, 14, 0xffffff, 0x226622);
grid.position.y = 0.02;
scene.add(grid);

// ==========================================
// MODEL KSATRIA
// ==========================================

function addArmorPart(group, geometry, material, x, y, z) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  group.add(mesh);
  return mesh;
}

function buildKnight(group, armorColor, gender) {
  while (group.children.length > 0) {
    group.remove(group.children[0]);
  }

  const female = gender === "Perempuan";

  const armor = new THREE.MeshStandardMaterial({
    color: armorColor, metalness: 0.7, roughness: 0.3
  });
  const silver = new THREE.MeshStandardMaterial({
    color: 0xcbd9e8, metalness: 0.85, roughness: 0.2
  });
  const gold = new THREE.MeshStandardMaterial({
    color: 0xd9a52e, metalness: 0.8, roughness: 0.25
  });
  const darkBlue = new THREE.MeshStandardMaterial({
    color: 0x10264d, metalness: 0.4, roughness: 0.5
  });
  const skin = new THREE.MeshStandardMaterial({ color: 0xffc99f });
  const hair = new THREE.MeshStandardMaterial({
    color: female ? 0x21152c : 0x171b2d
  });
  const cloth = new THREE.MeshStandardMaterial({
    color: 0x123f9b, side: THREE.DoubleSide
  });

  // BADAN
  addArmorPart(group, new THREE.BoxGeometry(
    female ? 0.72 : 0.82, 0.95, 0.48
  ), armor, 0, 1.25, 0);

  addArmorPart(group, new THREE.BoxGeometry(0.64, 0.42, 0.12),
    silver, 0, 1.42, 0.27);

  addArmorPart(group, new THREE.BoxGeometry(0.48, 0.32, 0.08),
    armor, 0, 1.42, 0.34);

  addArmorPart(group, new THREE.OctahedronGeometry(0.12),
    gold, 0, 1.7, 0.32);

  addArmorPart(group, new THREE.BoxGeometry(0.85, 0.16, 0.52),
    gold, 0, 0.72, 0);

  addArmorPart(group, new THREE.BoxGeometry(0.85, 0.38, 0.5),
    armor, 0, 0.51, 0);

  addArmorPart(group, new THREE.BoxGeometry(0.5, 0.58, 0.08),
    cloth, 0, 0.43, 0.3);

  // JUBAH
  const cape = addArmorPart(group,
    new THREE.BoxGeometry(0.95, 1.55, 0.12),
    cloth, 0, 1.15, -0.34
  );

  // KEPALA
  addArmorPart(group, new THREE.CylinderGeometry(0.12, 0.13, 0.2, 12),
    skin, 0, 1.82, 0);

  const head = addArmorPart(group,
    new THREE.SphereGeometry(0.3, 20, 20),
    skin, 0, 2.12, 0
  );
  head.scale.set(0.9, 1.1, 0.9);

  const eyes = new THREE.MeshStandardMaterial({ color: 0x163e9c });

  addArmorPart(group, new THREE.SphereGeometry(0.035, 10, 10),
    eyes, -0.11, 2.15, 0.26);
  addArmorPart(group, new THREE.SphereGeometry(0.035, 10, 10),
    eyes, 0.11, 2.15, 0.26);

  const hairTop = addArmorPart(group,
    new THREE.SphereGeometry(0.32, 16, 16),
    hair, 0, 2.34, -0.02
  );
  hairTop.scale.set(1, 0.7, 1);

  if (female) {
    const longHair = addArmorPart(group,
      new THREE.SphereGeometry(0.25, 16, 16),
      hair, 0, 1.9, -0.22
    );
    longHair.scale.set(0.8, 1.8, 0.8);

    addArmorPart(group, new THREE.SphereGeometry(0.09, 12, 12),
      gold, 0, 2.35, -0.28);
  } else {
    addArmorPart(group, new THREE.BoxGeometry(0.5, 0.15, 0.4),
      hair, 0, 2.22, 0.12);
  }

  // TANGAN BISA BERGERAK
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.53, 1.72, 0);
  group.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.53, 1.72, 0);
  group.add(rightArm);

  [leftArm, rightArm].forEach(arm => {
    addArmorPart(arm, new THREE.SphereGeometry(0.27, 16, 12),
      silver, 0, 0, 0);

    addArmorPart(arm, new THREE.BoxGeometry(0.22, 0.62, 0.25),
      armor, 0, -0.3, 0);

    addArmorPart(arm, new THREE.BoxGeometry(0.25, 0.2, 0.28),
      silver, 0, -0.65, 0);
  });

  // KAKI BISA BERGERAK
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.21, 0.65, 0);
  group.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.21, 0.65, 0);
  group.add(rightLeg);

  [leftLeg, rightLeg].forEach(leg => {
    addArmorPart(leg, new THREE.BoxGeometry(0.3, 0.65, 0.34),
      darkBlue, 0, -0.28, 0);

    addArmorPart(leg, new THREE.SphereGeometry(0.19, 12, 12),
      silver, 0, -0.05, 0.17);

    addArmorPart(leg, new THREE.BoxGeometry(0.34, 0.18, 0.48),
      silver, 0, -0.58, 0.08);
  });

  // PEDANG
  const sword = new THREE.Group();

  const bladeMaterial = new THREE.MeshStandardMaterial({
    color: 0xddeeff, metalness: 0.9, roughness: 0.15
  });

  addArmorPart(sword, new THREE.BoxGeometry(0.12, 1.15, 0.07),
    bladeMaterial, 0, 0.58, 0);

  addArmorPart(sword, new THREE.BoxGeometry(0.38, 0.09, 0.13),
    gold, 0, 0, 0);

  addArmorPart(sword, new THREE.BoxGeometry(0.12, 0.3, 0.12),
    darkBlue, 0, -0.18, 0);

  sword.position.set(0, -0.72, 0.12);
  sword.rotation.z = -0.4;
  rightArm.add(sword);

  group.userData.sword = sword;
  group.userData.leftArm = leftArm;
  group.userData.rightArm = rightArm;
  group.userData.leftLeg = leftLeg;
  group.userData.rightLeg = rightLeg;
  group.userData.cape = cape;
  group.userData.bladeMaterial = bladeMaterial;
  group.userData.bodyMaterial = armor;
  group.userData.originalColor = armorColor;
  group.userData.flashTime = 0;
}

// PEMAIN DAN MUSUH
const player = new THREE.Group();
const enemy = new THREE.Group();

scene.add(player);
scene.add(enemy);

buildKnight(player, 0x176bdb, "Laki-laki");
buildKnight(enemy, 0xc52c35, "Perempuan");

player.position.set(-2, 0, 0);
enemy.position.set(2, 0, 0);

// ==========================================
// PEDANG SHOP
// ==========================================

function applyEquippedSword() {
  if (!currentAccount) return;

  const selected = items.find(
    item => item.id === currentAccount.equipped
  );

  if (selected) {
    player.userData.bladeMaterial.color.setHex(selected.color);
  }
}

// ==========================================
// STATUS GAME
// ==========================================

let playerHP = 100;
let enemyHP = 100;

let swingTime = 0;
let enemySwingTime = 0;

let jumpSpeed = 0;
let isJumping = false;

let enemyAttackCooldown = 0;
let playerAttackCooldown = 0;

let gameOver = true;
let gameActive = false;

const hpText = document.getElementById("hpText");
const message = document.getElementById("message");
const overlay = document.getElementById("gameOverlay");

// ==========================================
// HP
// ==========================================

function updateHP() {
  hpText.textContent = playerHP;
  document.getElementById("enemyHPText").textContent = enemyHP;

  document.getElementById("playerFill").style.width = playerHP + "%";
  document.getElementById("enemyFill").style.width = enemyHP + "%";

  document.getElementById("playerFill").style.background =
    playerHP <= 30 ? "#ff2222" : "#20dd45";

  document.getElementById("enemyFill").style.background =
    enemyHP <= 30 ? "#ff2222" : "#20dd45";
}

// ==========================================
// EFEK SERANGAN
// ==========================================

const effects = [];

function hitEffect(position) {
  const material = new THREE.MeshBasicMaterial({
    color: 0xffff00, transparent: true, opacity: 1
  });

  const effect = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 12, 12),
    material
  );

  effect.position.copy(position);
  scene.add(effect);
  effects.push({ mesh: effect, life: 0.35 });
}

function updateEffects(delta) {
  for (let i = effects.length - 1; i >= 0; i--) {
    const e = effects[i];

    e.life -= 0.016 * delta;
    e.mesh.scale.multiplyScalar(1.04);
    e.mesh.material.opacity = Math.max(0, e.life / 0.35);

    if (e.life <= 0) {
      scene.remove(e.mesh);
      e.mesh.geometry.dispose();
      e.mesh.material.dispose();
      effects.splice(i, 1);
    }
  }
}

function flashCharacter(character) {
  character.userData.flashTime = 0.18;
  character.userData.bodyMaterial.color.set(0xffffff);
}

function updateFlash(character, delta) {
  if (character.userData.flashTime > 0) {
    character.userData.flashTime -= 0.016 * delta;

    if (character.userData.flashTime <= 0) {
      character.userData.bodyMaterial.color.set(
        character.userData.originalColor
      );
    }
  }
}

// ==========================================
// JOYSTICK
// ==========================================

let moveX = 0;
let moveZ = 0;

const stick = document.getElementById("stick");
const knob = document.getElementById("knob");

let pointerActive = false;
let pointerID = null;
const maxMove = 32;

stick.addEventListener("pointerdown", function(e) {
  e.preventDefault();
  if (gameOver) return;

  pointerActive = true;
  pointerID = e.pointerId;
  stick.setPointerCapture(e.pointerId);
  moveJoystick(e);
});

function moveJoystick(e) {
  if (!pointerActive || e.pointerId !== pointerID) return;

  const rect = stick.getBoundingClientRect();

  let dx = e.clientX - (rect.left + rect.width / 2);
  let dy = e.clientY - (rect.top + rect.height / 2);

  const distance = Math.hypot(dx, dy);

  if (distance > maxMove) {
    dx = dx / distance * maxMove;
    dy = dy / distance * maxMove;
  }

  moveX = dx / maxMove;
  moveZ = dy / maxMove;

  knob.style.transform = `translate(${dx}px, ${dy}px)`;
}

stick.addEventListener("pointermove", moveJoystick);

function stopJoystick(e) {
  if (!pointerActive || e.pointerId !== pointerID) return;

  pointerActive = false;
  pointerID = null;
  moveX = 0;
  moveZ = 0;
  knob.style.transform = "translate(0, 0)";
}

stick.addEventListener("pointerup", stopJoystick);
stick.addEventListener("pointercancel", stopJoystick);

// ==========================================
// LOMPAT
// ==========================================

document.getElementById("jump").addEventListener("click", () => {
  if (!gameOver && !isJumping && playerHP > 0) {
    jumpSpeed = 0.18;
    isJumping = true;
  }
});

// ==========================================
// AKHIR PERTANDINGAN
// ==========================================

function endGame(won) {
  if (gameOver) return;

  gameOver = true;
  moveX = 0;
  moveZ = 0;
  pointerActive = false;
  knob.style.transform = "translate(0, 0)";

  const title = document.getElementById("resultTitle");
  const result = document.getElementById("resultText");

  if (won) {
    currentAccount.coins += 50;
    saveCurrentAccount();
    updateCoins();

    title.textContent = "🏆 KAMU MENANG!";
    title.style.color = "#ffe600";
    result.textContent = "Kamu mendapat hadiah 50 koin!";
    message.textContent = "KAMU MENANG! +50 KOIN";
  } else {
    title.textContent = "💀 KAMU KALAH!";
    title.style.color = "#ff4444";
    result.textContent = "Jangan menyerah, coba bertarung lagi!";
    message.textContent = "KAMU KALAH!";
  }

  setTimeout(() => {
    overlay.style.display = "flex";
  }, 700);
}

// ==========================================
// SERANG PEMAIN
// ==========================================

document.getElementById("attack").addEventListener("click", () => {
  if (gameOver || playerAttackCooldown > 0) return;

  swingTime = 0.35;
  playerAttackCooldown = 0.65;

  const distance = player.position.distanceTo(enemy.position);

  if (distance < 2.8 && enemyHP > 0) {
    enemyHP = Math.max(0, enemyHP - 25);

    flashCharacter(enemy);
    hitEffect(enemy.position.clone().add(new THREE.Vector3(0, 1, 0)));

    message.textContent = "⚔️ MUSUH TERKENA 25 DAMAGE!";
    updateHP();

    if (enemyHP <= 0) {
      endGame(true);
    }
  } else {
    message.textContent = "Dekati musuh untuk menyerang!";
  }
});

// ==========================================
// AI MUSUH
// ==========================================

function updateEnemyAI(delta) {
  if (enemyHP <= 0 || playerHP <= 0 || gameOver) {
    enemy.userData.isWalking = false;
    return;
  }

  const dx = player.position.x - enemy.position.x;
  const dz = player.position.z - enemy.position.z;
  const distance = Math.hypot(dx, dz);

  if (distance > 0.01) {
    enemy.lookAt(player.position.x, enemy.position.y, player.position.z);
  }

  enemy.userData.isWalking = distance > 1.7;

  if (distance > 1.7) {
    enemy.position.x += (dx / distance) * 0.025 * delta;
    enemy.position.z += (dz / distance) * 0.025 * delta;
  }

  enemy.position.x = Math.max(-6, Math.min(6, enemy.position.x));
  enemy.position.z = Math.max(-6, Math.min(6, enemy.position.z));

  if (enemyAttackCooldown > 0) {
    enemyAttackCooldown -= 0.016 * delta;
  }

  if (distance < 1.8 && enemyAttackCooldown <= 0) {
    enemySwingTime = 0.35;
    enemyAttackCooldown = 1.2;

    playerHP = Math.max(0, playerHP - 10);

    flashCharacter(player);
    hitEffect(player.position.clone().add(new THREE.Vector3(0, 1, 0)));

    updateHP();

    if (playerHP > 0) {
      message.textContent = "💥 KAMU TERKENA 10 DAMAGE!";
    } else {
      endGame(false);
    }
  }
}

// ==========================================
// ANIMASI PEDANG
// ==========================================

function animateSword(character, timer) {
  const sword = character.userData.sword;

  if (timer > 0) {
    const progress = 1 - timer / 0.35;
    sword.rotation.z = -0.4 - Math.sin(progress * Math.PI) * 1.8;
    sword.rotation.x = Math.sin(progress * Math.PI) * 0.8;
  } else {
    sword.rotation.z = -0.4;
    sword.rotation.x = 0;
  }
}

// ==========================================
// ANIMASI KARAKTER
// ==========================================

function animateCharacter(character, time, moving, attackTimer, jumping) {
  const t = time * 0.006;

  const leftArm = character.userData.leftArm;
  const rightArm = character.userData.rightArm;
  const leftLeg = character.userData.leftLeg;
  const rightLeg = character.userData.rightLeg;
  const cape = character.userData.cape;

  // BERJALAN
  if (moving && !jumping) {
    const walk = Math.sin(t * 2.5);

    leftLeg.rotation.x = walk * 0.65;
    rightLeg.rotation.x = -walk * 0.65;

    leftArm.rotation.x = -walk * 0.45;
    rightArm.rotation.x = walk * 0.45;
  } else {
    // DIAM
    leftLeg.rotation.x = 0;
    rightLeg.rotation.x = 0;

    leftArm.rotation.x = Math.sin(t) * 0.06;
    rightArm.rotation.x = Math.sin(t + 1) * 0.06;
  }

  // LOMPAT
  if (jumping) {
    leftLeg.rotation.x = -0.5;
    rightLeg.rotation.x = -0.5;
    leftArm.rotation.x = -0.4;
    rightArm.rotation.x = -0.4;
  }

  // SERANG
  if (attackTimer > 0) {
    const progress = 1 - attackTimer / 0.35;
    const swing = Math.sin(progress * Math.PI);

    rightArm.rotation.x = -1.2 * swing;
    rightArm.rotation.z = -0.45 * swing;
  } else {
    rightArm.rotation.z = 0;
  }

  // JUBAH BERGOYANG
  cape.rotation.x = -0.08 + Math.sin(t * 1.5) * 0.08;

  // GERAK BADAN NAIK TURUN
  character.position.y +=
    ((moving ? Math.abs(Math.sin(t * 2.5)) * 0.07 : Math.sin(t) * 0.025)
    - character.userData.bodyBob) * 0.2;

  character.userData.bodyBob +=
    ((moving ? Math.abs(Math.sin(t * 2.5)) * 0.07 : Math.sin(t) * 0.025)
    - character.userData.bodyBob) * 0.2;
}

// ==========================================
// MULAI PERTANDINGAN
// ==========================================

function startBattle() {
  playerHP = 100;
  enemyHP = 100;

  swingTime = 0;
  enemySwingTime = 0;
  jumpSpeed = 0;
  isJumping = false;

  enemyAttackCooldown = 0;
  playerAttackCooldown = 0;

  gameOver = false;
  gameActive = true;

  const gender = currentAccount?.gender || "Laki-laki";

  buildKnight(player, 0x176bdb, gender);

  buildKnight(
    enemy,
    0xc52c35,
    gender === "Perempuan" ? "Laki-laki" : "Perempuan"
  );

  player.position.set(-2, 0, 0);
  enemy.position.set(2, 0, 0);

  player.rotation.set(0, 0, 0);
  enemy.rotation.set(0, 0, 0);

  player.userData.flashTime = 0;
  enemy.userData.flashTime = 0;
  player.userData.bodyBob = 0;
  enemy.userData.bodyBob = 0;
  enemy.userData.isWalking = false;

  applyEquippedSword();
  updateHP();

  message.textContent = "Ayo bertarung!";
  overlay.style.display = "none";

  document.getElementById("gameWorld").style.display = "block";
  document.getElementById("hud").style.display = "block";
  document.getElementById("enemyPanel").style.display = "block";
  document.getElementById("playerBar").style.display = "block";

  stick.style.display = "block";
  document.getElementById("buttons").style.display = "flex";

  showScreen(null);
}

document.getElementById("playButton").addEventListener("click", startBattle);
document.getElementById("restartGame").addEventListener("click", startBattle);

// ==========================================
// KEMBALI KE MENU
// ==========================================

document.getElementById("backMenu").addEventListener("click", () => {
  gameOver = true;
  gameActive = false;
  overlay.style.display = "none";

  document.getElementById("gameWorld").style.display = "none";
  document.getElementById("hud").style.display = "none";
  document.getElementById("enemyPanel").style.display = "none";
  document.getElementById("playerBar").style.display = "none";

  stick.style.display = "none";
  document.getElementById("buttons").style.display = "none";

  showScreen("menuScreen");
  updateCoins();
});

// ==========================================
// LOOP GAME
// ==========================================

let lastTime = 0;

function animate(time) {
  requestAnimationFrame(animate);

  const delta = Math.min((time - lastTime) / 16.67 || 1, 2);
  lastTime = time;

  if (gameActive && !gameOver) {
    player.position.x += moveX * 0.08 * delta;
    player.position.z += moveZ * 0.08 * delta;

    player.position.x = Math.max(-6, Math.min(6, player.position.x));
    player.position.z = Math.max(-6, Math.min(6, player.position.z));

    if (isJumping) {
      player.position.y += jumpSpeed * delta;
      jumpSpeed -= 0.009 * delta;

      if (player.position.y <= 0) {
        player.position.y = 0;
        jumpSpeed = 0;
        isJumping = false;
      }
    }

    playerAttackCooldown = Math.max(
      0, playerAttackCooldown - 0.016 * delta
    );

    swingTime = Math.max(0, swingTime - 0.025 * delta);
    enemySwingTime = Math.max(0, enemySwingTime - 0.025 * delta);

    updateEnemyAI(delta);

    animateSword(player, swingTime);
    animateSword(enemy, enemySwingTime);

    animateCharacter(
      player, time,
      Math.hypot(moveX, moveZ) > 0.1,
      swingTime, isJumping
    );

    animateCharacter(
      enemy, time,
      enemy.userData.isWalking,
      enemySwingTime, false
    );

    updateFlash(player, delta);
    updateFlash(enemy, delta);
    updateEffects(delta);

    camera.position.x +=
      (player.position.x - camera.position.x) * 0.04;

    camera.position.z +=
      (player.position.z + 10 - camera.position.z) * 0.04;

    camera.lookAt(player.position.x, 1, player.position.z);
  }

  renderer.render(scene, camera);
}

updateHP();
requestAnimationFrame(animate);

// ==========================================
// UKURAN LAYAR
// ==========================================

window.addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// TAMPILAN AWAL
document.getElementById("gameWorld").style.display = "none";
document.getElementById("hud").style.display = "none";
document.getElementById("enemyPanel").style.display = "none";
document.getElementById("playerBar").style.display = "none";
stick.style.display = "none";
document.getElementById("buttons").style.display = "none";

// ==========================================
// OWNER PANEL
// ==========================================

let ownerMode = false;

const ownerScreen = document.createElement("div");
ownerScreen.id = "ownerScreen";
ownerScreen.style.cssText = `
  position:fixed;
  inset:0;
  z-index:9999;
  display:none;
  overflow-y:auto;
  background:linear-gradient(135deg,#101b35,#243e65);
  color:white;
  font-family:Arial;
  padding:20px;
`;

ownerScreen.innerHTML = `
  <div style="
    max-width:450px;
    margin:20px auto;
    padding:25px;
    border-radius:18px;
    background:#132b46;
    border:2px solid #d9a52e;
    text-align:center;
  ">
    <h1 style="color:#ffd84d">👑 OWNER PANEL</h1>
    <h3>Jumlah akun terdaftar</h3>
    <h1 id="ownerAccountCount" style="font-size:45px">0</h1>
    <hr>
    <h3>Daftar Pemain</h3>
    <select id="ownerPlayerSelect"
      style="width:100%;padding:12px;border-radius:8px"></select>
    <p id="ownerPlayerCoins">Koin: 0</p>
    <input id="ownerCoinInput" type="number" min="1"
      placeholder="Jumlah koin"
      style="width:100%;padding:13px;border-radius:8px">
    <button id="ownerAddCoins"
      style="background:#159d58;width:100%">➕ TAMBAH KOIN</button>
    <button id="ownerRemoveCoins"
      style="background:#e94b3c;width:100%">➖ KURANGI KOIN</button>
    <button id="ownerRefresh"
      style="background:#287bc0;width:100%">🔄 SEGARKAN DATA</button>
    <button id="ownerExit"
      style="background:#555;width:100%">KELUAR OWNER</button>
  </div>
`;

document.body.appendChild(ownerScreen);

function refreshOwnerPanel() {
  const accounts = getAccounts();
  const usernames = Object.keys(accounts);

  document.getElementById("ownerAccountCount").textContent =
    usernames.length;

  const select = document.getElementById("ownerPlayerSelect");
  const oldValue = select.value;

  select.innerHTML = "";

  usernames.forEach(username => {
    const option = document.createElement("option");
    option.value = username;
    option.textContent = username;
    select.appendChild(option);
  });

  if (usernames.includes(oldValue)) select.value = oldValue;

  updateOwnerPlayerCoins();
}

function updateOwnerPlayerCoins() {
  const username = document.getElementById("ownerPlayerSelect").value;
  const account = getAccounts()[username];

  document.getElementById("ownerPlayerCoins").textContent =
    account ? "🪙 Koin: " + (account.coins || 0) : "Belum ada pemain";
}

document.getElementById("ownerPlayerSelect").addEventListener(
  "change", updateOwnerPlayerCoins
);

function ownerChangeCoins(direction) {
  const username = document.getElementById("ownerPlayerSelect").value;
  const amount = Number(document.getElementById("ownerCoinInput").value);

  if (!username) {
    alert("Belum ada pemain!");
    return;
  }

  if (!Number.isSafeInteger(amount) || amount <= 0) {
    alert("Masukkan jumlah koin yang benar!");
    return;
  }

  const accounts = getAccounts();
  const account = accounts[username];

  if (!account) {
    alert("Akun tidak ditemukan!");
    return;
  }

  const currentCoins = Number(account.coins) || 0;
  const newCoins = currentCoins + direction * amount;

  if (!Number.isSafeInteger(newCoins) || newCoins < 0) {
    alert("Jumlah koin tidak valid atau tidak cukup!");
    return;
  }

  account.coins = newCoins;
  saveAccounts(accounts);

  if (currentUsername === username && currentAccount) {
    currentAccount.coins = newCoins;
    updateCoins();
  }

  document.getElementById("ownerCoinInput").value = "";
  refreshOwnerPanel();

  alert("Berhasil! " + username +
    " sekarang memiliki " + newCoins + " koin.");
}

document.getElementById("ownerAddCoins").addEventListener(
  "click", () => ownerChangeCoins(1)
);

document.getElementById("ownerRemoveCoins").addEventListener(
  "click", () => ownerChangeCoins(-1)
);

document.getElementById("ownerRefresh").addEventListener(
  "click", refreshOwnerPanel
);

document.getElementById("ownerExit").addEventListener("click", () => {
  ownerMode = false;
  ownerScreen.style.display = "none";
  showScreen("authScreen");
});

// LOGIN OWNER
authButton.addEventListener("click", function(e) {
  const username = document.getElementById("usernameInput").value.trim();
  const password = document.getElementById("passwordInput").value;

  if (
    username.toLowerCase() === OWNER_USERNAME &&
    password === OWNER_PASSWORD &&
    !registerMode
  ) {
    e.stopImmediatePropagation();
    e.preventDefault();

    ownerMode = true;
    refreshOwnerPanel();
    showScreen(null);
    ownerScreen.style.display = "block";
  }
}, true);
