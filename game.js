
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

let scene, camera, renderer, player;
let animationId = null;
let multiplayer = null;
let username = "Player";

let moveX = 0;
let moveY = 0;

let cameraYaw = 0;
let cameraPitch = 0.28;

let velocityY = 0;
let isJumping = false;
let attackTime = 0;
let lastJumpPress = 0;
let isSalto = false;
let saltoProgress = 0;

const jumpDoubleTapTime = 350;
const saltoDuration = 0.55;

let isPaused = false;
const clock = new THREE.Clock();

const world = {
  size: 1000,
  speed: 12
};

// ========================================
// CUSTOM KARAKTER
// ========================================

const defaultCustomization = {
  body: "#2879d8",
  hands: "#ffd0a4",
  feet: "#252b39",

  accessories: {
    wings: "none",
    armor: "none",
    backpack: "none",
    mask: "none",
    hat: "none"
  },

  accessoryColors: {
    wings: "#e8f4ff",
    armor: "#d5d9e0",
    backpack: "#8b552d",
    mask: "#252b39",
    hat: "#e5b83e"
  }
};

function cloneDefaults() {
  return JSON.parse(JSON.stringify(defaultCustomization));
}

function normalizeCustomization(data) {
  const result = cloneDefaults();

  if (!data || typeof data !== "object") {
    return result;
  }

  if (typeof data.body === "string") result.body = data.body;
  if (typeof data.hands === "string") result.hands = data.hands;
  if (typeof data.feet === "string") result.feet = data.feet;

  if (data.accessories && typeof data.accessories === "object") {
    for (const key of Object.keys(result.accessories)) {
      if (typeof data.accessories[key] === "string") {
        result.accessories[key] = data.accessories[key];
      }
    }
  }

  if (data.accessoryColors && typeof data.accessoryColors === "object") {
    for (const key of Object.keys(result.accessoryColors)) {
      if (typeof data.accessoryColors[key] === "string") {
        result.accessoryColors[key] = data.accessoryColors[key];
      }
    }
  }

  return result;
}

let customization = normalizeCustomization(
  JSON.parse(localStorage.getItem("chibiCustomization") || "null")
);

let customSavedSnapshot = JSON.parse(JSON.stringify(customization));

let previewScene = null;
let previewCamera = null;
let previewRenderer = null;
let previewCharacter = null;
let previewAnimationId = null;

// ========================================
// UI
// ========================================

const loadingScreen = document.getElementById("loadingScreen");
const usernameScreen = document.getElementById("usernameScreen");
const menuScreen = document.getElementById("menuScreen");
const gameScreen = document.getElementById("gameScreen");

loadingScreen.hidden = true;

const savedUsername = localStorage.getItem("chibiUsername");

if (savedUsername) {
  username = savedUsername;
  usernameScreen.hidden = true;
  menuScreen.hidden = false;
} else {
  usernameScreen.hidden = false;
  menuScreen.hidden = true;
}

document.getElementById("startButton").onclick = () => {
  const input = document.getElementById("usernameInput");
  const name = input.value.trim();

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

  usernameScreen.hidden = true;
  menuScreen.hidden = false;

  console.log("Username:", username);
};

// ========================================
// MULAI GAME
// ========================================

async function enterGame(returnToFeature = false) {
  menuScreen.hidden = true;

  if (returnToFeature) {
    document.getElementById("featureScreen").hidden = true;
  }

  gameScreen.hidden = false;

  if (!renderer) {
    initGame();
  } else {
    isPaused = false;
    document.getElementById("pauseMenu").hidden = true;
    document.getElementById("pauseButton").textContent = "Ⅱ PAUSE";
    clock.start();
    startGameLoop();
  }

  resizeGame();

  try {
    const joined = await multiplayer.connect();

    if (!joined) {
      alert("Server penuh! Maksimal 20 pemain.");

      if (returnToFeature) {
        gameScreen.hidden = true;
        document.getElementById("featureScreen").hidden = false;
      } else {
        gameScreen.hidden = true;
        menuScreen.hidden = false;
      }
    }
  } catch (error) {
    console.error("Multiplayer error:", error);
    alert("Gagal terhubung ke server. Periksa koneksi internet.");

    gameScreen.hidden = true;

    if (returnToFeature) {
      document.getElementById("featureScreen").hidden = false;
    } else {
      menuScreen.hidden = false;
    }
  }
}

document.getElementById("playButton").onclick = () => {
  enterGame(false);
};

// ========================================
// AKSESORI KARAKTER
// ========================================

function addAccessory(character, type, model, color) {
  const root = character.userData.accessoryRoot;
  if (!root || model === "none") return;

  const group = new THREE.Group();

  const material = new THREE.MeshStandardMaterial({
    color: color,
    roughness: 0.65,
    metalness: type === "armor" ? 0.45 : 0.1
  });

  const darkMaterial = new THREE.MeshStandardMaterial({
    color: 0x20202a,
    roughness: 0.8
  });

  const goldMaterial = new THREE.MeshStandardMaterial({
    color: 0xffd34e,
    metalness: 0.65,
    roughness: 0.3
  });

  const addMesh = (geometry, mat, x, y, z, sx = 1, sy = 1, sz = 1) => {
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  // ----------------------------------------
  // SAYAP
  // ----------------------------------------

  if (type === "wings") {
    for (const side of [-1, 1]) {
      const wing = new THREE.Group();
      wing.position.set(side * 0.48, 0.05, -0.28);
      wing.rotation.z = side * -0.25;

      if (model === "angel") {
        addMesh(
          new THREE.SphereGeometry(0.3, 12, 12),
          material,
          side * 0.48, 0.05, -0.28,
          1, 1.2, 0.3
        );

        for (let i = 0; i < 5; i++) {
          const feather = addMesh(
            new THREE.ConeGeometry(0.13, 0.65, 8),
            material,
            side * (0.48 + i * 0.1),
            -0.18 - i * 0.12,
            -0.28,
            1, 1, 0.55
          );
          feather.rotation.z = side * -0.8;
        }
      }

      if (model === "dragon") {
        const membrane = addMesh(
          new THREE.SphereGeometry(0.5, 12, 12),
          material,
          side * 0.75, 0.12, -0.3,
          1.25, 0.85, 0.12
        );

        membrane.rotation.z = side * -0.3;

        for (let i = 0; i < 3; i++) {
          const bone = addMesh(
            new THREE.CylinderGeometry(0.025, 0.045, 0.8, 6),
            darkMaterial,
            side * (0.5 + i * 0.2),
            0.15 - i * 0.1,
            -0.22,
            1, 1, 1
          );
          bone.rotation.z = side * -0.8;
        }
      }

      if (model === "demon") {
        const wing = addMesh(
          new THREE.SphereGeometry(0.42, 12, 12),
          material,
          side * 0.65, 0.08, -0.3,
          1.2, 0.75, 0.15
        );

        wing.rotation.z = side * -0.45;

        for (let i = 0; i < 3; i++) {
          const spike = addMesh(
            new THREE.ConeGeometry(0.12, 0.65, 6),
            material,
            side * (0.55 + i * 0.22),
            0.4 - i * 0.13,
            -0.3
          );

          spike.rotation.z = side * -1.1;
        }
      }
    }
  }

  // ----------------------------------------
  // ARMOR
  // ----------------------------------------

  if (type === "armor") {
    if (model === "iron") {
      addMesh(
        new THREE.BoxGeometry(1.05, 0.85, 0.35),
        material,
        0, -0.12, 0.2
      );

      for (const side of [-1, 1]) {
        addMesh(
          new THREE.SphereGeometry(0.28, 12, 12),
          material,
          side * 0.58, 0.18, 0.05,
          1, 0.8, 0.8
        );
      }
    }

    if (model === "gold") {
      addMesh(
        new THREE.BoxGeometry(1.1, 0.9, 0.38),
        goldMaterial,
        0, -0.12, 0.22
      );

      addMesh(
        new THREE.BoxGeometry(0.35, 0.18, 0.08),
        material,
        0, -0.12, 0.43
      );

      for (const side of [-1, 1]) {
        addMesh(
          new THREE.SphereGeometry(0.3, 12, 12),
          goldMaterial,
          side * 0.58, 0.18, 0.05,
          1, 0.8, 0.8
        );
      }
    }

    if (model === "knight") {
      addMesh(
        new THREE.BoxGeometry(1.08, 0.9, 0.38),
        material,
        0, -0.12, 0.2
      );

      addMesh(
        new THREE.BoxGeometry(0.35, 0.75, 0.08),
        goldMaterial,
        0, -0.12, 0.42
      );

      for (const side of [-1, 1]) {
        addMesh(
          new THREE.SphereGeometry(0.3, 12, 12),
          material,
          side * 0.58, 0.18, 0.05,
          1, 0.8, 0.8
        );
      }
    }
  }

  // ----------------------------------------
  // BACKPACK
  // ----------------------------------------

  if (type === "backpack") {
    if (model === "small") {
      addMesh(
        new THREE.BoxGeometry(0.55, 0.6, 0.3),
        material,
        0, -0.1, -0.48
      );
    }

    if (model === "adventure") {
      addMesh(
        new THREE.BoxGeometry(0.7, 0.9, 0.38),
        material,
        0, -0.05, -0.5
      );

      for (const side of [-1, 1]) {
        addMesh(
          new THREE.CylinderGeometry(0.09, 0.09, 0.65, 8),
          darkMaterial,
          side * 0.28, -0.05, -0.7
        );
      }

      addMesh(
        new THREE.SphereGeometry(0.16, 10, 10),
        goldMaterial,
        0, 0.48, -0.52
      );
    }

    if (model === "royal") {
      addMesh(
        new THREE.BoxGeometry(0.8, 0.85, 0.35),
        material,
        0, -0.05, -0.5
      );

      addMesh(
        new THREE.SphereGeometry(0.25, 12, 12),
        goldMaterial,
        0, 0.42, -0.52
      );

      addMesh(
        new THREE.BoxGeometry(0.45, 0.12, 0.08),
        goldMaterial,
        0, -0.05, -0.28
      );
    }
  }

  // ----------------------------------------
  // TOPENG
  // ----------------------------------------

  if (type === "mask") {
    if (model === "ninja") {
      addMesh(
        new THREE.BoxGeometry(0.85, 0.28, 0.15),
        material,
        0, 1.0, 0.59
      );

      for (const side of [-1, 1]) {
        addMesh(
          new THREE.SphereGeometry(0.09, 10, 10),
          darkMaterial,
          side * 0.22, 1.08, 0.68
        );
      }
    }

    if (model === "skull") {
      addMesh(
        new THREE.SphereGeometry(0.43, 16, 12),
        material,
        0, 1.02, 0.58,
        1, 0.6, 0.35
      );

      for (const side of [-1, 1]) {
        addMesh(
          new THREE.SphereGeometry(0.1, 10, 10),
          darkMaterial,
          side * 0.2, 1.12, 0.82
        );
      }

      addMesh(
        new THREE.BoxGeometry(0.22, 0.12, 0.08),
        darkMaterial,
        0, 0.88, 0.82
      );
    }

    if (model === "royal") {
      addMesh(
        new THREE.BoxGeometry(0.8, 0.38, 0.16),
        material,
        0, 1.0, 0.58
      );

      addMesh(
        new THREE.BoxGeometry(0.25, 0.12, 0.08),
        goldMaterial,
        0, 1.0, 0.69
      );

      for (const side of [-1, 1]) {
        addMesh(
          new THREE.SphereGeometry(0.08, 10, 10),
          darkMaterial,
          side * 0.22, 1.1, 0.69
        );
      }
    }
  }

  // ----------------------------------------
  // TOPI
  // ----------------------------------------

  if (type === "hat") {
    if (model === "crown") {
      addMesh(
        new THREE.CylinderGeometry(0.52, 0.52, 0.12, 20),
        goldMaterial,
        0, 1.8, 0
      );

      addMesh(
        new THREE.CylinderGeometry(0.35, 0.48, 0.35, 8),
        material,
        0, 2.02, 0
      );

      for (let i = 0; i < 5; i++) {
        addMesh(
          new THREE.SphereGeometry(0.09, 8, 8),
          goldMaterial,
          -0.3 + i * 0.15, 2.25, 0
        );
      }
    }

    if (model === "wizard") {
      addMesh(
        new THREE.CylinderGeometry(0.55, 0.55, 0.12, 20),
        material,
        0, 1.8, 0
      );

      addMesh(
        new THREE.ConeGeometry(0.4, 0.85, 12),
        material,
        0, 2.25, 0
      );

      addMesh(
        new THREE.SphereGeometry(0.09, 10, 10),
        goldMaterial,
        0, 2.7, 0
      );
    }

    if (model === "cowboy") {
      addMesh(
        new THREE.CylinderGeometry(0.75, 0.75, 0.1, 20),
        material,
        0, 1.82, 0
      );

      addMesh(
        new THREE.CylinderGeometry(0.3, 0.35, 0.35, 12),
        material,
        0, 2.02, 0
      );

      addMesh(
        new THREE.BoxGeometry(0.3, 0.08, 0.08),
        goldMaterial,
        0, 2.0, 0.32
      );
    }
  }

  root.add(group);
}

// ========================================
// TERAPKAN CUSTOM KARAKTER
// ========================================

function applyCustomization(character, customData = customization) {
  if (!character || !character.userData) return;

  const data = character.userData;
  const skin = normalizeCustomization(customData);

  if (data.bodyMaterial) data.bodyMaterial.color.set(skin.body);
  if (data.armMaterial) data.armMaterial.color.set(skin.body);
  if (data.handMaterial) data.handMaterial.color.set(skin.hands);
  if (data.legMaterial) data.legMaterial.color.set(skin.feet);

  if (data.accessoryRoot) {
    data.accessoryRoot.clear();

    for (const type of [
      "wings",
      "armor",
      "backpack",
      "mask",
      "hat"
    ]) {
      addAccessory(
        character,
        type,
        skin.accessories[type],
        skin.accessoryColors[type]
      );
    }
  }
}

function saveCustomization() {
  localStorage.setItem(
    "chibiCustomization",
    JSON.stringify(customization)
  );
}

// ========================================
// LAYAR CUSTOM KARAKTER
// ========================================

function openCustomization(content) {
  customSavedSnapshot = JSON.parse(JSON.stringify(customization));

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

          <label class="custom-color-item">
            Badan
            <input type="color" id="bodyColor">
          </label>

          <label class="custom-color-item">
            Tangan
            <input type="color" id="handsColor">
          </label>

          <label class="custom-color-item">
            Kaki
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
        <button id="cancelCustomButton">KEMBALI</button>
        <button id="saveCustomButton">KONFIRMASI</button>
      </div>

    </div>
  `;

  const categories = {
    wings: {
      title: "Sayap",
      options: {
        none: "Tanpa Sayap",
        angel: "Sayap Malaikat",
        demon: "Sayap Iblis",
        dragon: "Sayap Naga"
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
        royal: "Topeng Raja"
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
    if (previewCharacter) {
      applyCustomization(previewCharacter, customization);
    }

    if (player) {
      applyCustomization(player, customization);
    }

    document.querySelectorAll(".custom-option").forEach(button => {
      const type = button.dataset.type;
      const model = button.dataset.model;

      button.classList.toggle(
        "selected",
        customization.accessories[type] === model
      );
    });
  }

  // Pilihan aksesori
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

  // Warna karakter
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

  // Warna aksesori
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

  // RESET
  document.getElementById("resetCustomButton").onclick = () => {
    customization = cloneDefaults();
    openCustomization(content);
  };

  // SIMPAN / KONFIRMASI
  document.getElementById("saveCustomButton").onclick = async () => {
    customization = normalizeCustomization(customization);

    saveCustomization();

    customSavedSnapshot = JSON.parse(JSON.stringify(customization));

    if (player) {
      applyCustomization(player, customization);
    }

    if (multiplayer) {
      await multiplayer.updateSkin(customization);
    }

    alert("Custom karakter berhasil dikonfirmasi!");
  };

  // KEMBALI TANPA MENYIMPAN
  document.getElementById("cancelCustomButton").onclick = () => {
    customization = JSON.parse(JSON.stringify(customSavedSnapshot));

    if (player) {
      applyCustomization(player, customization);
    }

    stopCustomPreview();

    document.getElementById("featureScreen").hidden = true;
    menuScreen.hidden = false;
  };

  startCustomPreview();
  refreshPreview();
}

// ========================================
// PREVIEW 3D CUSTOM
// ========================================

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
  previewCharacter = null;
}

function startCustomPreview() {
  stopCustomPreview();

  const canvas = document.getElementById("customPreviewCanvas");
  if (!canvas) return;

  const width = Math.max(canvas.clientWidth, 280);
  const height = Math.max(canvas.clientHeight, 240);

  previewScene = new THREE.Scene();
  previewScene.background = new THREE.Color(0x263e59);

  previewCamera = new THREE.PerspectiveCamera(
    38,
    width / height,
    0.1,
    100
  );

  previewCamera.position.set(0, 2.4, 7.5);
  previewCamera.lookAt(0, 1.5, 0);

  previewRenderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false
  });

  previewRenderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, 1.5)
  );

  previewRenderer.setSize(width, height, false);
  previewRenderer.outputColorSpace = THREE.SRGBColorSpace;

  previewScene.add(
    new THREE.HemisphereLight(0xffffff, 0x40516a, 2)
  );

  const sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.position.set(4, 8, 5);
  previewScene.add(sun);

  previewCharacter = createChibi(username, customization);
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

    const dx = e.clientX - lastX;
    previewCharacter.rotation.y += dx * 0.01;
    lastX = e.clientX;
  };

  canvas.onpointerup = () => {
    dragging = false;
  };

  canvas.onpointercancel = () => {
    dragging = false;
  };

  function renderPreview() {
    if (!previewRenderer || !previewScene || !previewCharacter) return;

    if (!dragging) {
      previewCharacter.rotation.y += 0.003;
    }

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

    document.getElementById("joinWorldButton").onclick = () => {
      enterGame(true);
    };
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
      <h3>KOINS: 0</h3>
      <p>Pedang - 100 koin</p>
      <button disabled>BELI</button>
      <p>Sabit - 200 koin</p>
      <button disabled>BELI</button>
      <p>Busur - 150 koin</p>
      <button disabled>BELI</button>
    `;
  }

  if (name === "CUSTOM KARAKTER") {
    feature.hidden = false;
    menuScreen.hidden = true;
    openCustomization(content);
    return;
  }

  if (name === "STATISTIK") {
    content.innerHTML = `
      <h3>LEVEL 1</h3>
      <p>EXP: 0</p>
      <p>KOIN: 0</p>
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

document.getElementById("featureBackButton").onclick = () => {
  customization = JSON.parse(JSON.stringify(customSavedSnapshot));

  if (player) {
    applyCustomization(player, customization);
  }

  stopCustomPreview();

  document.getElementById("featureScreen").hidden = true;
  menuScreen.hidden = false;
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
  document.getElementById("pauseButton").textContent = "Ⅱ PAUSE";
  clock.start();
};

document.getElementById("homeButton").onclick = async () => {
  isPaused = true;
  moveX = 0;
  moveY = 0;

  document.getElementById("pauseMenu").hidden = true;

  if (multiplayer) {
    try {
      await multiplayer.disconnect();
    } catch (error) {
      console.error("Gagal keluar server:", error);
    }
  }

  if (animationId !== null) {
    cancelAnimationFrame(animationId);
    animationId = null;
  }

  gameScreen.hidden = true;
  menuScreen.hidden = false;
};

// ========================================
// MEMBUAT GAME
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

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, 1.5)
  );

  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  document.getElementById("gameCanvas").appendChild(renderer.domElement);

  const ambient = new THREE.HemisphereLight(
    0xffffff,
    0x56734b,
    2
  );

  scene.add(ambient);

  const sunlight = new THREE.DirectionalLight(0xffffff, 2.5);
  sunlight.position.set(80, 120, 50);
  sunlight.castShadow = true;
  sunlight.shadow.mapSize.set(1024, 1024);

  scene.add(sunlight);

  createGround();
  createSun();
  createClouds();
  createTrees();

  player = createChibi(username, customization);
  scene.add(player);

  multiplayer = new MultiplayerClient({
    sb,
    username,
    roomId: "world-1",

    createRemotePlayer: data => {
      const remote = createChibi(
        data.username || "Player",
        data.skin || defaultCustomization
      );

      scene.add(remote);
      return remote;
    },

    applyRemoteCustomization: (remote, skin) => {
      applyCustomization(remote, skin);
    },

    getState: () => ({
      position: {
        x: player.position.x,
        y: player.position.y,
        z: player.position.z
      },

      rotation: player.rotation.y,

      moving:
        Math.abs(moveX) > 0.05 ||
        Math.abs(moveY) > 0.05,

      attacking: attackTime > 0,

      skin: customization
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

  window.addEventListener("resize", resizeGame);

  clock.start();
  startGameLoop();
}

// ========================================
// TANAH
// ========================================

function createGround() {
  const geometry = new THREE.PlaneGeometry(
    world.size,
    world.size,
    100,
    100
  );

  const material = new THREE.MeshStandardMaterial({
    color: 0x4f9b45,
    roughness: 1
  });

  const ground = new THREE.Mesh(geometry, material);

  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.05;
  ground.receiveShadow = true;

  scene.add(ground);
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

const clouds = [];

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

    tree.position.set(
      Math.random() * 400 - 200,
      0,
      Math.random() * 400 - 200
    );

    if (tree.position.length() < 18) continue;

    scene.add(tree);
  }
}

// ========================================
// KARAKTER CHIBI
// ========================================

function createChibi(name, customData = null) {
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

  // BADAN
  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.48, 0.65, 5, 12),
    clothes
  );

  body.position.y = 1.35 - 1.5;
  body.castShadow = true;
  bodyPivot.add(body);

  // KEPALA
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.7, 24, 24),
    skin
  );

  head.position.y = 2.65 - 1.5;
  head.scale.set(1, 1.05, 0.95);
  head.castShadow = true;
  bodyPivot.add(head);

  // RAMBUT
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(
      0.72, 20, 16, 0,
      Math.PI * 2, 0, Math.PI * 0.55
    ),
    dark
  );

  hair.position.y = 2.92 - 1.5;
  bodyPivot.add(hair);

  // MATA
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

  // TANGAN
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

  leftArm.position.set(-0.58, 1.45 - 1.5, 0);
  rightArm.position.set(0.58, 1.45 - 1.5, 0);

  bodyPivot.add(leftArm);
  bodyPivot.add(rightArm);

  // KAKI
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

  // DATA KARAKTER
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

  applyCustomization(
    character,
    customData || (name === username ? customization : defaultCustomization)
  );

  // NAMA PEMAIN
  const labelCanvas = document.createElement("canvas");
  labelCanvas.width = 512;
  labelCanvas.height = 128;

  const ctx = labelCanvas.getContext("2d");

  ctx.fillStyle = "rgba(0,0,0,0.65)";

  if (ctx.roundRect) {
    ctx.beginPath();
    ctx.roundRect(15, 15, 482, 98, 25);
    ctx.fill();
  } else {
    ctx.fillRect(15, 15, 482, 98);
  }

  ctx.font = "bold 48px Arial";
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(name, 256, 78);

  const texture = new THREE.CanvasTexture(labelCanvas);

  const label = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texture,
      transparent: true
    })
  );

  label.position.y = 4;
  label.scale.set(3.5, 0.9, 1);
  character.add(label);

  return character;
}

// ========================================
// KONTROL
// ========================================

function createControls() {
  const joystick = document.getElementById("joystick");
  const jumpButton = document.getElementById("jumpButton");
  const attackButton = document.getElementById("attackButton");
  const cameraButton = document.getElementById("cameraButton");

  // ANALOG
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

    moveX = dx / max;
    moveY = dy / max;

    knob.style.transform = `translate(${dx}px, ${dy}px)`;
  }

  function resetJoystick(e) {
    if (e.pointerId !== joyPointer) return;

    joyPointer = null;
    moveX = 0;
    moveY = 0;

    knob.style.transform = "translate(0px,0px)";
  }

  joystick.addEventListener("pointerup", resetJoystick);
  joystick.addEventListener("pointercancel", resetJoystick);

  joystick.addEventListener("lostpointercapture", () => {
    joyPointer = null;
    moveX = 0;
    moveY = 0;
    knob.style.transform = "translate(0px,0px)";
  });

  // KAMERA GESER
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

    cameraPitch = THREE.MathUtils.clamp(
      cameraPitch,
      -0.15,
      1.1
    );

    lastX = e.clientX;
    lastY = e.clientY;
  });

  function stopLook(e) {
    if (e.pointerId === lookPointer) {
      lookPointer = null;
    }
  }

  renderer.domElement.addEventListener("pointerup", stopLook);
  renderer.domElement.addEventListener("pointercancel", stopLook);

  // KEYBOARD
  const keys = {};

  window.addEventListener("keydown", e => {
    keys[e.key.toLowerCase()] = true;

    moveX =
      (keys["d"] || keys["arrowright"] ? 1 : 0) -
      (keys["a"] || keys["arrowleft"] ? 1 : 0);

    moveY =
      (keys["s"] || keys["arrowdown"] ? 1 : 0) -
      (keys["w"] || keys["arrowup"] ? 1 : 0);
  });

  window.addEventListener("keyup", e => {
    keys[e.key.toLowerCase()] = false;

    moveX =
      (keys["d"] || keys["arrowright"] ? 1 : 0) -
      (keys["a"] || keys["arrowleft"] ? 1 : 0);

    moveY =
      (keys["s"] || keys["arrowdown"] ? 1 : 0) -
      (keys["w"] || keys["arrowup"] ? 1 : 0);
  });

  // LOMPAT DAN SALTO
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

      // Tenaga salto agar kepala tidak menembus tanah
      velocityY = 15.5;

      lastJumpPress = 0;
      return;
    }

    if (!isJumping) {
      velocityY = 8;
      isJumping = true;
      lastJumpPress = now;
      isSalto = false;
      saltoProgress = 0;
    }
  };

  // SERANG
  attackButton.style.touchAction = "none";

  attackButton.onpointerdown = e => {
    e.preventDefault();
    e.stopPropagation();

    attackTime = 0.35;
  };

  // GANTI KAMERA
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
  if (!player || !camera) return;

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

    player.position.addScaledVector(
      movement,
      world.speed * delta
    );

    if (moveY <= 0) {
      player.rotation.y = Math.atan2(
        movement.x,
        movement.z
      );
    }
  }

  // ANIMASI JALAN
  const t = clock.elapsedTime * 12;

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

  // LOMPAT DAN GRAVITASI
  if (isJumping) {
    player.position.y += velocityY * delta;
    velocityY -= 20 * delta;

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

    // MENDARAT
    if (player.position.y <= 0) {
      player.position.y = 0;
      velocityY = 0;
      isJumping = false;

      isSalto = false;
      saltoProgress = 0;
      lastJumpPress = 0;

      player.userData.bodyPivot.rotation.x = 0;
    }
  }

  // ANIMASI SERANG
  if (attackTime > 0) {
    attackTime -= delta;
    rightArm.rotation.x = -1.5;
  }

  // AWAN BERGERAK
  for (const cloud of clouds) {
    cloud.position.x += delta * 1.2;

    if (cloud.position.x > 300) {
      cloud.position.x = -300;
    }
  }

  updateCamera();
}

// ========================================
// LOOP GAME
// ========================================

function startGameLoop() {
  if (animationId !== null) return;

  animate();
}

function animate() {
  animationId = requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);

  if (!isPaused) {
    updateGame(delta);

    if (multiplayer) {
      multiplayer.sendState();
      multiplayer.updateRemotePlayers(delta);
    }
  }

  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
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
