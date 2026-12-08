
// ======================================
// SWORD BATTLE 3D - MULTIPLAYER
// ONE SHARED SERVER
// ======================================

const MP = {
  channel: null,
  players: {},
  active: false,
  playerId: null,
  lastUpdate: 0,
  updateInterval: 100,
  username: "Player",
  lastAttack: 0
};

// MASUK SERVER
async function joinMultiplayer() {
  if (!user || !profile) {
    alert("Silakan login terlebih dahulu!");
    return;
  }

  if (MP.active) return;

  MP.playerId = user.id;
  MP.username = profile.username;

  $("roomMessage").textContent = "Menghubungkan ke server...";

  MP.channel = sb.channel("sword-battle-main", {
    config: {
      presence: {
        key: user.id
      }
    }
  });

  // PEMAIN MASUK
  MP.channel.on("presence", {
    event: "sync"
  }, () => {
    const state = MP.channel.presenceState();

    MP.players = {};

    Object.keys(state).forEach(id => {
      const info = state[id][0];

      if (id !== MP.playerId) {
        MP.players[id] = info;
      }
    });

    updateMultiplayerPlayers();
  });

  // POSISI PEMAIN LAIN
  MP.channel.on("broadcast", {
    event: "position"
  }, ({ payload }) => {
    if (!payload || payload.id === MP.playerId) return;

    MP.players[payload.id] = payload;
    updateMultiplayerPlayers();
  });

  // PEMAIN KELUAR
  MP.channel.on("broadcast", {
    event: "leave"
  }, ({ payload }) => {
    if (!payload) return;

    delete MP.players[payload.id];
    removeMultiplayerPlayer(payload.id);
    updateMultiplayerPlayers();
  });

  // SERANGAN
  MP.channel.on("broadcast", {
    event: "attack"
  }, ({ payload }) => {
    if (!payload || payload.id === MP.playerId) return;

    showMultiplayerAttack(payload);
  });

  MP.channel.subscribe(async status => {
    if (status === "SUBSCRIBED") {
      MP.active = true;

      await MP.channel.track({
        id: MP.playerId,
        username: MP.username,
        x: 0,
        y: 0,
        z: 0,
        rotation: 0,
        skin: equippedSkin,
        weapon: equippedWeapon
      });

      $("roomMessage").textContent =
        "Berhasil masuk server!";

      updateMultiplayerPlayers();
    }

    if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
      $("roomMessage").textContent =
        "Gagal terhubung ke server.";
    }
  });
}

// KIRIM POSISI
async function sendMultiplayerPosition() {
  if (!MP.active || !player || !MP.channel) return;

  const now = Date.now();

  if (now - MP.lastUpdate < MP.updateInterval) return;

  MP.lastUpdate = now;

  await MP.channel.send({
    type: "broadcast",
    event: "position",
    payload: {
      id: MP.playerId,
      username: MP.username,
      x: player.position.x,
      y: player.position.y,
      z: player.position.z,
      rotation: player.rotation.y,
      skin: equippedSkin,
      weapon: equippedWeapon
    }
  });
}

// KIRIM SERANGAN
async function sendMultiplayerAttack() {
  if (!MP.active || !MP.channel) return;

  const now = Date.now();

  if (now - MP.lastAttack < 300) return;

  MP.lastAttack = now;

  await MP.channel.send({
    type: "broadcast",
    event: "attack",
    payload: {
      id: MP.playerId,
      username: MP.username,
      x: player.position.x,
      z: player.position.z,
      rotation: player.rotation.y,
      weapon: equippedWeapon
    }
  });
}

// TAMPILKAN PEMAIN LAIN
function updateMultiplayerPlayers() {
  if ($("roomMessage") && MP.active) {
    const count = Object.keys(MP.players).length + 1;

    $("roomMessage").textContent =
      "Pemain online: " + count;
  }
}

// HAPUS PEMAIN
function removeMultiplayerPlayer(id) {
  if (MP.players[id]?.model && scene) {
    scene.remove(MP.players[id].model);
  }
}

// TAMPILKAN EFEK SERANGAN
function showMultiplayerAttack(data) {
  console.log(data.username + " menyerang!");
}

// KELUAR SERVER
async function leaveMultiplayer() {
  if (!MP.channel) return;

  await MP.channel.send({
    type: "broadcast",
    event: "leave",
    payload: {
      id: MP.playerId
    }
  });

  await sb.removeChannel(MP.channel);

  MP.channel = null;
  MP.active = false;
  MP.players = {};

  $("roomMessage").textContent = "";
}

// HUBUNGKAN KE TOMBOL MULTIPLAYER
$("multiButton").onclick = async () => {
  showScreen("multiScreen");
  await joinMultiplayer();
};

// TOMBOL KEMBALI
$("backMulti").onclick = async () => {
  await leaveMultiplayer();
  showScreen("menuScreen");
};

// KIRIM POSISI SECARA BERKALA
setInterval(() => {
  if (MP.active && running) {
    sendMultiplayerPosition();
  }
}, 100);

// KIRIM SERANGAN DARI GAME
window.sendMultiplayerAttack = sendMultiplayerAttack;
