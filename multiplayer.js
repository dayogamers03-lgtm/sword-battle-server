 
const MP = {
  channel: null,
  players: {},
  active: false,
  playerId: null
};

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
      presence: {
        key: user.id
      }
    }
  });

  MP.channel
    .on("presence", { event: "sync" }, () => {
      const state = MP.channel.presenceState();
      MP.players = {};

      Object.keys(state).forEach(id => {
        if (id !== MP.playerId && state[id][0]) {
          MP.players[id] = state[id][0];
        }
      });

      updateMultiplayerPlayers();
    })
    .on("broadcast", { event: "position" }, ({ payload }) => {
      if (!payload || payload.id === MP.playerId) return;
      MP.players[payload.id] = payload;
      updateMultiplayerPlayers();
    });

  MP.channel.subscribe(async status => {
    if (status === "SUBSCRIBED") {
      MP.active = true;

      await MP.channel.track({
        id: MP.playerId,
        username: profile.username
      });

      $("roomMessage").textContent =
        "Berhasil masuk server!";
    }

    if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
      $("roomMessage").textContent =
        "Gagal terhubung. Periksa koneksi server.";
    }
  });
}

function updateMultiplayerPlayers() {
  if (!MP.active) return;

  const total = Object.keys(MP.players).length + 1;

  $("roomMessage").textContent =
    "Server online • Pemain: " + total;
}

async function leaveMultiplayer() {
  if (!MP.channel) return;

  await sb.removeChannel(MP.channel);

  MP.channel = null;
  MP.active = false;
  MP.players = {};

  $("roomMessage").textContent = "";
}

$("multiButton").onclick = async () => {
  showScreen("multiScreen");
  await joinMultiplayer();
};

$("backMulti").onclick = async () => {
  await leaveMultiplayer();
  showScreen("menuScreen");
};
