import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
import { sb } from "./config.js";
import { MultiplayerClient } from "./multiplayer.js";

// ========================================
// CHIBI KINGDOM PVP - MULTIPLAYER ONLY
// ========================================

console.log("CHIBI KINGDOM PVP STARTED");

let scene, camera, renderer, player;
let animationId = null;
let multiplayer = null;
let username = "Player";

let moveX = 0;
let moveY = 0;
let joystickX = 0;
let joystickY = 0;

let cameraYaw = 0;
let cameraPitch = 0.28;
let cameraFollowYaw = 0;

let velocityY = 0;
let camY = 0;
let isJumping = false;
let attackTime = 0;
let attackCooldown = 0;
let attackAnimationTime = 0;
let lastJumpPress = 0;
let isSalto = false;
let saltoProgress = 0;
let isPaused = false;
let isDefending = false;

let playerHealth = 100;
let playerMaxHealth = 100;

const jumpDoubleTapTime = 350;
const saltoDuration = 0.55;
const clock = new THREE.Clock();
const ATTACK_DURATION = 0.45;
const slashEffects = [];

let attackSeq = 0;
let invulnerableUntil = 0;
const lastHitFrom = new Map();
const floatTexts = [];
const PLAYER_RADIUS = 0.6;

const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = t => 1 - Math.pow(1 - t, 3);

const POSE_WINDUP = { arm: -2.6, armZ: -0.4, twist: 0.5, lean: -0.15, lunge: -0.15 };
const POSE_SLASH  = { arm: -0.3, armZ: 0.5, twist: -0.7, lean: 0.35, lunge: 0.45 };

function mixPose(a, b, k) {
  return {
    arm: lerp(a.arm, b.arm, k),
    armZ: lerp(a.armZ, b.armZ, k),
    twist: lerp(a.twist, b.twist, k),
    lean: lerp(a.lean, b.lean, k),
    lunge: lerp(a.lunge, b.lunge, k)
  };
}

function spawnSlashEffect(character = player) {
  if (!character) return;

  const mat = new THREE.MeshBasicMaterial({
    color: 0xbfe9ff,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  const arc = new THREE.Mesh(
    new THREE.RingGeometry(1.2, 1.75, 24, 1, -0.35, 2.3),
    mat
  );

  arc.rotation.y = -Math.PI / 2;
  arc.position.set(-0.3, 1.8, 0);
  character.add(arc);

  slashEffects.push({ mesh: arc, time: 0, owner: character });
}

function updateSlashEffects(delta) {
  for (let i = slashEffects.length - 1; i >= 0; i--) {
    const fx = slashEffects[i];
    fx.time += delta;

    const k = fx.time / 0.25;
    fx.mesh.material.opacity = Math.max(0, 0.9 * (1 - k));
    fx.mesh.scale.setScalar(1 + k * 0.25);

    if (k >= 1) {
      fx.owner.remove(fx.mesh);
      fx.mesh.geometry.dispose();
      fx.mesh.material.dispose();
      slashEffects.splice(i, 1);
    }
  }
}
const world = {
  size: 1000,
  speed: 12
};

const clouds = [];
const chatBubbles = [];
const remoteCharacters = new Map();

function storageGet(key, fallback = null) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : value;
  } catch {
    return fallback;
  }
}

function storageSet(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (error) {
    console.warn("Storage error:", error);
  }
}

function cloneData(data) {
  return JSON.parse(JSON.stringify(data));
}

function loadOwnedItems() {
  try {
    const data = JSON.parse(
      storageGet("chibiOwnedItems", '["sword"]')
    );

    return Array.isArray(data) ? data : ["sword"];
  } catch {
    return ["sword"];
  }
}

const ownedItems = loadOwnedItems();

const isNewPlayer = storageGet("chibiCoins") === null;
let coins = isNewPlayer ? 5000 : (Number(storageGet("chibiCoins", 0)) || 0);
if (isNewPlayer) storageSet("chibiCoins", "5000");
let kills = Number(storageGet("chibiKills", 0)) || 0;
let level = Number(storageGet("chibiLevel", 1)) || 1;
let exp = Number(storageGet("chibiExp", 0)) || 0;

let equippedWeapon = storageGet("chibiWeapon", "sword");
let hasShield = storageGet("chibiShield", "false") === "true";

function saveProgress() {
  storageSet("chibiCoins", String(coins));
  storageSet("chibiKills", String(kills));
  storageSet("chibiLevel", String(level));
  storageSet("chibiExp", String(exp));
  storageSet("chibiOwnedItems", JSON.stringify(ownedItems));
  storageSet("chibiWeapon", equippedWeapon);
  storageSet("chibiShield", String(hasShield));
}

// ========================================
// CUSTOM CHARACTER
// ========================================

const defaultCustomization = {
  body: "#2879d8",
  hands: "#ffd0a4",
  feet: "#252b39",
  hairColor: "#252b39",
  accessories: {
    armor: "none",
    backpack: "none",
    mask: "none",
    hat: "none",
    hairstyle: "shortMale"
  },
  accessoryColors: {
    armor: "#d5d9e0",
    backpack: "#8b552d",
    mask: "#252b39",
    hat: "#e5b83e",
    hairstyle: "#252b39"
  }
};

function loadCustomization() {
  try {
    const saved = JSON.parse(
      storageGet("chibiCustomization", "null")
    );

    if (!saved) return cloneData(defaultCustomization);

    return {
      ...cloneData(defaultCustomization),
      ...saved,
      accessories: {
        ...defaultCustomization.accessories,
        ...(saved.accessories || {})
      },
      accessoryColors: {
        ...defaultCustomization.accessoryColors,
        ...(saved.accessoryColors || {})
      }
    };
  } catch {
    return cloneData(defaultCustomization);
  }
}

let customization = loadCustomization();

let previewScene = null;
let previewCamera = null;
let previewRenderer = null;
let previewCharacter = null;
let previewAnimationId = null;

// ========================================
// ELEMENT UI
// ========================================

const loadingScreen = document.getElementById("loadingScreen");
const usernameScreen = document.getElementById("usernameScreen");
const menuScreen = document.getElementById("menuScreen");
const gameScreen = document.getElementById("gameScreen");

if (loadingScreen) loadingScreen.hidden = true;

const savedUsername = storageGet("chibiUsername");

if (savedUsername) {
  username = savedUsername;
  if (usernameScreen) usernameScreen.hidden = true;
  if (menuScreen) menuScreen.hidden = false;
} else {
  if (usernameScreen) usernameScreen.hidden = false;
  if (menuScreen) menuScreen.hidden = true;
}

const startButton = document.getElementById("startButton");

if (startButton) {
  startButton.onclick = () => {
    const input = document.getElementById("usernameInput");
    const name = input?.value.trim() || "";

    if (name.length < 3 || name.length > 16) {
      alert("Username harus 3 sampai 16 karakter!");
      return;
    }

    username = name;
    storageSet("chibiUsername", username);

    if (usernameScreen) usernameScreen.hidden = true;
    if (menuScreen) menuScreen.hidden = false;
  };
}

// ========================================
// HUD
// ========================================

function createHUD() {
  let hud = document.getElementById("chibiGameInfo");

  if (!hud) {
    hud = document.createElement("div");
    hud.id = "chibiGameInfo";
    gameScreen.appendChild(hud);
  }

  updateHUD();
}

function updateHUD() {
  const hud = document.getElementById("chibiGameInfo");
  if (!hud) return;

  const percent = Math.max(0, playerHealth / playerMaxHealth * 100);

  hud.innerHTML = `
    <div><b>❤️ HP: ${Math.ceil(playerHealth)}/${playerMaxHealth}</b></div>
    <div style="height:7px;background:#333;border-radius:8px;overflow:hidden;margin:4px 0">
      <div style="height:100%;width:${percent}%;background:${percent > 35 ? "#32d66b" : "#ef4545"}"></div>
    </div>
    <div>🪙 Koin: ${coins}</div>
    <div>⭐ Level: ${level}</div>
    <div>⚔️ Kalahkan pemain: ${kills}</div>
  `;
}

function gainExperience(amount) {
  exp += amount;

  while (exp >= level * 100) {
    exp -= level * 100;
    level++;
    playerMaxHealth += 10;
    playerHealth = playerMaxHealth;

    addChatMessage(
      "SYSTEM",
      "LEVEL NAIK! Level " + level,
      true
    );
  }

  saveProgress();
  updateHUD();

  if (multiplayer) {
    multiplayer.updateLevel?.(level);
  }
}

// ========================================
// WEAPONS
// ========================================

function createWeapon(type) {
  const group = new THREE.Group();

  const metal = new THREE.MeshStandardMaterial({
    color:
      type === "sword" ? 0xdce8f5 :
      type === "sickle" ? 0xb8c7d8 : 0x80512c,
    metalness: 0.75,
    roughness: 0.3
  });

  const handle = new THREE.MeshStandardMaterial({
    color: 0x6b3c20,
    roughness: 0.8
  });

  if (type === "sword") {
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 1.05, 0.12),
      metal
    );
    blade.position.y = 0.55;
    group.add(blade);

    const guard = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.1, 0.16),
      handle
    );
    guard.position.y = 0.05;
    group.add(guard);

    const grip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.07, 0.38, 8),
      handle
    );
    grip.position.y = -0.2;
    group.add(grip);
  }
  if (type === "sickle") {
    const wood = new THREE.MeshStandardMaterial({ color: 0x2b1d17, roughness: 0.85 });
    const wrap = new THREE.MeshStandardMaterial({ color: 0x5a1218, roughness: 0.8 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xb8902e, metalness: 0.8, roughness: 0.3 });
    const steel = new THREE.MeshStandardMaterial({
      color: 0xd5dde8,
      metalness: 0.9,
      roughness: 0.2,
      emissive: 0x3a2a66,
      emissiveIntensity: 0.35,
      side: THREE.DoubleSide
    });

    const TOP = 1.55; // ujung atas tongkat

    // tongkat panjang
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.4, 10), wood);
    staff.position.y = 0.35;
    group.add(staff);

    // lilitan kain merah di bagian genggaman
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.35, 10), wrap);
    grip.position.y = 0;
    group.add(grip);

    // ujung bawah runcing
    const butt = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.2, 8), gold);
    butt.position.y = -0.95;
    butt.rotation.x = Math.PI;
    group.add(butt);

    // kerah emas penyambung bilah
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.14, 10), gold);
    collar.position.y = TOP - 0.05;
    group.add(collar);

    // bilah melengkung (menjauhi badan), tajam di sisi dalam, runcing di ujung
    const R = 0.8;
    const side = -1;
    const cx = 0;
    const cy = TOP - R;
    const a0 = Math.PI * 0.58;
    const a1 = -Math.PI * 0.22;
    const steps = 28;
    const outer = [];
    const inner = [];

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const a = a0 + (a1 - a0) * t;
      const width = 0.24 * Math.pow(1 - t, 0.85) + 0.012;

      outer.push([cx + side * Math.cos(a) * R, cy + Math.sin(a) * R]);
      inner.push([cx + side * Math.cos(a) * (R - width), cy + Math.sin(a) * (R - width)]);
    }

    const shape = new THREE.Shape();
    shape.moveTo(outer[0][0], outer[0][1]);
    for (const p of outer) shape.lineTo(p[0], p[1]);
    for (let i = inner.length - 1; i >= 0; i--) shape.lineTo(inner[i][0], inner[i][1]);
    shape.closePath();

    const blade = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false }),
      steel
    );
    blade.position.z = -0.025;
    group.add(blade);

    // punggung bilah (lebih tebal di sisi luar)
    const spine = new THREE.Mesh(
      new THREE.TorusGeometry(R, 0.028, 8, 28, Math.abs(a0 - a1) * 0.82),
      gold
    );
    spine.position.set(cx, cy, 0);
    spine.rotation.z = side === -1 ? Math.PI - a0 : a1;
    spine.scale.z = 0.8;
    group.add(spine);
  }

  if (type === "bow") {
    const bow = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.055, 8, 20, Math.PI),
      handle
    );
    bow.rotation.z = Math.PI / 2;
    group.add(bow);

    const string = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.8, 5),
      metal
    );
    string.position.x = 0.01;
    group.add(string);
  }

  group.scale.setScalar(0.8);
  return group;
}

function createShield() {
  const shield = new THREE.Group();

  const plate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.48, 0.48, 0.13, 8),
    new THREE.MeshStandardMaterial({
      color: 0x2985d6,
      metalness: 0.5,
      roughness: 0.35
    })
  );

  plate.rotation.x = Math.PI / 2;
  shield.add(plate);

  const center = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 12, 12),
    new THREE.MeshStandardMaterial({
      color: 0xffd34e,
      metalness: 0.6
    })
  );

  center.position.z = 0.09;
  shield.add(center);

  return shield;
}

function disposeObject(obj) {
  obj.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) {
      if (Array.isArray(o.material)) o.material.forEach(m => m.dispose());
      else o.material.dispose();
    }
  });
}

// KIRI = SENJATA, KANAN = PERISAI
function attachEquipment(character, weaponType = equippedWeapon, withShield = hasShield) {
  if (!character?.userData?.rightArm || !character?.userData?.leftArm) return;

  const right = character.userData.rightArm;
  const left = character.userData.leftArm;

  if (character.userData.weaponObject) {
    left.remove(character.userData.weaponObject);
    disposeObject(character.userData.weaponObject);
  }

  if (character.userData.shieldObject) {
    right.remove(character.userData.shieldObject);
    disposeObject(character.userData.shieldObject);
  }

  const weapon = createWeapon(weaponType);
  character.userData.weaponType = weaponType;

  if (weaponType === "sword") {
    weapon.position.set(0, -0.53, 0.16);
    weapon.rotation.set(Math.PI / 2, 0, 0);
  } else if (weaponType === "sickle") {
    weapon.position.set(0, -0.53, 0);
    weapon.rotation.set(Math.PI / 2, 0, 0);
  } else if (weaponType === "bow") {
    weapon.position.set(0, -0.53, 0.23);
    weapon.rotation.set(0, 0, -0.12);
  }
function spawnDamageText(character, amount, color = "#ff4d4d") {
  if (!scene || !character) return;

  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;

  const ctx = canvas.getContext("2d");
  ctx.font = "bold 72px Arial";
  ctx.textAlign = "center";
  ctx.lineWidth = 10;
  ctx.strokeStyle = "rgba(0,0,0,0.85)";
  ctx.strokeText("-" + amount, 128, 82);
  ctx.fillStyle = color;
  ctx.fillText("-" + amount, 128, 82);

  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: new THREE.CanvasTexture(canvas),
      transparent: true,
      depthTest: false
    })
  );

  sprite.position.set(
    character.position.x + (Math.random() - 0.5) * 0.6,
    character.position.y + 3.2,
    character.position.z
  );
  sprite.scale.set(2, 1, 1);

  scene.add(sprite);
  floatTexts.push({ sprite, time: 0 });
}

function updateFloatTexts(delta) {
  for (let i = floatTexts.length - 1; i >= 0; i--) {
    const f = floatTexts[i];
    f.time += delta;

    f.sprite.position.y += delta * 1.6;
    f.sprite.material.opacity = Math.max(0, 1 - f.time / 0.9);

    if (f.time >= 0.9) {
      scene.remove(f.sprite);
      f.sprite.material.map.dispose();
      f.sprite.material.dispose();
      floatTexts.splice(i, 1);
    }
  }
}

function createHealthBar(character) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 16;

  const texture = new THREE.CanvasTexture(canvas);

  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: texture, transparent: true })
  );

  sprite.position.y = 3.45;
  sprite.scale.set(2.2, 0.28, 1);
  character.add(sprite);

  character.userData.hpBar = { canvas, texture, last: -1 };
  updateHealthBar(character);
}

function updateHealthBar(character) {
  const bar = character.userData.hpBar;
  if (!bar) return;

  const maxHp = 100 + ((character.userData.level || 1) - 1) * 10;
  const hp = Math.max(0, Math.min(maxHp, character.userData.health ?? maxHp));
  const key = Math.ceil(hp) * 1000 + maxHp;

  if (bar.last === key) return;
  bar.last = key;

  const ctx = bar.canvas.getContext("2d");
  const pct = hp / maxHp;

  ctx.clearRect(0, 0, 128, 16);
  ctx.fillStyle = "rgba(0,0,0,0.7)";
  ctx.fillRect(0, 0, 128, 16);
  ctx.fillStyle = pct > 0.35 ? "#32d66b" : "#ef4545";
  ctx.fillRect(2, 2, 124 * pct, 12);

  bar.texture.needsUpdate = true;
}

  left.add(weapon);
  character.userData.weaponObject = weapon;

  if (withShield) {
    const shield = createShield();
    shield.position.set(0, -0.53, 0.23);
    right.add(shield);
    character.userData.shieldObject = shield;
  } else {
    character.userData.shieldObject = null;
  }
}

// ========================================
// DEFEND BUTTON
// ========================================

function updateDefendButton() {
  const button = document.getElementById("defendButton");
  if (!button) return;

  button.hidden = !hasShield;

  if (!hasShield) {
    isDefending = false;
    return;
  }

  button.textContent = isDefending ? "BERTAHAN!" : "BERTAHAN";
}

function setupDefendButton() {
  const button = document.getElementById("defendButton");
  if (!button) return;

  button.style.touchAction = "none";

  const start = e => {
    e.preventDefault();
    e.stopPropagation();

    if (!hasShield) {
      addChatMessage("SYSTEM", "Kamu belum memiliki shield!", true);
      return;
    }

    isDefending = true;
    updateDefendButton();
  };

  const stop = e => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    isDefending = false;
    updateDefendButton();
  };

  button.onpointerdown = start;
  button.onpointerup = stop;
  button.onpointercancel = stop;
  button.onpointerleave = stop;
  button.oncontextmenu = e => e.preventDefault();

  updateDefendButton();
}

// ========================================
// ACCESSORIES
// ========================================
 function addAccessory(character, type, model, color, outfit = {}) {
  const root = character.userData.accessoryRoot;
  if (!root || model === "none") return;


  const group = new THREE.Group();

  const material = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.55,
    metalness: type === "armor" || type === "hat" ? 0.45 : 0.1
  });

  const add = (
    geometry, x, y, z,
    sx = 1, sy = 1, sz = 1,
    mat = material
  ) => {
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  if (type === "armor") {
    // Cangkang badan: kapsul sedikit lebih besar dari badan
    add(new THREE.CapsuleGeometry(0.53, 0.55, 6, 16), 0, -0.15, 0);

    // Ikat pinggang
    const belt = add(new THREE.TorusGeometry(0.53, 0.07, 8, 20), 0, -0.5, 0);
    belt.rotation.x = Math.PI / 2;

    // Pelindung bahu bulat
    for (const side of [-1, 1]) {
      add(new THREE.SphereGeometry(0.27, 14, 12), side * 0.6, 0.38, 0, 1, 0.8, 1);
    }

    if (model === "iron") {
      // Garis tengah dada
      add(new THREE.CapsuleGeometry(0.06, 0.5, 4, 8), 0, 0.0, 0.52);
    }

    if (model === "gold") {
      // Kerah leher
      const collar = add(new THREE.TorusGeometry(0.4, 0.08, 8, 20), 0, 0.55, 0);
      collar.rotation.x = Math.PI / 2;

      // Permata dada
      add(new THREE.SphereGeometry(0.14, 12, 12), 0, 0.15, 0.52, 1, 1, 0.5);
    }

    if (model === "knight") {
      // Pelindung bahu lebih besar
      for (const side of [-1, 1]) {
        add(new THREE.SphereGeometry(0.34, 14, 12), side * 0.62, 0.42, 0, 1, 0.75, 1);
      }

      // Rok armor mengikuti pinggang
      add(new THREE.CylinderGeometry(0.55, 0.65, 0.3, 16, 1, true), 0, -0.72, 0);

      // Punggung dada
      add(new THREE.SphereGeometry(0.3, 12, 12), 0, 0.1, 0.4, 1, 1.4, 0.45);
    }
  }

  if (type === "backpack") {
    const dark = new THREE.MeshStandardMaterial({
      color: new THREE.Color(color).multiplyScalar(0.65),
      roughness: 0.8
    });

    const gold = new THREE.MeshStandardMaterial({
      color: 0xffd34e,
      metalness: 0.7,
      roughness: 0.3
    });

    // TAS KECIL
    if (model === "small") {
      add(new THREE.SphereGeometry(0.34, 20, 16), 0, -0.05, -0.66, 1, 1.1, 0.62);
      add(new THREE.SphereGeometry(0.2, 14, 12), 0, -0.22, -0.84, 1, 0.8, 0.5, dark);
      add(new THREE.TorusGeometry(0.1, 0.025, 8, 14, Math.PI), 0, 0.32, -0.66, 1, 1, 1, dark);
    }

    // TAS PETUALANG
    if (model === "adventure") {
      add(new THREE.CapsuleGeometry(0.3, 0.5, 6, 14), 0, 0, -0.74, 1, 1, 0.8);
      add(new THREE.SphereGeometry(0.32, 16, 12), 0, 0.5, -0.74, 1, 0.45, 0.85, dark);

      const roll = add(new THREE.CylinderGeometry(0.14, 0.14, 0.8, 14), 0, 0.72, -0.76, 1, 1, 1, dark);
      roll.rotation.z = Math.PI / 2;

      for (const side of [-1, 1]) {
        add(new THREE.SphereGeometry(0.16, 12, 12), side * 0.34, -0.15, -0.74, 0.8, 1.4, 0.9, dark);
      }

      add(new THREE.SphereGeometry(0.2, 14, 12), 0, -0.2, -0.98, 1.2, 0.9, 0.6, dark);
    }

    // TAS KERAJAAN
    if (model === "royal") {
      add(new THREE.SphereGeometry(0.4, 22, 16), 0, 0, -0.7, 0.95, 1.15, 0.6);

      add(new THREE.SphereGeometry(0.1, 12, 12), 0, 0, -0.93, 1, 1, 0.5, gold);
      add(new THREE.TorusGeometry(0.17, 0.025, 8, 20), 0, 0, -0.92, 1, 1, 1, gold);

      const rim = add(new THREE.TorusGeometry(0.17, 0.04, 8, 20), 0, 0.5, -0.7, 1, 1, 1, gold);
      rim.rotation.x = Math.PI / 2;

      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        add(
          new THREE.ConeGeometry(0.045, 0.15, 6),
          Math.cos(a) * 0.17, 0.6, -0.7 + Math.sin(a) * 0.17,
          1, 1, 1, gold
        );
      }

      for (const side of [-1, 1]) {
        add(new THREE.SphereGeometry(0.07, 10, 10), side * 0.4, -0.35, -0.7, 1, 1.3, 1, gold);
      }
    }
  }

  if (type === "mask") {
    const CY = 1.15; // pusat kepala
    const R = model === "ninja" ? 0.83 : 0.8;

    // tinggi permukaan topeng pada posisi (x, y)
    const surf = (x, y) =>
      Math.sqrt(Math.max(0.001, R * R - x * x - (y - CY) * (y - CY)));

    const shellMat = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.45,
      metalness: 0.15,
      side: THREE.DoubleSide
    });
    const dark = new THREE.MeshStandardMaterial({ color: 0x0d0d0d, roughness: 0.6 });
    const white = new THREE.MeshStandardMaterial({ color: 0xf4f1e6, roughness: 0.5 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xffd34e, metalness: 0.8, roughness: 0.25 });
    const silver = new THREE.MeshStandardMaterial({ color: 0xc9d2dc, metalness: 0.85, roughness: 0.25 });
    const red = new THREE.MeshStandardMaterial({ color: 0xd62839, metalness: 0.4, roughness: 0.25 });
    const glow = new THREE.MeshBasicMaterial({ color: 0xffcc22 });

    // lubang mata (elips gelap di permukaan topeng)
    const eyeHole = (x, y, sx, sy, rot, mat = dark) => {
      const m = add(new THREE.SphereGeometry(0.1, 14, 10), x, y, surf(x, y) + 0.005, sx, sy, 0.25, mat);
      m.rotation.z = rot;
      return m;
    };

    // ======================================
    // TOPENG NINJA: kain menutup kepala & mulut, mata terlihat
    // ======================================
    if (model === "ninja") {
      // ikat kepala
      add(new THREE.SphereGeometry(R, 32, 14, 0, Math.PI * 2, Math.PI * 0.30, Math.PI * 0.14), 0, CY, 0, 1, 1, 1, shellMat);
      // penutup hidung sampai dagu
      add(new THREE.SphereGeometry(R, 32, 18, 0, Math.PI * 2, Math.PI * 0.53, Math.PI * 0.37), 0, CY, 0, 1, 1, 1, shellMat);

      // plat logam di dahi
      add(new THREE.SphereGeometry(0.2, 16, 12), 0, 1.48, surf(0, 1.48) + 0.0, 1.5, 0.75, 0.18, silver);

      // simpul dan ekor ikat kepala di belakang
      add(new THREE.SphereGeometry(0.1, 12, 12), 0, 1.45, -(R + 0.02), 1, 1, 1, shellMat);
      for (const s of [-1, 1]) {
        const tail = add(new THREE.ConeGeometry(0.06, 0.55, 8), s * 0.08, 1.3, -(R + 0.2), 1, 1, 1, shellMat);
        tail.rotation.x = -2.1;
        tail.rotation.z = s * 0.25;
      }
    } else {
      // cangkang wajah penuh (menutup mata, hidung, mulut, dagu)
      add(
        new THREE.SphereGeometry(R, 36, 24, Math.PI * 0.12, Math.PI * 0.76, Math.PI * 0.4, Math.PI * 0.48),
        0, CY, 0, 1, 1, 1, shellMat
      );
    }

    // ======================================
    // TOPENG TENGKORAK
    // ======================================
    if (model === "skull") {
      // rongga mata besar
      eyeHole(-0.24, 1.18, 1.9, 1.6, 0);
      eyeHole(0.24, 1.18, 1.9, 1.6, 0);

      // tulang pipi
      for (const s of [-1, 1]) {
        add(new THREE.SphereGeometry(0.13, 12, 10), s * 0.42, 0.93, surf(s * 0.42, 0.93) - 0.02, 1.2, 0.6, 0.6);
      }

      // lubang hidung
      for (const s of [-1, 1]) {
        const n = add(new THREE.SphereGeometry(0.05, 10, 10), s * 0.045, 1.0, surf(s * 0.045, 1.0) + 0.005, 0.6, 1.4, 0.4, dark);
        n.rotation.z = s * 0.2;
      }

      // retakan di dahi
      const crack = add(new THREE.CapsuleGeometry(0.012, 0.2, 3, 6), 0.2, 1.33, surf(0.2, 1.33) + 0.005, 1, 1, 1, dark);
      crack.rotation.z = 0.45;

      // mulut dan gigi
      add(new THREE.SphereGeometry(0.3, 16, 10), 0, 0.72, surf(0, 0.72) - 0.01, 1.25, 0.22, 0.2, dark);
      for (let i = -3; i <= 3; i++) {
        const x = i * 0.085;
        add(new THREE.CapsuleGeometry(0.03, 0.07, 3, 6), x, 0.72, surf(x, 0.72) + 0.0, 1, 1, 0.8, white);
      }
    }

    // ======================================
    // TOPENG RAJA: emas, mahkota kecil, permata
    // ======================================
    if (model === "royal") {
      // mata almond dengan bingkai emas
      for (const s of [-1, 1]) {
        const rot = s * 0.25;
        eyeHole(s * 0.24, 1.2, 1.5, 0.75, rot);
        const rim = add(new THREE.TorusGeometry(0.1, 0.018, 8, 22), s * 0.24, 1.2, surf(s * 0.24, 1.2) + 0.012, 1.55, 0.8, 1, gold);
        rim.rotation.z = rot;
      }

      // tulang hidung emas
      add(new THREE.CapsuleGeometry(0.025, 0.22, 4, 8), 0, 1.0, surf(0, 1.0) + 0.01, 1, 1, 0.6, gold);

      // kumis emas melengkung
      for (const s of [-1, 1]) {
        const m = add(new THREE.CapsuleGeometry(0.022, 0.2, 4, 8), s * 0.15, 0.8, surf(s * 0.15, 0.8) + 0.01, 1, 1, 0.6, gold);
        m.rotation.z = s * 1.2;
      }

      // hiasan pipi
      for (const s of [-1, 1]) {
        add(new THREE.SphereGeometry(0.05, 10, 10), s * 0.4, 0.92, surf(s * 0.4, 0.92) + 0.005, 1, 1, 0.6, gold);
      }

      // permata dahi dengan bingkai emas
      add(new THREE.SphereGeometry(0.07, 12, 12), 0, 1.34, surf(0, 1.34) + 0.01, 1, 1.2, 0.6, red);
      add(new THREE.TorusGeometry(0.085, 0.016, 8, 18), 0, 1.34, surf(0, 1.34) + 0.01, 1, 1.2, 1, gold);

      // mahkota kecil di tepi atas topeng
      for (const x of [-0.3, -0.15, 0, 0.15, 0.3]) {
        const h = x === 0 ? 0.28 : 0.18;
        const z = Math.sqrt(0.579 - x * x) - 0.02;
        add(new THREE.ConeGeometry(0.05, h, 6), x, 1.4 + h / 2, z, 1, 1, 1, gold);
      }
    }

    // ======================================
    // TOPENG IBLIS: mata menyala, taring, tanduk
    // ======================================
    if (model === "demon") {
      // mata marah miring + cahaya kuning
      for (const s of [-1, 1]) {
        const rot = s * 0.45;
        eyeHole(s * 0.24, 1.2, 1.7, 0.9, rot);
        const g = add(new THREE.SphereGeometry(0.07, 10, 8), s * 0.24, 1.2, surf(s * 0.24, 1.2) + 0.02, 1.4, 0.45, 0.25, glow);
        g.rotation.z = rot;
      }

      // alis tebal
      for (const s of [-1, 1]) {
        const b = add(new THREE.CapsuleGeometry(0.04, 0.3, 4, 8), s * 0.24, 1.34, surf(s * 0.24, 1.34) + 0.01, 1, 1, 0.7, dark);
        b.rotation.z = Math.PI / 2 + s * 0.45;
      }

      // duri pipi
      for (const s of [-1, 1]) {
        const sp = add(new THREE.ConeGeometry(0.07, 0.3, 8), s * 0.6, 0.9, 0.42, 1, 1, 1);
        sp.rotation.z = -s * (Math.PI / 2 - 0.2);
      }

      // mulut dan taring
      add(new THREE.SphereGeometry(0.3, 16, 10), 0, 0.72, surf(0, 0.72) - 0.01, 1.3, 0.2, 0.2, dark);
      for (const s of [-1, 1]) {
        const f = add(new THREE.ConeGeometry(0.045, 0.18, 8), s * 0.14, 0.68, surf(s * 0.14, 0.7) + 0.02, 1, 1, 1, white);
        f.rotation.x = Math.PI;
      }

      // tanduk melengkung (dua ruas)
      for (const s of [-1, 1]) {
        const h1 = add(new THREE.CylinderGeometry(0.03, 0.13, 0.7, 10), s * 0.45, 1.98, 0.1, 1, 1, 1, dark);
        h1.rotation.z = -s * 0.5;
        const h2 = add(new THREE.CylinderGeometry(0.0, 0.05, 0.36, 8), s * 0.57, 2.46, 0.1, 1, 1, 1, dark);
        h2.rotation.z = s * 0.3;
      }
    }
  }

  if (type === "hat") {
    const dark = new THREE.MeshStandardMaterial({
      color: new THREE.Color(color).multiplyScalar(0.55),
      roughness: 0.7
    });
    const gold = new THREE.MeshStandardMaterial({
      color: 0xffd34e, metalness: 0.8, roughness: 0.25
    });
    const red = new THREE.MeshStandardMaterial({
      color: 0xd62839, metalness: 0.4, roughness: 0.25
    });
    const blue = new THREE.MeshStandardMaterial({
      color: 0x2b6fe0, metalness: 0.4, roughness: 0.25
    });

    // ======================================
    // MAHKOTA: cincin emas lebar, 6 ujung runcing, permata
    // ======================================
    if (model === "crown") {
      const crownMat = new THREE.MeshStandardMaterial({
        color, metalness: 0.8, roughness: 0.25, side: THREE.DoubleSide
      });

      // badan mahkota (melebar ke atas)
      add(new THREE.CylinderGeometry(0.66, 0.58, 0.3, 28, 1, true), 0, 2.05, 0, 1, 1, 1, crownMat);

      // cincin bawah dan atas
      const rimBottom = add(new THREE.TorusGeometry(0.58, 0.04, 8, 28), 0, 1.9, 0, 1, 1, 1, crownMat);
      rimBottom.rotation.x = Math.PI / 2;
      const rimTop = add(new THREE.TorusGeometry(0.66, 0.035, 8, 28), 0, 2.2, 0, 1, 1, 1, crownMat);
      rimTop.rotation.x = Math.PI / 2;

      // 6 ujung runcing dengan bola di ujung
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const x = Math.cos(a) * 0.62;
        const z = Math.sin(a) * 0.62;
        add(new THREE.ConeGeometry(0.1, 0.4, 8), x, 2.4, z, 1, 1, 1, crownMat);
        add(new THREE.SphereGeometry(0.06, 10, 10), x, 2.63, z, 1, 1, 1, gold);
      }

      // permata di badan mahkota
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
        add(
          new THREE.SphereGeometry(0.06, 10, 10),
          Math.cos(a) * 0.65, 2.05, Math.sin(a) * 0.65,
          1, 1, 0.6, i % 2 === 0 ? red : blue
        );
      }
    }

    // ======================================
    // TOPI PENYIHIR: pinggiran lebar, kerucut tinggi melengkung
    // ======================================
    if (model === "wizard") {
      // pinggiran lebar
      add(new THREE.CylinderGeometry(0.98, 1.0, 0.06, 36), 0, 1.93, 0);
      const edge = add(new THREE.TorusGeometry(0.99, 0.04, 8, 36), 0, 1.93, 0);
      edge.rotation.x = Math.PI / 2;

      // badan topi (kerucut terpotong)
      add(new THREE.CylinderGeometry(0.22, 0.56, 0.75, 28), 0, 2.3, 0);

      // ujung topi melengkung ke belakang
      const tip = add(new THREE.ConeGeometry(0.22, 0.55, 20), 0, 2.9, -0.11);
      tip.rotation.x = -0.45;

      // pita gelap dan gesper emas
      const band = add(new THREE.TorusGeometry(0.55, 0.06, 8, 28), 0, 2.0, 0, 1, 1, 1, dark);
      band.rotation.x = Math.PI / 2;
      add(new THREE.SphereGeometry(0.1, 12, 12), 0, 2.0, 0.57, 1, 1, 0.5, gold);

      // bintang kecil emas di topi
      add(new THREE.SphereGeometry(0.05, 8, 8), -0.2, 2.35, 0.3, 1, 1, 0.5, gold);
      add(new THREE.SphereGeometry(0.04, 8, 8), 0.22, 2.5, 0.2, 1, 1, 0.5, gold);
      add(new THREE.SphereGeometry(0.035, 8, 8), 0.05, 2.2, 0.45, 1, 1, 0.5, gold);
    }

    // ======================================
    // TOPI KOBOI: pinggiran melengkung ke atas, puncak penyok
    // ======================================
    if (model === "cowboy") {
      // pinggiran tengah
      add(new THREE.CylinderGeometry(0.8, 0.8, 0.05, 32), 0, 1.93, 0, 1, 1, 1.1);

      // tepi bulat pinggiran
      const edge = add(new THREE.TorusGeometry(0.8, 0.045, 8, 32), 0, 1.93, 0, 1, 1.1, 1);
      edge.rotation.x = Math.PI / 2;

      // sisi kiri dan kanan melengkung ke atas
      for (const s of [-1, 1]) {
        const curl = add(new THREE.SphereGeometry(0.32, 16, 10), s * 0.85, 2.03, 0, 1, 0.16, 1.6);
        curl.rotation.z = s * 0.45;
      }

      // puncak topi (sedikit meruncing ke atas)
      add(new THREE.CylinderGeometry(0.44, 0.56, 0.42, 28), 0, 2.15, 0);

      // atap topi membulat
      add(new THREE.SphereGeometry(0.44, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0, 2.36, 0, 1, 0.45, 1);

      // lekukan memanjang di puncak
      const dent = add(new THREE.CapsuleGeometry(0.05, 0.55, 4, 10), 0, 2.5, 0, 1, 1, 1, dark);
      dent.rotation.x = Math.PI / 2;

      // pita kulit dan gesper emas
      const band = add(new THREE.TorusGeometry(0.55, 0.045, 8, 28), 0, 2.0, 0, 1, 1, 1, dark);
      band.rotation.x = Math.PI / 2;
      add(new THREE.SphereGeometry(0.08, 12, 12), 0, 2.0, 0.56, 1.3, 1, 0.5, gold);
    }
  }

      if (type === "hairstyle") {
    const hasHat = !!outfit.hat && outfit.hat !== "none";

    const hairMat = new THREE.MeshStandardMaterial({
      color, roughness: 0.85, side: THREE.DoubleSide
    });
    const hairDark = new THREE.MeshStandardMaterial({
      color: new THREE.Color(color).multiplyScalar(0.75),
      roughness: 0.85, side: THREE.DoubleSide
    });
    const pink = new THREE.MeshStandardMaterial({ color: 0xff6fa5, roughness: 0.5 });

    const HY = 1.15;  // pusat kepala
    const HR = 0.74;  // radius rambut

    const hz = (x, y) =>
      0.718 * Math.sqrt(Math.max(0.01, 1 - (x * x) / 0.5476 - Math.pow((y - HY) / 0.777, 2)));

    const shell = (r, phiStart, phiLen, thetaFrac, mat = hairMat) =>
      add(
        new THREE.SphereGeometry(r, 32, 20, phiStart, phiLen, 0, Math.PI * thetaFrac),
        0, HY, 0, 1, 1.05, 0.97, mat
      );

    const crown = f => shell(HR, 0, Math.PI * 2, f);
    const sideBack = (r, f) => shell(r, Math.PI * 0.75, Math.PI * 1.5, f);
    const bangs = (r, f) => shell(r, Math.PI * 0.2, Math.PI * 0.6, f);

    // ======================================
    // RAMBUT PRIA PENDEK
    // ======================================
    if (model === "shortMale") {
      crown(0.40);
      sideBack(HR + 0.015, 0.58);
      bangs(HR + 0.02, 0.43);

      if (!hasHat) {
        for (const x of [-0.34, -0.17, 0, 0.17, 0.34]) {
          const y = 1.43 - Math.abs(x) * 0.15;
          const spike = add(
            new THREE.ConeGeometry(0.09, 0.24, 8),
            x, y, hz(x, y) + 0.02, 1, 1, 1, hairMat
          );
          spike.rotation.x = 0.9;
          spike.rotation.z = -x * 0.8;
        }
      }

      for (const s of [-1, 1]) {
        add(new THREE.CapsuleGeometry(0.05, 0.12, 4, 8), s * 0.69, 1.1, 0.08, 1, 1, 1, hairMat);
      }
    }

    // ======================================
    // RAMBUT PRIA PANJANG
    // ======================================
    if (model === "longMale") {
      crown(0.40);
      sideBack(HR + 0.015, 0.66);
      bangs(HR + 0.02, 0.43);

      if (!hasHat) {
        const sweep = add(new THREE.SphereGeometry(0.34, 16, 12), 0.2, 1.42, hz(0.2, 1.42) - 0.03, 1.2, 0.5, 0.7, hairMat);
        sweep.rotation.z = -0.35;
      }

      add(new THREE.CapsuleGeometry(0.4, 0.35, 6, 14), 0, 0.85, -0.42, 1.1, 1, 0.6, hairMat);

      for (const x of [-0.28, 0, 0.28]) {
        const tip = add(new THREE.ConeGeometry(0.15, 0.32, 8), x, 0.2, -0.42, 1, 1, 0.6, hairDark);
        tip.rotation.x = Math.PI;
      }

      for (const s of [-1, 1]) {
        add(new THREE.CapsuleGeometry(0.08, 0.4, 4, 8), s * 0.66, 0.98, 0.08, 1, 1, 0.9, hairMat);
      }
    }

    // ======================================
    // RAMBUT WANITA PENDEK
    // ======================================
    if (model === "shortFemale") {
      crown(0.40);
      sideBack(HR + 0.025, 0.70);
      bangs(HR + 0.02, 0.43);

      for (const s of [-1, 1]) {
        add(new THREE.SphereGeometry(0.2, 14, 12), s * 0.62, 0.86, 0.05, 0.8, 0.9, 1, hairMat);
      }
      add(new THREE.SphereGeometry(0.3, 16, 12), 0, 0.88, -0.45, 1.5, 0.8, 0.8, hairMat);

      // pita hanya tampil kalau tidak memakai topi
      if (!hasHat) {
        add(new THREE.SphereGeometry(0.1, 12, 12), 0.5, 1.78, 0.3, 1.4, 0.8, 0.6, pink);
        add(new THREE.SphereGeometry(0.1, 12, 12), 0.74, 1.78, 0.3, 1.4, 0.8, 0.6, pink);
        add(new THREE.SphereGeometry(0.06, 10, 10), 0.62, 1.78, 0.32, 1, 1, 1, pink);
      }
    }

    // ======================================
    // RAMBUT WANITA PANJANG
    // ======================================
    if (model === "longFemale") {
      crown(0.40);
      sideBack(HR + 0.02, 0.64);
      bangs(HR + 0.02, 0.43);

      add(new THREE.CapsuleGeometry(0.45, 0.5, 6, 16), 0, 0.5, -0.42, 1.15, 1, 0.55, hairMat);
      add(new THREE.SphereGeometry(0.3, 14, 12), 0, -0.2, -0.42, 1.6, 0.5, 0.6, hairDark);

      for (const s of [-1, 1]) {
        add(new THREE.CapsuleGeometry(0.11, 0.4, 6, 10), s * 0.62, 0.8, 0.22, 1, 1, 0.8, hairMat);
      }

      // bando hanya tampil kalau tidak memakai topi
      if (!hasHat) {
        const band = add(new THREE.TorusGeometry(0.74, 0.04, 8, 32, Math.PI), 0, HY + 0.08, 0, 1, 1.05, 0.97, pink);
        band.rotation.x = 0.35;
      }
    }
  }

  root.add(group);
}

// ========================================
// CUSTOMIZATION APPLY
// ========================================

function getSkinPayload() {
  return { ...customization, weapon: equippedWeapon, shield: hasShield };
}

function applySkinData(character, skinData) {
  if (!character || !skinData) return;

  const data = character.userData;

  if (data.bodyMaterial) data.bodyMaterial.color.set(skinData.body || defaultCustomization.body);
  if (data.armMaterial) data.armMaterial.color.set(skinData.body || defaultCustomization.body);
  if (data.handMaterial) data.handMaterial.color.set(skinData.hands || defaultCustomization.hands);
  if (data.legMaterial) data.legMaterial.color.set(skinData.feet || defaultCustomization.feet);

  if (data.accessoryRoot) {
    for (const child of [...data.accessoryRoot.children]) {
      data.accessoryRoot.remove(child);
      disposeObject(child);
    }

    const accessories = {
      ...defaultCustomization.accessories,
      ...(skinData.accessories || {})
    };

    const colors = {
      ...defaultCustomization.accessoryColors,
      ...(skinData.accessoryColors || {})
    };

    for (const type of ["armor", "backpack", "mask", "hat", "hairstyle"]) {
      addAccessory(character, type, accessories[type], colors[type], accessories);
    }
  }

  const isLocal = !!data.isLocal;

  attachEquipment(
    character,
    isLocal ? equippedWeapon : (skinData.weapon || "sword"),
    isLocal ? hasShield : !!skinData.shield
  );
}

function applyCustomization(character) {
  applySkinData(character, customization);
}

function saveCustomization() {
  storageSet("chibiCustomization", JSON.stringify(customization));
}

// ========================================
// CUSTOM PREVIEW
// ========================================

function stopCustomPreview() {
  if (previewAnimationId) {
    cancelAnimationFrame(previewAnimationId);
    previewAnimationId = null;
  }

  if (previewRenderer) {
    previewRenderer.dispose();
    previewRenderer = null;
  }

  previewScene = null;
  previewCamera = null;
  previewCharacter = null;
}

function startCustomPreview() {
  stopCustomPreview();

  const canvas = document.getElementById("customPreviewCanvas");
  if (!canvas) return;

  previewScene = new THREE.Scene();
  previewScene.background = new THREE.Color(0x263e59);

  const width = Math.max(canvas.clientWidth, 1);
  const height = Math.max(canvas.clientHeight, 1);

  previewCamera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
  previewCamera.position.set(0, 2.4, 7.5);
  previewCamera.lookAt(0, 1.5, 0);

  previewRenderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false
  });

  previewRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  previewRenderer.setSize(width, height);
  previewRenderer.outputColorSpace = THREE.SRGBColorSpace;

  previewScene.add(new THREE.HemisphereLight(0xffffff, 0x40516a, 2));

  const sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.position.set(4, 8, 5);
  previewScene.add(sun);

  previewCharacter = createChibi(username, true);
  previewScene.add(previewCharacter);

  let dragging = false;
  let lastX = 0;

  canvas.style.touchAction = "none";

  canvas.onpointerdown = e => {
    dragging = true;
    lastX = e.clientX;
    canvas.setPointerCapture(e.pointerId);
  };

  canvas.onpointermove = e => {
    if (!dragging || !previewCharacter) return;

    previewCharacter.rotation.y += (e.clientX - lastX) * 0.01;
    lastX = e.clientX;
  };

  canvas.onpointerup = () => dragging = false;
  canvas.onpointercancel = () => dragging = false;

  function renderPreview() {
    if (!previewRenderer || !previewScene) return;

    if (!dragging && previewCharacter) {
      previewCharacter.rotation.y += 0.003;
    }

    previewRenderer.render(previewScene, previewCamera);
    previewAnimationId = requestAnimationFrame(renderPreview);
  }

  renderPreview();
}

function openCustomization(content) {
  stopCustomPreview();

  content.innerHTML = `
    <div class="custom-preview-wrap">
      <h3>PREVIEW KARAKTER</h3>
      <canvas id="customPreviewCanvas"></canvas>

      <div class="custom-section">
        <h3>MODEL AKSESORI</h3>
        <div id="accessoryOptions"></div>
      </div>

      <div class="custom-section">
        <h3>WARNA KARAKTER</h3>
        <div class="custom-colors">
          <label class="custom-color-item">Badan<input type="color" id="bodyColor"></label>
          <label class="custom-color-item">Tangan<input type="color" id="handsColor"></label>
          <label class="custom-color-item">Kaki<input type="color" id="feetColor"></label>
          <label class="custom-color-item">Rambut<input type="color" id="hairColor"></label>
        </div>
      </div>

      <div class="custom-section">
        <h3>WARNA AKSESORI</h3>
        <div class="custom-colors" id="accessoryColors"></div>
      </div>

      <div class="custom-actions">
        <button id="resetCustomButton">RESET</button>
        <button id="saveCustomButton">SIMPAN</button>
      </div>
    </div>
  `;

  startCustomPreview();

  const categories = {
    hairstyle: {
      title: "Gaya Rambut",
      options: {
        shortMale: "Rambut Pria Pendek",
        longMale: "Rambut Pria Panjang",
        shortFemale: "Rambut Wanita Pendek",
        longFemale: "Rambut Wanita Panjang"
      }
    },
    armor: {
      title: "Armor",
      options: {
        none: "Tanpa Armor",
        iron: "Armor Besi",
        gold: "Armor Emas",
        knight: "Armor Ksatria"
      }
    },
    backpack: {
      title: "Tas",
      options: {
        none: "Tanpa Tas",
        small: "Tas Kecil",
        adventure: "Tas Petualang",
        royal: "Tas Kerajaan"
      }
    },
    mask: {
      title: "Topeng",
      options: {
        none: "Tanpa Topeng",
        ninja: "Topeng Ninja",
        skull: "Topeng Tengkorak",
        royal: "Topeng Raja",
        demon: "Topeng Iblis"
      }
    },
    hat: {
      title: "Topi",
      options: {
        none: "Tanpa Topi",
        crown: "Mahkota",
        wizard: "Topi Penyihir",
        cowboy: "Topi Koboi"
      }
    }
  };

  const optionBox = document.getElementById("accessoryOptions");

  function refreshPreview() {
    if (previewCharacter) applyCustomization(previewCharacter);
    if (player) applyCustomization(player);

    document.querySelectorAll(".custom-option").forEach(button => {
      button.classList.toggle(
        "selected",
        customization.accessories[button.dataset.type] === button.dataset.model
      );
    });
  }

  for (const [type, category] of Object.entries(categories)) {
    const heading = document.createElement("h3");
    heading.textContent = category.title;
    optionBox.appendChild(heading);

    const grid = document.createElement("div");
    grid.className = "custom-options";

    for (const [model, label] of Object.entries(category.options)) {
      const button = document.createElement("button");
      button.className = "custom-option";
      button.textContent = label;
      button.dataset.type = type;
      button.dataset.model = model;

      button.onclick = () => {
        customization.accessories[type] = model;
        refreshPreview();
      };

      grid.appendChild(button);
    }

    optionBox.appendChild(grid);
  }

  for (const [id, key] of [
    ["bodyColor", "body"],
    ["handsColor", "hands"],
    ["feetColor", "feet"],
    ["hairColor", "hairColor"]
  ]) {
    const input = document.getElementById(id);
    input.value = customization[key];

    input.oninput = () => {
      customization[key] = input.value;

      if (key === "hairColor") {
        customization.accessoryColors.hairstyle = input.value;
      }

      refreshPreview();
    };
  }

  const colorBox = document.getElementById("accessoryColors");

  for (const [type, category] of Object.entries(categories)) {
    const label = document.createElement("label");
    label.className = "custom-color-item";
    label.textContent = category.title;

    const input = document.createElement("input");
    input.type = "color";
    input.value = customization.accessoryColors[type];

    input.oninput = () => {
      customization.accessoryColors[type] = input.value;
      refreshPreview();
    };

    label.appendChild(input);
    colorBox.appendChild(label);
  }

  document.getElementById("saveCustomButton").onclick = () => {
    saveCustomization();

    if (player) applyCustomization(player);
    if (multiplayer) multiplayer.updateSkin?.(getSkinPayload());

    alert("Custom karakter berhasil disimpan!");
  };

  document.getElementById("resetCustomButton").onclick = () => {
    customization = cloneData(defaultCustomization);
    saveCustomization();
    openCustomization(content);
  };

  refreshPreview();
}

// ========================================
// MENU FITUR
// ========================================

function openFeature(name) {
  const feature = document.getElementById("featureScreen");
  const title = document.getElementById("featureTitle");
  const content = document.getElementById("featureContent");

  title.textContent = name;
  content.innerHTML = "";

  if (name === "MULTIPLAYER") {
    content.innerHTML = `
      <h2>CHIBI KINGDOM</h2>
      <h3>WORLD 1</h3>
      <p>Server utama</p>
      <p>Kapasitas maksimal: 20 pemain</p>
      <button id="joinWorldButton">MASUK SERVER</button>
    `;

    document.getElementById("joinWorldButton").onclick = () => startGame(true);
  }

  if (name === "PERTEMANAN") {
    openFriendsMenu(content);
  }

  if (name === "SHOP") {
    openShop(content);
  }

  if (name === "CUSTOM KARAKTER") {
    feature.hidden = false;
    menuScreen.hidden = true;
    openCustomization(content);
    return;
  }

  if (name === "STATISTIK") {
    content.innerHTML = `
      <h3>LEVEL ${level}</h3>
      <p>EXP: ${exp}/${level * 100}</p>
      <p>KOIN: ${coins}</p>
      <p>KALAHKAN PEMAIN: ${kills}</p>
      <p>HP MAKSIMAL: ${playerMaxHealth}</p>
    `;
  }

  feature.hidden = false;
  menuScreen.hidden = true;
}

// ========================================
// SHOP
// ========================================

function openShop(content) {
  const items = [
    { id: "sword", name: "Pedang", price: 0 },
    { id: "sickle", name: "Sabit", price: 200 },
    { id: "bow", name: "Busur", price: 150 },
    { id: "shield", name: "Shield", price: 250 }
  ];

  content.innerHTML = `<h3>🪙 KOIN: ${coins}</h3><div id="shopItems"></div>`;

  const box = document.getElementById("shopItems");

  for (const item of items) {
    const owned = ownedItems.includes(item.id);
    const equipped = item.id === "shield"
      ? hasShield
      : equippedWeapon === item.id;

    const section = document.createElement("div");
    section.style.cssText = "padding:12px;margin:10px 0;background:#263e59;border-radius:10px";

    const title = document.createElement("h3");
    title.textContent = item.name + " - " + item.price + " koin";

    const button = document.createElement("button");
    button.textContent = equipped ? "DIPAKAI" : owned ? "PAKAI" : "BELI";

    button.onclick = () => {
      if (!ownedItems.includes(item.id)) {
        if (coins < item.price) {
          alert("Koin kamu belum cukup!");
          return;
        }

        coins -= item.price;
        ownedItems.push(item.id);
      }

      if (item.id === "shield") {
        hasShield = true;
      } else {
        equippedWeapon = item.id;
      }

      saveProgress();
      multiplayer?.updateSkin?.(getSkinPayload());

      if (player) {
        attachEquipment(player);
        updateDefendButton();
      }

      openShop(content);
    };

    section.append(title, button);
    box.appendChild(section);
  }
}

// ========================================
// FRIENDS MENU
// ========================================

async function openFriendsMenu(content) {
  content.innerHTML = `
    <h3>👥 PERTEMANAN</h3>
    <p>Cari pemain untuk menambahkan teman.</p>
    <input id="friendSearch" placeholder="Masukkan username">
    <button id="searchFriendButton">CARI PEMAIN</button>
    <div id="friendSearchResults"></div>
    <hr style="margin:15px 0;border-color:#7160a9">
    <h3>📩 PERMINTAAN TEMAN</h3>
    <div id="friendRequestsList">Memuat permintaan...</div>
    <hr style="margin:15px 0;border-color:#7160a9">
    <h3>💚 DAFTAR TEMAN</h3>
    <div id="friendsList">Memuat teman...</div>
  `;

  const searchInput = document.getElementById("friendSearch");
  const searchButton = document.getElementById("searchFriendButton");
  const results = document.getElementById("friendSearchResults");

  searchButton.onclick = async () => {
    const query = searchInput.value.trim();

    if (query.length < 2) {
      alert("Masukkan minimal 2 karakter.");
      return;
    }

    if (!multiplayer) {
      results.textContent = "Hubungkan ke server terlebih dahulu.";
      return;
    }

    results.textContent = "Mencari pemain...";

    try {
      let players = [];

      if (typeof multiplayer.searchPlayers === "function") {
        players = await multiplayer.searchPlayers(query);
      } else if (typeof multiplayer.searchOnlinePlayers === "function") {
        players = await multiplayer.searchOnlinePlayers(query);
      } else {
        results.textContent = "Fungsi pencarian belum tersedia di multiplayer.js.";
        return;
      }

      results.innerHTML = "";

      if (!Array.isArray(players) || players.length === 0) {
        results.textContent = "Pemain tidak ditemukan atau sedang offline.";
        return;
      }

      players.forEach(data => {
        const playerName = data.username || data.name || "Player";
        const playerId = data.id || data.user_id || data.clientId;

        if (playerName === username) return;

        const row = document.createElement("div");
        row.style.cssText = "padding:10px;margin:8px 0;background:#263e59;border-radius:10px";

        const label = document.createElement("span");
        label.textContent = playerName + " ";

        const button = document.createElement("button");
        button.textContent = "TAMBAH TEMAN";

        button.onclick = async () => {
          if (!playerId) {
            alert("ID pemain tidak ditemukan.");
            return;
          }

          button.disabled = true;

          try {
            const result = await multiplayer.sendFriendRequest(playerId, playerName);

            if (result === false) {
              alert("Permintaan teman gagal dikirim.");
              button.disabled = false;
            } else {
              button.textContent = "TERKIRIM";
            }
          } catch (error) {
            console.error(error);
            alert("Gagal mengirim permintaan teman.");
            button.disabled = false;
          }
        };

        row.append(label, button);
        results.appendChild(row);
      });
    } catch (error) {
      console.error("Friend search:", error);
      results.textContent = "Gagal mencari pemain.";
    }
  };

  await refreshFriendLists();
}

async function refreshFriendLists() {
  const requestBox = document.getElementById("friendRequestsList");
  const friendsBox = document.getElementById("friendsList");

  if (!requestBox || !friendsBox) return;

  if (!multiplayer) {
    requestBox.textContent = "Masuk server untuk melihat permintaan teman.";
    friendsBox.textContent = "Masuk server untuk melihat daftar teman.";
    return;
  }

  requestBox.textContent = "Memuat...";
  friendsBox.textContent = "Memuat...";

  try {
    const requests = await multiplayer.getFriendRequests();

    requestBox.innerHTML = "";

    if (!Array.isArray(requests) || requests.length === 0) {
      requestBox.textContent = "Tidak ada permintaan teman.";
    } else {
      requests.forEach(request => {
        const row = document.createElement("div");
        row.style.cssText = "padding:10px;margin:8px 0;background:#263e59;border-radius:10px";

        const name = document.createElement("span");
        name.textContent = request.sender_username || "Pemain";

        const accept = document.createElement("button");
        accept.textContent = "TERIMA";

        accept.onclick = async () => {
          try {
            await multiplayer.acceptFriendRequest(request.id);
            await refreshFriendLists();
          } catch (error) {
            console.error(error);
            alert("Gagal menerima permintaan.");
          }
        };

        const reject = document.createElement("button");
        reject.textContent = "TOLAK";

        reject.onclick = async () => {
          try {
            await multiplayer.rejectFriendRequest(request.id);
            await refreshFriendLists();
          } catch (error) {
            console.error(error);
            alert("Gagal menolak permintaan.");
          }
        };

        row.append(name, accept, reject);
        requestBox.appendChild(row);
      });
    }
  } catch (error) {
    console.error("Friend requests:", error);
    requestBox.textContent = "Gagal memuat permintaan teman.";
  }

  try {
    const friends = await multiplayer.getFriends();

    friendsBox.innerHTML = "";

    if (!Array.isArray(friends) || friends.length === 0) {
      friendsBox.textContent = "Belum ada teman.";
    } else {
      friends.forEach(friend => {
        const row = document.createElement("div");
        row.style.cssText = "padding:9px;margin:7px 0;background:#263e59;border-radius:10px";

        const name = document.createElement("span");
        name.textContent = friend.friend_username || friend.username || "Teman";

        row.appendChild(name);
        friendsBox.appendChild(row);
      });
    }
  } catch (error) {
    console.error("Friends:", error);
    friendsBox.textContent = "Gagal memuat daftar teman.";
  }
}

// ========================================
// MENU BUTTONS
// ========================================

document.getElementById("serverButton").onclick = () => openFeature("MULTIPLAYER");
document.getElementById("friendsButton").onclick = () => openFeature("PERTEMANAN");
document.getElementById("shopButton").onclick = () => openFeature("SHOP");
document.getElementById("customButton").onclick = () => openFeature("CUSTOM KARAKTER");
document.getElementById("statsButton").onclick = () => openFeature("STATISTIK");

document.getElementById("featureBackButton").onclick = () => {
  stopCustomPreview();
  document.getElementById("featureScreen").hidden = true;
  document.getElementById("menuScreen").hidden = false;
};

// ========================================
// START GAME - ONLINE ONLY
// ========================================

async function startGame() {
  if (!multiplayer && !renderer) {
    // Renderer dan multiplayer dibuat saat initGame.
  }

  menuScreen.hidden = true;
  document.getElementById("featureScreen").hidden = true;
  gameScreen.hidden = false;

  if (!renderer) {
    try {
      initGame();
    } catch (error) {
      console.error("Gagal membuat game:", error);
      alert("Game gagal dimuat. Periksa Console.");
      gameScreen.hidden = true;
      menuScreen.hidden = false;
      return;
    }
  }

  isPaused = false;
  document.getElementById("pauseMenu").hidden = true;
  document.getElementById("pauseButton").textContent = "Ⅱ PAUSE";
  clock.start();

  if (!animationId) animate();

  resizeGame();

  try {
    const joined = await multiplayer.connect();

    if (!joined) {
      alert("Server penuh atau gagal masuk.");
      isPaused = true;
      gameScreen.hidden = true;
      menuScreen.hidden = false;
      return;
    }

    multiplayer.updateSkin?.(getSkinPayload());
    addChatMessage("SYSTEM", "Berhasil masuk server!", true);
  } catch (error) {
    console.error("Multiplayer error:", error);
    alert("Gagal terhubung ke server.");
    isPaused = true;
    gameScreen.hidden = true;
    menuScreen.hidden = false;
  }
}

// ========================================
// PAUSE / HOME
// ========================================

document.getElementById("pauseButton").onclick = () => {
  isPaused = true;
  document.getElementById("pauseMenu").hidden = false;
};

document.getElementById("resumeButton").onclick = () => {
  isPaused = false;
  document.getElementById("pauseMenu").hidden = true;
  clock.start();
};

document.getElementById("homeButton").onclick = async () => {
  isPaused = true;
  document.getElementById("pauseMenu").hidden = true;

  if (multiplayer) {
    try {
      await multiplayer.disconnect();
    } catch (error) {
      console.error(error);
    }
  }

  if (animationId) {
    cancelAnimationFrame(animationId);
    animationId = null;
  }

  gameScreen.hidden = true;
  menuScreen.hidden = false;
};

// ========================================
// INIT GAME
// ========================================

function initGame() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x83c9ff);
  scene.fog = new THREE.Fog(0x83c9ff, 100, 550);

  camera = new THREE.PerspectiveCamera(
    70,
    window.innerWidth / window.innerHeight,
    0.1,
    1200
  );

  renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance"
  });

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  document.getElementById("gameCanvas").appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x56734b, 2));

  const sunlight = new THREE.DirectionalLight(0xffffff, 2.5);
  sunlight.position.set(80, 120, 50);
  sunlight.castShadow = true;
  sunlight.shadow.mapSize.set(1024, 1024);
  scene.add(sunlight);

  createGround();
  createSun();
  createClouds();
  createTrees();

  player = createChibi(username, true);
  scene.add(player);

  createHUD();

  multiplayer = new MultiplayerClient({
    sb,
    username,
    roomId: "world-1",

    createRemotePlayer: data => {
      const remote = createChibi(data.username || "Player", false);

      const remoteId = data.playerId || data.id || data.username;
      remote.userData.playerId = remoteId;
      remote.userData.characterName = data.username || "Player";
      remote.userData.level = data.level || 1;
      remote.userData.health = data.health ?? 100;

      if (data.skin && Object.keys(data.skin).length) {
        applySkinData(remote, data.skin);
      }

      remoteCharacters.set(remoteId, remote);
      scene.add(remote);

      return remote;
    },

    applyRemoteCustomization: (remote, skin) => applySkinData(remote, skin),

    onRemoteUpdate: (remote, delta) => animateRemote(remote, delta),

    onPlayerLeave: (id, remote) => {
      remoteCharacters.delete(id);
      lastHitFrom.delete(id);
      if (remote) disposeObject(remote);
    },

    getState: () => ({
      position: {
        x: player.position.x,
        y: player.position.y,
        z: player.position.z
      },
      rotation: player.rotation.y,
      tilt: player.rotation.x,
      moving: Math.abs(moveX) > 0.05 || Math.abs(moveY) > 0.05,
      attacking: attackTime > 0,
      attackSeq,
      defending: isDefending && hasShield,
      health: playerHealth,
      skin: getSkinPayload()
    }),

    onPlayersChange: players => {
      console.log("Pemain online:", players.length + 1);
    },

    onChatMessage: data => {
      const name = data.username || "Player";
      addChatMessage(name, data.message, name === username);
    },

    onPlayerHit: data => handleHitEvent(data),
    onPlayerKill: data => handleKillEvent(data),

    onConnectionChange: status => console.log("Server:", status),
    onError: error => console.error("Multiplayer:", error)
  });

  camera.position.set(0, 5, 9);
  updateCamera();

  createControls();
  createChat();
  setupDefendButton();

  window.addEventListener("resize", resizeGame);

  clock.start();

  if (animationId) cancelAnimationFrame(animationId);
  animate();
}

// ========================================
// WORLD
// ========================================

function createGround() {
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(world.size, world.size, 100, 100),
    new THREE.MeshStandardMaterial({
      color: 0x245c2a,
      roughness: 1
    })
  );

  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.05;
  ground.receiveShadow = true;
  scene.add(ground);
}
function createSun() {
  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(13, 32, 32),
    new THREE.MeshBasicMaterial({ color: 0xffe58a })
  );

  sun.position.set(-100, 130, -200);
  scene.add(sun);
}

function createClouds() {
  clouds.length = 0;

  for (let i = 0; i < 25; i++) {
    const cloud = new THREE.Group();
    const material = new THREE.MeshStandardMaterial({ color: 0xffffff });

    for (let j = 0; j < 5; j++) {
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(3 + Math.random() * 2, 12, 12),
        material
      );

      puff.position.set(j * 3 - 6, Math.random() * 2, Math.random() * 2);
      cloud.add(puff);
    }

    cloud.position.set(
      Math.random() * 500 - 250,
      45 + Math.random() * 35,
      Math.random() * 500 - 250
    );

    scene.add(cloud);
    clouds.push(cloud);
  }
}


function createTrees() {
  const trunkMaterial = new THREE.MeshStandardMaterial({
    color: 0x65401f,
    roughness: 1
  });

  const leafMaterials = [
    new THREE.MeshStandardMaterial({ color: 0x075b32, roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: 0x08713a, roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: 0x064a2b, roughness: 1 })
  ];

  // Pohon mengelilingi arena
  for (let i = 0; i < 36; i++) {
    const tree = new THREE.Group();

    const height = 4 + Math.random() * 2;
    const scale = 0.8 + Math.random() * 0.5;

    // Batang pohon
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.35, height * 0.55, 8),
      trunkMaterial
    );

    trunk.position.y = height * 0.275;
    trunk.castShadow = true;
    tree.add(trunk);

    // Daun berbentuk pinus
    const layers = 3;

    for (let j = 0; j < layers; j++) {
      const coneHeight = height * 0.55;
      const radius = 1.5 - j * 0.28;

      const leaves = new THREE.Mesh(
        new THREE.ConeGeometry(radius, coneHeight, 8),
        leafMaterials[Math.floor(Math.random() * leafMaterials.length)]
      );

      leaves.position.y = height * 0.45 + j * height * 0.18;
      leaves.castShadow = true;
      leaves.receiveShadow = true;

      tree.add(leaves);
    }

    // Posisi pohon di luar arena
    const angle = (i / 36) * Math.PI * 2;
    const distance = 105 + Math.random() * 40;

    tree.position.set(
      Math.cos(angle) * distance,
      0,
      Math.sin(angle) * distance
    );

    tree.scale.setScalar(scale);
    scene.add(tree);
  }
}

// ========================================
// CHIBI CHARACTER
// ========================================

function createChibi(name, isLocal = false) {
  const character = new THREE.Group();

  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 1.5;
  character.add(bodyPivot);

  const skin = new THREE.MeshStandardMaterial({
    color: 0xffd0a4,
    roughness: 0.8
  });

  const clothes = new THREE.MeshStandardMaterial({
    color: 0x2879d8,
    roughness: 0.8
  });

  const armMaterial = new THREE.MeshStandardMaterial({
    color: 0x2879d8,
    roughness: 0.8
  });

  const handMaterial = new THREE.MeshStandardMaterial({
    color: 0xffd0a4,
    roughness: 0.8
  });

  const legMaterial = new THREE.MeshStandardMaterial({
    color: 0x252b39
  });

  const dark = new THREE.MeshStandardMaterial({
    color: 0x252b39
  });

  const white = new THREE.MeshStandardMaterial({
    color: 0xffffff
  });

  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.48, 0.65, 5, 12),
    clothes
  );

  body.position.y = -0.15;
  body.castShadow = true;
  bodyPivot.add(body);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.7, 24, 24),
    skin
  );

  head.position.y = 1.15;
  head.scale.set(1, 1.05, 0.95);
  head.castShadow = true;
  bodyPivot.add(head);

  for (const x of [-0.24, 0.24]) {
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 12, 12),
      dark
    );

    eye.position.set(x, 1.2, 0.63);
    bodyPivot.add(eye);

    const shine = new THREE.Mesh(
      new THREE.SphereGeometry(0.025, 8, 8),
      white
    );

    shine.position.set(x - 0.02, 1.23, 0.69);
    bodyPivot.add(shine);
  }

  const leftArm = new THREE.Group();
  const rightArm = new THREE.Group();

  function makeArm(group) {
    const arm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.16, 0.48, 4, 8),
      armMaterial
    );

    arm.position.y = -0.25;
    group.add(arm);

    const hand = new THREE.Mesh(
      new THREE.SphereGeometry(0.17, 12, 12),
      handMaterial
    );

    hand.position.y = -0.53;
    group.add(hand);
  }

  makeArm(leftArm);
  makeArm(rightArm);

  leftArm.position.set(-0.58, 0.3, 0);
  rightArm.position.set(0.58, 0.3, 0);

  bodyPivot.add(leftArm, rightArm);

  const leftLeg = new THREE.Group();
  const rightLeg = new THREE.Group();

  function makeLeg(group) {
    const leg = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.19, 0.5, 4, 8),
      legMaterial
    );

    leg.position.y = -0.35;
    group.add(leg);
  }

  makeLeg(leftLeg);
  makeLeg(rightLeg);

  leftLeg.position.set(-0.25, -0.65, 0);
  rightLeg.position.set(0.25, -0.65, 0);

  bodyPivot.add(leftLeg, rightLeg);

  character.userData.bodyPivot = bodyPivot;
  character.userData.leftArm = leftArm;
  character.userData.rightArm = rightArm;
  character.userData.leftLeg = leftLeg;
  character.userData.rightLeg = rightLeg;

  character.userData.bodyMaterial = clothes;
  character.userData.armMaterial = armMaterial;
  character.userData.handMaterial = handMaterial;
  character.userData.legMaterial = legMaterial;

  const accessoryRoot = new THREE.Group();
  bodyPivot.add(accessoryRoot);
  character.userData.accessoryRoot = accessoryRoot;

  character.userData.isLocal = isLocal;

  if (isLocal) {
    applyCustomization(character);
  } else {
    attachEquipment(character, "sword", false);
    createHealthBar(character);
  }

  const labelCanvas = document.createElement("canvas");
  labelCanvas.width = 512;
  labelCanvas.height = 128;

  const ctx = labelCanvas.getContext("2d");
  ctx.font = "bold 48px Arial";
  ctx.textAlign = "center";
  ctx.lineWidth = 7;
  ctx.strokeStyle = "rgba(0,0,0,0.8)";
  ctx.strokeText(name, 256, 78);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(name, 256, 78);

  const labelTexture = new THREE.CanvasTexture(labelCanvas);

  const label = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: labelTexture,
      transparent: true
    })
  );

  label.position.y = 4;
  label.scale.set(3.5, 0.9, 1);
  character.add(label);

  character.userData.nameLabel = label;
  character.userData.characterName = name;

  return character;
}

// ========================================
// EFEK, HEALTH BAR, ANIMASI REMOTE, TABRAKAN
// ========================================

function flashCharacter(character) {
  if (!character) return;

  character.traverse(o => {
    const m = o.material;
    if (m && m.emissive) {
      if (m.userData.baseEmissive === undefined) {
        m.userData.baseEmissive = m.emissive.getHex();
      }
      m.emissive.setHex(0xff2222);
    }
  });

  clearTimeout(character.userData.flashTimer);

  character.userData.flashTimer = setTimeout(() => {
    character.traverse(o => {
      const m = o.material;
      if (m && m.emissive) {
        m.emissive.setHex(m.userData.baseEmissive ?? 0x000000);
      }
    });
  }, 160);
}
// Animasi pemain lain: jalan, serang, tebasan, perisai, salto
function animateRemote(remote, delta) {
  const u = remote.userData;
  const pivot = u.bodyPivot;
  if (!pivot) return;

  const la = u.leftArm, ra = u.rightArm, ll = u.leftLeg, rl = u.rightLeg;
  const airborne = remote.position.y > 0.2;
  const weaponType = u.weaponType || "sword";

  // serangan baru terdeteksi lewat attackSeq
  if (u.attackSeq !== undefined) {
    if (u.lastAttackSeq === undefined) {
      u.lastAttackSeq = u.attackSeq;
    } else if (u.attackSeq !== u.lastAttackSeq) {
      u.lastAttackSeq = u.attackSeq;
      u.attackTimer = ATTACK_DURATION;
      u.attackRestArm = airborne ? 0 : la.rotation.x;
      u.slashFired = false;
    }
  }

  const attacking = u.attackTimer > 0;
  const t = performance.now() * 0.009;

  if (attacking) {
    u.attackTimer -= delta;
    u.inAttackPose = true;

    const p = Math.min(1, Math.max(0, 1 - u.attackTimer / ATTACK_DURATION));
    const rest = { arm: u.attackRestArm || 0, armZ: 0, twist: 0, lean: 0, lunge: 0 };

    let pose;
    if (p < 0.3) pose = mixPose(rest, POSE_WINDUP, easeOut(p / 0.3));
    else if (p < 0.6) pose = mixPose(POSE_WINDUP, POSE_SLASH, easeOut((p - 0.3) / 0.3));
    else pose = mixPose(POSE_SLASH, rest, easeOut((p - 0.6) / 0.4));

    if (p >= 0.3 && !u.slashFired) {
      u.slashFired = true;
      spawnSlashEffect(remote);
    }

    la.rotation.x = pose.arm;
    la.rotation.z = pose.armZ;
    pivot.rotation.y = pose.twist;
    pivot.rotation.x = pose.lean;
    pivot.position.z = pose.lunge;

    if (u.weaponObject && (weaponType === "sword" || weaponType === "sickle")) {
      u.weaponObject.rotation.x = Math.PI / 2;
    }
  } else if (u.inAttackPose) {
    u.inAttackPose = false;
    la.rotation.z = 0;
    pivot.rotation.set(0, 0, 0);
    pivot.position.z = 0;
  }

  if (u.moving && !airborne) {
    if (ll) ll.rotation.x = Math.sin(t) * 0.7;
    if (rl) rl.rotation.x = Math.sin(t + Math.PI) * 0.7;

    if (!attacking) {
      la.rotation.x = Math.sin(t + Math.PI) * 0.55;
      ra.rotation.x = Math.sin(t) * 0.55;
    }
  } else {
    if (ll) ll.rotation.x = 0;
    if (rl) rl.rotation.x = 0;

    if (!attacking) {
      la.rotation.x = 0;
      ra.rotation.x = 0;
    }
  }

  // pose bertahan: perisai diangkat ke depan
  if (u.defending && ra) ra.rotation.x = -1.2;

  if (!attacking && u.weaponObject && (weaponType === "sword" || weaponType === "sickle")) {
    u.weaponObject.rotation.x = Math.PI / 2 - la.rotation.x;
  }

  updateHealthBar(remote);
}

// Karakter tidak bisa menembus pemain lain
function resolveCollisions() {
  if (!player || !multiplayer || !multiplayer.connected) return;

  const minDist = PLAYER_RADIUS * 2;

  for (const remote of multiplayer.remotes.values()) {
    if (!remote.visible) continue;
    if (Math.abs(player.position.y - remote.position.y) > 1.8) continue;

    let dx = player.position.x - remote.position.x;
    let dz = player.position.z - remote.position.z;
    let dist = Math.hypot(dx, dz);

    if (dist >= minDist) continue;

    if (dist < 0.0001) {
      dx = 1;
      dz = 0;
      dist = 1;
    }

    const push = minDist - dist;
    player.position.x += (dx / dist) * push;
    player.position.z += (dz / dist) * push;
  }

  const limit = world.size / 2 - 10;
  player.position.x = Math.max(-limit, Math.min(limit, player.position.x));
  player.position.z = Math.max(-limit, Math.min(limit, player.position.z));
}

function handleHitEvent(data) {
  if (!data || !multiplayer) return;

  if (data.targetId === multiplayer.clientId) {
    receivePvPDamage(data);
    return;
  }

  // pemain lain yang terkena: tampilkan efek ke semua orang
  const target = remoteCharacters.get(data.targetId);

  if (target) {
    flashCharacter(target);
    spawnDamageText(target, Math.round(Number(data.damage) || 0));
  }
}

function handleKillEvent(data) {
  if (!data || !multiplayer) return;

  if (data.killerId === multiplayer.clientId) {
    kills++;
    coins += 25;
    gainExperience(30);
    saveProgress();
    updateHUD();

    addChatMessage(
      "SYSTEM",
      "Kamu mengalahkan " + (data.victimName || "pemain") + "! +25 koin",
      true
    );
  } else {
    addChatMessage("SYSTEM", (data.victimName || "Pemain") + " dikalahkan!", true);
  }
}

// ========================================
// PVP TARGETING
// ========================================

function attackNearestPlayer() {
  if (!player || !multiplayer || !multiplayer.connected) return;

  const range = equippedWeapon === "bow" ? 16 : 3.5;
  const fx = Math.sin(player.rotation.y);
  const fz = Math.cos(player.rotation.y);

  let target = null;
  let best = range;

  for (const [id, character] of remoteCharacters) {
    if (!character || !character.visible) continue;
    if ((character.userData.health ?? 100) <= 0) continue;
    if (Math.abs(character.position.y - player.position.y) > 2.2) continue;

    const dx = character.position.x - player.position.x;
    const dz = character.position.z - player.position.z;
    const dist = Math.hypot(dx, dz);

    if (dist > best) continue;

    // harus berada di depan karakter
    if (dist > 0.8 && (dx * fx + dz * fz) / dist < 0) continue;

    best = dist;
    target = { id, character };
  }

  if (!target) return;

  const damage =
    equippedWeapon === "sickle" ? 45 :
    equippedWeapon === "bow" ? 30 : 35;

  multiplayer.sendAttack(target.id, damage, equippedWeapon);

  // efek langsung di layar penyerang
  flashCharacter(target.character);
  spawnDamageText(target.character, damage);
}

// Dipanggil ketika pemain online menerima serangan.
function receivePvPDamage(data) {
  if (!data || isPaused || playerHealth <= 0) return;

  const now = performance.now();
  if (now < invulnerableUntil) return;

  const attacker = remoteCharacters.get(data.attackerId);
  if (!attacker) return;

  // batasi kecepatan serangan dari satu penyerang
  if (now - (lastHitFrom.get(data.attackerId) || 0) < 300) return;
  lastHitFrom.set(data.attackerId, now);

  const dx = player.position.x - attacker.position.x;
  const dz = player.position.z - attacker.position.z;
  const distance = Math.hypot(dx, dz);
  const maxDistance = data.weapon === "bow" ? 20 : 6;

  if (distance > maxDistance) return;

  const rawDamage = Math.min(60, Math.max(0, Number(data.damage) || 0));
  const blocked = isDefending && hasShield;
  const finalDamage = Math.round(blocked ? rawDamage * 0.2 : rawDamage);

  playerHealth = Math.max(0, playerHealth - finalDamage);

  flashCharacter(player);
  spawnDamageText(player, finalDamage, blocked ? "#9ad1ff" : "#ff4d4d");

  // dorongan kecil ke belakang
  if (distance > 0.01) {
    const knock = blocked ? 0.2 : 0.7;
    player.position.x += (dx / distance) * knock;
    player.position.z += (dz / distance) * knock;
  }

  updateHUD();
  multiplayer?.updateHealth?.(playerHealth);

  addChatMessage(
    "SYSTEM",
    "Kamu diserang oleh " + (data.attackerName || "pemain") + "!",
    true
  );

  if (playerHealth <= 0) {
    multiplayer?.sendKill?.(data.attackerId, username);

    playerHealth = playerMaxHealth;
    player.position.set((Math.random() - 0.5) * 6, 0, (Math.random() - 0.5) * 6);
    invulnerableUntil = performance.now() + 2500;

    updateHUD();
    multiplayer?.updateHealth?.(playerHealth);

    addChatMessage("SYSTEM", "Kamu dikalahkan! Kembali ke titik spawn.", true);
  }
}

// ========================================
// CHAT
// ========================================

function createChat() {
  const input = document.getElementById("chatInput");
  const send = document.getElementById("chatSend");

  if (!input || !send) return;

  const sendChat = () => {
    const message = input.value.trim();
    if (!message) return;

    if (multiplayer && multiplayer.connected) {
      multiplayer.sendChat(message);
    } else {
      addChatMessage("SYSTEM", "Masuk server untuk menggunakan chat.", true);
    }

    input.value = "";
  };

  send.onclick = sendChat;

  input.onkeydown = e => {
    if (e.key === "Enter") {
      e.preventDefault();
      sendChat();
    }
  };
}

function findCharacterByName(name) {
  if (name === username) return player;

  for (const character of remoteCharacters.values()) {
    if (character.userData.characterName === name) {
      return character;
    }
  }

  return null;
}

function addChatMessage(name, message, own = false) {
  const box = document.getElementById("chatMessages");

  if (box) {
    const line = document.createElement("div");
    line.className = "chibi-chat-line";
    line.textContent = name + ": " + message;
    line.style.color = own ? "#8de2ff" : "#ffffff";

    box.appendChild(line);

    while (box.children.length > 20) {
      box.removeChild(box.firstChild);
    }

    box.scrollTop = box.scrollHeight;
  }

  const target = findCharacterByName(name);

  if (target) {
    createChatBubble(target, message);
  }
}

function createChatBubble(character, message) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;

  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "rgba(255,255,255,0.95)";
  ctx.beginPath();
  ctx.roundRect(10, 10, 492, 95, 20);
  ctx.fill();

  ctx.fillStyle = "#17283d";
  ctx.font = "bold 28px Arial";
  ctx.textAlign = "center";

  let text = String(message);
  if (text.length > 32) text = text.slice(0, 29) + "...";

  ctx.fillText(text, 256, 68);

  const texture = new THREE.CanvasTexture(canvas);

  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texture,
      transparent: true
    })
  );

  sprite.position.y = 4.8;
  sprite.scale.set(3.2, 0.8, 1);
  character.add(sprite);

  chatBubbles.push({
    sprite,
    character,
    time: 3
  });
}

function updateChatBubbles(delta) {
  for (let i = chatBubbles.length - 1; i >= 0; i--) {
    const bubble = chatBubbles[i];
    bubble.time -= delta;

    if (bubble.time <= 0) {
      bubble.character.remove(bubble.sprite);
      bubble.sprite.material.map?.dispose();
      bubble.sprite.material.dispose();
      chatBubbles.splice(i, 1);
    }
  }
}
// ========================================
// CONTROLS
// ========================================

function createControls() {
  const joystick = document.getElementById("joystick");
  const jumpButton = document.getElementById("jumpButton");
  const attackButton = document.getElementById("attackButton");
  const cameraButton = document.getElementById("cameraButton");
  const defendButton = document.getElementById("defendButton");
[joystick, jumpButton, attackButton, cameraButton, defendButton].forEach(el => {
  if (!el) return;
  el.style.touchAction = "none";
  el.style.userSelect = "none";
  el.style.webkitUserSelect = "none";
  el.addEventListener("contextmenu", e => e.preventDefault());
});
  let joyPointer = null;
  let cameraPointer = null;

  let lastX = 0;
  let lastY = 0;

  const keys = {};

  // =================================
  // JOYSTICK
  // =================================

  if (joystick) {
    joystick.addEventListener("pointerdown", (e) => {
      e.preventDefault();

      joyPointer = e.pointerId;

      joystick.setPointerCapture(e.pointerId);

      updateJoystick(e);
    });

    joystick.addEventListener("pointermove", (e) => {
      if (e.pointerId !== joyPointer) return;

      e.preventDefault();
      updateJoystick(e);
    });

    function updateJoystick(e) {
      const rect = joystick.getBoundingClientRect();

      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      let x = (e.clientX - centerX) / (rect.width / 2);
      let y = (e.clientY - centerY) / (rect.height / 2);

      const length = Math.sqrt(x * x + y * y);

      if (length > 1) {
        x /= length;
        y /= length;
      }

      moveX = x;
      moveY = y;
    }

    function releaseJoystick(e) {
      if (e.pointerId !== joyPointer) return;

      joyPointer = null;
      moveX = 0;
      moveY = 0;
    }

    joystick.addEventListener("pointerup", releaseJoystick);
    joystick.addEventListener("pointercancel", releaseJoystick);
joystick.addEventListener("lostpointercapture", releaseJoystick);
  }

  // =================================
  // KAMERA - GESER LAYAR KANAN
  // =================================

  if (renderer && renderer.domElement) {
    const canvas = renderer.domElement;

    canvas.addEventListener("pointerdown", (e) => {
      if (
        e.target.closest("#joystick") ||
        e.target.closest("#jumpButton") ||
        e.target.closest("#attackButton") ||
        e.target.closest("#cameraButton") ||
        e.target.closest("#defendButton")
      ) {
        return;
      }

      cameraPointer = e.pointerId;

      lastX = e.clientX;
      lastY = e.clientY;

      canvas.setPointerCapture(e.pointerId);
    });

    canvas.addEventListener("pointermove", (e) => {
      if (e.pointerId !== cameraPointer) return;

      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;

      lastX = e.clientX;
      lastY = e.clientY;

      cameraYaw -= dx * 0.005;

      cameraPitch -= dy * 0.004;

      cameraPitch = Math.max(
        -0.15,
        Math.min(1.1, cameraPitch)
      );
    });

    function releaseCamera(e) {
      if (e.pointerId === cameraPointer) {
        cameraPointer = null;
      }
    }

    canvas.addEventListener("pointerup", releaseCamera);
    canvas.addEventListener("pointercancel", releaseCamera);
  }

  // =================================
  // KEYBOARD
  // =================================

  window.addEventListener("keydown", (e) => {
    keys[e.key.toLowerCase()] = true;
  });

  window.addEventListener("keyup", (e) => {
    keys[e.key.toLowerCase()] = false;
  });

  // =================================
  // LOMPAT DAN SALTO
  // =================================

  let lastJumpPress = 0;

  if (jumpButton) {
    jumpButton.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  const now = Date.now();

  if (!isJumping) {
    velocityY = 9;
    isJumping = true;
    player.userData.saltoUsed = false;
  } else if (
    now - lastJumpPress < 350 &&
    !player.userData.saltoUsed
  ) {
    // salto hanya 1x per lompatan
    velocityY = 8;
    player.userData.saltoUsed = true;
    player.userData.saltoActive = true;
    player.userData.saltoProgress = 0;
  }

  lastJumpPress = now;
});
}
  // =================================
  // SERANG
  // =================================

 if (attackButton) {
  attackButton.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    performAttack();
  });
}

  // =================================
  // BERTAHAN
  // =================================

  if (defendButton) {
    defendButton.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      isDefending = true;
    });

    defendButton.addEventListener("pointerup", () => {
      isDefending = false;
    });

    defendButton.addEventListener("pointercancel", () => {
      isDefending = false;
    });
  }

  // =================================
  // PUTAR KAMERA 180 DERAJAT
  // =================================

  if (cameraButton) {
    cameraButton.addEventListener("click", () => {
      cameraYaw += Math.PI;
    });
  }

  // =================================
  // UPDATE INPUT KEYBOARD
  // =================================

  const oldUpdateGame = updateGame;

  // Simpan pembacaan keyboard untuk animasi game
  window.addEventListener("blur", () => {
    Object.keys(keys).forEach((key) => {
      keys[key] = false;
    });

    moveX = 0;
    moveY = 0;
    isDefending = false;
  });

  // Baca keyboard melalui interval game
  window.chibiGetKeyboardMovement = function () {
    const keyboardX =
      (keys["d"] || keys["arrowright"] ? 1 : 0) -
      (keys["a"] || keys["arrowleft"] ? 1 : 0);

    const keyboardY =
      (keys["s"] || keys["arrowdown"] ? 1 : 0) -
      (keys["w"] || keys["arrowup"] ? 1 : 0);

    if (Math.abs(moveX) < 0.05) moveX = keyboardX;
    if (Math.abs(moveY) < 0.05) moveY = keyboardY;
  };
}
// ========================================
// PVP ATTACK
// ========================================

function performAttack() {
  if (attackCooldown > 0 || isDefending) return;

  if (!multiplayer || !multiplayer.connected) {
    addChatMessage("SYSTEM", "Masuk server terlebih dahulu untuk bertarung!", true);
    return;
  }

  attackTime = ATTACK_DURATION;
  attackSeq++;
  attackCooldown = equippedWeapon === "bow" ? 0.8 : 0.55;

  // MULAI ANIMASI SERANGAN
  attackAnimationTime = 0.35;

  setTimeout(attackNearestPlayer, 140);
}
// ========================================
// CAMERA
// ========================================

function updateCamera() {
  if (!player || !camera) return;

  const distance = 8;

  // kamera hanya ikut 25% tinggi lompatan, dan dihaluskan
  const wantedY = player.position.y * 0.25;
  camY += (wantedY - camY) * 0.12;

  const target = new THREE.Vector3(
    player.position.x,
    camY + 2.1,
    player.position.z
  );

  const horizontal = Math.cos(cameraPitch) * distance;

  camera.position.set(
    target.x + Math.sin(cameraYaw) * horizontal,
    target.y + Math.sin(cameraPitch) * distance,
    target.z + Math.cos(cameraYaw) * horizontal
  );

  camera.lookAt(target);
}
// ========================================
// UPDATE GAME
// ========================================


function updateGame(delta) {
  if (!player || isPaused) return;

  delta = Math.min(delta, 0.05);

  // INPUT KEYBOARD
  if (window.chibiGetKeyboardMovement) {
    window.chibiGetKeyboardMovement();
  }

  // AMBIL BAGIAN TUBUH
  const leftArm = player.userData.leftArm;
  const rightArm = player.userData.rightArm;
  const leftLeg = player.userData.leftLeg;
  const rightLeg = player.userData.rightLeg;

  // ARAH KAMERA
  const forward = new THREE.Vector3(
    -Math.sin(cameraYaw),
    0,
    -Math.cos(cameraYaw)
  );

  const right = new THREE.Vector3(
    Math.cos(cameraYaw),
    0,
    -Math.sin(cameraYaw)
  );

  // GERAKAN KARAKTER
  const movement = new THREE.Vector3();

  movement.addScaledVector(right, moveX);
  movement.addScaledVector(forward, -moveY);

  const moving = movement.lengthSq() > 0.01;

  if (moving) {
    movement.normalize();

    player.position.addScaledVector(
      movement,
      world.speed * delta
    );

    // PUTAR KARAKTER
    const targetRotation = Math.atan2(
      movement.x,
      movement.z
    );

    let difference = targetRotation - player.rotation.y;

    while (difference > Math.PI) difference -= Math.PI * 2;
    while (difference < -Math.PI) difference += Math.PI * 2;

    player.rotation.y += difference * Math.min(delta * 9, 1);
  }

  // ANIMASI JALAN
  const t = clock.elapsedTime * 9;

  if (moving && !isJumping) {
    if (leftLeg) leftLeg.rotation.x = Math.sin(t) * 0.7;
    if (rightLeg) rightLeg.rotation.x = Math.sin(t + Math.PI) * 0.7;

    if (leftArm) leftArm.rotation.x = Math.sin(t + Math.PI) * 0.55;
    if (rightArm) rightArm.rotation.x = Math.sin(t) * 0.55;
  } else if (!isJumping) {
    if (leftLeg) leftLeg.rotation.x = 0;
    if (rightLeg) rightLeg.rotation.x = 0;

    if (leftArm) leftArm.rotation.x = 0;
    if (rightArm) rightArm.rotation.x = 0;
  }

  // pose bertahan: perisai diangkat
  if (rightArm && isDefending && hasShield) {
    rightArm.rotation.x = -1.2;
  }

  // COOLDOWN SERANGAN (selalu berkurang)
  if (attackCooldown > 0) attackCooldown -= delta;

  // ANIMASI SERANGAN (TEBASAN)
  const pivot = player.userData.bodyPivot;

  if (attackTime > 0) {
    attackTime -= delta;
    player.userData.attackPose = true;

    const p = Math.min(1, Math.max(0, 1 - attackTime / ATTACK_DURATION));

    const rest = {
      arm: isJumping ? 0 : leftArm.rotation.x,
      armZ: 0, twist: 0, lean: 0, lunge: 0
    };

    let pose;
    if (p < 0.3) {
      pose = mixPose(rest, POSE_WINDUP, easeOut(p / 0.3));
    } else if (p < 0.6) {
      pose = mixPose(POSE_WINDUP, POSE_SLASH, easeOut((p - 0.3) / 0.3));
    } else {
      pose = mixPose(POSE_SLASH, rest, easeOut((p - 0.6) / 0.4));
    }

    if (p >= 0.3 && !player.userData.slashFired) {
      player.userData.slashFired = true;
      spawnSlashEffect();
    }

    if (leftArm) {
      leftArm.rotation.x = pose.arm;
      leftArm.rotation.z = pose.armZ;
    }

    if (pivot) {
      pivot.rotation.y = pose.twist;
      pivot.rotation.x = pose.lean;
      pivot.position.z = pose.lunge;
    }

    const swordNow = player.userData.weaponObject;
    if (swordNow && (equippedWeapon === "sword" || equippedWeapon === "sickle")) {
      swordNow.rotation.x = Math.PI / 2;
    }
  } else if (player.userData.attackPose) {
    player.userData.attackPose = false;
    player.userData.slashFired = false;

    if (leftArm) {
      leftArm.rotation.z = 0;
      if (isJumping) leftArm.rotation.x = 0;
    }

    if (pivot) {
      pivot.rotation.set(0, 0, 0);
      pivot.position.z = 0;
    }
  }

// PEDANG TETAP LURUS KE DEPAN SAAT JALAN
  const sw = player.userData.weaponObject;
  if (sw && (equippedWeapon === "sword" || equippedWeapon === "sickle") && attackTime <= 0 && leftArm) {
    sw.rotation.x = Math.PI / 2 - leftArm.rotation.x;
  }
  // GRAVITASI DAN LOMPAT
  if (isJumping) {
    player.position.y += velocityY * delta;
    velocityY -= 28 * delta;

    if (player.position.y <= 0) {
      player.position.y = 0;
      velocityY = 0;
      isJumping = false;

      if (player.userData.saltoActive) {
        player.userData.saltoActive = false;
        player.userData.saltoProgress = 0;
        player.rotation.x = 0;
      }
    }
  }

// ANIMASI SALTO KE DEPAN
if (player.userData.saltoActive) {
  player.userData.saltoProgress =
    (player.userData.saltoProgress || 0) + delta;

  const duration = 0.55;

  const progress = Math.min(
    player.userData.saltoProgress / duration,
    1
  );

  // Putaran mengikuti sumbu lokal karakter
  player.rotation.order = "YXZ";
  player.rotation.x = Math.PI * 2 * progress;

  if (progress >= 1) {
    player.rotation.x = 0;
    player.userData.saltoActive = false;
    player.userData.saltoProgress = 0;
  }
}

  resolveCollisions();
  updateSlashEffects(delta);
  updateChatBubbles(delta);

  // KAMERA
  updateCamera();
}

// ========================================
// ANIMATION LOOP
// ========================================

function animate() {
  if (!renderer || !scene || !camera) return;

  animationId = requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);

  if (!isPaused) {
    updateGame(delta);

    if (multiplayer && multiplayer.connected) {
      try {
        multiplayer.sendState();
        multiplayer.updateRemotePlayers(delta);
      } catch (error) {
        console.error("Update multiplayer:", error);
      }
    }
  }

  updateFloatTexts(delta);

  renderer.render(scene, camera);
}

// ========================================
// RESIZE
// ========================================

function resizeGame() {
  if (!renderer || !camera) return;

  const width = window.innerWidth;
  const height = window.innerHeight;

  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  renderer.setSize(width, height);
}

// ========================================
// SUPABASE
// ========================================

console.log("Supabase client siap:", !!sb);
