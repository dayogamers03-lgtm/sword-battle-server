import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

// ============================================
// CHIBI KINGDOM PVP - FIXED GAME ENGINE
// ============================================

console.log("CHIBI KINGDOM PVP STARTED");

let sb = null;
let MultiplayerClientClass = null;
let multiplayer = null;
let multiplayerModulesReady = false;

let scene, camera, renderer, clock;
let player, playerModel, playerGroup;

let animationId = null;
let gameRunning = false;
let isPaused = false;

let bots = [];
let clouds = [];
let trees = [];
let rocks = [];
let riverObjects = [];

let playerHealth = 100;
let maxHealth = 100;
let playerLevel = 1;
let playerEXP = 0;
let coins = 0;

let username = safeGet("chibi_username", "Player");

let weaponType = "sword";
let hasShield = false;

let isJumping = false;
let isAttacking = false;
let isDefending = false;
let isSwimming = false;

let jumpVelocity = 0;
let gravity = -18;
let attackTimer = 0;
let defendTimer = 0;

let cameraYaw = 0;
let cameraPitch = 0.35;
let cameraDistance = 9;

let moveX = 0;
let moveY = 0;
let joystickX = 0;
let joystickY = 0;
let keyboardX = 0;
let keyboardY = 0;

let movementSpeed = 7;
let lastJumpPress = 0;
let jumpDoubleTapTime = 300;
let saltoDuration = 0;

let customization = {
  skin: "#ffd2a1",
  hair: "#38251d",
  clothes: "#3498db",
  pants: "#273746",
  eyes: "#222222",
  accessory: "none"
};

const defaultCustomization = {
  skin: "#ffd2a1",
  hair: "#38251d",
  clothes: "#3498db",
  pants: "#273746",
  eyes: "#222222",
  accessory: "none"
};

const world = {
  size: 350,
  speed: 1,
  fogDistance: 240
};

let playerBody;
let playerHead;
let playerRightArm;
let playerLeftArm;
let playerRightLeg;
let playerLeftLeg;

let swordModel;
let shieldModel;
let playerNameSprite;

let healthContainer;
let healthBar;
let chatContainer;
let chatMessages;

let joystickElement;
let joystickKnob;

let previewRenderer = null;
let previewScene = null;
let previewCamera = null;
let previewAnimationId = null;

// ============================================
// SAFE STORAGE
// ============================================

function safeGet(key, fallback = "") {
  try {
    return localStorage.getItem(key) || fallback;
  } catch (error) {
    return fallback;
  }
}

function safeSet(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (error) {
    console.warn("Storage tidak tersedia:", error);
    return false;
  }
}

// ============================================
// MULTIPLAYER MODULE LOADER
// ============================================

async function loadMultiplayerModules() {
  if (multiplayerModulesReady && sb && MultiplayerClientClass) {
    return true;
  }

  try {
    if (!window.supabase) {
      console.warn("Library Supabase belum tersedia.");
      return false;
    }

    const configModule = await import("./config.js");
    const multiplayerModule = await import("./multiplayer.js");

    sb = configModule.sb || null;
    MultiplayerClientClass = multiplayerModule.MultiplayerClient || null;

    multiplayerModulesReady = !!(
      sb &&
      typeof MultiplayerClientClass === "function"
    );

    return multiplayerModulesReady;

  } catch (error) {
    console.error("Gagal memuat multiplayer:", error);

    sb = null;
    MultiplayerClientClass = null;
    multiplayerModulesReady = false;

    return false;
  }
}

// ============================================
// BASIC FUNCTIONS
// ============================================

function randomRange(min, max) {
  return Math.random() * (max - min) + min;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function refreshMovementInput() {
  moveX = clamp(joystickX + keyboardX, -1, 1);
  moveY = clamp(joystickY + keyboardY, -1, 1);

  const length = Math.hypot(moveX, moveY);

  if (length > 1) {
    moveX /= length;
    moveY /= length;
  }
}

function drawRoundedRect(ctx, x, y, width, height, radius) {
  radius = Math.min(radius, width / 2, height / 2);

  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function createMaterial(color, roughness = 0.8, metalness = 0) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness
  });
}

function createBox(parent, width, height, depth, color, x, y, z) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    createMaterial(color)
  );

  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);

  return mesh;
}

function createSphere(parent, radius, color, x, y, z) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 20, 16),
    createMaterial(color)
  );

  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  parent.add(mesh);

  return mesh;
}

// ============================================
// STYLE
// ============================================

function installGameStyles() {
  if (document.getElementById("chibiGameStyles")) return;

  const style = document.createElement("style");
  style.id = "chibiGameStyles";

  style.textContent = `
    #gameScreen {
      position: fixed;
      inset: 0;
      overflow: hidden;
      background: #87ceeb;
    }

    #gameCanvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      display: block;
      touch-action: none;
    }

    #playerInfo {
      position: absolute;
      top: 10px;
      right: 10px;
      z-index: 20;
      max-width: 170px;
    }

    #chibiGameInfo {
      position: absolute;
      top: 12px;
      right: 12px;
      z-index: 30;
      width: 155px;
      pointer-events: none;
    }

    #chibiHealthOuter {
      height: 13px;
      background: rgba(0,0,0,.65);
      border: 2px solid white;
      border-radius: 20px;
      overflow: hidden;
    }

    #chibiHealthInner {
      height: 100%;
      width: 100%;
      background: #27e66b;
      transition: width .2s;
    }

    #chibiHealthText {
      color: white;
      font-size: 12px;
      font-weight: bold;
      text-align: right;
      text-shadow: 1px 2px 3px black;
      margin-top: 3px;
    }

    #chatPanel {
      position: absolute;
      top: 12px;
      left: 10px;
      width: min(185px, 48vw);
      max-height: 145px;
      z-index: 25;
      background: rgba(0,0,0,.35);
      border-radius: 10px;
      padding: 6px;
      box-sizing: border-box;
    }

    #chatMessages {
      max-height: 48px;
      overflow-y: auto;
      color: white;
      font-size: 11px;
      overflow-wrap: anywhere;
    }

    #chatInput {
      width: 68%;
      min-width: 0;
      box-sizing: border-box;
      font-size: 12px;
    }

    #chatSend {
      font-size: 11px;
    }

    #joystick {
      touch-action: none;
      user-select: none;
      -webkit-user-select: none;
    }

    #jumpButton,
    #attackButton,
    #cameraButton,
    #defendButton {
      touch-action: none;
      user-select: none;
      -webkit-user-select: none;
    }

    #defendButton {
      position: absolute;
      right: 22px;
      bottom: 145px;
      z-index: 40;
      width: 55px;
      height: 55px;
      border: 2px solid white;
      border-radius: 50%;
      background: rgba(30,100,220,.8);
      color: white;
      font-weight: bold;
    }

    canvas {
      -webkit-tap-highlight-color: transparent;
    }
  `;

  document.head.appendChild(style);
}

// ============================================
// USERNAME
// ============================================

function initializeUsername() {
  const input = document.getElementById("usernameInput");
  const button = document.getElementById("startButton");

  if (input) input.value = username;

  if (!button) {
    console.warn("Tombol startButton tidak ditemukan.");
    return;
  }

  button.onclick = () => {
    const value = input ? input.value.trim() : "";

    if (value.length < 2) {
      alert("Username minimal 2 karakter!");
      return;
    }

    username = value.substring(0, 16);
    safeSet("chibi_username", username);

    const screen = document.getElementById("usernameScreen");
    const menu = document.getElementById("menuScreen");

    if (screen) screen.style.display = "none";
    if (menu) menu.style.display = "flex";
  };
}

// ============================================
// WEAPONS
// ============================================

function createSword(parent) {
  const sword = new THREE.Group();

  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(0.10, 1.15, 0.12),
    new THREE.MeshStandardMaterial({
      color: 0xdfe9f5,
      metalness: 0.9,
      roughness: 0.2
    })
  );

  blade.position.y = 0.65;

  const guard = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.12, 0.16),
    createMaterial(0xffc107, 0.3, 0.7)
  );

  guard.position.y = 0.05;

  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.07, 0.38, 10),
    createMaterial(0x59351c)
  );

  handle.position.y = -0.18;

  sword.add(blade, guard, handle);
  sword.rotation.x = -0.2;
  parent.add(sword);

  return sword;
}

function createShield(parent) {
  const shield = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.52, 0.52, 0.13, 8),
    createMaterial(0x2874a6, 0.35, 0.4)
  );

  body.rotation.x = Math.PI / 2;

  const center = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 16, 12),
    createMaterial(0xffd700, 0.3, 0.6)
  );

  center.position.z = 0.09;

  shield.add(body, center);
  parent.add(shield);

  return shield;
}

function equipCharacter(type) {
  if (!playerRightArm || !playerLeftArm) return;

  if (swordModel) {
    playerRightArm.remove(swordModel);
    swordModel = null;
  }

  if (shieldModel) {
    playerLeftArm.remove(shieldModel);
    shieldModel = null;
  }

  weaponType = type;

  if (type === "sword") {
    swordModel = createSword(playerRightArm);
    swordModel.position.set(0, -0.65, 0);
  }

  if (type === "shield") {
    shieldModel = createShield(playerLeftArm);
    shieldModel.position.set(0, -0.55, 0.2);
    hasShield = true;
  } else {
    hasShield = false;
  }
}

// ============================================
// ACCESSORIES
// ============================================

function addAccessory(character, type, model, color) {
  if (!character || !character.userData.accessoryRoot) return;

  const root = character.userData.accessoryRoot;
  const group = new THREE.Group();

  const material = createMaterial(
    color || "#d4af37",
    0.65,
    type === "armor" ? 0.45 : 0.1
  );

  if (type === "hat") {
    const hat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.65, 0.28, 16),
      material
    );

    hat.position.y = 0.75;
    group.add(hat);

    const top = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.45, 0.38, 16),
      material
    );

    top.position.y = 1.05;
    group.add(top);
  }

  if (type === "armor") {
    const armor = new THREE.Mesh(
      new THREE.SphereGeometry(0.58, 16, 12, 0, Math.PI * 2, 0, Math.PI / 1.7),
      material
    );

    armor.position.y = 0.05;
    armor.scale.set(1, 1.1, 0.75);
    group.add(armor);
  }

  if (type === "backpack") {
    const bag = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.7, 0.3),
      material
    );

    bag.position.set(0, 0.1, -0.48);
    group.add(bag);
  }

  if (type === "mask") {
    const mask = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.32, 0.15),
      material
    );

    mask.position.set(0, 0.25, 0.48);
    group.add(mask);
  }

  if (type === "samurai") {
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.62, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      material
    );

    helmet.position.y = 0.55;
    group.add(helmet);

    const horn1 = createBox(group, 0.12, 0.65, 0.12, color || "#d4af37", -0.45, 0.9, 0);
    const horn2 = createBox(group, 0.12, 0.65, 0.12, color || "#d4af37", 0.45, 0.9, 0);

    horn1.rotation.z = -0.5;
    horn2.rotation.z = 0.5;
  }

  root.add(group);
  return group;
}

// ============================================
// CUSTOMIZATION
// ============================================

function applyCustomization() {
  if (!player) return;

  const data = player.userData;

  if (data.bodyMaterial) data.bodyMaterial.color.set(customization.clothes);
  if (data.headMaterial) data.headMaterial.color.set(customization.skin);
  if (data.hairMaterial) data.hairMaterial.color.set(customization.hair);
  if (data.pantsMaterial) data.pantsMaterial.color.set(customization.pants);

  (data.eyeMaterials || []).forEach(material => {
    material.color.set(customization.eyes);
  });

  const root = data.accessoryRoot;

  if (root) {
    while (root.children.length) {
      root.remove(root.children[0]);
    }

    if (customization.accessory !== "none") {
      addAccessory(player, customization.accessory, null, "#d4af37");
    }
  }
}

function saveCustomization() {
  safeSet("chibi_customization", JSON.stringify(customization));
}

function loadCustomization() {
  try {
    const saved = safeGet("chibi_customization");

    if (saved) {
      customization = {
        ...defaultCustomization,
        ...JSON.parse(saved)
      };
    }
  } catch (error) {
    customization = { ...defaultCustomization };
  }
}

// ============================================
// CUSTOMIZATION MENU
// ============================================

function openCustomization(content) {
  if (!content) return;

  stopCustomPreview();

  content.innerHTML = `
    <h2>KUSTOMISASI KARAKTER</h2>

    <canvas id="customPreview"
      style="width:100%;height:220px;display:block">
    </canvas>

    <div style="display:grid;gap:10px;margin-top:12px">
      <label>Warna Kulit
        <input id="customSkin" type="color">
      </label>

      <label>Warna Rambut
        <input id="customHair" type="color">
      </label>

      <label>Warna Baju
        <input id="customClothes" type="color">
      </label>

      <label>Warna Celana
        <input id="customPants" type="color">
      </label>

      <label>Warna Mata
        <input id="customEyes" type="color">
      </label>

      <label>Aksesori
        <select id="customAccessory">
          <option value="none">Tidak Ada</option>
          <option value="hat">Topi</option>
          <option value="armor">Armor</option>
          <option value="backpack">Tas</option>
          <option value="mask">Masker</option>
          <option value="samurai">Samurai</option>
        </select>
      </label>

      <button id="customSave">SIMPAN</button>
      <button id="customReset">RESET</button>
    </div>
  `;

  const fields = {
    skin: document.getElementById("customSkin"),
    hair: document.getElementById("customHair"),
    clothes: document.getElementById("customClothes"),
    pants: document.getElementById("customPants"),
    eyes: document.getElementById("customEyes"),
    accessory: document.getElementById("customAccessory")
  };

  Object.keys(fields).forEach(key => {
    const field = fields[key];
    if (!field) return;

    field.value = customization[key];

    field.onchange = () => {
      customization[key] = field.value;

      if (player) applyCustomization();

      updateCustomPreview();
    };
  });

  document.getElementById("customSave").onclick = () => {
    saveCustomization();
    alert("Kustomisasi berhasil disimpan!");
  };

  document.getElementById("customReset").onclick = () => {
    customization = { ...defaultCustomization };

    Object.keys(fields).forEach(key => {
      fields[key].value = customization[key];
    });

    if (player) applyCustomization();

    updateCustomPreview();
  };

  startCustomPreview();
}

function createPreviewCharacter() {
  const group = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 20, 16),
    createMaterial(customization.clothes)
  );

  body.position.y = 1.15;
  body.scale.set(0.9, 1.1, 0.65);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.7, 24, 20),
    createMaterial(customization.skin)
  );

  head.position.y = 2.15;

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.72, 20, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    createMaterial(customization.hair)
  );

  hair.position.y = 2.4;

  const pants = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 0.65, 0.5),
    createMaterial(customization.pants)
  );

  pants.position.y = 0.55;

  group.add(body, head, hair, pants);

  return group;
}

function startCustomPreview() {
  const canvas = document.getElementById("customPreview");
  if (!canvas) return;

  try {
    previewScene = new THREE.Scene();
    previewScene.background = new THREE.Color(0x9bd4ed);

    previewCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    previewCamera.position.set(0, 2, 6);
    previewCamera.lookAt(0, 1.4, 0);

    previewRenderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false
    });

    previewRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    previewRenderer.setSize(canvas.clientWidth || 300, 220, false);

    previewScene.add(new THREE.HemisphereLight(0xffffff, 0x777777, 2));

    const light = new THREE.DirectionalLight(0xffffff, 2);
    light.position.set(3, 5, 4);
    previewScene.add(light);

    const previewCharacter = createPreviewCharacter();
    previewScene.add(previewCharacter);

    let rotation = 0;

    function previewLoop() {
      if (!previewRenderer || !previewScene) return;

      previewAnimationId = requestAnimationFrame(previewLoop);
      rotation += 0.005;
      previewCharacter.rotation.y = rotation;

      previewRenderer.render(previewScene, previewCamera);
    }

    previewLoop();

  } catch (error) {
    console.warn("Preview tidak tersedia:", error);
  }
}

function updateCustomPreview() {
  if (!previewRenderer) return;

  stopCustomPreview();
  startCustomPreview();
}

function stopCustomPreview() {
  if (previewAnimationId !== null) {
    cancelAnimationFrame(previewAnimationId);
    previewAnimationId = null;
  }

  if (previewRenderer) {
    previewRenderer.dispose();
    previewRenderer = null;
  }

  previewScene = null;
  previewCamera = null;
}

// ============================================
// FEATURE MENU
// ============================================

function openFeature(feature) {
  const screen = document.getElementById("featureScreen");
  const content = document.getElementById("featureContent");

  if (!screen || !content) return;

  screen.style.display = "block";

  const title = document.getElementById("featureTitle");

  if (title) {
    const titles = {
      custom: "KUSTOMISASI",
      multiplayer: "MULTIPLAYER",
      friends: "PERTEMANAN",
      shop: "SHOP",
      statistics: "STATISTIK"
    };

    title.textContent = titles[feature] || "MENU";
  }

  if (feature === "custom") {
    openCustomization(content);
    return;
  }

  if (feature === "multiplayer") {
    content.innerHTML = `
      <h2>MULTIPLAYER</h2>
      <p>Masuk ke dunia bersama pemain lain.</p>
      <p>Username: ${escapeHTML(username)}</p>
      <p>Maksimal 20 pemain dalam satu server.</p>
      <button id="joinWorld">MASUK SERVER</button>
    `;

    document.getElementById("joinWorld").onclick = async () => {
      const button = document.getElementById("joinWorld");
      if (button) {
        button.disabled = true;
        button.textContent = "MENGHUBUNGKAN...";
      }

      const ready = await loadMultiplayerModules();

      screen.style.display = "none";
      initGame(true);

      if (!ready) {
        addChatLine("SYSTEM", "Mode multiplayer tidak tersedia. Game tetap berjalan offline.");
      }
    };

    return;
  }

  if (feature === "friends") {
    content.innerHTML = `
      <h2>TEMAN</h2>
      <p>Fitur teman akan terhubung melalui server.</p>
      <p>Username kamu: ${escapeHTML(username)}</p>
    `;
    return;
  }

  if (feature === "shop") {
    content.innerHTML = `
      <h2>SHOP</h2>
      <p>Koin: ${coins}</p>
      <button id="buySword">PEDANG GRATIS</button>
      <button id="buyShield">BELI SHIELD - 50 KOIN</button>
      <button id="buyScythe">BELI SABIT - 100 KOIN</button>
      <button id="buyBow">BELI BUSUR - 150 KOIN</button>
    `;

    document.getElementById("buySword").onclick = () => {
      weaponType = "sword";
      if (player) equipCharacter("sword");
      alert("Pedang dipilih!");
    };

    document.getElementById("buyShield").onclick = () => {
      if (coins < 50) {
        alert("Koin tidak cukup!");
        return;
      }

      coins -= 50;
      equipCharacter("shield");
      alert("Shield dibeli!");
    };

    document.getElementById("buyScythe").onclick = () => {
      if (coins < 100) {
        alert("Koin tidak cukup!");
        return;
      }

      coins -= 100;
      weaponType = "scythe";
      alert("Sabit dipilih!");
    };

    document.getElementById("buyBow").onclick = () => {
      if (coins < 150) {
        alert("Koin tidak cukup!");
        return;
      }

      coins -= 150;
      weaponType = "bow";
      alert("Busur dipilih!");
    };

    return;
  }

  if (feature === "statistics") {
    content.innerHTML = `
      <h2>STATISTIK</h2>
      <p>Level: ${playerLevel}</p>
      <p>EXP: ${playerEXP}</p>
      <p>Koin: ${coins}</p>
      <p>HP: ${playerHealth}/${maxHealth}</p>
    `;
  }
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

// ============================================
// MENU BUTTONS
// ============================================

function initializeMenu() {
  const menu = document.getElementById("menuScreen");
  if (!menu) return;

  const featureButtons = {
    serverButton: "multiplayer",
    friendsButton: "friends",
    shopButton: "shop",
    customButton: "custom",
    statsButton: "statistics"
  };

  Object.entries(featureButtons).forEach(([id, feature]) => {
    const button = document.getElementById(id);

    if (button) {
      button.onclick = () => openFeature(feature);
    }
  });

  // Support juga untuk tombol yang memakai data-feature
  menu.querySelectorAll("[data-feature]").forEach(button => {
    button.onclick = () => openFeature(button.dataset.feature);
  });

  const playButton = document.getElementById("playButton");

  if (playButton) {
    playButton.onclick = () => {
      menu.style.display = "none";
      initGame(false);
    };
  }

  const featureBack =
    document.getElementById("featureBackButton") ||
    document.getElementById("featureBack");

  if (featureBack) {
    featureBack.onclick = () => {
      stopCustomPreview();

      const featureScreen = document.getElementById("featureScreen");
      if (featureScreen) featureScreen.style.display = "none";

      menu.style.display = "flex";
    };
  }

  const pauseButton = document.getElementById("pauseButton");

  if (pauseButton) {
    pauseButton.onclick = () => {
      isPaused = true;

      const pauseMenu = document.getElementById("pauseMenu");
      if (pauseMenu) pauseMenu.style.display = "block";
    };
  }

  const resumeButton = document.getElementById("resumeButton");

  if (resumeButton) {
    resumeButton.onclick = () => {
      isPaused = false;

      const pauseMenu = document.getElementById("pauseMenu");
      if (pauseMenu) pauseMenu.style.display = "none";
    };
  }

  const homeButton = document.getElementById("homeButton");

  if (homeButton) {
    homeButton.onclick = () => {
      stopGame();

      const gameScreen = document.getElementById("gameScreen");
      const pauseMenu = document.getElementById("pauseMenu");

      if (gameScreen) gameScreen.style.display = "none";
      if (pauseMenu) pauseMenu.style.display = "none";

      menu.style.display = "flex";
    };
  }
}

// ============================================
// STOP GAME
// ============================================

function stopGame() {
  gameRunning = false;
  isPaused = false;

  if (animationId !== null) {
    cancelAnimationFrame(animationId);
    animationId = null;
  }

  if (multiplayer) {
    try {
      if (typeof multiplayer.disconnect === "function") {
        multiplayer.disconnect();
      }
    } catch (error) {
      console.warn("Disconnect error:", error);
    }

    multiplayer = null;
  }

  if (renderer) {
    renderer.dispose();
    renderer = null;
  }

  scene = null;
  camera = null;
  clock = null;
  player = null;
  playerGroup = null;
  playerModel = null;

  playerBody = null;
  playerHead = null;
  playerRightArm = null;
  playerLeftArm = null;
  playerRightLeg = null;
  playerLeftLeg = null;

  swordModel = null;
  shieldModel = null;

  bots = [];
  clouds = [];
  trees = [];
  rocks = [];
  riverObjects = [];

  joystickX = 0;
  joystickY = 0;
  keyboardX = 0;
  keyboardY = 0;
  moveX = 0;
  moveY = 0;

  isJumping = false;
  isAttacking = false;
  isDefending = false;
  isSwimming = false;

  const defendButton = document.getElementById("defendButton");
  if (defendButton) defendButton.remove();

  const healthUI = document.getElementById("chibiGameInfo");
  if (healthUI) healthUI.remove();
}

// ============================================
// INITIALIZE GAME
// ============================================

function initGame(multiplayerMode = false) {
  if (gameRunning) return;

  installGameStyles();

  const gameScreen = document.getElementById("gameScreen");
  const canvas = document.getElementById("gameCanvas");

  if (!gameScreen || !canvas) {
    alert("Elemen gameScreen atau gameCanvas tidak ditemukan!");
    return;
  }

  gameScreen.style.display = "block";

  isPaused = false;

  try {
    if (renderer) {
      renderer.dispose();
      renderer = null;
    }

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87ceeb);
    scene.fog = new THREE.Fog(0x87ceeb, 80, world.fogDistance);

    camera = new THREE.PerspectiveCamera(
      65,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );

    camera.position.set(0, 6, 10);

    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: "high-performance"
    });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = false;

    clock = new THREE.Clock();

    scene.add(new THREE.HemisphereLight(0xffffff, 0x557744, 2));

    const sunlight = new THREE.DirectionalLight(0xffffff, 2);
    sunlight.position.set(40, 80, 30);
    scene.add(sunlight);

    createGround();
    createRiver();
    createRocks();
    createSun();
    createClouds();
    createTrees();

    player = createChibi(username, customization.clothes, true);
    player.position.set(0, 0, 0);
    scene.add(player);

    playerGroup = player;
    playerModel = player;

    equipCharacter(weaponType);
    applyCustomization();

    cameraYaw = 0;
    cameraPitch = 0.35;

    spawnBots(8);

    createControls();
    createChatSystem();
    createHealthUI();
    createDefendButton();

    if (multiplayerMode) {
      if (multiplayerModulesReady && sb && MultiplayerClientClass) {
        try {
          multiplayer = new MultiplayerClientClass({
            sb,
            username,
            roomId: "world-1"
          });

          if (typeof multiplayer.connect === "function") {
            Promise.resolve(multiplayer.connect()).then(result => {
              if (result === false) {
                addChatLine("SYSTEM", "Gagal masuk server multiplayer.");
              } else {
                addChatLine("SYSTEM", "Menghubungkan ke server multiplayer...");
              }
            }).catch(error => {
              console.warn("Multiplayer connect error:", error);
              addChatLine("SYSTEM", "Koneksi multiplayer gagal.");
            });
          }
        } catch (error) {
          console.error("Multiplayer error:", error);
          addChatLine("SYSTEM", "Multiplayer tidak dapat dimulai.");
        }
      } else {
        addChatLine("SYSTEM", "Server belum tersedia. Kamu bermain offline.");
      }
    }

    resizeGame();

    gameRunning = true;
    animationId = null;
    animate();

  } catch (error) {
    console.error("GAME INIT ERROR:", error);

    gameRunning = false;

    if (renderer) {
      renderer.dispose();
      renderer = null;
    }

    alert("Game gagal dimulai: " + error.message);
  }
}

// ============================================
// GROUND
// ============================================

function createGround() {
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(world.size, world.size, 1, 1),
    new THREE.MeshStandardMaterial({
      color: 0x55a844,
      roughness: 1
    })
  );

  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.08;
  ground.receiveShadow = true;
  scene.add(ground);

  const groundGrid = new THREE.GridHelper(
    world.size,
    70,
    0x6cbb50,
    0x6cbb50
  );

  groundGrid.position.y = -0.05;
  scene.add(groundGrid);
}

// ============================================
// RIVER
// ============================================

function riverPoints() {
  return [
    new THREE.Vector3(-world.size / 2, 0, -25),
    new THREE.Vector3(-100, 0, -18),
    new THREE.Vector3(-50, 0, -25),
    new THREE.Vector3(0, 0, -15),
    new THREE.Vector3(50, 0, -23),
    new THREE.Vector3(100, 0, -17),
    new THREE.Vector3(world.size / 2, 0, -25)
  ];
}

function createRiverRibbon(points, width, color, y = 0) {
  const vertices = [];
  const indices = [];

  for (let i = 0; i < points.length; i++) {
    const previous = points[Math.max(0, i - 1)];
    const next = points[Math.min(points.length - 1, i + 1)];

    const direction = new THREE.Vector3()
      .subVectors(next, previous)
      .normalize();

    const side = new THREE.Vector3(-direction.z, 0, direction.x);

    const left = points[i].clone().add(
      side.clone().multiplyScalar(width / 2)
    );

    const right = points[i].clone().sub(
      side.clone().multiplyScalar(width / 2)
    );

    left.y = y;
    right.y = y;

    vertices.push(
      left.x, left.y, left.z,
      right.x, right.y, right.z
    );

    if (i < points.length - 1) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;

      indices.push(a, b, c, b, d, c);
    }
  }

  const geometry = new THREE.BufferGeometry();

  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(vertices, 3)
  );

  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const material = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.25,
    metalness: 0.1,
    side: THREE.DoubleSide
  });

  const mesh = new THREE.Mesh(geometry, material);
  scene.add(mesh);
  riverObjects.push(mesh);

  return mesh;
}

function createRiver() {
  const points = riverPoints();

  createRiverRibbon(points, 19, 0x238fd0, -0.015);
  createRiverRibbon(points, 17, 0x43b7ed, 0.005);
}

// ============================================
// RIVER COLLISION
// ============================================

function distanceToSegment(point, start, end) {
  const dx = end.x - start.x;
  const dz = end.z - start.z;

  const lengthSquared = dx * dx + dz * dz;

  if (lengthSquared === 0) {
    return point.distanceTo(start);
  }

  const t = clamp(
    ((point.x - start.x) * dx + (point.z - start.z) * dz) / lengthSquared,
    0,
    1
  );

  const nearestX = start.x + t * dx;
  const nearestZ = start.z + t * dz;

  return Math.hypot(
    point.x - nearestX,
    point.z - nearestZ
  );
}

function riverDistance(position) {
  const points = riverPoints();
  let nearest = Infinity;

  for (let i = 0; i < points.length - 1; i++) {
    nearest = Math.min(
      nearest,
      distanceToSegment(position, points[i], points[i + 1])
    );
  }

  return nearest;
}

function isNearRiver(position) {
  return riverDistance(position) < 9;
}

// ============================================
// ROCKS
// ============================================

function createRocks() {
  const rockMaterial = createMaterial(0x777777);

  for (let i = 0; i < 55; i++) {
    const x = randomRange(-world.size / 2, world.size / 2);
    const z = randomRange(-world.size / 2, world.size / 2);

    if (Math.abs(z + 20) < 15) continue;

    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(randomRange(0.5, 1.8), 0),
      rockMaterial.clone()
    );

    rock.position.set(x, randomRange(0.3, 0.8), z);

    rock.rotation.set(
      randomRange(0, 1),
      randomRange(0, 6),
      randomRange(0, 1)
    );

    rock.scale.y = randomRange(0.6, 1.4);
    rock.castShadow = true;
    rock.receiveShadow = true;

    scene.add(rock);
    rocks.push(rock);
  }
}

// ============================================
// SUN
// ============================================

function createSun() {
  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(12, 24, 20),
    new THREE.MeshBasicMaterial({ color: 0xffe477 })
  );

  sun.position.set(-100, 85, -140);
  scene.add(sun);

  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(16, 20, 16),
    new THREE.MeshBasicMaterial({
      color: 0xffdf80,
      transparent: true,
      opacity: 0.2
    })
  );

  glow.position.copy(sun.position);
  scene.add(glow);
}

// ============================================
// CLOUDS
// ============================================

function createClouds() {
  for (let i = 0; i < 22; i++) {
    const cloud = new THREE.Group();

    const cloudMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 1
    });

    for (let j = 0; j < 5; j++) {
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(randomRange(2, 4), 12, 10),
        cloudMaterial
      );

      puff.position.set(
        j * 3 - 6,
        randomRange(-1, 1),
        randomRange(-1, 1)
      );

      cloud.add(puff);
    }

    cloud.position.set(
      randomRange(-world.size / 2, world.size / 2),
      randomRange(45, 75),
      randomRange(-world.size / 2, world.size / 2)
    );

    scene.add(cloud);
    clouds.push(cloud);
  }
}

// ============================================
// TREES
// ============================================

function createTrees() {
  const trunkMaterial = createMaterial(0x704323);

  const leafMaterials = [
    createMaterial(0x238b38),
    createMaterial(0x319c42),
    createMaterial(0x176c30)
  ];

  for (let i = 0; i < 100; i++) {
    const tree = new THREE.Group();

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.5, 3, 8),
      trunkMaterial
    );

    trunk.position.y = 1.5;
    trunk.castShadow = true;
    tree.add(trunk);

    const leaves = new THREE.Mesh(
      new THREE.ConeGeometry(
        randomRange(2, 3.5),
        randomRange(4, 6),
        8
      ),
      leafMaterials[Math.floor(Math.random() * leafMaterials.length)]
    );

    leaves.position.y = 4.5;
    leaves.castShadow = true;
    tree.add(leaves);

    const x = randomRange(-world.size / 2, world.size / 2);
    const z = randomRange(-world.size / 2, world.size / 2);

    if (Math.abs(z + 20) < 14) continue;
    if (Math.hypot(x, z) < 12) continue;

    tree.position.set(x, 0, z);

    scene.add(tree);
    trees.push(tree);
  }
}

// ============================================
// CHAT BUBBLE
// ============================================

function createChatBubble(message) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;

  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = "rgba(0,0,0,0.8)";
  drawRoundedRect(ctx, 8, 8, 496, 112, 24);
  ctx.fill();

  ctx.fillStyle = "white";
  ctx.font = "bold 30px Arial";
  ctx.textAlign = "center";
  ctx.fillText(String(message).slice(0, 45), 256, 75);

  const texture = new THREE.CanvasTexture(canvas);

  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texture,
      transparent: true
    })
  );

  sprite.scale.set(3.5, 0.9, 1);

  return sprite;
}

// ============================================
// CHAT SYSTEM
// ============================================

function createChatSystem() {
  const panel = document.getElementById("chatPanel");
  const messages = document.getElementById("chatMessages");
  const input = document.getElementById("chatInput");
  const send = document.getElementById("chatSend");

  if (!panel || !messages || !input || !send) {
    console.warn("Chat elements tidak ditemukan.");
    return;
  }

  chatContainer = panel;
  chatMessages = messages;

  function sendChat() {
    const message = input.value.trim();
    if (!message) return;

    addChatLine(username, message);

    if (multiplayer && typeof multiplayer.sendChat === "function") {
      try {
        multiplayer.sendChat(message);
      } catch (error) {
        console.warn("Gagal mengirim chat:", error);
      }
    }

    input.value = "";
  }

  send.onclick = sendChat;

  input.onkeydown = event => {
    if (event.key === "Enter") {
      event.preventDefault();
      sendChat();
    }
  };
}

function addChatLine(sender, message) {
  if (!chatMessages) return;

  const line = document.createElement("div");

  line.style.marginBottom = "3px";
  line.style.color = "white";
  line.style.textShadow = "1px 1px 2px black";

  const name = document.createElement("b");
  name.textContent = sender + ": ";

  const text = document.createElement("span");
  text.textContent = message;

  line.appendChild(name);
  line.appendChild(text);
  chatMessages.appendChild(line);

  while (chatMessages.children.length > 25) {
    chatMessages.removeChild(chatMessages.firstChild);
  }

  chatMessages.scrollTop = chatMessages.scrollHeight;

  if (player) {
    if (player.userData.chatBubble) {
      player.remove(player.userData.chatBubble);
    }

    const bubble = createChatBubble(message);

    if (bubble) {
      bubble.position.set(0, 4.1, 0);
      player.add(bubble);

      player.userData.chatBubble = bubble;
      player.userData.chatBubbleTimer = 4;
    }
  }
}

// ============================================
// HEALTH UI
// ============================================

function createHealthUI() {
  let container = document.getElementById("chibiGameInfo");

  if (!container) {
    container = document.createElement("div");
    container.id = "chibiGameInfo";

    const gameScreen = document.getElementById("gameScreen");
    if (gameScreen) gameScreen.appendChild(container);
  }

  container.innerHTML = `
    <div id="chibiHealthOuter">
      <div id="chibiHealthInner"></div>
    </div>

    <div id="chibiHealthText">HP: 100/100</div>

    <div id="chibiLevelText"
      style="color:white;font-size:11px;text-align:right;
      text-shadow:1px 2px 3px black;margin-top:3px">
      LEVEL 1
    </div>
  `;

  healthContainer = container;
  healthBar = document.getElementById("chibiHealthInner");

  updateHealthUI();
}

function updateHealthUI() {
  if (!healthContainer) return;

  if (healthBar) {
    healthBar.style.width =
      clamp((playerHealth / maxHealth) * 100, 0, 100) + "%";

    if (playerHealth > 60) {
      healthBar.style.background = "#27e66b";
    } else if (playerHealth > 30) {
      healthBar.style.background = "#ffd43b";
    } else {
      healthBar.style.background = "#ff3333";
    }
  }

  const text = document.getElementById("chibiHealthText");
  const level = document.getElementById("chibiLevelText");

  if (text) {
    text.textContent = `HP: ${Math.ceil(playerHealth)}/${maxHealth}`;
  }

  if (level) {
    level.textContent = `LEVEL ${playerLevel} | EXP ${playerEXP}`;
  }
}

// ============================================
// DAMAGE PLAYER
// ============================================

function damagePlayer(amount) {
  if (!gameRunning || playerHealth <= 0) return;

  if (isDefending && hasShield) {
    amount *= 0.25;
  }

  playerHealth = Math.max(0, playerHealth - amount);
  updateHealthUI();

  if (playerHealth <= 0) {
    playerHealth = 0;
    isPaused = true;

    setTimeout(() => {
      alert("Kamu kalah! Coba lagi.");

      playerHealth = maxHealth;

      if (player) {
        player.position.set(0, 0, 0);
      }

      updateHealthUI();
      isPaused = false;
    }, 100);
  }
}

// ============================================
// DEFEND BUTTON
// ============================================

function createDefendButton() {
  const gameScreen = document.getElementById("gameScreen");
  if (!gameScreen) return;

  let button = document.getElementById("defendButton");

  if (!button) {
    button = document.createElement("button");
    button.id = "defendButton";
    button.textContent = "DEF";
    gameScreen.appendChild(button);
  }

  const startDefend = event => {
    event.preventDefault();
    isDefending = true;
    defendTimer = 0.5;
  };

  const stopDefend = event => {
    event.preventDefault();
    isDefending = false;
  };

  button.onpointerdown = startDefend;
  button.onpointerup = stopDefend;
  button.onpointercancel = stopDefend;
  button.onpointerleave = stopDefend;
}

// ============================================
// CREATE CHIBI CHARACTER
// ============================================

function createChibi(name, color = "#3498db", isPlayer = false) {
  const character = new THREE.Group();

  const bodyMaterial = createMaterial(color);
  const headMaterial = createMaterial(customization.skin);
  const hairMaterial = createMaterial(customization.hair);
  const pantsMaterial = createMaterial(customization.pants);
  const eyeMaterial = createMaterial(customization.eyes);

  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.58, 20, 16),
    bodyMaterial
  );

  body.position.y = 1.15;
  body.scale.set(0.95, 1.1, 0.7);
  body.castShadow = true;
  character.add(body);

  const head = new THREE.Group();

  const headMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 24, 20),
    headMaterial
  );

  headMesh.castShadow = true;
  head.add(headMesh);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(
      0.70,
      20,
      16,
      0,
      Math.PI * 2,
      0,
      Math.PI / 2
    ),
    hairMaterial
  );

  hair.position.y = 0.12;
  hair.castShadow = true;
  head.add(hair);

  const eyeWhiteMaterial = createMaterial(0xffffff);

  const leftEyeWhite = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 12, 10),
    eyeWhiteMaterial
  );

  leftEyeWhite.position.set(-0.24, 0.02, 0.57);
  leftEyeWhite.scale.set(1, 1.2, 0.4);

  const rightEyeWhite = leftEyeWhite.clone();
  rightEyeWhite.position.x = 0.24;

  const leftEye = new THREE.Mesh(
    new THREE.SphereGeometry(0.065, 12, 10),
    eyeMaterial
  );

  leftEye.position.set(-0.24, 0.02, 0.62);

  const rightEye = leftEye.clone();
  rightEye.position.x = 0.24;

  head.add(leftEyeWhite, rightEyeWhite, leftEye, rightEye);

  const mouth = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 10, 8),
    createMaterial(0x9e4b4b)
  );

  mouth.scale.set(1.5, 0.5, 0.5);
  mouth.position.set(0, -0.22, 0.64);
  head.add(mouth);

  head.position.y = 2.05;
  character.add(head);

  const leftLeg = new THREE.Group();
  const rightLeg = new THREE.Group();

  const legMeshLeft = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.19, 0.55, 4, 8),
    pantsMaterial
  );

  legMeshLeft.position.y = -0.35;
  legMeshLeft.castShadow = true;

  const legMeshRight = legMeshLeft.clone();

  leftLeg.add(legMeshLeft);
  rightLeg.add(legMeshRight);

  leftLeg.position.set(-0.25, 0.68, 0);
  rightLeg.position.set(0.25, 0.68, 0);

  character.add(leftLeg, rightLeg);

  const leftArm = new THREE.Group();
  const rightArm = new THREE.Group();

  const armMeshLeft = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.16, 0.55, 4, 8),
    bodyMaterial
  );

  armMeshLeft.position.y = -0.30;
  armMeshLeft.castShadow = true;

  const armMeshRight = armMeshLeft.clone();

  leftArm.add(armMeshLeft);
  rightArm.add(armMeshRight);

  leftArm.position.set(-0.68, 1.55, 0);
  rightArm.position.set(0.68, 1.55, 0);

  character.add(leftArm, rightArm);

  const accessoryRoot = new THREE.Group();
  accessoryRoot.position.copy(head.position);
  character.add(accessoryRoot);

  const labelCanvas = document.createElement("canvas");
  labelCanvas.width = 512;
  labelCanvas.height = 100;

  const ctx = labelCanvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "rgba(0,0,0,0.65)";
    drawRoundedRect(ctx, 5, 5, 502, 90, 20);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 42px Arial";
    ctx.textAlign = "center";
    ctx.fillText(String(name).slice(0, 18), 256, 62);
  }

  const labelTexture = new THREE.CanvasTexture(labelCanvas);

  const label = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: labelTexture,
      transparent: true
    })
  );

  label.scale.set(2.8, 0.55, 1);
  label.position.y = 3.5;
  character.add(label);

  character.userData = {
    isPlayer,
    name,
    bodyMaterial,
    headMaterial,
    hairMaterial,
    pantsMaterial,
    eyeMaterials: [eyeMaterial],
    body,
    head,
    hair,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    accessoryRoot,
    nameLabel: label,
    chatBubble: null,
    chatBubbleTimer: 0,
    attackAnimation: 0,
    walkAnimation: 0
  };

  if (isPlayer) {
    playerBody = body;
    playerHead = head;
    playerRightArm = rightArm;
    playerLeftArm = leftArm;
    playerRightLeg = rightLeg;
    playerLeftLeg = leftLeg;
  }

  return character;
}

// ============================================
// SPAWN BOTS
// ============================================

function spawnBots(amount = 8) {
  bots.forEach(bot => {
    if (scene) scene.remove(bot);
  });

  bots = [];

  const botNames = [
    "Ninja",
    "Samurai",
    "Warrior",
    "Knight",
    "Shadow",
    "Dragon",
    "Hunter",
    "Ranger",
    "Wizard",
    "Guardian"
  ];

  const colors = [
    "#e74c3c",
    "#9b59b6",
    "#f39c12",
    "#16a085",
    "#34495e",
    "#e84393"
  ];

  for (let i = 0; i < amount; i++) {
    const bot = createChibi(
      botNames[i % botNames.length] + " " + (i + 1),
      colors[i % colors.length],
      false
    );

    bot.position.set(
      randomRange(-60, 60),
      0,
      randomRange(-60, 60)
    );

    bot.userData.botHealth = 100;
    bot.userData.botAttackCooldown = randomRange(0, 2);
    bot.userData.botDirection = randomRange(0, Math.PI * 2);
    bot.userData.botMoveTimer = randomRange(1, 4);

    scene.add(bot);
    bots.push(bot);
  }
}

// ============================================
// UPDATE BOTS
// ============================================

function updateBots(delta) {
  if (!player || !gameRunning) return;

  bots.forEach(bot => {
    if (bot.userData.botHealth <= 0) return;

    const dx = player.position.x - bot.position.x;
    const dz = player.position.z - bot.position.z;
    const distance = Math.sqrt(dx * dx + dz * dz);

    bot.userData.botAttackCooldown -= delta;
    bot.userData.botMoveTimer -= delta;

    if (distance < 12) {
      const direction = Math.atan2(dx, dz);
      bot.rotation.y = direction;

      if (distance > 2.2) {
        bot.position.x += Math.sin(direction) * delta * 2.2;
        bot.position.z += Math.cos(direction) * delta * 2.2;

        bot.userData.walkAnimation += delta * 8;

        const walk = Math.sin(bot.userData.walkAnimation) * 0.45;

        bot.userData.leftLeg.rotation.x = walk;
        bot.userData.rightLeg.rotation.x = -walk;
      } else if (bot.userData.botAttackCooldown <= 0) {
        bot.userData.botAttackCooldown = 1.5;
        bot.userData.rightArm.rotation.x = -1.4;
        damagePlayer(8);
      }
    } else {
      if (bot.userData.botMoveTimer <= 0) {
        bot.userData.botMoveTimer = randomRange(1, 4);
        bot.userData.botDirection = randomRange(0, Math.PI * 2);
      }

      const direction = bot.userData.botDirection;

      bot.position.x += Math.sin(direction) * delta;
      bot.position.z += Math.cos(direction) * delta;
      bot.rotation.y = direction;
    }

    bot.position.x = clamp(
      bot.position.x,
      -world.size / 2 + 3,
      world.size / 2 - 3
    );

    bot.position.z = clamp(
      bot.position.z,
      -world.size / 2 + 3,
      world.size / 2 - 3
    );
  });

  bots = bots.filter(bot => {
    if (bot.userData.botHealth <= 0) {
      scene.remove(bot);

      playerEXP += 10;
      coins += 5;

      if (playerEXP >= playerLevel * 100) {
        playerEXP = 0;
        playerLevel++;
        maxHealth += 10;
        playerHealth = maxHealth;

        addChatLine("SYSTEM", "LEVEL UP! Level " + playerLevel);
      }

      updateHealthUI();
      return false;
    }

    return true;
  });
}

// ============================================
// CREATE CONTROLS
// ============================================

function createControls() {
  const joystick = document.getElementById("joystick");
  const jumpButton = document.getElementById("jumpButton");
  const attackButton = document.getElementById("attackButton");
  const cameraButton = document.getElementById("cameraButton");

  joystickElement = joystick;

  if (joystick) {
    joystick.style.touchAction = "none";

    joystick.onpointerdown = event => {
      event.preventDefault();

      if (joystick.setPointerCapture) {
        joystick.setPointerCapture(event.pointerId);
      }

      updateJoystick(event);
    };

    joystick.onpointermove = event => {
      if (event.buttons || event.pressure > 0) {
        updateJoystick(event);
      }
    };

    joystick.onpointerup = () => {
      joystickX = 0;
      joystickY = 0;
      refreshMovementInput();

      const knob = document.getElementById("joystickKnob");

      if (knob) {
        knob.style.transform = "translate(0px, 0px)";
      }
    };

    joystick.onpointercancel = joystick.onpointerup;
  }

  function updateJoystick(event) {
    if (!joystick) return;

    const rect = joystick.getBoundingClientRect();

    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    let x = event.clientX - centerX;
    let y = event.clientY - centerY;

    const maxDistance = rect.width * 0.35;
    const distance = Math.sqrt(x * x + y * y);

    if (distance > maxDistance) {
      x = x / distance * maxDistance;
      y = y / distance * maxDistance;
    }

    joystickX = x / maxDistance;
    joystickY = -y / maxDistance;

    refreshMovementInput();

    const knob = document.getElementById("joystickKnob");

    if (knob) {
      knob.style.transform = `translate(${x}px, ${y}px)`;
    }
  }

  document.onkeydown = event => {
    if (event.target && (
      event.target.tagName === "INPUT" ||
      event.target.tagName === "TEXTAREA"
    )) return;

    if (event.key === "w" || event.key === "ArrowUp") keyboardY = 1;
    if (event.key === "s" || event.key === "ArrowDown") keyboardY = -1;
    if (event.key === "a" || event.key === "ArrowLeft") keyboardX = -1;
    if (event.key === "d" || event.key === "ArrowRight") keyboardX = 1;

    if (event.code === "Space") {
      event.preventDefault();
      jumpPlayer();
    }

    if (event.key === "f") attackPlayer();

    refreshMovementInput();
  };

  document.onkeyup = event => {
    if (event.key === "w" || event.key === "ArrowUp") keyboardY = 0;
    if (event.key === "s" || event.key === "ArrowDown") keyboardY = 0;
    if (event.key === "a" || event.key === "ArrowLeft") keyboardX = 0;
    if (event.key === "d" || event.key === "ArrowRight") keyboardX = 0;

    refreshMovementInput();
  };

  if (jumpButton) {
    jumpButton.onpointerdown = event => {
      event.preventDefault();
      jumpPlayer();
    };
  }

  if (attackButton) {
    attackButton.onpointerdown = event => {
      event.preventDefault();
      attackPlayer();
    };
  }

  if (cameraButton) {
    cameraButton.onclick = () => {
      cameraDistance = cameraDistance === 9 ? 15 : 9;
    };
  }

  let cameraPointer = null;
  let previousX = 0;
  let previousY = 0;

  const canvas = document.getElementById("gameCanvas");

  if (canvas) {
    canvas.onpointerdown = event => {
      cameraPointer = event.pointerId;
      previousX = event.clientX;
      previousY = event.clientY;
    };

    canvas.onpointermove = event => {
      if (cameraPointer !== event.pointerId) return;

      const dx = event.clientX - previousX;
      const dy = event.clientY - previousY;

      cameraYaw -= dx * 0.005;

      cameraPitch = clamp(
        cameraPitch + dy * 0.003,
        -0.1,
        1.1
      );

      previousX = event.clientX;
      previousY = event.clientY;
    };

    canvas.onpointerup = () => {
      cameraPointer = null;
    };

    canvas.onpointercancel = () => {
      cameraPointer = null;
    };
  }
}

// ============================================
// JUMP
// ============================================

function jumpPlayer() {
  if (!player || !gameRunning || isPaused) return;

  const now = Date.now();

  if (now - lastJumpPress < jumpDoubleTapTime) {
    saltoDuration = 1;
  }

  lastJumpPress = now;

  if (!isJumping) {
    isJumping = true;
    jumpVelocity = 8;
  }
}

// ============================================
// ATTACK
// ============================================

function attackPlayer() {
  if (!player || !gameRunning || isPaused || isAttacking) return;

  isAttacking = true;
  attackTimer = 0.45;

  player.userData.attackAnimation = 0.45;

  if (playerRightArm) {
    playerRightArm.rotation.x = -1.5;
  }

  if (swordModel) {
    swordModel.rotation.x = -1;
  }

  bots.forEach(bot => {
    if (bot.userData.botHealth <= 0) return;

    const distance = player.position.distanceTo(bot.position);

    if (distance < 3.5) {
      bot.userData.botHealth -= 35;

      bot.position.x += Math.sin(player.rotation.y) * 1.2;
      bot.position.z += Math.cos(player.rotation.y) * 1.2;
    }
  });
}

// ============================================
// UPDATE CAMERA
// ============================================

function updateCamera(delta) {
  if (!player || !camera) return;

  const targetX =
    player.position.x -
    Math.sin(cameraYaw) *
    cameraDistance *
    Math.cos(cameraPitch);

  const targetY =
    player.position.y +
    3 +
    Math.sin(cameraPitch) * cameraDistance;

  const targetZ =
    player.position.z -
    Math.cos(cameraYaw) *
    cameraDistance *
    Math.cos(cameraPitch);

  camera.position.lerp(
    new THREE.Vector3(targetX, targetY, targetZ),
    Math.min(delta * 5, 1)
  );

  camera.lookAt(
    player.position.x,
    player.position.y + 1.5,
    player.position.z
  );
}

// ============================================
// UPDATE GAME
// ============================================

function updateGame(delta) {
  if (!player || !gameRunning || isPaused) return;

  delta = Math.min(delta, 0.05);

  const moving =
    Math.abs(moveX) > 0.05 ||
    Math.abs(moveY) > 0.05;

  if (moving) {
    const forward = new THREE.Vector3(
      Math.sin(cameraYaw),
      0,
      Math.cos(cameraYaw)
    );

    const right = new THREE.Vector3(
      Math.cos(cameraYaw),
      0,
      -Math.sin(cameraYaw)
    );

    const direction = new THREE.Vector3();

    direction.addScaledVector(forward, moveY);
    direction.addScaledVector(right, moveX);
    direction.normalize();

    const speed = isSwimming ? 2.5 : movementSpeed;

    player.position.addScaledVector(direction, speed * delta);

    player.rotation.y = Math.atan2(direction.x, direction.z);

    player.userData.walkAnimation += delta * 10;

    const walk = Math.sin(player.userData.walkAnimation) * 0.55;

    if (playerLeftLeg) playerLeftLeg.rotation.x = walk;
    if (playerRightLeg) playerRightLeg.rotation.x = -walk;

    if (playerLeftArm) playerLeftArm.rotation.x = -walk * 0.7;

    if (playerRightArm && !isAttacking) {
      playerRightArm.rotation.x = walk * 0.7;
    }

    player.position.y += Math.sin(
      player.userData.walkAnimation * 2
    ) * 0.008;

  } else {
    if (playerLeftLeg) playerLeftLeg.rotation.x *= 0.8;
    if (playerRightLeg) playerRightLeg.rotation.x *= 0.8;
    if (playerLeftArm) playerLeftArm.rotation.x *= 0.8;

    if (playerRightArm && !isAttacking) {
      playerRightArm.rotation.x *= 0.8;
    }
  }

  player.position.x = clamp(
    player.position.x,
    -world.size / 2 + 2,
    world.size / 2 - 2
  );

  player.position.z = clamp(
    player.position.z,
    -world.size / 2 + 2,
    world.size / 2 - 2
  );

  isSwimming = isNearRiver(player.position);

  if (isJumping) {
    jumpVelocity += gravity * delta;
    player.position.y += jumpVelocity * delta;

    if (saltoDuration > 0) {
      player.rotation.x += delta * 14;
      saltoDuration -= delta;
    }

    if (player.position.y <= 0) {
      player.position.y = 0;
      jumpVelocity = 0;
      isJumping = false;
      player.rotation.x = 0;
      saltoDuration = 0;
    }
  }

  if (isSwimming && !isJumping) {
    player.position.y = -0.25;
    player.rotation.x = -0.1;
  } else if (!isJumping) {
    player.position.y = 0;
    player.rotation.x = 0;
  }

  if (isAttacking) {
    attackTimer -= delta;

    const progress = Math.max(0, attackTimer / 0.45);

    if (playerRightArm) {
      playerRightArm.rotation.x = -1.5 * progress;
    }

    if (swordModel) {
      swordModel.rotation.x = -progress;
    }

    if (attackTimer <= 0) {
      isAttacking = false;

      if (playerRightArm) {
        playerRightArm.rotation.x = 0;
      }

      if (swordModel) {
        swordModel.rotation.x = -0.2;
      }
    }
  }

  if (isDefending) {
    defendTimer -= delta;

    if (defendTimer <= 0) {
      isDefending = false;
    }
  }

  if (player.userData.chatBubbleTimer > 0) {
    player.userData.chatBubbleTimer -= delta;

    if (player.userData.chatBubbleTimer <= 0) {
      const bubble = player.userData.chatBubble;

      if (bubble) {
        player.remove(bubble);

        if (bubble.material.map) {
          bubble.material.map.dispose();
        }

        bubble.material.dispose();
        player.userData.chatBubble = null;
      }
    }
  }

  clouds.forEach(cloud => {
    cloud.position.x += delta * 1.5;

    if (cloud.position.x > world.size / 2 + 30) {
      cloud.position.x = -world.size / 2 - 30;
    }
  });

  updateBots(delta);
  updateCamera(delta);
  updateHealthUI();

  if (multiplayer && typeof multiplayer.update === "function") {
    try {
      multiplayer.update(delta);
    } catch (error) {
      console.warn("Multiplayer update error:", error);
    }
  }
}

// ============================================
// ANIMATION LOOP
// ============================================

function animate() {
  if (!gameRunning) {
    animationId = null;
    return;
  }

  animationId = requestAnimationFrame(animate);

  if (isPaused) return;

  const delta = clock ? clock.getDelta() : 0.016;

  try {
    updateGame(delta);

    if (renderer && scene && camera) {
      renderer.render(scene, camera);
    }
  } catch (error) {
    console.error("GAME LOOP ERROR:", error);
  }
}

// ============================================
// RESIZE
// ============================================

function resizeGame() {
  if (!camera || !renderer) return;

  const width = window.innerWidth;
  const height = window.innerHeight;

  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  renderer.setSize(width, height);
}

window.addEventListener("resize", resizeGame);

// ============================================
// STARTUP
// ============================================

function startGameUI() {
  try {
    installGameStyles();

    loadCustomization();
    initializeUsername();
    initializeMenu();

    const loading = document.getElementById("loadingScreen");
    if (loading) loading.style.display = "none";

    const usernameScreen = document.getElementById("usernameScreen");
    const menuScreen = document.getElementById("menuScreen");

    if (safeGet("chibi_username")) {
      if (usernameScreen) usernameScreen.style.display = "none";
      if (menuScreen) menuScreen.style.display = "flex";
    } else {
      if (usernameScreen) usernameScreen.style.display = "flex";
      if (menuScreen) menuScreen.style.display = "none";
    }

    // Muat multiplayer di latar belakang.
    // Jika gagal, menu utama tetap bisa digunakan.
    loadMultiplayerModules();

    console.log("CHIBI KINGDOM PVP UI READY");

  } catch (error) {
    console.error("STARTUP ERROR:", error);

    const loading = document.getElementById("loadingScreen");

    if (loading) {
      loading.innerHTML = `
        <h2>Gagal memuat game</h2>
        <p style="color:white">${escapeHTML(error.message)}</p>
        <button onclick="location.reload()">COBA LAGI</button>
      `;
    }
  }
}

// ============================================
// INITIALIZE
// ============================================

if (document.readyState === "loading") {
  document.addEventListener(
    "DOMContentLoaded",
    startGameUI,
    { once: true }
  );
} else {
  startGameUI();
}

// ============================================
// DEBUG
// ============================================

console.log("CHIBI KINGDOM PVP READY");
console.log("Three.js:", THREE.REVISION);