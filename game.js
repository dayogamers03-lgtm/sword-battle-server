import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
import { sb } from "./config.js";
import { MultiplayerClient } from "./multiplayer.js";

// ========================================
// CHIBI KINGDOM PVP - GAME ENGINE
// ========================================

console.log("CHIBI KINGDOM PVP STARTED");

// ========================================
// VARIABEL UTAMA
// ========================================

let scene, camera, renderer, player, animationId;
let multiplayer = null;
let username = localStorage.getItem("chibiUsername") || "Player";

let moveX = 0;
let moveY = 0;
let joystickX = 0;
let joystickY = 0;
let keyboardX = 0;
let keyboardY = 0;

let cameraYaw = 0;
let cameraPitch = 0.28;

let velocityY = 0;
let isJumping = false;
let attackTime = 0;
let lastJumpPress = 0;
let isSalto = false;
let saltoProgress = 0;

const jumpDoubleTapTime = 350;
const saltoDuration = 0.65;

let isPaused = false;
let isMultiplayerMode = false;
let clock = new THREE.Clock();

let coins = Number(localStorage.getItem("chibiCoins") || 500);
let inventory = JSON.parse(localStorage.getItem("chibiInventory") || '{"sword":true,"shield":false}');
let weaponType = "sword";
let hasShield = !!inventory.shield;
let isDefending = false;
let playerHealth = 100;
let maxHealth = 100;

const world = {
  size: 1000,
  speed: 12
};

const clouds = [];
const bots = [];
const chatBubbles = [];
const riverObjects = [];

let chatPanel;
let chatMessages;
let chatInput;
let chatSend;

// ========================================
// CUSTOM KARAKTER
// ========================================

const defaultCustomization = {
  body: "#2879d8",
  hands: "#ffd0a4",
  feet: "#252b39",

  accessories: {
    armor: "none",
    backpack: "none",
    mask: "none",
    hat: "none"
  },

  accessoryColors: {
    armor: "#d5d9e0",
    backpack: "#8b552d",
    mask: "#252b39",
    hat: "#e5b83e"
  }
};

let customization = JSON.parse(
  localStorage.getItem("chibiCustomization") || "null"
) || JSON.parse(JSON.stringify(defaultCustomization));

if (customization.accessories?.wings) {
  delete customization.accessories.wings;
}

customization.accessories ||= {};
customization.accessoryColors ||= {};

for (const type of ["armor", "backpack", "mask", "hat"]) {
  if (!customization.accessories[type]) {
    customization.accessories[type] = "none";
  }
}

let previewScene = null;
let previewCamera = null;
let previewRenderer = null;
let previewCharacter = null;
let previewAnimationId = null;

// ========================================
// TAMBAHAN STYLE HUD
// ========================================

function installGameStyles() {
  if (document.getElementById("chibiRuntimeStyles")) return;

  const style = document.createElement("style");
  style.id = "chibiRuntimeStyles";

  style.textContent = `
    #chatPanel {
      position: fixed !important;
      top: 12px !important;
      left: 12px !important;
      width: min(260px, 58vw) !important;
      max-height: 150px !important;
      z-index: 40 !important;
      background: rgba(15,30,48,.48) !important;
      border: 1px solid rgba(255,255,255,.18) !important;
      border-radius: 12px !important;
      padding: 7px !important;
      box-sizing: border-box !important;
    }

    #chatMessages {
      max-height: 55px !important;
      overflow-y: auto !important;
      color: white !important;
      font-size: 12px !important;
      text-shadow: 0 1px 3px #000 !important;
    }

    #chatInput {
      width: 100% !important;
      box-sizing: border-box !important;
      min-height: 34px !important;
    }

    #chatSend {
      width: 100% !important;
      min-height: 34px !important;
      margin-top: 5px !important;
    }

    #usernameScreen {
      background: transparent !important;
    }

    .chibi-health-ui {
      width: 100%;
      height: 7px;
      margin-top: 4px;
      border-radius: 10px;
      background: #252525;
      overflow: hidden;
    }

    .chibi-health-fill {
      height: 100%;
      width: 100%;
      background: #35e45c;
      border-radius: 10px;
    }

    #defendButton {
      position: fixed;
      right: 135px;
      bottom: 115px;
      width: 76px;
      height: 76px;
      border-radius: 50%;
      border: 4px solid #d7e9ff;
      color: white;
      background: #3479bd;
      font-weight: bold;
      z-index: 25;
      box-shadow: 0 4px 12px #0006;
      touch-action: none;
    }

    #defendButton:active {
      background: #174b82;
      transform: scale(.94);
    }

    #chibiGameInfo {
      position: fixed;
      top: 8px;
      right: 12px;
      z-index: 39;
      color: white;
      font-size: 12px;
      text-shadow: 0 1px 4px #000;
      pointer-events: none;
    }

    .chibi-chat-line {
      margin: 3px 0;
      overflow-wrap: anywhere;
    }
  `;

  document.head.appendChild(style);
}

installGameStyles();

// ========================================
// UI
// ========================================

const loadingScreen = document.getElementById("loadingScreen");
const usernameScreen = document.getElementById("usernameScreen");
const menuScreen = document.getElementById("menuScreen");
const gameScreen = document.getElementById("gameScreen");

if (loadingScreen) loadingScreen.hidden = true;

if (localStorage.getItem("chibiUsername")) {
  if (usernameScreen) usernameScreen.hidden = true;
  if (menuScreen) menuScreen.hidden = false;
} else {
  if (usernameScreen) usernameScreen.hidden = false;
  if (menuScreen) menuScreen.hidden = true;
}

// ========================================
// USERNAME
// ========================================

const startButton = document.getElementById("startButton");

if (startButton) {
  startButton.onclick = () => {
    const input = document.getElementById("usernameInput");
    const name = input?.value.trim() || "";

    if (name.length < 3) {
      alert("Username minimal 3 karakter!");
      return;
    }

    if (name.length > 16) {
      alert("Username maksimal 16 karakter!");
      return;
    }

    username = name;
    localStorage.setItem("chibiUsername", username);

    if (usernameScreen) usernameScreen.hidden = true;
    if (menuScreen) menuScreen.hidden = false;
  };
}

// ========================================
// UPDATE INPUT
// ========================================

function refreshMovementInput() {
  moveX = THREE.MathUtils.clamp(joystickX + keyboardX, -1, 1);
  moveY = THREE.MathUtils.clamp(joystickY + keyboardY, -1, 1);
}

// ========================================
// SENJATA KARAKTER
// ========================================

function createSword(character) {
  const hand = character.userData.rightArm;
  if (!hand) return;

  const sword = new THREE.Group();

  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.85, 0.045),
    new THREE.MeshStandardMaterial({
      color: 0xdceaff,
      metalness: 0.85,
      roughness: 0.2
    })
  );

  blade.position.y = -0.9;
  sword.add(blade);

  const guard = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.09, 0.12),
    new THREE.MeshStandardMaterial({
      color: 0xd69b32,
      metalness: 0.7
    })
  );

  guard.position.y = -0.48;
  sword.add(guard);

  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.35, 8),
    new THREE.MeshStandardMaterial({ color: 0x59351d })
  );

  handle.position.y = -0.27;
  sword.add(handle);

  sword.rotation.x = -0.25;
  sword.position.set(0, -0.45, 0.1);

  hand.add(sword);
  character.userData.sword = sword;
}

function createShield(character) {
  const hand = character.userData.leftArm;
  if (!hand) return;

  const shield = new THREE.Group();

  const plate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 0.13, 8),
    new THREE.MeshStandardMaterial({
      color: 0x3679bd,
      metalness: 0.55,
      roughness: 0.35
    })
  );

  plate.rotation.x = Math.PI / 2;
  shield.add(plate);

  const center = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 12, 12),
    new THREE.MeshStandardMaterial({
      color: 0xffd45b,
      metalness: 0.7
    })
  );

  center.position.z = 0.09;
  shield.add(center);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.39, 0.045, 8, 24),
    new THREE.MeshStandardMaterial({
      color: 0xd8e5f2,
      metalness: 0.8
    })
  );

  rim.position.z = 0.07;
  shield.add(rim);

  shield.position.set(0, -0.38, 0.18);
  shield.rotation.x = -0.1;

  hand.add(shield);
  character.userData.shield = shield;
}

function equipCharacter(character) {
  if (!character) return;

  if (character.userData.sword) {
    character.userData.sword.visible = weaponType === "sword";
  }

  if (character.userData.shield) {
    character.userData.shield.visible =
      hasShield && character === player;
  }
}

// ========================================
// SISTEM AKSESORI
// ========================================

function addAccessory(character, type, model, color) {
  const root = character.userData.accessoryRoot;
  if (!root || model === "none") return;

  const group = new THREE.Group();

  const material = new THREE.MeshStandardMaterial({
    color: color || "#d5d9e0",
    roughness: 0.5,
    metalness: type === "armor" ? 0.55 : 0.12
  });

  const dark = new THREE.MeshStandardMaterial({
    color: 0x20232b,
    roughness: 0.8
  });

  const gold = new THREE.MeshStandardMaterial({
    color: 0xffd34e,
    metalness: 0.7,
    roughness: 0.25
  });

  function mesh(geometry, mat, x, y, z, sx = 1, sy = 1, sz = 1) {
    const obj = new THREE.Mesh(geometry, mat);
    obj.position.set(x, y, z);
    obj.scale.set(sx, sy, sz);
    obj.castShadow = true;
    obj.receiveShadow = true;
    group.add(obj);
    return obj;
  }

  // ========================================
  // ARMOR LENGKAP
  // ========================================

  if (type === "armor") {
    const armorMat = model === "gold" ? gold : material;

    // Pelindung dada
    mesh(
      new THREE.CapsuleGeometry(0.53, 0.55, 4, 12),
      armorMat,
      0,
      -0.1,
      0.39,
      1.02,
      0.9,
      0.55
    );

    // Pelat dada depan
    mesh(
      new THREE.BoxGeometry(0.72, 0.48, 0.12),
      armorMat,
      0,
      -0.08,
      0.65
    );

    // Pelindung bahu
    for (const side of [-1, 1]) {
      mesh(
        new THREE.SphereGeometry(0.3, 14, 12),
        armorMat,
        side * 0.62,
        0.25,
        0.08,
        1.15,
        0.8,
        1
      );

      // Pelindung lengan
      mesh(
        new THREE.CapsuleGeometry(0.19, 0.28, 4, 8),
        armorMat,
        side * 0.7,
        -0.35,
        0.1,
        1,
        1,
        1
      );

      // Pelindung sisi badan
      mesh(
        new THREE.BoxGeometry(0.13, 0.5, 0.3),
        armorMat,
        side * 0.48,
        -0.45,
        0.2
      );
    }

    // Sabuk
    mesh(
      new THREE.BoxGeometry(0.85, 0.13, 0.48),
      dark,
      0,
      -0.62,
      0.12
    );

    mesh(
      new THREE.BoxGeometry(0.18, 0.18, 0.08),
      gold,
      0,
      -0.62,
      0.38
    );

    // Hiasan berbeda
    if (model === "knight" || model === "royal") {
      mesh(
        new THREE.BoxGeometry(0.12, 0.55, 0.06),
        gold,
        0,
        -0.05,
        0.73
      );

      mesh(
        new THREE.SphereGeometry(0.1, 10, 10),
        gold,
        0,
        0.28,
        0.72
      );
    }

    if (model === "samurai") {
      for (let i = 0; i < 3; i++) {
        mesh(
          new THREE.BoxGeometry(0.8, 0.08, 0.12),
          dark,
          0,
          -0.3 - i * 0.13,
          0.7
        );
      }
    }
  }

  // ========================================
  // TAS
  // ========================================

  if (type === "backpack") {
    const size = model === "small" ? 0.5 : 0.75;

    mesh(
      new THREE.BoxGeometry(size, size * 1.2, 0.32),
      material,
      0,
      -0.05,
      -0.48
    );

    mesh(
      new THREE.BoxGeometry(size * 0.65, 0.18, 0.08),
      gold,
      0,
      -0.05,
      -0.66
    );

    if (model === "adventure" || model === "royal") {
      mesh(
        new THREE.SphereGeometry(0.18, 12, 12),
        gold,
        0,
        0.4,
        -0.5
      );
    }

    if (model === "school") {
      mesh(
        new THREE.BoxGeometry(0.35, 0.22, 0.08),
        dark,
        0,
        -0.2,
        -0.67
      );
    }
  }

  // ========================================
  // TOPENG
  // ========================================

  if (type === "mask") {
    const faceY = 1.14;
    const faceZ = 0.66;

    mesh(
      new THREE.SphereGeometry(0.48, 20, 18),
      material,
      0,
      faceY,
      faceZ,
      1.05,
      1.1,
      0.42
    );

    for (const side of [-1, 1]) {
      mesh(
        new THREE.SphereGeometry(0.11, 12, 10),
        dark,
        side * 0.2,
        faceY + 0.12,
        faceZ + 0.18
      );
    }

    if (model === "skull") {
      mesh(
        new THREE.BoxGeometry(0.32, 0.12, 0.07),
        dark,
        0,
        faceY - 0.25,
        faceZ + 0.17
      );
    }

    if (model === "demon") {
      for (const side of [-1, 1]) {
        const horn = mesh(
          new THREE.ConeGeometry(0.13, 0.55, 8),
          gold,
          side * 0.32,
          faceY + 0.55,
          faceZ - 0.02
        );
        horn.rotation.z = side * -0.35;
      }
    }

    if (model === "ninja") {
      mesh(
        new THREE.BoxGeometry(0.55, 0.11, 0.08),
        dark,
        0,
        faceY + 0.12,
        faceZ + 0.2
      );
    }

    if (model === "fox") {
      for (const side of [-1, 1]) {
        const ear = mesh(
          new THREE.ConeGeometry(0.14, 0.35, 4),
          material,
          side * 0.32,
          faceY + 0.48,
          faceZ
        );
        ear.rotation.z = side * -0.25;
      }
    }
  }

  // ========================================
  // TOPI - PILIHAN LEBIH BANYAK
  // ========================================

  if (type === "hat") {
    const brim = (radius, y = 1.8) => {
      mesh(
        new THREE.CylinderGeometry(radius, radius, 0.1, 24),
        material,
        0,
        y,
        0
      );
    };

    if (model === "crown") {
      brim(0.55);
      mesh(
        new THREE.CylinderGeometry(0.35, 0.48, 0.35, 8),
        material,
        0,
        2.02,
        0
      );
      for (let i = 0; i < 5; i++) {
        mesh(
          new THREE.SphereGeometry(0.09, 8, 8),
          gold,
          -0.3 + i * 0.15,
          2.25,
          0
        );
      }
    }

    if (model === "wizard") {
      brim(0.55);
      mesh(
        new THREE.ConeGeometry(0.4, 0.85, 12),
        material,
        0,
        2.25,
        0
      );
      mesh(
        new THREE.TorusGeometry(0.3, 0.035, 8, 20),
        gold,
        0,
        2.05,
        0
      );
    }

    if (model === "cowboy") {
      brim(0.75);
      mesh(
        new THREE.CylinderGeometry(0.3, 0.35, 0.35, 12),
        material,
        0,
        2.02,
        0
      );
    }

    if (model === "helmet") {
      mesh(
        new THREE.SphereGeometry(0.55, 20, 16, 0, Math.PI * 2, 0, Math.PI / 2),
        material,
        0,
        1.78,
        0
      );
      brim(0.56, 1.83);
    }

    if (model === "viking") {
      brim(0.53);
      mesh(
        new THREE.SphereGeometry(0.52, 16, 12),
        material,
        0,
        1.95,
        0,
        1,
        0.65,
        1
      );

      for (const side of [-1, 1]) {
        const horn = mesh(
          new THREE.ConeGeometry(0.12, 0.55, 8),
          gold,
          side * 0.43,
          2.15,
          0
        );
        horn.rotation.z = side * -0.6;
      }
    }

    if (model === "pirate") {
      brim(0.62);
      mesh(
        new THREE.SphereGeometry(0.45, 16, 12),
        material,
        0,
        1.95,
        0,
        1.2,
        0.35,
        0.8
      );
        mesh(
          new THREE.BoxGeometry(0.35, 0.12, 0.08),
          dark,
          0,
          1.95,
          0.4
        );
    }

    if (model === "cap") {
      mesh(
        new THREE.SphereGeometry(0.5, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        material,
        0,
        1.82,
        0
      );
      mesh(
        new THREE.BoxGeometry(0.65, 0.07, 0.35),
        material,
        0,
        1.83,
        0.4
      );
    }

    if (model === "beret") {
      mesh(
        new THREE.SphereGeometry(0.52, 18, 12),
        material,
        0,
        1.9,
        0,
        1.1,
        0.35,
        1
      );
    }

    if (model === "halo") {
      const halo = mesh(
        new THREE.TorusGeometry(0.42, 0.055, 10, 32),
        gold,
        0,
        2.05,
        0
      );
      halo.rotation.x = Math.PI / 2;
    }

    if (model === "straw") {
      brim(0.72);
      mesh(
        new THREE.CylinderGeometry(0.3, 0.35, 0.25, 16),
        material,
        0,
        1.98,
        0
      );
      mesh(
        new THREE.TorusGeometry(0.35, 0.035, 8, 20),
        gold,
        0,
        1.94,
        0
      );
    }

    if (model === "royal") {
      brim(0.55);
      mesh(
        new THREE.ConeGeometry(0.4, 0.7, 6),
        material,
        0,
        2.15,
        0
      );
      mesh(
        new THREE.SphereGeometry(0.12, 12, 12),
        gold,
        0,
        2.52,
        0
      );
    }

    if (model === " samurai") {
      brim(0.65);
      mesh(
        new THREE.CylinderGeometry(0.35, 0.4, 0.2, 8),
        material,
        0,
        1.98,
        0
      );
    }
  }

  root.add(group);
}

// ========================================
// CUSTOM KARAKTER
// ========================================

function applyCustomization(character) {
  if (!character?.userData?.accessoryRoot) return;

  const data = character.userData;

  data.bodyMaterial.color.set(customization.body);
  data.armMaterial.color.set(customization.body);
  data.handMaterial.color.set(customization.hands);
  data.legMaterial.color.set(customization.feet);

  data.accessoryRoot.clear();

  for (const type of ["armor", "backpack", "mask", "hat"]) {
    addAccessory(
      character,
      type,
      customization.accessories[type],
      customization.accessoryColors[type]
    );
  }
}

function saveCustomization() {
  localStorage.setItem(
    "chibiCustomization",
    JSON.stringify(customization)
  );
}

// ========================================
// LAYAR CUSTOM
// ========================================

function openCustomization(content) {
  content.innerHTML = `
    <div class="custom-layout">
      <div class="custom-preview">
        <canvas id="customPreviewCanvas"></canvas>
        <div class="custom-preview-label">PREVIEW KARAKTER</div>
      </div>

      <div class="custom-section">
        <h3>AKSESORI</h3>
        <div id="accessoryOptions"></div>
      </div>

      <div class="custom-section">
        <h3>WARNA KARAKTER</h3>
        <div class="custom-colors">
          <label class="custom-color-item">Badan
            <input type="color" id="bodyColor">
          </label>
          <label class="custom-color-item">Tangan
            <input type="color" id="handsColor">
          </label>
          <label class="custom-color-item">Kaki
            <input type="color" id="feetColor">
          </label>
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
    armor: {
      title: "Armor",
      options: {
        none: "Tanpa Armor",
        iron: "Armor Besi",
        gold: "Armor Emas",
        knight: "Armor Ksatria",
        samurai: "Armor Samurai",
        royal: "Armor Kerajaan",
        dark: "Armor Gelap",
        silver: "Armor Perak",
        warrior: "Armor Prajurit"
      }
    },

    backpack: {
      title: "Tas",
      options: {
        none: "Tanpa Tas",
        small: "Tas Kecil",
        adventure: "Tas Petualang",
        royal: "Tas Kerajaan",
        school: "Tas Sekolah"
      }
    },

    mask: {
      title: "Topeng",
      options: {
        none: "Tanpa Topeng",
        ninja: "Topeng Ninja",
        skull: "Topeng Tengkorak",
        royal: "Topeng Raja",
        demon: "Topeng Iblis",
        fox: "Topeng Rubah"
      }
    },

    hat: {
      title: "Topi",
      options: {
        none: "Tanpa Topi",
        crown: "Mahkota",
        wizard: "Topi Penyihir",
        cowboy: "Topi Koboi",
        helmet: "Helm",
        viking: "Helm Viking",
        pirate: "Topi Bajak Laut",
        cap: "Topi Baseball",
        beret: "Baret",
        halo: "Halo",
        straw: "Topi Jerami",
        royal: "Topi Kerajaan"
      }
    }
  };

  const optionBox = document.getElementById("accessoryOptions");

  function refreshPreview() {
    if (previewCharacter) applyCustomization(previewCharacter);

    document.querySelectorAll(".custom-option").forEach(button => {
      const type = button.dataset.type;
      const model = button.dataset.model;

      button.classList.toggle(
        "selected",
        customization.accessories[type] === model
      );
    });
  }

  for (const [type, category] of Object.entries(categories)) {
    const heading = document.createElement("h3");
    heading.textContent = category.title;
    heading.style.marginTop = "15px";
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

  const bodyColor = document.getElementById("bodyColor");
  const handsColor = document.getElementById("handsColor");
  const feetColor = document.getElementById("feetColor");

  bodyColor.value = customization.body;
  handsColor.value = customization.hands;
  feetColor.value = customization.feet;

  bodyColor.oninput = () => {
    customization.body = bodyColor.value;
    refreshPreview();
  };

  handsColor.oninput = () => {
    customization.hands = handsColor.value;
    refreshPreview();
  };

  feetColor.oninput = () => {
    customization.feet = feetColor.value;
    refreshPreview();
  };

  const colorBox = document.getElementById("accessoryColors");

  for (const [type, category] of Object.entries(categories)) {
    const label = document.createElement("label");
    label.className = "custom-color-item";
    label.textContent = category.title;

    const input = document.createElement("input");
    input.type = "color";
    input.value = customization.accessoryColors[type] || "#d5d9e0";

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

    alert("Custom karakter berhasil disimpan!");
  };

  document.getElementById("resetCustomButton").onclick = () => {
    customization = JSON.parse(JSON.stringify(defaultCustomization));
    saveCustomization();
    openCustomization(content);
  };

  refreshPreview();
}

// ========================================
// PREVIEW CUSTOM
// ========================================

function stopCustomPreview() {
  if (previewAnimationId) {
    cancelAnimationFrame(previewAnimationId);
    previewAnimationId = null;
  }

  if (previewRenderer) {
    previewRenderer.dispose();
    previewRenderer.domElement.remove();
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

  previewRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  previewRenderer.setSize(width, height);
  previewRenderer.outputColorSpace = THREE.SRGBColorSpace;

  previewScene.add(new THREE.HemisphereLight(0xffffff, 0x40516a, 2));

  const sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.position.set(4, 8, 5);
  previewScene.add(sun);

  previewCharacter = createChibi(username);
  previewScene.add(previewCharacter);

  let dragging = false;
  let lastX = 0;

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

    if (!dragging) previewCharacter.rotation.y += 0.003;

    previewRenderer.render(previewScene, previewCamera);
    previewAnimationId = requestAnimationFrame(renderPreview);
  }

  renderPreview();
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

    document.getElementById("joinWorldButton").onclick = async () => {
      feature.hidden = true;
      menuScreen.hidden = true;
      gameScreen.hidden = false;

      isMultiplayerMode = true;

      if (!renderer) {
        initGame();
      } else {
        isPaused = false;
        document.getElementById("pauseMenu").hidden = true;
        clock.start();
        animate();
      }

      try {
        const joined = await multiplayer.connect();

        if (!joined) {
          alert("Server penuh! Maksimal 20 pemain.");
          gameScreen.hidden = true;
          feature.hidden = false;
        }
      } catch (error) {
        console.error("Multiplayer error:", error);
        alert("Gagal terhubung ke server.");
        gameScreen.hidden = true;
        feature.hidden = false;
      }
    };

    feature.hidden = false;
    menuScreen.hidden = true;
    return;
  }

  if (name === "PERTEMANAN") {
    content.innerHTML = `
      <h3>CARI TEMAN</h3>
      <input id="friendSearch" placeholder="Masukkan username">
      <button id="searchFriendButton">CARI PEMAIN</button>
      <h3>DAFTAR TEMAN</h3>
      <p>Belum ada teman.</p>
    `;
  }

  if (name === "SHOP") {
    content.innerHTML = `
      <h3>SHOP SENJATA</h3>
      <h3 id="shopCoins">KOIN: ${coins}</h3>

      <p>Pedang - Gratis</p>
      <button id="equipSwordButton">GUNAKAN PEDANG</button>

      <p>Perisai - 250 koin</p>
      <button id="buyShieldButton">${hasShield ? "SUDAH DIMILIKI" : "BELI PERISAI"}</button>

      <p>Sabit - 200 koin</p>
      <button id="buyScytheButton" ${coins < 200 ? "disabled" : ""}>BELI SABIT</button>

      <p>Busur - 150 koin</p>
      <button id="buyBowButton" ${coins < 150 ? "disabled" : ""}>BELI BUSUR</button>
    `;

    document.getElementById("equipSwordButton").onclick = () => {
      weaponType = "sword";
      alert("Pedang digunakan!");
      if (player) equipCharacter(player);
    };

    document.getElementById("buyShieldButton").onclick = () => {
      if (hasShield) {
        alert("Kamu sudah memiliki perisai.");
        return;
      }

      if (coins < 250) {
        alert("Koin tidak cukup!");
        return;
      }

      coins -= 250;
      hasShield = true;
      inventory.shield = true;

      localStorage.setItem("chibiCoins", coins);
      localStorage.setItem("chibiInventory", JSON.stringify(inventory));

      if (player) {
        createShield(player);
        equipCharacter(player);
      }

      openFeature("SHOP");
    };

    document.getElementById("buyScytheButton").onclick = () => {
      if (coins < 200) return alert("Koin tidak cukup!");
      coins -= 200;
      weaponType = "scythe";
      localStorage.setItem("chibiCoins", coins);
      alert("Sabit dibeli! Sistem model sabit akan ditambahkan berikutnya.");
      openFeature("SHOP");
    };

    document.getElementById("buyBowButton").onclick = () => {
      if (coins < 150) return alert("Koin tidak cukup!");
      coins -= 150;
      weaponType = "bow";
      localStorage.setItem("chibiCoins", coins);
      alert("Busur dibeli! Sistem model busur akan ditambahkan berikutnya.");
      openFeature("SHOP");
    };
  }

  if (name === "CUSTOM KARAKTER") {
    feature.hidden = false;
    openCustomization(content);
  }

  if (name === "STATISTIK") {
    content.innerHTML = `
      <h3>LEVEL 1</h3>
      <p>EXP: 0</p>
      <p>KOIN: ${coins}</p>
      <p>KEMENANGAN: 0</p>
    `;
  }

  feature.hidden = false;
  menuScreen.hidden = true;
}

// ========================================
// TOMBOL MENU
// ========================================

document.getElementById("serverButton").onclick = () => {
  openFeature("MULTIPLAYER");
};

document.getElementById("friendsButton").onclick = () => {
  openFeature("PERTEMANAN");
};

document.getElementById("shopButton").onclick = () => {
  openFeature("SHOP");
};

document.getElementById("customButton").onclick = () => {
  openFeature("CUSTOM KARAKTER");
};

document.getElementById("statsButton").onclick = () => {
  openFeature("STATISTIK");
};

// ========================================
// MAIN SEKARANG - MODE AI
// ========================================

document.getElementById("playButton").onclick = () => {
  isMultiplayerMode = false;

  menuScreen.hidden = true;
  gameScreen.hidden = false;

  if (!renderer) {
    initGame();
  } else {
    isPaused = false;
    document.getElementById("pauseMenu").hidden = true;
    clock.start();
    animate();
  }

  spawnBots();
};

// ========================================
// KEMBALI
// ========================================

document.getElementById("featureBackButton").onclick = () => {
  stopCustomPreview();

  document.getElementById("featureScreen").hidden = true;
  document.getElementById("menuScreen").hidden = false;
};

// ========================================
// PAUSE
// ========================================

document.getElementById("pauseButton").onclick = () => {
  isPaused = true;
  document.getElementById("pauseMenu").hidden = false;
};

document.getElementById("resumeButton").onclick = () => {
  isPaused = false;
  document.getElementById("pauseMenu").hidden = true;
};

document.getElementById("homeButton").onclick = async () => {
  isPaused = true;
  document.getElementById("pauseMenu").hidden = true;

  if (multiplayer && isMultiplayerMode) {
    try {
      await multiplayer.disconnect();
    } catch (error) {
      console.error("Gagal keluar server:", error);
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
// INISIALISASI GAME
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

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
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
  createRiver();
  createRocks();
  createSun();
  createClouds();
  createTrees();

  player = createChibi(username);
  scene.add(player);

  // Senjata awal
  weaponType = "sword";
  createSword(player);

  if (hasShield) createShield(player);

  equipCharacter(player);

  multiplayer = new MultiplayerClient({
    sb,
    username,
    roomId: "world-1",

    createRemotePlayer: data => {
      const remote = createChibi(data.username || "Player");
      scene.add(remote);
      return remote;
    },

    getState: () => ({
      position: {
        x: player.position.x,
        y: player.position.y,
        z: player.position.z
      },
      rotation: player.rotation.y,
      moving: Math.abs(moveX) > 0.05 || Math.abs(moveY) > 0.05,
      attacking: attackTime > 0
    }),

    onPlayersChange: players => {
      console.log("Pemain di server:", players.length + 1);
    },

    onConnectionChange: status => {
      console.log("Status server:", status);
    },

    onError: error => {
      console.error("Multiplayer:", error);
    }
  });

  camera.position.set(0, 5, 9);
  updateCamera();

  createControls();
  createChatSystem();
  createDefendButton();
  createHealthUI();

  window.addEventListener("resize", resizeGame);

  clock.start();
  animate();
}

// ========================================
// TANAH
// ========================================

function createGround() {
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(world.size, world.size),
    new THREE.MeshStandardMaterial({
      color: 0x579c45,
      roughness: 1
    })
  );

  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.05;
  ground.receiveShadow = true;
  scene.add(ground);

  const grassColors = [
    0x68ad4b,
    0x478d3c,
    0x78b957,
    0x559b43
  ];

  for (let i = 0; i < 350; i++) {
    const patch = new THREE.Mesh(
      new THREE.CircleGeometry(2 + Math.random() * 5, 8),
      new THREE.MeshStandardMaterial({
        color: grassColors[Math.floor(Math.random() * grassColors.length)],
        roughness: 1
      })
    );

    patch.rotation.x = -Math.PI / 2;
    patch.position.set(
      Math.random() * 800 - 400,
      0.005,
      Math.random() * 800 - 400
    );

    scene.add(patch);
  }
}

// ========================================
// DATA SUNGAI
// ========================================

const riverPoints = [
  [-360, -100],
  [-250, -55],
  [-150, -100],
  [-40, -40],
  [70, -80],
  [180, -20],
  [300, -70],
  [390, -20]
];

// ========================================
// GEOMETRI SUNGAI STABIL
// ========================================

function createRiverRibbon(width, height, color, opacity = 1) {
  const vertices = [];
  const indices = [];

  const points = [];

  for (let i = 0; i < riverPoints.length - 1; i++) {
    const a = riverPoints[i];
    const b = riverPoints[i + 1];

    const distance = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const steps = Math.max(8, Math.ceil(distance / 8));

    for (let j = 0; j < steps; j++) {
      const t = j / steps;

      points.push([
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t
      ]);
    }
  }

  points.push(riverPoints[riverPoints.length - 1]);

  for (let i = 0; i < points.length; i++) {
    const before = points[Math.max(0, i - 1)];
    const after = points[Math.min(points.length - 1, i + 1)];

    const dx = after[0] - before[0];
    const dz = after[1] - before[1];
    const len = Math.hypot(dx, dz) || 1;

    const nx = -dz / len;
    const nz = dx / len;

    const p = points[i];

    vertices.push(
      p[0] + nx * width,
      height,
      p[1] + nz * width
    );

    vertices.push(
      p[0] - nx * width,
      height,
      p[1] - nz * width
    );

    if (i < points.length - 1) {
      const n = i * 2;

      indices.push(
        n, n + 1, n + 2,
        n + 1, n + 3, n + 2
      );
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(vertices, 3)
  );
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({
      color,
      roughness: color === 0x27aee8 ? 0.18 : 1,
      metalness: color === 0x27aee8 ? 0.12 : 0,
      transparent: opacity < 1,
      opacity,
      side: THREE.DoubleSide
    })
  );

  mesh.receiveShadow = true;
  scene.add(mesh);

  return mesh;
}

function createRiver() {
  // Tepian pasir di bawah air
  createRiverRibbon(12, 0.005, 0xc9b477);

  // Air berada di atas pasir dan tidak memakai material transparan
  // agar warna tanah tidak terlihat menembus air.
  const water = createRiverRibbon(8, 0.045, 0x27aee8, 1);
  water.userData.isWater = true;

  // Garis gelombang
  const waveMaterial = new THREE.MeshBasicMaterial({
    color: 0xb8f2ff,
    transparent: true,
    opacity: 0.65
  });

  for (let i = 0; i < 45; i++) {
    const wave = new THREE.Mesh(
      new THREE.BoxGeometry(1.5 + Math.random() * 2, 0.015, 0.06),
      waveMaterial
    );

    const index = Math.floor(Math.random() * (riverPoints.length - 1));
    const a = riverPoints[index];
    const b = riverPoints[index + 1];
    const t = Math.random();

    wave.position.set(
      a[0] + (b[0] - a[0]) * t,
      0.065,
      a[1] + (b[1] - a[1]) * t
    );

    wave.rotation.y = Math.atan2(b[1] - a[1], b[0] - a[0]);

    scene.add(wave);
    riverObjects.push(wave);
  }
}

// ========================================
// CEK JARAK SUNGAI
// ========================================

function distanceToSegment(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const lengthSquared = dx * dx + dz * dz;

  if (lengthSquared === 0) return Math.hypot(px - ax, pz - az);

  let t = (
    (px - ax) * dx +
    (pz - az) * dz
  ) / lengthSquared;

  t = THREE.MathUtils.clamp(t, 0, 1);

  const nearestX = ax + t * dx;
  const nearestZ = az + t * dz;

  return Math.hypot(px - nearestX, pz - nearestZ);
}

function riverDistance(x, z) {
  let nearest = Infinity;

  for (let i = 0; i < riverPoints.length - 1; i++) {
    const a = riverPoints[i];
    const b = riverPoints[i + 1];

    nearest = Math.min(
      nearest,
      distanceToSegment(x, z, a[0], a[1], b[0], b[1])
    );
  }

  return nearest;
}

function isNearRiver(x, z, distance = 16) {
  return riverDistance(x, z) < distance;
}

function isSwimming() {
  return !!player && riverDistance(player.position.x, player.position.z) < 7.5;
}

// ========================================
// BATU
// ========================================

function createRocks() {
  const rockColors = [0x777b80, 0x92969a, 0x62676d, 0xa09b8c];

  for (let i = 0; i < 180; i++) {
    const x = Math.random() * 760 - 380;
    const z = Math.random() * 760 - 380;

    if (Math.hypot(x, z) < 15) continue;
    if (isNearRiver(x, z, 17)) continue;

    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.5 + Math.random() * 2, 0),
      new THREE.MeshStandardMaterial({
        color: rockColors[Math.floor(Math.random() * rockColors.length)],
        roughness: 1
      })
    );

    rock.position.set(x, 0.35, z);
    rock.scale.set(
      0.8 + Math.random(),
      0.5 + Math.random() * 0.8,
      0.8 + Math.random()
    );

    rock.rotation.set(
      Math.random(),
      Math.random() * Math.PI,
      Math.random()
    );

    rock.castShadow = true;
    rock.receiveShadow = true;
    scene.add(rock);
  }
}

// ========================================
// MATAHARI
// ========================================

function createSun() {
  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(13, 32, 32),
    new THREE.MeshBasicMaterial({ color: 0xffe58a })
  );

  sun.position.set(-100, 130, -200);
  scene.add(sun);
}

// ========================================
// AWAN
// ========================================

function createClouds() {
  for (let i = 0; i < 25; i++) {
    const cloud = new THREE.Group();

    const material = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 1
    });

    for (let j = 0; j < 5; j++) {
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(3 + Math.random() * 2, 12, 12),
        material
      );

      puff.position.set(
        j * 3 - 6,
        Math.random() * 2,
        Math.random() * 2
      );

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

// ========================================
// POHON
// ========================================

function createTrees() {
  for (let i = 0; i < 90; i++) {
    const x = Math.random() * 400 - 200;
    const z = Math.random() * 400 - 200;

    if (Math.hypot(x, z) < 18) continue;
    if (isNearRiver(x, z, 18)) continue;

    const tree = new THREE.Group();

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.5, 4, 8),
      new THREE.MeshStandardMaterial({ color: 0x79502c })
    );

    trunk.position.y = 2;

    const leaves = new THREE.Mesh(
      new THREE.SphereGeometry(2.5, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0x247c39 })
    );

    leaves.position.y = 5;
    trunk.castShadow = true;
    leaves.castShadow = true;

    tree.add(trunk);
    tree.add(leaves);
    tree.position.set(x, 0, z);

    scene.add(tree);
  }
}

// ========================================
// CHAT BUBBLE DI ATAS KEPALA
// ========================================

function createChatBubble(character, message) {
  if (!character) return;

  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 160;

  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "rgba(255,255,255,0.96)";
  ctx.beginPath();
  ctx.roundRect(10, 8, 492, 125, 28);
  ctx.fill();

  ctx.fillStyle = "#202b3c";
  ctx.font = "bold 34px Arial";
  ctx.textAlign = "center";

  let text = message;
  while (ctx.measureText(text).width > 440 && text.length > 3) {
    text = text.slice(0, -1);
  }

  if (text !== message) text += "...";

  ctx.fillText(text, 256, 82);

  const texture = new THREE.CanvasTexture(canvas);

  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false
    })
  );

  sprite.position.set(0, 4.8, 0);
  sprite.scale.set(3.4, 1.05, 1);

  character.add(sprite);

  const old = character.userData.chatBubble;

  if (old) {
    character.remove(old);
    old.material.map?.dispose();
    old.material.dispose();
  }

  character.userData.chatBubble = sprite;
  character.userData.chatBubbleTimer = 4;
}

function createChatSystem() {
  chatPanel = document.getElementById("chatPanel");
  chatMessages = document.getElementById("chatMessages");
  chatInput = document.getElementById("chatInput");
  chatSend = document.getElementById("chatSend");

  if (!chatPanel || !chatMessages || !chatInput || !chatSend) {
    console.warn("Elemen chat tidak ditemukan. Periksa index.html.");
    return;
  }

  chatPanel.style.position = "fixed";
  chatPanel.style.top = "12px";
  chatPanel.style.left = "12px";
  chatPanel.style.right = "auto";
  chatPanel.style.bottom = "auto";
  chatPanel.style.zIndex = "40";

  function sendChat() {
    const message = chatInput.value.trim();
    if (!message) return;

    addChatLine(username, message);

    createChatBubble(player, message);

    // Jika multiplayer.js memiliki fungsi chat, gunakan.
    if (multiplayer && isMultiplayerMode && typeof multiplayer.sendChat === "function") {
      multiplayer.sendChat(message);
    }

    chatInput.value = "";
  }

  chatSend.onclick = sendChat;

  chatInput.onkeydown = e => {
    if (e.key === "Enter") {
      e.preventDefault();
      sendChat();
    }
  };
}

function addChatLine(name, message) {
  if (!chatMessages) return;

  const line = document.createElement("div");
  line.className = "chibi-chat-line";

  const strong = document.createElement("b");
  strong.textContent = name + ": ";

  const span = document.createElement("span");
  span.textContent = message;

  line.appendChild(strong);
  line.appendChild(span);

  chatMessages.appendChild(line);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

// ========================================
// DARAH
// ========================================

function createHealthUI() {
  let ui = document.getElementById("chibiGameInfo");

  if (!ui) {
    ui = document.createElement("div");
    ui.id = "chibiGameInfo";
    document.body.appendChild(ui);
  }

  updateHealthUI();
}

function updateHealthUI() {
  const ui = document.getElementById("chibiGameInfo");
  if (!ui) return;

  ui.innerHTML = `
    <div>❤️ ${Math.max(0, Math.ceil(playerHealth))}/${maxHealth}</div>
    <div style="width:110px;height:8px;background:#333;border-radius:8px;overflow:hidden;margin-top:3px">
      <div style="width:${Math.max(0, playerHealth / maxHealth * 100)}%;height:100%;background:#32df56"></div>
    </div>
    <div style="margin-top:4px">🪙 ${coins}</div>
  `;
}

function damagePlayer(amount) {
  if (isDefending && hasShield) {
    amount *= 0.15;
  }

  playerHealth = Math.max(0, playerHealth - amount);
  updateHealthUI();

  if (playerHealth <= 0) {
    playerHealth = maxHealth;
    player.position.set(0, 0, 0);
    velocityY = 0;
    isJumping = false;
    updateHealthUI();
    addChatLine("SYSTEM", "Kamu telah respawn!");
  }
}

// ========================================
// TOMBOL BERTAHAN
// ========================================

function createDefendButton() {
  let button = document.getElementById("defendButton");

  if (!button) {
    button = document.createElement("button");
    button.id = "defendButton";
    button.textContent = "TANGKIS";
    document.body.appendChild(button);
  }

  button.style.display = hasShield ? "block" : "none";
  button.style.touchAction = "none";

  button.onpointerdown = e => {
    e.preventDefault();
    e.stopPropagation();

    if (!hasShield) return;

    isDefending = true;
    if (player?.userData.shield) {
      player.userData.shield.rotation.x = -0.6;
      player.userData.shield.position.z = 0.35;
    }
  };

  const stop = () => {
    isDefending = false;

    if (player?.userData.shield) {
      player.userData.shield.rotation.x = -0.1;
      player.userData.shield.position.z = 0.18;
    }
  };

  button.onpointerup = stop;
  button.onpointercancel = stop;
  button.onlostpointercapture = stop;
}

// ========================================
// KARAKTER CHIBI
// ========================================

function createChibi(name) {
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

  body.position.y = 1.35 - 1.5;
  body.castShadow = true;
  bodyPivot.add(body);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.7, 24, 24),
    skin
  );

  head.position.y = 2.65 - 1.5;
  head.scale.set(1, 1.05, 0.95);
  head.castShadow = true;
  bodyPivot.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(
      0.72,
      20,
      16,
      0,
      Math.PI * 2,
      0,
      Math.PI * 0.55
    ),
    dark
  );

  hair.position.y = 2.92 - 1.5;
  bodyPivot.add(hair);

  for (const x of [-0.24, 0.24]) {
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 12, 12),
      dark
    );

    eye.position.set(x, 2.7 - 1.5, 0.63);
    bodyPivot.add(eye);

    const shine = new THREE.Mesh(
      new THREE.SphereGeometry(0.025, 8, 8),
      white
    );

    shine.position.set(x - 0.02, 2.73 - 1.5, 0.69);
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

  leftArm.position.set(-0.62, 1.65 - 1.5, 0);
  rightArm.position.set(0.62, 1.65 - 1.5, 0);

  bodyPivot.add(leftArm);
  bodyPivot.add(rightArm);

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

  leftLeg.position.set(-0.25, 0.85 - 1.5, 0);
  rightLeg.position.set(0.25, 0.85 - 1.5, 0);

  bodyPivot.add(leftLeg);
  bodyPivot.add(rightLeg);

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

  if (name === username) {
    applyCustomization(character);
  }

  // Nama tanpa kotak hitam
  const labelCanvas = document.createElement("canvas");
  labelCanvas.width = 512;
  labelCanvas.height = 160;

  const ctx = labelCanvas.getContext("2d");
  ctx.clearRect(0, 0, 512, 160);

  ctx.font = "bold 54px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.lineWidth = 7;
  ctx.strokeStyle = "rgba(0,0,0,0.7)";
  ctx.strokeText(name, 256, 50);

  ctx.fillStyle = "#ffffff";
  ctx.fillText(name, 256, 50);

  // Bar darah di bawah nama
  ctx.fillStyle = "rgba(20,20,20,0.8)";
  ctx.beginPath();
  ctx.roundRect(116, 100, 280, 18, 9);
  ctx.fill();

  ctx.fillStyle = "#35e45c";
  ctx.beginPath();
  ctx.roundRect(119, 103, 274, 12, 6);
  ctx.fill();

  const texture = new THREE.CanvasTexture(labelCanvas);

  const label = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false
    })
  );

  label.position.y = 4;
  label.scale.set(3.5, 1.1, 1);
  character.add(label);

  character.userData.nameLabel = label;

  return character;
}

// ========================================
// AI BOT MODE MAIN SEKARANG
// ========================================

function spawnBots() {
  if (!scene || bots.length > 0) return;

  const botNames = [
    "ChibiBot",
    "KnightAI",
    "NinjaAI",
    "Warrior",
    "RoboChibi",
    "PlayerAI"
  ];

  for (let i = 0; i < botNames.length; i++) {
    const bot = createChibi(botNames[i]);

    bot.position.set(
      Math.random() * 35 - 17,
      0,
      Math.random() * 35 - 17
    );

    bot.userData.isBot = true;
    bot.userData.botAttackTimer = 1 + Math.random() * 2;
    bot.userData.botMoveTimer = 0;
    bot.userData.botDirection = Math.random() * Math.PI * 2;

    scene.add(bot);
    bots.push(bot);
  }
}

function updateBots(delta) {
  if (!player || isMultiplayerMode) return;

  for (const bot of bots) {
    const dx = player.position.x - bot.position.x;
    const dz = player.position.z - bot.position.z;
    const distance = Math.hypot(dx, dz);

    bot.userData.botMoveTimer -= delta;

    if (bot.userData.botMoveTimer <= 0) {
      bot.userData.botMoveTimer = 1 + Math.random() * 2;
      bot.userData.botDirection = Math.random() * Math.PI * 2;
    }

    if (distance > 2.5) {
      const speed = distance < 18 ? 3.5 : 1.5;

      if (distance < 18) {
        bot.position.x += dx / distance * speed * delta;
        bot.position.z += dz / distance * speed * delta;
      } else {
        bot.position.x += Math.sin(bot.userData.botDirection) * speed * delta;
        bot.position.z += Math.cos(bot.userData.botDirection) * speed * delta;
      }

      bot.rotation.y = Math.atan2(dx, dz);
      bot.userData.leftLeg.rotation.x = Math.sin(clock.elapsedTime * 7) * 0.45;
      bot.userData.rightLeg.rotation.x = -bot.userData.leftLeg.rotation.x;
    } else {
      bot.userData.botAttackTimer -= delta;

      if (bot.userData.botAttackTimer <= 0) {
        bot.userData.botAttackTimer = 2;
        damagePlayer(8 + Math.random() * 5);

        bot.userData.rightArm.rotation.x = -1.4;

        addChatLine(bot.userData.botName || "BOT", "Serang!");
      }
    }
  }
}

// ========================================
// KONTROL
// ========================================

function createControls() {
  const joystick = document.getElementById("joystick");
  const jumpButton = document.getElementById("jumpButton");
  const attackButton = document.getElementById("attackButton");
  const cameraButton = document.getElementById("cameraButton");

  const knob = document.createElement("div");

  knob.style.cssText = `
    position:absolute;
    width:45px;
    height:45px;
    top:32px;
    left:32px;
    border-radius:50%;
    background:#ffffffbb;
    border:2px solid white;
    pointer-events:none;
  `;

  joystick.style.touchAction = "none";
  joystick.appendChild(knob);

  let joyPointer = null;

  joystick.addEventListener("pointerdown", e => {
    e.preventDefault();
    e.stopPropagation();

    if (joyPointer !== null) return;

    joyPointer = e.pointerId;
    joystick.setPointerCapture(e.pointerId);
    updateJoystick(e);
  });

  joystick.addEventListener("pointermove", e => {
    if (e.pointerId !== joyPointer) return;
    e.preventDefault();
    updateJoystick(e);
  });

  function updateJoystick(e) {
    const rect = joystick.getBoundingClientRect();

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    let dx = e.clientX - rect.left - centerX;
    let dy = e.clientY - rect.top - centerY;

    const distance = Math.hypot(dx, dy);
    const max = 35;

    if (distance > max) {
      dx = dx / distance * max;
      dy = dy / distance * max;
    }

    joystickX = dx / max;
    joystickY = dy / max;

    refreshMovementInput();

    knob.style.transform = `translate(${dx}px, ${dy}px)`;
  }

  function resetJoystick(e) {
    if (e.pointerId !== joyPointer) return;

    joyPointer = null;
    joystickX = 0;
    joystickY = 0;

    refreshMovementInput();

    knob.style.transform = "translate(0px,0px)";
  }

  joystick.addEventListener("pointerup", resetJoystick);
  joystick.addEventListener("pointercancel", resetJoystick);

  joystick.addEventListener("lostpointercapture", () => {
    joyPointer = null;
    joystickX = 0;
    joystickY = 0;
    refreshMovementInput();
    knob.style.transform = "translate(0px,0px)";
  });

  // Kamera
  let lookPointer = null;
  let lastX = 0;
  let lastY = 0;

  renderer.domElement.style.touchAction = "none";

  renderer.domElement.addEventListener("pointerdown", e => {
    if (lookPointer !== null) return;

    lookPointer = e.pointerId;
    lastX = e.clientX;
    lastY = e.clientY;
  });

  renderer.domElement.addEventListener("pointermove", e => {
    if (e.pointerId !== lookPointer) return;

    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;

    cameraYaw -= dx * 0.005;
    cameraPitch -= dy * 0.004;

    cameraPitch = THREE.MathUtils.clamp(cameraPitch, -0.15, 1.1);

    lastX = e.clientX;
    lastY = e.clientY;
  });

  const stopLook = e => {
    if (e.pointerId === lookPointer) lookPointer = null;
  };

  renderer.domElement.addEventListener("pointerup", stopLook);
  renderer.domElement.addEventListener("pointercancel", stopLook);

  // Keyboard
  const keys = {};

  window.addEventListener("keydown", e => {
    keys[e.key.toLowerCase()] = true;

    keyboardX =
      (keys["d"] || keys["arrowright"] ? 1 : 0) -
      (keys["a"] || keys["arrowleft"] ? 1 : 0);

    keyboardY =
      (keys["s"] || keys["arrowdown"] ? 1 : 0) -
      (keys["w"] || keys["arrowup"] ? 1 : 0);

    refreshMovementInput();
  });

  window.addEventListener("keyup", e => {
    keys[e.key.toLowerCase()] = false;

    keyboardX =
      (keys["d"] || keys["arrowright"] ? 1 : 0) -
      (keys["a"] || keys["arrowleft"] ? 1 : 0);

    keyboardY =
      (keys["s"] || keys["arrowdown"] ? 1 : 0) -
      (keys["w"] || keys["arrowup"] ? 1 : 0);

    refreshMovementInput();
  });

  window.addEventListener("blur", () => {
    joystickX = 0;
    joystickY = 0;
    keyboardX = 0;
    keyboardY = 0;
    refreshMovementInput();
  });

  // Lompat dan salto
  jumpButton.style.touchAction = "none";

  jumpButton.onpointerdown = e => {
    e.preventDefault();
    e.stopPropagation();

    const now = performance.now();

    if (
      isJumping &&
      lastJumpPress > 0 &&
      now - lastJumpPress <= jumpDoubleTapTime &&
      !isSalto
    ) {
      isSalto = true;
      saltoProgress = 0;
      velocityY = 16;
      lastJumpPress = 0;
      return;
    }

    if (!isJumping) {
      velocityY = isSwimming() ? 5 : 9.5;
      isJumping = true;
      lastJumpPress = now;
      isSalto = false;
      saltoProgress = 0;
    }
  };

  // Serang
  attackButton.style.touchAction = "none";

  attackButton.onpointerdown = e => {
    e.preventDefault();
    e.stopPropagation();

    if (isDefending) return;

    attackTime = 0.35;
  };

  // Kamera putar
  cameraButton.style.touchAction = "none";

  cameraButton.onpointerdown = e => {
    e.preventDefault();
    e.stopPropagation();

    cameraYaw += Math.PI;
  };
}

// ========================================
// KAMERA
// ========================================

function updateCamera() {
  if (!player) return;

  const distance = 8;
  const horizontal = Math.cos(cameraPitch) * distance;

  const target = new THREE.Vector3(
    player.position.x,
    player.position.y + 2.1,
    player.position.z
  );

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
  if (!player) return;

  const swimming = isSwimming();

  const moving =
    Math.abs(moveX) > 0.05 ||
    Math.abs(moveY) > 0.05;

  const direction = new THREE.Vector3(moveX, 0, moveY);
  direction.normalize();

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

  const movement = new THREE.Vector3();

  movement.addScaledVector(right, direction.x);
  movement.addScaledVector(forward, -direction.z);

  if (movement.length() > 0) {
    movement.normalize();

    const speed = swimming ? world.speed * 0.55 : world.speed;

    player.position.addScaledVector(movement, speed * delta);

    player.position.x = THREE.MathUtils.clamp(player.position.x, -495, 495);
    player.position.z = THREE.MathUtils.clamp(player.position.z, -495, 495);

    player.rotation.y = Math.atan2(movement.x, movement.z);
  }

  const t = clock.elapsedTime * (swimming ? 7 : 12);

  const leftArm = player.userData.leftArm;
  const rightArm = player.userData.rightArm;
  const leftLeg = player.userData.leftLeg;
  const rightLeg = player.userData.rightLeg;

  if (moving) {
    leftLeg.rotation.x = Math.sin(t) * 0.7;
    rightLeg.rotation.x = Math.sin(t + Math.PI) * 0.7;

    leftArm.rotation.x = Math.sin(t + Math.PI) * 0.55;
    rightArm.rotation.x = Math.sin(t) * 0.55;
  } else {
    leftLeg.rotation.x = 0;
    rightLeg.rotation.x = 0;

    leftArm.rotation.x = 0;
    rightArm.rotation.x = 0;
  }

  // Animasi berenang
  if (swimming && !isJumping) {
    player.position.y = 0.05 + Math.sin(clock.elapsedTime * 4) * 0.08;

    leftArm.rotation.x = Math.sin(clock.elapsedTime * 5) * 0.8;
    rightArm.rotation.x = Math.sin(clock.elapsedTime * 5 + Math.PI) * 0.8;
    leftLeg.rotation.x = Math.sin(clock.elapsedTime * 5 + Math.PI) * 0.5;
    rightLeg.rotation.x = Math.sin(clock.elapsedTime * 5) * 0.5;
  }

  // Gravitasi
  if (isJumping) {
    player.position.y += velocityY * delta;
    velocityY -= 26 * delta;

    if (isSalto) {
      saltoProgress += delta / saltoDuration;

      const bodyPivot = player.userData.bodyPivot;

      bodyPivot.rotation.x =
        Math.PI * 2 * Math.min(saltoProgress, 1);

      if (saltoProgress >= 1) {
        isSalto = false;
        saltoProgress = 0;
        bodyPivot.rotation.x = 0;
      }
    }

    if (player.position.y <= (swimming ? 0.05 : 0)) {
      player.position.y = swimming ? 0.05 : 0;

      velocityY = 0;
      isJumping = false;
      isSalto = false;
      saltoProgress = 0;
      lastJumpPress = 0;

      player.userData.bodyPivot.rotation.x = 0;
    }
  }

  // Serang
  if (attackTime > 0) {
    attackTime -= delta;

    if (!isDefending) {
      rightArm.rotation.x = -1.5;
    }
  }

  // Chat bubble timer
  if (player.userData.chatBubbleTimer > 0) {
    player.userData.chatBubbleTimer -= delta;

    if (player.userData.chatBubbleTimer <= 0) {
      const bubble = player.userData.chatBubble;

      if (bubble) {
        player.remove(bubble);
        bubble.material.map?.dispose();
        bubble.material.dispose();
        player.userData.chatBubble = null;
      }
    }
  }

  // Awan
  for (const cloud of clouds) {
    cloud.position.x += delta * 1.2;

    if (cloud.position.x > 300) {
      cloud.position.x = -300;
    }
  }

  updateBots(delta);
  updateCamera();
}

// ========================================
// LOOP GAME
// ========================================

function animate() {
  if (animationId !== null) return;

  function loop() {
    animationId = requestAnimationFrame(loop);

    if (!renderer || !scene || !camera) return;

    const delta = Math.min(clock.getDelta(), 0.05);

    if (!isPaused) {
      updateGame(delta);

      if (multiplayer && isMultiplayerMode) {
        multiplayer.sendState();
        multiplayer.updateRemotePlayers(delta);
      }
    }

    renderer.render(scene, camera);
  }

  animationId = requestAnimationFrame(loop);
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