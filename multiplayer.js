 
(() => {
  // ======================================
  // SUPABASE CONFIGURATION
  // ======================================

  const SUPABASE_URL =
    "https://vpwtvwneglmllheentra.supabase.co";

  const SUPABASE_KEY =
    "sb_publishable_6aSDqVyM25nzndPxoMUG8Q_T2A8H9KO";

  if (!window.supabase) {
    alert("Supabase belum berhasil dimuat!");
    return;
  }

  const sb = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
  );

  // ======================================
  // MULTIPLAYER DATA
  // ======================================

  const playerId = (window.crypto && crypto.randomUUID)
    ? crypto.randomUUID()
    : "player-" + Math.random().toString(36).slice(2);

  let onlineChannel = null;
  let multiplayerMode = false;
  let remotePlayers = {};
  let sendTimer = null;

  function roomMessage(message) {
    const el = document.getElementById("roomInfo");
    if (el) el.textContent = message;
  }

  // ======================================
  // CREATE ROOM
  // ======================================

  async function createRoom() {
    const code = Math.random()
      .toString(36)
      .substring(2, 8)
      .toUpperCase();

    roomMessage("Membuat room...");

    const { error } = await sb
      .from("game_rooms")
      .insert({
        id: code,
        room_name: "Room " + code
      });

    if (error) {
      roomMessage("Error: " + error.message);
      return;
    }

    await connectRoom(code);
  }

  // ======================================
  // JOIN ROOM
  // ======================================

  async function joinRoom() {
    const code = document
      .getElementById("joinRoomInput")
      .value.trim().toUpperCase();

    if (!code) {
      roomMessage("Masukkan kode room!");
      return;
    }

    roomMessage("Mencari room...");

    const { data, error } = await sb
      .from("game_rooms")
      .select("*")
      .eq("id", code)
      .maybeSingle();

    if (error || !data) {
      roomMessage("Room tidak ditemukan: " + (error?.message || ""));
      return;
    }

    await connectRoom(code);
  }

  // ======================================
  // CONNECT ROOM
  // ======================================

  async function connectRoom(code) {
    if (onlineChannel) {
      await leaveRoom();
    }

    roomMessage("Menghubungkan ke room " + code + "...");

    onlineChannel = sb.channel("sword-room-" + code, {
      config: {
        presence: { key: playerId },
        broadcast: { self: false }
      }
    });

    onlineChannel
      .on("presence", { event: "sync" }, updatePlayers)

      .on("broadcast", { event: "player-state" }, ({ payload }) => {
        if (payload && payload.id !== playerId) {
          moveRemotePlayer(payload);
        }
      })

      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await onlineChannel.track({
            id: playerId,
            x: player.position.x,
            z: player.position.z,
            rotation: player.rotation.y
          });

          roomMessage("Berhasil masuk room: " + code);

          document.getElementById(
            "startOnlineButton"
          ).disabled = false;

          document.getElementById(
            "startOnlineButton"
          ).style.display = "block";

          document.getElementById(
            "leaveRoomButton"
          ).style.display = "block";
        }

        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          roomMessage("Koneksi gagal: " + status);
        }
      });
  }

  // ======================================
  // REMOTE PLAYER
  // ======================================

  function updatePlayers() {
    if (!onlineChannel) return;

    const state = onlineChannel.presenceState();
    const found = {};

    Object.keys(state).forEach((id) => {
      if (id === playerId) return;

      const data = state[id][0];
      if (!data) return;

      found[id] = true;

      moveRemotePlayer({
        id,
        x: data.x,
        z: data.z,
        rotation: data.rotation
      });
    });

    Object.keys(remotePlayers).forEach((id) => {
      if (!found[id]) {
        scene.remove(remotePlayers[id]);
        delete remotePlayers[id];
      }
    });
  }

  function moveRemotePlayer(data) {
    let model = remotePlayers[data.id];

    if (!model) {
      model = new THREE.Group();
      scene.add(model);

      buildKnight(model, 0xc52c35, "male");
      remotePlayers[data.id] = model;
    }

    model.position.set(
      Number(data.x) || 0,
      0,
      Number(data.z) || 0
    );

    model.rotation.y = Number(data.rotation) || 0;
  }

  // ======================================
  // SEND POSITION
  // ======================================

  async function sendPosition() {
    if (!multiplayerMode || !onlineChannel) return;

    await onlineChannel.send({
      type: "broadcast",
      event: "player-state",
      payload: {
        id: playerId,
        x: player.position.x,
        z: player.position.z,
        rotation: player.rotation.y
      }
    });
  }

  // ======================================
  // START ONLINE
  // ======================================

  function startOnline() {
    if (!onlineChannel) {
      roomMessage("Buat atau gabung room dahulu!");
      return;
    }

    multiplayerMode = true;

    startBattle();

    enemy.visible = false;

    if (sendTimer) clearInterval(sendTimer);

    sendTimer = setInterval(sendPosition, 100);
  }

  // ======================================
  // LEAVE ROOM
  // ======================================

  async function leaveRoom() {
    multiplayerMode = false;

    if (sendTimer) {
      clearInterval(sendTimer);
      sendTimer = null;
    }

    if (onlineChannel) {
      await sb.removeChannel(onlineChannel);
      onlineChannel = null;
    }

    Object.values(remotePlayers).forEach((model) => {
      scene.remove(model);
    });

    remotePlayers = {};

    if (typeof enemy !== "undefined") {
      enemy.visible = true;
    }

    document.getElementById("startOnlineButton").disabled = true;
    document.getElementById("startOnlineButton").style.display = "none";
    document.getElementById("leaveRoomButton").style.display = "none";

    roomMessage("Sudah keluar dari room.");
  }

  // ======================================
  // BUTTONS
  // ======================================

  document.getElementById("multiplayerButton")
    .addEventListener("click", () => showScreen("multiplayerScreen"));

  document.getElementById("createRoomButton")
    .addEventListener("click", createRoom);

  document.getElementById("joinRoomButton")
    .addEventListener("click", joinRoom);

  document.getElementById("startOnlineButton")
    .addEventListener("click", startOnline);

  document.getElementById("leaveRoomButton")
    .addEventListener("click", leaveRoom);

  document.getElementById("closeMultiplayerButton")
    .addEventListener("click", () => showScreen("menuScreen"));

  document.getElementById("backMenu")
    .addEventListener("click", () => {
      if (onlineChannel) leaveRoom();
    });

})();
