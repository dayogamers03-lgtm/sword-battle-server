

import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

// ============================================
// CHIBI KINGDOM PVP
// MULTIPLAYER CLIENT
// ============================================

export class MultiplayerClient {
  constructor(options = {}) {
    this.sb = options.sb;
    this.username = options.username || "Player";
    this.roomId = options.roomId || "world-1";

    this.maxPlayers = 20;
    this.level = 1;
    this.health = 100;
    this.skin = {};

    this.channel = null;
    this.connected = false;
    this.joined = false;
    this.connecting = false;

    this.remotes = new Map();
    this.players = new Map();

    this.clientId = this.getClientId();

    this.getState = options.getState || (() => ({}));
    this.createRemotePlayer = options.createRemotePlayer || null;
    this.applyRemoteCustomization = options.applyRemoteCustomization || null;

    this.onPlayersChange = options.onPlayersChange || (() => {});
    this.onConnectionChange = options.onConnectionChange || (() => {});
    this.onChatMessage = options.onChatMessage || (() => {});
    this.onError = options.onError || console.error;

    this.lastStateSent = 0;
    this.stateInterval = 50;

    this.lastPresence = {};
  }

  // ==========================================
  // IDENTITAS PEMAIN
  // ==========================================

  getClientId() {
    try {
      let id = localStorage.getItem("chibi_player_id");

      if (!id) {
        if (typeof crypto !== "undefined" && crypto.randomUUID) {
          id = crypto.randomUUID();
        } else {
          id = "player-" + Date.now() + "-" +
            Math.random().toString(36).slice(2, 12);
        }

        localStorage.setItem("chibi_player_id", id);
      }

      return id;
    } catch {
      return "player-" + Date.now() + "-" +
        Math.random().toString(36).slice(2, 12);
    }
  }

  setConnection(status) {
    this.connected = status;
    this.joined = status;

    try {
      this.onConnectionChange(status);
    } catch (error) {
      console.warn("Connection callback error:", error);
    }
  }

  // ==========================================
  // KONEKSI SERVER
  // ==========================================

  async connect() {
    if (this.connected) return true;
    if (this.connecting) return false;

    if (!this.sb) {
      this.onError("Supabase belum dikonfigurasi.");
      return false;
    }

    this.connecting = true;

    try {
      if (this.channel) {
        await this.disconnect();
      }

      const channelName = "chibi-room-" + this.roomId;

      this.channel = this.sb.channel(channelName, {
        config: {
          presence: {
            key: this.clientId
          },
          broadcast: {
            self: false,
            ack: false
          }
        }
      });

      this.channel
        .on("presence", { event: "sync" }, () => {
          this.syncPlayers();
        })
        .on("broadcast", { event: "player_state" }, ({ payload }) => {
          this.receivePlayerState(payload);
        })
        .on("broadcast", { event: "chat_message" }, ({ payload }) => {
          this.receiveChatMessage(payload);
        });

      const result = await new Promise(resolve => {
        let finished = false;

        const timeout = setTimeout(() => {
          if (!finished) {
            finished = true;
            resolve("TIMEOUT");
          }
        }, 12000);

        this.channel.subscribe(async status => {
          if (finished) return;

          if (status === "SUBSCRIBED") {
            finished = true;
            clearTimeout(timeout);
            resolve("SUBSCRIBED");
          }

          if (
            status === "CHANNEL_ERROR" ||
            status === "TIMED_OUT" ||
            status === "CLOSED"
          ) {
            finished = true;
            clearTimeout(timeout);
            resolve(status);
          }
        });
      });

      if (result !== "SUBSCRIBED") {
        this.onError("Gagal masuk server: " + result);
        this.connecting = false;
        this.setConnection(false);
        return false;
      }

      const currentPlayers = this.getPlayerCount();

      if (currentPlayers >= this.maxPlayers) {
        this.onError("Server sudah penuh.");
        await this.disconnect();
        return false;
      }

      await this.channel.track({
        playerId: this.clientId,
        username: this.username,
        level: this.level,
        health: this.health,
        skin: this.skin,
        joinedAt: Date.now()
      });

      this.connecting = false;
      this.setConnection(true);

      this.syncPlayers();

      console.log("CHIBI MULTIPLAYER CONNECTED");

      return true;

    } catch (error) {
      console.error("Multiplayer connect error:", error);
      this.onError(error);

      this.connecting = false;
      this.setConnection(false);

      return false;
    }
  }

  // ==========================================
  // DAFTAR PEMAIN ONLINE
  // ==========================================

  getPresenceState() {
    if (!this.channel) return {};

    try {
      return this.channel.presenceState() || {};
    } catch {
      return {};
    }
  }

  getPlayerCount() {
    const state = this.getPresenceState();

    let count = 0;

    for (const key of Object.keys(state)) {
      count += state[key].length;
    }

    return count;
  }

  getOnlinePlayers() {
    const state = this.getPresenceState();
    const result = [];

    for (const key of Object.keys(state)) {
      const entries = state[key] || [];

      for (const player of entries) {
        if (player.playerId === this.clientId) continue;

        result.push({
          id: player.playerId,
          username: player.username || "Player",
          level: player.level || 1,
          health: player.health || 100,
          skin: player.skin || {},
          joinedAt: player.joinedAt || 0
        });
      }
    }

    return result;
  }

  searchOnlinePlayers(query) {
    const keyword = String(query || "").trim().toLowerCase();

    if (!keyword) return [];

    return this.getOnlinePlayers().filter(player =>
      player.username.toLowerCase().includes(keyword)
    );
  }

  // ==========================================
  // SINKRONISASI PRESENCE
  // ==========================================

  syncPlayers() {
    const state = this.getPresenceState();
    const onlineIds = new Set();

    for (const key of Object.keys(state)) {
      const entries = state[key] || [];

      for (const data of entries) {
        const id = data.playerId || key;

        if (id === this.clientId) continue;

        onlineIds.add(id);

        let remote = this.remotes.get(id);

        if (!remote && this.createRemotePlayer) {
          try {
            remote = this.createRemotePlayer(data);

            if (remote) {
              remote.userData.playerId = id;
              remote.userData.username = data.username || "Player";
              remote.userData.level = data.level || 1;
              remote.userData.health = data.health || 100;

              this.remotes.set(id, remote);
              this.players.set(id, data);
            }
          } catch (error) {
            console.error("Create remote player error:", error);
          }
        }

        if (remote) {
          remote.userData.username = data.username || "Player";
          remote.userData.level = data.level || 1;
          remote.userData.health = data.health || 100;

          if (data.skin) {
            remote.userData.skin = data.skin;

            if (this.applyRemoteCustomization) {
              this.applyRemoteCustomization(remote, data.skin);
            }
          }
        }
      }
    }

    for (const [id, remote] of this.remotes) {
      if (!onlineIds.has(id)) {
        if (remote.parent) {
          remote.parent.remove(remote);
        }

        this.remotes.delete(id);
        this.players.delete(id);
      }
    }

    try {
      this.onPlayersChange(this.getOnlinePlayers());
    } catch (error) {
      console.warn("Players callback error:", error);
    }
  }

  // ==========================================
  // MENERIMA POSISI PEMAIN
  // ==========================================

  receivePlayerState(data) {
    if (!data || !data.id || data.id === this.clientId) return;

    let remote = this.remotes.get(data.id);

    if (!remote && this.createRemotePlayer) {
      try {
        remote = this.createRemotePlayer({
          username: data.name || "Player",
          level: data.level || 1,
          health: data.health || 100,
          skin: data.skin || {}
        });

        if (remote) {
          remote.userData.playerId = data.id;
          this.remotes.set(data.id, remote);
        }
      } catch (error) {
        console.error("Remote player error:", error);
        return;
      }
    }

    if (!remote) return;

    if (data.position) {
      const x = Number(data.position.x) || 0;
      const y = Number(data.position.y) || 0;
      const z = Number(data.position.z) || 0;

      if (!remote.userData.targetPosition) {
        remote.userData.targetPosition = new THREE.Vector3(x, y, z);
      } else {
        remote.userData.targetPosition.set(x, y, z);
      }
    }

    remote.userData.targetRotation = Number(data.rotation) || 0;
    remote.userData.moving = !!data.moving;
    remote.userData.attacking = !!data.attacking;

    remote.userData.username = data.name || "Player";
    remote.userData.level = data.level || 1;
    remote.userData.health = data.health || 100;

    if (data.skin) {
      const oldSkin = JSON.stringify(remote.userData.skin || {});

      remote.userData.skin = data.skin;

      if (oldSkin !== JSON.stringify(data.skin) && this.applyRemoteCustomization) {
        this.applyRemoteCustomization(remote, data.skin);
      }
    }
  }

  // ==========================================
  // MENGIRIM POSISI PEMAIN
  // ==========================================

  async sendState() {
    if (!this.connected || !this.channel) return;

    const now = Date.now();

    if (now - this.lastStateSent < this.stateInterval) return;

    this.lastStateSent = now;

    try {
      const state = this.getState() || {};

      const payload = {
        id: this.clientId,
        name: this.username,
        level: this.level,
        health: this.health,
        skin: this.skin,

        position: {
          x: Number(state.position?.x) || 0,
          y: Number(state.position?.y) || 0,
          z: Number(state.position?.z) || 0
        },

        rotation: Number(state.rotation) || 0,
        moving: !!state.moving,
        attacking: !!state.attacking,
        timestamp: now
      };

      if (state.health !== undefined) {
        payload.health = Math.max(0, Number(state.health) || 0);
      }

      if (state.skin) {
        payload.skin = state.skin;
      }

      await this.channel.send({
        type: "broadcast",
        event: "player_state",
        payload
      });

    } catch (error) {
      console.warn("Send state error:", error);
    }
  }

  // ==========================================
  // ANIMASI PEMAIN ONLINE
  // ==========================================

  updateRemotePlayers(delta = 0.016) {
    const smooth = Math.min(1, delta * 12);

    for (const remote of this.remotes.values()) {
      const target = remote.userData.targetPosition;

      if (target) {
        remote.position.lerp(target, smooth);
      }

      if (remote.userData.targetRotation !== undefined) {
        let current = remote.rotation.y;
        let targetRotation = remote.userData.targetRotation;

        let difference = targetRotation - current;

        while (difference > Math.PI) difference -= Math.PI * 2;
        while (difference < -Math.PI) difference += Math.PI * 2;

        remote.rotation.y += difference * smooth;
      }

      const body = remote.userData.bodyPivot;

      if (body && remote.userData.moving) {
        const t = performance.now() * 0.01;

        if (remote.userData.leftLeg) {
          remote.userData.leftLeg.rotation.x = Math.sin(t) * 0.5;
        }

        if (remote.userData.rightLeg) {
          remote.userData.rightLeg.rotation.x = Math.sin(t + Math.PI) * 0.5;
        }
      }
    }
  }

  // ==========================================
  // CHAT ONLINE
  // ==========================================

  async sendChat(message) {
    const clean = String(message || "").trim().slice(0, 120);

    if (!clean) return false;

    const payload = {
      id: this.clientId,
      username: this.username,
      message: clean,
      timestamp: Date.now()
    };

    if (this.connected && this.channel) {
      try {
        await this.channel.send({
          type: "broadcast",
          event: "chat_message",
          payload
        });
      } catch (error) {
        console.warn("Chat send error:", error);
      }
    }

    try {
      this.onChatMessage(payload);
    } catch (error) {
      console.warn("Chat callback error:", error);
    }

    return true;
  }

  receiveChatMessage(data) {
    if (!data || data.id === this.clientId) return;

    try {
      this.onChatMessage({
        id: data.id,
        username: data.username || "Player",
        message: String(data.message || "").slice(0, 120),
        timestamp: data.timestamp || Date.now()
      });
    } catch (error) {
      console.warn("Chat receive error:", error);
    }
  }

  // ==========================================
  // UPDATE SKIN
  // ==========================================

  async updateSkin(skin) {
    this.skin = skin || {};

    if (!this.connected || !this.channel) return false;

    try {
      await this.channel.track({
        playerId: this.clientId,
        username: this.username,
        level: this.level,
        health: this.health,
        skin: this.skin,
        joinedAt: Date.now()
      });

      return true;
    } catch (error) {
      console.warn("Update skin error:", error);
      return false;
    }
  }

  // ==========================================
  // UPDATE LEVEL
  // ==========================================

  async updateLevel(level) {
    this.level = Math.max(1, Number(level) || 1);

    if (!this.connected || !this.channel) return false;

    try {
      await this.channel.track({
        playerId: this.clientId,
        username: this.username,
        level: this.level,
        health: this.health,
        skin: this.skin,
        joinedAt: Date.now()
      });

      return true;
    } catch (error) {
      console.warn("Update level error:", error);
      return false;
    }
  }

  // ==========================================
  // UPDATE HP
  // ==========================================

  async updateHealth(health) {
    this.health = Math.max(0, Number(health) || 0);

    if (!this.connected || !this.channel) return false;

    try {
      await this.channel.track({
        playerId: this.clientId,
        username: this.username,
        level: this.level,
        health: this.health,
        skin: this.skin,
        joinedAt: Date.now()
      });

      return true;
    } catch (error) {
      console.warn("Update health error:", error);
      return false;
    }
  }

  // ==========================================
  // SISTEM PERTEMANAN
  // ==========================================

  async searchPlayers(username) {
    const keyword = String(username || "").trim();

    if (!keyword) return [];

    return this.searchOnlinePlayers(keyword);
  }

  async sendFriendRequest(targetId, targetUsername) {
    if (!this.sb) {
      throw new Error("Supabase belum dikonfigurasi.");
    }

    if (!targetId || targetId === this.clientId) {
      throw new Error("Pemain tidak valid.");
    }

    const { data: existing, error: checkError } = await this.sb
      .from("friend_requests")
      .select("*")
      .eq("sender_id", this.clientId)
      .eq("receiver_id", targetId)
      .eq("status", "pending")
      .maybeSingle();

    if (checkError) throw checkError;
    if (existing) throw new Error("Permintaan sudah dikirim.");

    const { data: friendship, error: friendError } = await this.sb
      .from("friends")
      .select("*")
      .eq("user_id", this.clientId)
      .eq("friend_id", targetId)
      .maybeSingle();

    if (friendError) throw friendError;
    if (friendship) throw new Error("Pemain sudah menjadi teman.");

    const { data, error } = await this.sb
      .from("friend_requests")
      .insert({
        sender_id: this.clientId,
        sender_username: this.username,
        receiver_id: targetId,
        receiver_username: targetUsername,
        status: "pending"
      })
      .select()
      .single();

    if (error) throw error;

    return data;
  }

  async getFriendRequests() {
    if (!this.sb) return [];

    const { data, error } = await this.sb
      .from("friend_requests")
      .select("*")
      .eq("receiver_id", this.clientId)
      .eq("status", "pending")
      .order("created_at", { ascending: false });

    if (error) throw error;

    return data || [];
  }

  async acceptFriendRequest(requestId) {
    if (!this.sb) {
      throw new Error("Supabase belum dikonfigurasi.");
    }

    const { data: request, error: readError } = await this.sb
      .from("friend_requests")
      .select("*")
      .eq("id", requestId)
      .eq("receiver_id", this.clientId)
      .eq("status", "pending")
      .single();

    if (readError) throw readError;

    const { error: firstError } = await this.sb
      .from("friends")
      .insert({
        user_id: this.clientId,
        username: this.username,
        friend_id: request.sender_id,
        friend_username: request.sender_username
      });

    if (firstError) throw firstError;

    const { error: secondError } = await this.sb
      .from("friends")
      .insert({
        user_id: request.sender_id,
        username: request.sender_username,
        friend_id: this.clientId,
        friend_username: this.username
      });

    if (secondError) throw secondError;

    const { error: updateError } = await this.sb
      .from("friend_requests")
      .update({ status: "accepted" })
      .eq("id", requestId)
      .eq("receiver_id", this.clientId);

    if (updateError) throw updateError;

    return true;
  }

  async rejectFriendRequest(requestId) {
    if (!this.sb) {
      throw new Error("Supabase belum dikonfigurasi.");
    }

    const { error } = await this.sb
      .from("friend_requests")
      .update({ status: "rejected" })
      .eq("id", requestId)
      .eq("receiver_id", this.clientId)
      .eq("status", "pending");

    if (error) throw error;

    return true;
  }

  async getFriends() {
    if (!this.sb) return [];

    const { data, error } = await this.sb
      .from("friends")
      .select("*")
      .eq("user_id", this.clientId)
      .order("created_at", { ascending: false });

    if (error) throw error;

    return data || [];
  }

  async removeFriend(friendId) {
    if (!this.sb) {
      throw new Error("Supabase belum dikonfigurasi.");
    }

    const { error: firstError } = await this.sb
      .from("friends")
      .delete()
      .eq("user_id", this.clientId)
      .eq("friend_id", friendId);

    if (firstError) throw firstError;

    const { error: secondError } = await this.sb
      .from("friends")
      .delete()
      .eq("user_id", friendId)
      .eq("friend_id", this.clientId);

    if (secondError) throw secondError;

    return true;
  }

  // ==========================================
  // PUTUS KONEKSI
  // ==========================================

  async disconnect() {
    this.connecting = false;

    const oldChannel = this.channel;
    this.channel = null;

    if (oldChannel) {
      try {
        await oldChannel.untrack();
      } catch (error) {
        console.warn("Untrack error:", error);
      }

      try {
        await this.sb.removeChannel(oldChannel);
      } catch (error) {
        console.warn("Remove channel error:", error);
      }
    }

    for (const remote of this.remotes.values()) {
      if (remote.parent) {
        remote.parent.remove(remote);
      }
    }

    this.remotes.clear();
    this.players.clear();

    this.setConnection(false);

    console.log("CHIBI MULTIPLAYER DISCONNECTED");

    return true;
  }
}
