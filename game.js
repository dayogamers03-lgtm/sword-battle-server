
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
import { sb } from "./config.js";
import { MultiplayerClient } from "./multiplayer.js";
// ========================================
// CHIBI KINGDOM PVP
// GAME ENGINE
// ========================================

console.log("CHIBI KINGDOM PVP STARTED");

// ========================================
// VARIABEL UTAMA
// ========================================

let scene;
let camera;
let renderer;
let player;
let animationId;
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
let lastTime = 0;
let clock = new THREE.Clock();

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

let customization = JSON.parse(
  localStorage.getItem("chibiCustomization") || "null"
) || JSON.parse(JSON.stringify(defaultCustomization));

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

// TOMBOL PLAY
document.getElementById("playButton").onclick = async () => {
  menuScreen.hidden = true;
  gameScreen.hidden = false;

  if (!renderer) {
    initGame();
  } else {
    isPaused = false;
    document.getElementById("pauseButton").textContent = "PAUSE";
    clock.start();
    animate();
  }

  resizeGame();

  try {
    const joined = await multiplayer.connect();

    if (!joined) {
      alert("Server penuh! Silakan coba server lain.");
    }
  } catch (error) {
    console.error("Multiplayer error:", error);
    alert("Gagal terhubung ke server. Periksa koneksi internet.");
  }
};

// ========================================
// SISTEM AKSESORI KARAKTER
// ========================================

function addAccessory(character, type, model, color) {

  const root = character.userData.accessoryRoot;
  if (!root) return;

  const group = new THREE.Group();

  const material = new THREE.MeshStandardMaterial({
    color: color,
    roughness: 0.65,
    metalness: type === "armor" ? 0.45 : 0.1
  });

  const addMesh = (geometry, x, y, z, sx = 1, sy = 1, sz = 1) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    mesh.castShadow = true;
    group.add(mesh);
    return mesh;
  };

  if (model === "none") return;

  // SAYAP
  if (type === "wings") {

    const wingColor = material;

    if (model === "angel" || model === "dragon" || model === "demon") {

      for (const side of [-1, 1]) {

        const wing = new THREE.Group();
        wing.position.set(side * 0.48, 0.35, -0.35);
        wing.rotation.z = side * -0.35;

        const base = new THREE.Mesh(
          new THREE.SphereGeometry(0.35, 12, 12),
          wingColor
        );

        base.scale.set(1.1, 1.5, 0.25);
        wing.add(base);

        for (let i = 0; i < 4; i++) {
          const feather = new THREE.Mesh(
            new THREE.ConeGeometry(0.17, 0.85, 8),
            wingColor
          );

          feather.position.set(
            side * (0.2 + i * 0.12),
            -0.25 - i * 0.08,
            0
          );

          feather.rotation.z = side * -0.7;
          wing.add(feather);
        }

        group.add(wing);
      }
    }
  }

  // ARMOR DADA
  if (type === "armor") {

    if (model === "iron" || model === "gold" || model === "knight") {

      addMesh(
        new THREE.BoxGeometry(1.05, 0.85, 0.35),
        0, -0.12, 0,
        1, 1, 1
      );

      for (const side of [-1, 1]) {
        addMesh(
          new THREE.SphereGeometry(0.28, 12, 12),
          side * 0.58, 0.18, 0,
          1, 0.8, 0.8
        );
      }
    }
  }

  // TAS / BACKPACK
  if (type === "backpack") {

    if (model === "small" || model === "adventure" || model === "royal") {

      addMesh(
        new THREE.BoxGeometry(0.65, 0.8, 0.35),
        0, 0.05, -0.55
      );

      addMesh(
        new THREE.SphereGeometry(0.13, 10, 10),
        0, 0.5, -0.55,
        1, 1, 0.7
      );
    }
  }

  // TOPENG
  if (type === "mask") {

    if (model === "ninja" || model === "skull" || model === "royal") {

      addMesh(
        new THREE.SphereGeometry(0.48, 16, 12),
        0, 1.05, 0.57,
        1, 0.48, 0.25
      );

      // Bagian mata dibuat terbuka dengan dua lapisan hitam
      const eyeMaterial = new THREE.MeshBasicMaterial({ color: 0x111111 });

      for (const side of [-1, 1]) {
        const eye = new THREE.Mesh(
          new THREE.SphereGeometry(0.09, 10, 10),
          eyeMaterial
        );

        eye.position.set(side * 0.23, 1.12, 0.79);
        group.add(eye);
      }
    }
  }

  // TOPI
  if (type === "hat") {

    if (model === "crown" || model === "wizard" || model === "cowboy") {

      addMesh(
        new THREE.CylinderGeometry(0.52, 0.52, 0.12, 20),
        0, 1.8, 0
      );

      if (model === "crown") {

        addMesh(
          new THREE.CylinderGeometry(0.35, 0.48, 0.35, 8),
          0, 2.02, 0
        );

        for (let i = 0; i < 5; i++) {
          addMesh(
            new THREE.SphereGeometry(0.09, 8, 8),
            -0.3 + i * 0.15, 2.25, 0
          );
        }

      } else if (model === "wizard") {

        addMesh(
          new THREE.ConeGeometry(0.4, 0.8, 12),
          0, 2.22, 0
        );

      } else {

        addMesh(
          new THREE.CylinderGeometry(0.3, 0.3, 0.3, 12),
          0, 1.98, 0
        );
      }
    }
  }

  root.add(group);
}

// Memasang semua aksesori yang dipilih
function applyCustomization(character) {

  if (!character || !character.userData) return;

  const data = character.userData;

  data.bodyMaterial.color.set(customization.body);
  data.armMaterial.color.set(customization.body);
  data.handMaterial.color.set(customization.hands);
  data.legMaterial.color.set(customization.feet);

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
// LAYAR CUSTOM KARAKTER
// ========================================

function openCustomization(content) {

  content.innerHTML = `
    <div class="custom-layout">

      <div class="custom-preview">
        <canvas id="customPreviewCanvas"></canvas>
        <div class="custom-preview-label">
          PREVIEW KARAKTER
        </div>
      </div>

      <div class="custom-section">
        <h3>AKSESORI</h3>
        <div class="custom-options" id="accessoryOptions"></div>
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
        <button id="saveCustomButton">SIMPAN</button>
      </div>

    </div>
  `;

  startCustomPreview();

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
      applyCustomization(previewCharacter);
    }

    if (player) {
      applyCustomization(player);
    }

    // Update warna tombol pilihan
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

  document.getElementById("saveCustomButton").onclick = () => {
    saveCustomization();

    if (player) {
      applyCustomization(player);
    }

    alert("Custom karakter berhasil disimpan!");
  };

  document.getElementById("resetCustomButton").onclick = () => {
    customization = JSON.parse(
      JSON.stringify(defaultCustomization)
    );

    saveCustomization();
    openCustomization(content);
  };

  refreshPreview();
}

// ========================================
// PREVIEW 3D CUSTOM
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

  previewCamera = new THREE.PerspectiveCamera(
    38,
    canvas.clientWidth / canvas.clientHeight,
    0.1,
    100
  );

  previewCamera.position.set(0, 2.4, 7.5);
  previewCamera.lookAt(0, 1.5, 0);

  previewRenderer = new THREE.WebGLRenderer({
    canvas: canvas,
    antialias: true,
    alpha: false
  });

  previewRenderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 1.5)
  );

  previewRenderer.setSize(
    canvas.clientWidth,
    canvas.clientHeight
  );

  previewRenderer.outputColorSpace = THREE.SRGBColorSpace;

  const light = new THREE.HemisphereLight(
    0xffffff,
    0x40516a,
    2
  );

  previewScene.add(light);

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

    if (!previewRenderer || !previewScene) return;

    previewCharacter.rotation.y += 0.003;

    previewRenderer.render(
      previewScene,
      previewCamera
    );

    previewAnimationId = requestAnimationFrame(renderPreview);
  }

  renderPreview();
}

// ========================================
// MENU SEMUA FITUR GAME
// ========================================

function openFeature(name) {
  const feature = document.getElementById("featureScreen");
  const title = document.getElementById("featureTitle");
  const content = document.getElementById("featureContent");

  title.textContent = name;
  content.innerHTML = "";

  // MULTIPLAYER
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

  // PERTEMANAN
  if (name === "PERTEMANAN") {
    content.innerHTML = `
      <h3>CARI TEMAN</h3>
      <input id="friendSearch" placeholder="Masukkan username">
      <button id="searchFriendButton">CARI PEMAIN</button>
      <h3>DAFTAR TEMAN</h3>
      <p>Belum ada teman.</p>
    `;
  }

  // SHOP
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

// CUSTOM KARAKTER
if (name === "CUSTOM KARAKTER") {
  feature.hidden = false;
  openCustomization(content);
}


  // STATISTIK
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

// TOMBOL MENU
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

// TOMBOL KEMBALI

document.getElementById("featureBackButton").onclick = () => {

  stopCustomPreview();

  document.getElementById("featureScreen").hidden = true;
  document.getElementById("menuScreen").hidden = false;
};


// ========================================
// MENU PAUSE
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

  if (multiplayer) {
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
// MEMBUAT GAME
// ========================================

function initGame() {

  scene = new THREE.Scene();

  scene.background = new THREE.Color(0x83c9ff);

  scene.fog = new THREE.Fog(
    0x83c9ff,
    100,
    550
  );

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
    Math.min(window.devicePixelRatio, 1.5)
  );

  renderer.setSize(
    window.innerWidth,
    window.innerHeight
  );

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  renderer.outputColorSpace = THREE.SRGBColorSpace;

  document.getElementById("gameCanvas").appendChild(
    renderer.domElement
  );

  // Pencahayaan
  const ambient = new THREE.HemisphereLight(
    0xffffff,
    0x56734b,
    2
  );

  scene.add(ambient);

  const sunlight = new THREE.DirectionalLight(
    0xffffff,
    2.5
  );

  sunlight.position.set(80, 120, 50);

  sunlight.castShadow = true;

  sunlight.shadow.mapSize.set(1024, 1024);

  scene.add(sunlight);

  // Dunia
  createGround();
  createSun();
  createClouds();
  createTrees();

  // Karakter
  player = createChibi(username);

  scene.add(player);

multiplayer = new MultiplayerClient({

  sb: sb,

  username: username,

  roomId: "world-1",

  createRemotePlayer: (data) => {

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

    moving:
      Math.abs(moveX) > 0.05 ||
      Math.abs(moveY) > 0.05,

    attacking: attackTime > 0

  }),

  onPlayersChange: (players) => {
    console.log("Pemain di server:", players.length + 1);
  },

  onConnectionChange: (status) => {
    console.log("Status server:", status);
  },

  onError: (error) => {
    console.error("Multiplayer:", error);
  }

});

  camera.position.set(0, 5, 9);

  updateCamera();

  createControls();

  window.addEventListener("resize", resizeGame);

  clock.start();

  animate();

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

  const ground = new THREE.Mesh(
    geometry,
    material
  );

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
    new THREE.MeshBasicMaterial({
      color: 0xffe58a
    })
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
        new THREE.SphereGeometry(
          3 + Math.random() * 2,
          12,
          12
        ),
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
      new THREE.CylinderGeometry(
        0.35,
        0.5,
        4,
        8
      ),
      new THREE.MeshStandardMaterial({
        color: 0x79502c
      })
    );

    trunk.position.y = 2;

    const leaves = new THREE.Mesh(
      new THREE.SphereGeometry(
        2.5,
        10,
        10
      ),
      new THREE.MeshStandardMaterial({
        color: 0x247c39
      })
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


function createChibi(name) {

  const character = new THREE.Group();

  // Pivot untuk gerakan salto di tengah badan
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
      new THREE. armMaterial(0.16, 0.48, 4, 8),
      clothes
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

  leftArm.position.set(-0.58, 1.8 - 1.5, 0);
  rightArm.position.set(0.58, 1.8 - 1.5, 0);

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

  // DATA ANIMASI
  
character.userData.bodyPivot = bodyPivot;
character.userData.leftArm = leftArm;
character.userData.rightArm = rightArm;
character.userData.leftLeg = leftLeg;
character.userData.rightLeg = rightLeg;

// Material untuk custom
character.userData.bodyMaterial = clothes;
character.userData.armMaterial = armMaterial;
character.userData.handMaterial = handMaterial;
character.userData.legMaterial = legMaterial;

// Tempat aksesori
const accessoryRoot = new THREE.Group();
bodyPivot.add(accessoryRoot);
character.userData.accessoryRoot = accessoryRoot;

// Custom hanya diterapkan ke karakter utama
if (name === username) {
  applyCustomization(character);
}


  // NAMA PEMAIN (TIDAK IKUT BERPUTAR)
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

  // ========================================
  // ANALOG
  // ========================================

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

  // ========================================
  // KAMERA DENGAN GESER LAYAR
  // ========================================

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

  // ========================================
  // KEYBOARD
  // ========================================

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

  // ========================================
  // LOMPAT DAN DOUBLE TAP SALTO
  // ========================================

  jumpButton.style.touchAction = "none";

  jumpButton.onpointerdown = e => {
    e.preventDefault();
    e.stopPropagation();

    const now = performance.now();

    // Tekan kedua dalam 350 ms saat masih di udara
    if (
  isJumping &&
  lastJumpPress > 0 &&
  now - lastJumpPress <= jumpDoubleTapTime &&
  !isSalto
) {
  isSalto = true;
  saltoProgress = 0;

  // Tambahan tenaga ke atas saat salto
  velocityY = 14;

  lastJumpPress = 0;
  return;
}

    // Lompat pertama
    if (!isJumping) {
      velocityY = 8;
      isJumping = true;
      lastJumpPress = now;
      isSalto = false;
      saltoProgress = 0;
    }
  };

  // ========================================
  // SERANG
  // ========================================

  attackButton.style.touchAction = "none";

  attackButton.onpointerdown = e => {
    e.preventDefault();
    e.stopPropagation();

    attackTime = 0.35;
  };

  // ========================================
  // GANTI KAMERA
  // ========================================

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

  const moving =
    Math.abs(moveX) > 0.05 ||
    Math.abs(moveY) > 0.05;

  // GERAKAN BERDASARKAN KAMERA
  const direction = new THREE.Vector3(
    moveX,
    0,
    moveY
  );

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

    // Saat mundur, karakter tetap menghadap arah semula
    if (moveY <= 0) {
      player.rotation.y = Math.atan2(
        movement.x,
        movement.z
      );
    }

  } // PENUTUP if movement.length()


// ANIMASI BERJALAN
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

// ANIMASI SALTO DARI TENGAH BADAN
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