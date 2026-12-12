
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
    this.health = 100;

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

    this.applyRemoteCustomization =
      options.applyRemoteCustomization || (() => {});

    this.onPlayersChange = options.onPlayersChange || (() => {});
    this.onConnectionChange = options.onConnectionChange || (() => {});
    this.onChatMessage = options.onChatMessage || (() => {});
    this.onError = options.onError || console.error;

    this.clientId = this.getClientId();
  }

  // ========================================
  // ID PEMAIN
  // ========================================

  getClientId() {
    let id = localStorage.getItem("chibi_player_id");

    if (!id) {
      id = crypto.randomUUID
        ? crypto.randomUUID()
        : "player-" + Date.now() + "-" + Math.random().toString(36).slice(2);

      localStorage.setItem("chibi_player_id", id);
    }

    return id;
  }

  // ========================================
  // HUBUNGKAN KE SERVER
  // ========================================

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

    this.channel.on(
      "presence",
      { event: "sync" },
      () => {
        this.syncPlayers();
      }
    );

    this.channel.on(
      "broadcast",
      { event: "player_state" },
      ({ payload }) => {
        this.receivePlayerState(payload);
      }
    );

    // TERIMA CHAT DARI PEMAIN LAIN
    this.channel.on(
      "broadcast",
      { event: "chat_message" },
      ({ payload }) => {
        if (!payload || !payload.message) return;
        if (payload.playerId === this.clientId) return;

        this.onChatMessage({
          playerId: payload.playerId,
          username: payload.username || "Player",
          message: String(payload.message).slice(0, 120),
          time: payload.time || Date.now()
        });
      }
    );

    return new Promise((resolve, reject) => {
      let finished = false;

      this.channel.subscribe(async status => {
        if (status === "SUBSCRIBED") {
          try {
            const count = this.getPlayerCount();

            if (count >= this.maxPlayers) {
              await this.channel.unsubscribe();
              this.channel = null;
              this.onConnectionChange("full");
              finished = true;
              resolve(false);
              return;
            }

            await this.channel.track({
              playerId: this.clientId,
              username: this.username,
              level: this.level,
              health: this.health,
              skin: this.skin,
              joinedAt: Date.now()
            });

            this.connected = true;
            this.joined = true;

            this.onConnectionChange("connected");

            this.syncPlayers();

            finished = true;
            resolve(true);

          } catch (error) {
            this.onError(error);

            if (!finished) {
              finished = true;
              reject(error);
            }
          }
        }

        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          this.connected = false;
          this.joined = false;
          this.onConnectionChange("error");

          if (!finished) {
            finished = true;
            reject(new Error("Gagal terhubung ke server."));
          }
        }

        if (status === "CLOSED") {
          this.connected = false;
          this.joined = false;
          this.onConnectionChange("disconnected");
        }
      });
    });
  }

  // ========================================
  // JUMLAH PEMAIN
  // ========================================

  getPlayerCount() {
    if (!this.channel) return 0;

    const state = this.channel.presenceState();

    let count = 0;

    for (const entries of Object.values(state)) {
      count += entries.length;
    }

    return count;
  }

  // ========================================
  // SINKRONISASI DAFTAR PEMAIN
  // ========================================

  syncPlayers() {
    if (!this.channel) return;

    const presenceState = this.channel.presenceState();
    const active = new Map();

    for (const entries of Object.values(presenceState)) {
      for (const presence of entries) {
        const id = presence.playerId;

        if (!id || id === this.clientId) continue;

        active.set(id, presence);

        let remote = this.remotes.get(id);

        if (!remote) {
          remote = this.createRemotePlayer(presence);

          remote.userData.playerId = id;
          remote.userData.username = presence.username || "Player";
          remote.userData.targetPosition = new THREE.Vector3();
          remote.userData.targetRotation = 0;
          remote.userData.health = presence.health ?? 100;

          this.remotes.set(id, remote);
        }

        remote.userData.username = presence.username || "Player";
        remote.userData.level = presence.level || 1;
        remote.userData.health = presence.health ?? 100;

        if (presence.skin) {
          this.setRemoteSkin(remote, presence.skin);
        }
      }
    }

    for (const [id, remote] of this.remotes) {
      if (!active.has(id)) {
        if (remote.parent) {
          remote.parent.remove(remote);
        }

        this.remotes.delete(id);
      }
    }

    this.players = active;

    this.onPlayersChange([...active.values()]);
  }

  // ========================================
  // CUSTOM KARAKTER PEMAIN LAIN
  // ========================================

  setRemoteSkin(remote, skin) {
    if (!remote || !skin) return;

    const oldSkin = remote.userData.skinJSON || "";
    const newSkin = JSON.stringify(skin);

    if (oldSkin === newSkin) return;

    remote.userData.skin = skin;
    remote.userData.skinJSON = newSkin;

    this.applyRemoteCustomization(remote, skin);
  }

  // ========================================
  // MENERIMA POSISI PEMAIN
  // ========================================

  receivePlayerState(data) {
    if (!data || !data.playerId) return;
    if (data.playerId === this.clientId) return;

    let remote = this.remotes.get(data.playerId);

    if (!remote) {
      remote = this.createRemotePlayer(data);

      remote.userData.playerId = data.playerId;
      remote.userData.username = data.username || "Player";
      remote.userData.targetPosition = new THREE.Vector3();
      remote.userData.targetRotation = 0;

      this.remotes.set(data.playerId, remote);
    }

    remote.userData.username = data.username || "Player";
    remote.userData.level = data.level || 1;

    // DATA DARAH
    remote.userData.health = THREE.MathUtils.clamp(
      Number(data.health ?? 100),
      0,
      100
    );

    if (data.position) {
      remote.userData.targetPosition.set(
        data.position.x || 0,
        data.position.y || 0,
        data.position.z || 0
      );

      if (!remote.userData.hasReceivedPosition) {
        remote.position.copy(remote.userData.targetPosition);
        remote.userData.hasReceivedPosition = true;
      }
    }

    if (typeof data.rotation === "number") {
      remote.userData.targetRotation = data.rotation;
    }

    remote.userData.moving = !!data.moving;
    remote.userData.attacking = !!data.attacking;

    if (data.skin) {
      this.setRemoteSkin(remote, data.skin);
    }
  }

  // ========================================
  // KIRIM POSISI DAN CUSTOM
  // ========================================

  sendState() {
    if (!this.connected || !this.channel) return;

    const now = performance.now();

    if (now - this.lastSend < this.sendInterval) return;

    this.lastSend = now;

    const state = this.getState() || {};

    if (state.skin) {
      this.skin = state.skin;
    }

    this.health = THREE.MathUtils.clamp(
      Number(state.health ?? this.health),
      0,
      100
    );

    this.channel.send({
      type: "broadcast",
      event: "player_state",
      payload: {
        playerId: this.clientId,
        username: this.username,
        level: this.level,
        skin: this.skin,
        health: this.health,

        position: state.position || {
          x: 0,
          y: 0,
          z: 0
        },

        rotation: state.rotation || 0,
        moving: !!state.moving,
        attacking: !!state.attacking
      }
    }).catch(error => {
      this.onError(error);
    });
  }

  // ========================================
  // KIRIM CHAT
  // ========================================

  async sendChat(message) {
    if (!this.connected || !this.channel) {
      return false;
    }

    const cleanMessage = String(message || "").trim().slice(0, 120);

    if (!cleanMessage) return false;

    try {
      await this.channel.send({
        type: "broadcast",
        event: "chat_message",
        payload: {
          playerId: this.clientId,
          username: this.username,
          message: cleanMessage,
          time: Date.now()
        }
      });

      // Tampilkan juga pada pemain pengirim
      this.onChatMessage({
        playerId: this.clientId,
        username: this.username,
        message: cleanMessage,
        time: Date.now()
      });

      return true;

    } catch (error) {
      this.onError(error);
      return false;
    }
  }

  // ========================================
  // PERBARUI CUSTOM PEMAIN SENDIRI
  // ========================================

  async updateSkin(skin) {
    this.skin = skin || {};

    if (!this.connected || !this.channel) return;

    try {
      await this.channel.track({
        playerId: this.clientId,
        username: this.username,
        level: this.level,
        health: this.health,
        skin: this.skin,
        joinedAt: Date.now()
      });
    } catch (error) {
      this.onError(error);
    }
  }

  // ========================================
  // UPDATE LEVEL
  // ========================================

  updateLevel(level) {
    this.level = level || 1;
  }

  // ========================================
  // GERAKAN PEMAIN LAIN
  // ========================================

  updateRemotePlayers(delta) {
    for (const remote of this.remotes.values()) {
      const data = remote.userData;

      if (data.targetPosition) {
        remote.position.lerp(
          data.targetPosition,
          Math.min(delta * 12, 1)
        );
      }

      if (typeof data.targetRotation === "number") {
        let difference =
          data.targetRotation - remote.rotation.y;

        while (difference > Math.PI) difference -= Math.PI * 2;
        while (difference < -Math.PI) difference += Math.PI * 2;

        remote.rotation.y += difference * Math.min(delta * 12, 1);
      }
    }
  }

  // ========================================
  // KELUAR DARI SERVER
  // ========================================

  async disconnect() {
    if (this.channel) {
      try {
        if (this.connected) {
          await this.channel.untrack();
        }

        await this.channel.unsubscribe();
      } catch (error) {
        this.onError(error);
      }
    }

    this.channel = null;
    this.connected = false;
    this.joined = false;

    for (const remote of this.remotes.values()) {
      if (remote.parent) {
        remote.parent.remove(remote);
      }
    }

    this.remotes.clear();
    this.players.clear();

    this.onPlayersChange([]);
    this.onConnectionChange("disconnected");
  }
}
