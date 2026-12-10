 
const MP = {
  channel: null,
  players: {},
  active: false,
  playerId: null,
  lastSend: 0
};

// ========================================
// PANEL DAFTAR PLAYER
// ========================================

function createPlayerListPanel() {
  if (document.getElementById("mpPlayerList")) return;

  const style = document.createElement("style");
  style.id = "mpPlayerListStyle";
  style.textContent = `
    #mpPlayerList {
      position: fixed;
      top: 12px;
      right: 12px;
      width: 190px;
      max-height: 45vh;
      overflow-y: auto;
      z-index: 9999;
      background: rgba(10, 18, 30, 0.92);
      border: 1px solid rgba(100,180,255,0.5);
      border-radius: 12px;
      padding: 10px;
      color: white;
      font-family: Arial, sans-serif;
      box-shadow: 0 4px 15px rgba(0,0,0,0.4);
      display: none;
    }

    #mpPlayerList .mp-title {
      font-size: 13px;
      font-weight: bold;
      margin-bottom: 9px;
      color: #62c5ff;
      border-bottom: 1px solid #34465c;
      padding-bottom: 8px;
    }

    #mpPlayerList .mp-player {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 5px;
      padding: 7px 5px;
      margin-bottom: 4px;
      background: rgba(255,255,255,0.06);
      border-radius: 6px;
      font-size: 12px;
    }

    #mpPlayerList .mp-name {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-weight: bold;
    }

    #mpPlayerList .mp-level {
      color: #ffd45c;
      white-space: nowrap;
      font-size: 11px;
    }

    #mpPlayerList .mp-me {
      color: #65e89a;
    }
  `;

  document.head.appendChild(style);

  const panel = document.createElement("div");
  panel.id = "mpPlayerList";

  document.body.appendChild(panel);
}

// ========================================
// MASUK SERVER UTAMA
// ========================================

async function joinMultiplayer() {
  if (!user || !profile) {
    alert("Silakan login terlebih dahulu!");
    return;
  }

  if (MP.active) return;

  createPlayerListPanel();

  MP.playerId = user.id;
  $("roomMessage").textContent = "Menghubungkan ke server...";

  MP.channel = sb.channel("sword-battle-main", {
    config: {
      presence: { key: user.id },
      broadcast: { self: false }
    }
  });

  MP.channel
    .on("presence", { event: "sync" }, () => {
      const state = MP.channel.presenceState();

      Object.keys(state).forEach(id => {
        if (id === MP.playerId) return;

        const info = state[id][0];
        if (info) createRemotePlayer(id, info);
      });

      Object.keys(MP.players).forEach(id => {
        if (!state[id]) removeRemotePlayer(id);
      });

      updateMultiplayerPlayers();
    })

    .on("broadcast", { event: "position" }, ({ payload }) => {
      if (!payload || payload.id === MP.playerId) return;

      createRemotePlayer(payload.id, payload);
      updateMultiplayerPlayers();
    })

    .on("broadcast", { event: "leave" }, ({ payload }) => {
      if (payload) removeRemotePlayer(payload.id);
    });

  MP.channel.subscribe(async status => {
    if (status === "SUBSCRIBED") {
      MP.active = true;

      await MP.channel.track({
        id: MP.playerId,
        username: profile.username || "Player",
        level: Number(profile.level || profile.lvl || 1),
        x: 0,
        y: 0,
        z: 0,
        rotation: 0,
        skin: equippedSkin
      });

      $("roomMessage").textContent = "Berhasil masuk server!";

      updateMultiplayerPlayers();
    }

    if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
      $("roomMessage").textContent =
        "Gagal terhubung. Periksa pengaturan Realtime Supabase.";
    }
  });
}

// ========================================
// MEMBUAT KARAKTER PEMAIN LAIN
// ========================================

function createRemotePlayer(id, data) {
  if (!scene || !data) return;

  let remote = MP.players[id];

  if (!remote) {
    const skin = shopCatalog.find(
      item => item.id === data.skin && item.type === "skin"
    );

    const model = makeKnight(skin ? skin.color : 0x2879db);

    scene.add(model);

    remote = {
      model,
      username: data.username || "Player",
      level: Number(data.level || 1),
      target: new THREE.Vector3(
        Number(data.x) || 0,
        Number(data.y) || 0,
        Number(data.z) || 0
      ),
      rotation: Number(data.rotation) || 0
    };

    MP.players[id] = remote;
  }

  remote.username = data.username || remote.username;
  remote.level = Number(data.level || remote.level || 1);

  remote.target.set(
    Number(data.x) || 0,
    Number(data.y) || 0,
    Number(data.z) || 0
  );

  remote.rotation = Number(data.rotation) || 0;
}

// ========================================
// HAPUS KARAKTER
// ========================================

function removeRemotePlayer(id) {
  const remote = MP.players[id];

  if (remote && remote.model && scene) {
    scene.remove(remote.model);
  }

  delete MP.players[id];

  updateMultiplayerPlayers();
}

// ========================================
// KIRIM POSISI PEMAIN
// ========================================

async function sendMultiplayerPosition() {
  if (!MP.active || !MP.channel || !player || !running) return;

  const now = Date.now();
  if (now - MP.lastSend < 100) return;

  MP.lastSend = now;

  await MP.channel.send({
    type: "broadcast",
    event: "position",
    payload: {
      id: MP.playerId,
      username: profile.username || "Player",
      level: Number(profile.level || profile.lvl || 1),
      x: player.position.x,
      y: player.position.y,
      z: player.position.z,
      rotation: player.rotation.y,
      skin: equippedSkin
    }
  });
}

// ========================================
// UPDATE POSISI KARAKTER LAIN
// ========================================

function updateRemotePlayers(dt) {
  Object.values(MP.players).forEach(remote => {
    if (!remote.model) return;

    remote.model.position.lerp(
      remote.target,
      Math.min(1, dt * 12)
    );

    remote.model.rotation.y = remote.rotation;

    const moving =
      remote.model.position.distanceTo(remote.target) > 0.08;

    animateKnight(remote.model, dt, moving);
  });
}

// ========================================
// DAFTAR PLAYER ONLINE
// ========================================

function updateMultiplayerPlayers() {
  if (!MP.active || !MP.channel) return;

  createPlayerListPanel();

  const panel = document.getElementById("mpPlayerList");
  if (!panel) return;

  panel.style.display = "block";

  const state = MP.channel.presenceState();
  const onlinePlayers = [];

  // Ambil semua pemain dari Presence
  Object.keys(state).forEach(id => {
    const info = state[id] && state[id][0];
    if (!info) return;

    onlinePlayers.push({
      id,
      username: info.username || "Player",
      level: Number(info.level || 1)
    });
  });

  // Pastikan pemain sendiri tetap terlihat
  if (!onlinePlayers.some(p => p.id === MP.playerId)) {
    onlinePlayers.push({
      id: MP.playerId,
      username: profile.username || "Player",
      level: Number(profile.level || profile.lvl || 1)
    });
  }

  // Maksimal 10 pemain
  const total = Math.min(onlinePlayers.length, 10);

  panel.innerHTML = "";

  const title = document.createElement("div");
  title.className = "mp-title";
  title.textContent = "PLAYER ONLINE " + total + "/10";
  panel.appendChild(title);

  onlinePlayers.slice(0, 10).forEach(p => {
    const item = document.createElement("div");
    item.className = "mp-player";

    const name = document.createElement("span");
    name.className = "mp-name";

    if (p.id === MP.playerId) {
      name.classList.add("mp-me");
      name.textContent = p.username + " (Kamu)";
    } else {
      name.textContent = p.username;
    }

    const level = document.createElement("span");
    level.className = "mp-level";
    level.textContent = "Lv. " + p.level;

    item.appendChild(name);
    item.appendChild(level);
    panel.appendChild(item);
  });

  $("roomMessage").textContent =
    "SERVER UTAMA • PEMAIN ONLINE: " + total + "/10";
}

// ========================================
// KELUAR SERVER
// ========================================

async function leaveMultiplayer() {
  if (!MP.channel) return;

  try {
    await MP.channel.send({
      type: "broadcast",
      event: "leave",
      payload: { id: MP.playerId }
    });

    await sb.removeChannel(MP.channel);
  } catch (e) {
    console.error(e);
  }

  Object.keys(MP.players).forEach(removeRemotePlayer);

  MP.channel = null;
  MP.active = false;
  MP.players = {};

  const panel = document.getElementById("mpPlayerList");
  if (panel) panel.style.display = "none";

  $("roomMessage").textContent = "";
}

// ========================================
// TOMBOL MULTIPLAYER
// ========================================

$("multiButton").onclick = async () => {
  showScreen("multiScreen");
  await joinMultiplayer();
};

$("backMulti").onclick = async () => {
  await leaveMultiplayer();
  showScreen("menuScreen");
};

// ========================================
// UPDATE POSISI BERKALA
// ========================================

setInterval(() => {
  if (MP.active && running) {
    sendMultiplayerPosition();
  }
}, 100);

// DIPANGGIL DARI GAME LOOP
window.updateRemotePlayers = updateRemotePlayers;
