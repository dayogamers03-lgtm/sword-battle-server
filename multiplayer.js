 
const MP = {
  channel: null,
  players: {},
  active: false,
  playerId: null,
  lastSend: 0
};

// MASUK SERVER UTAMA
async function joinMultiplayer() {
  if (!user || !profile) {
    alert("Silakan login terlebih dahulu!");
    return;
  }

  if (MP.active) return;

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
    })
    .on("broadcast", { event: "leave" }, ({ payload }) => {
      if (payload) removeRemotePlayer(payload.id);
    });

  MP.channel.subscribe(async status => {
    if (status === "SUBSCRIBED") {
      MP.active = true;

      await MP.channel.track({
        id: MP.playerId,
        username: profile.username,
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

// MEMBUAT KARAKTER PEMAIN LAIN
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

  remote.target.set(
    Number(data.x) || 0,
    Number(data.y) || 0,
    Number(data.z) || 0
  );

  remote.rotation = Number(data.rotation) || 0;
}

// HAPUS KARAKTER
function removeRemotePlayer(id) {
  const remote = MP.players[id];

  if (remote && remote.model && scene) {
    scene.remove(remote.model);
  }

  delete MP.players[id];
  updateMultiplayerPlayers();
}

// KIRIM POSISI PEMAIN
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
      username: profile.username,
      x: player.position.x,
      y: player.position.y,
      z: player.position.z,
      rotation: player.rotation.y,
      skin: equippedSkin
    }
  });
}

// UPDATE POSISI KARAKTER LAIN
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

// JUMLAH PEMAIN
function updateMultiplayerPlayers() {
  if (!MP.active) return;

  const total = Object.keys(MP.players).length + 1;

  $("roomMessage").textContent =
    "SERVER UTAMA • PEMAIN ONLINE: " + total;
}

// KELUAR SERVER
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

  $("roomMessage").textContent = "";
}

// TOMBOL MULTIPLAYER
$("multiButton").onclick = async () => {
  showScreen("multiScreen");
  await joinMultiplayer();
};

$("backMulti").onclick = async () => {
  await leaveMultiplayer();
  showScreen("menuScreen");
};

// UPDATE POSISI SECARA BERKALA
setInterval(() => {
  if (MP.active && running) {
    sendMultiplayerPosition();
  }
}, 100);

// DIPANGGIL DARI GAME LOOP
window.updateRemotePlayers = updateRemotePlayers;
