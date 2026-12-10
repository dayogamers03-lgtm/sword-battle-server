
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

// ========================================
// CHIBI KINGDOM PVP
// MULTIPLAYER SYSTEM
// ========================================

export class MultiplayerClient {

  constructor(options = {}) {

    this.sb = options.sb;
    this.username = options.username || "Player";
    this.roomId = options.roomId || "world-1";

    this.maxPlayers = 20;

    this.level = 1;
    this.skin = {};

    this.channel = null;
    this.connected = false;
    this.joined = false;

    this.remotes = new Map();
    this.players = new Map();

    this.lastSend = 0;
    this.sendInterval = 50;

    this.getState = options.getState || (() => ({}));

    this.createRemotePlayer =
      options.createRemotePlayer || (() => new THREE.Group());

    this.onPlayersChange =
      options.onPlayersChange || (() => {});

    this.onConnectionChange =
      options.onConnectionChange || (() => {});

    this.onError =
      options.onError || console.error;

    this.clientId = this.getClientId();

  }

  // ======================================
  // ID PEMAIN
  // ======================================

  getClientId() {

    let id = localStorage.getItem("chibi_player_id");

    if (!id) {

      id = crypto.randomUUID
        ? crypto.randomUUID()
        : "player-" + Date.now() + "-" + Math.random();

      localStorage.setItem("chibi_player_id", id);

    }

    return id;

  }

  // ======================================
  // MASUK SERVER
  // ======================================

  async connect() {

    if (!this.sb) {
      throw new Error("Supabase belum terhubung!");
    }

    if (this.joined) return true;

    this.channel = this.sb.channel(
      "chibi-room-" + this.roomId,
      {
        config: {
          presence: {
            key: this.clientId
          },
          broadcast: {
            self: false
          }
        }
      }
    );

    // Pemain masuk / keluar
    this.channel.on(
      "presence",
      { event: "sync" },
      () => {

        this.syncPlayers();

      }
    );

    // Menerima posisi pemain
    this.channel.on(
      "broadcast",
      { event: "player_state" },
      ({ payload }) => {

        this.receivePlayerState(payload);

      }
    );

    return new Promise((resolve, reject) => {

      let finished = false;

      this.channel.subscribe(async status => {

        if (status === "SUBSCRIBED" && !finished) {

          const count = this.getPlayerCount();

          if (count >= this.maxPlayers) {

            finished = true;

            await this.channel.unsubscribe();

            this.onConnectionChange("full");

            resolve(false);

            return;

          }

          const result = await this.channel.track({

            playerId: this.clientId,

            username: this.username,

            level: this.level,

            skin: this.skin,

            joinedAt: new Date().toISOString()

          });

          if (result !== "ok") {

            finished = true;

            this.onError("Gagal mendaftarkan pemain.");

            reject(new Error("Presence tracking gagal"));

            return;

          }

          finished = true;

          this.connected = true;
          this.joined = true;

          this.onConnectionChange("connected");

          this.syncPlayers();

          resolve(true);

        }

        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {

          if (!finished) {

            finished = true;

            this.onConnectionChange("disconnected");

            reject(new Error("Koneksi server gagal: " + status));

          }

        }

      });

    });

  }

  // ======================================
  // JUMLAH PEMAIN
  // ======================================

  getPlayerCount() {

    if (!this.channel) return 0;

    const state = this.channel.presenceState();

    let count = 0;

    for (const key in state) {

      count += state[key].length;

    }

    return count;

  }

  // ======================================
  // SINKRONISASI DAFTAR PEMAIN
  // ======================================

  syncPlayers() {

    if (!this.channel) return;

    const state = this.channel.presenceState();

    const active = new Map();

    for (const key in state) {

      for (const presence of state[key]) {

        if (presence.playerId === this.clientId) continue;

        active.set(presence.playerId, presence);

        let remote = this.remotes.get(presence.playerId);

        // Buat karakter hanya sekali
        if (!remote) {

          remote = this.createRemotePlayer(presence);

          if (remote) {

            remote.userData.playerId = presence.playerId;

            remote.userData.username = presence.username;

            remote.userData.targetPosition =
              new THREE.Vector3(0, 0, 0);

            remote.userData.targetRotation = 0;

            this.remotes.set(
              presence.playerId,
              remote
            );

          }

        }

        if (remote) {

          remote.userData.username = presence.username;

          remote.userData.level = presence.level;

          remote.userData.skin = presence.skin;

        }

      }

    }

    // Hapus hanya pemain yang benar-benar keluar
    for (const [id, remote] of this.remotes) {

      if (!active.has(id)) {

        if (remote.parent) {
          remote.parent.remove(remote);
        }

        this.remotes.delete(id);

      }

    }

    this.players = active;

    this.onPlayersChange([
      ...active.values()
    ]);

  }

  // ======================================
  // MENERIMA POSISI
  // ======================================

  receivePlayerState(data) {

    if (!data || !data.playerId) return;

    if (data.playerId === this.clientId) return;

    let remote = this.remotes.get(data.playerId);

    if (!remote) {

      remote = this.createRemotePlayer(data);

      if (!remote) return;

      remote.userData.playerId = data.playerId;

      remote.userData.targetPosition =
        new THREE.Vector3(0, 0, 0);

      remote.userData.targetRotation = 0;

      this.remotes.set(data.playerId, remote);

    }

    const position = data.position;

    if (
      position &&
      Number.isFinite(position.x) &&
      Number.isFinite(position.y) &&
      Number.isFinite(position.z)
    ) {

            remote.userData.targetPosition.set(
        position.x,
        position.y,
        position.z
      );

      if (!remote.userData.hasReceivedPosition) {

        remote.position.copy(
          remote.userData.targetPosition
        );

        remote.userData.hasReceivedPosition = true;

      }

    }

    if (Number.isFinite(data.rotation)) {

      remote.userData.targetRotation = data.rotation;

    }

    remote.userData.moving = !!data.moving;

    remote.userData.attacking = !!data.attacking;

    remote.userData.level = data.level || 1;

    remote.userData.skin = data.skin || {};

  }

  // ======================================
  // KIRIM POSISI PEMAIN
  // ======================================

  sendState() {

    if (!this.connected || !this.channel) return;

    const now = performance.now();

    if (now - this.lastSend < this.sendInterval) return;

    this.lastSend = now;

    const state = this.getState();

    this.channel.send({

      type: "broadcast",

      event: "player_state",

      payload: {

        playerId: this.clientId,

        username: this.username,

        level: this.level,

        skin: this.skin,

        position: state.position || {
          x: 0,
          y: 0,
          z: 0
        },

        rotation: state.rotation || 0,

        moving: !!state.moving,

        attacking: !!state.attacking

      }

    });

  }

  // ======================================
  // ANIMASI PEMAIN LAIN
  // ======================================

  updateRemotePlayers(delta) {

    for (const remote of this.remotes.values()) {

      const target = remote.userData.targetPosition;

      if (!target) continue;

      // Interpolasi agar gerakan halus
      const smooth = 1 - Math.exp(-12 * delta);

      remote.position.lerp(target, smooth);

      const current = remote.rotation.y;

      const targetRotation =
        remote.userData.targetRotation || 0;

      const difference = Math.atan2(
        Math.sin(targetRotation - current),
        Math.cos(targetRotation - current)
      );

      remote.rotation.y += difference * smooth;

    }

  }

  // ======================================
  // UPDATE SKIN
  // ======================================

  updateSkin(skin) {

    this.skin = skin || {};

  }

  updateLevel(level) {

    this.level = level || 1;

  }

  // ======================================
  // KELUAR SERVER
  // ======================================

  async disconnect() {

    if (!this.channel) return;

    this.connected = false;
    this.joined = false;

    await this.channel.untrack();

    await this.channel.unsubscribe();

    this.channel = null;

    for (const remote of this.remotes.values()) {

      if (remote.parent) {
        remote.parent.remove(remote);
      }

    }

    this.remotes.clear();
    this.players.clear();

    this.onConnectionChange("disconnected");

  }

}
