 
import express from "express";
import { createServer } from "http";
import { Server } from "colyseus";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { Room, Client } from "colyseus";
import { Schema, MapSchema, type } from "@colyseus/schema";

class Player extends Schema {
  constructor() {
    super();
    this.x = 0;
    this.y = 0;
    this.z = 0;
    this.rotation = 0;
    this.hp = 100;
    this.username = "Player";
  }
}

type("number")(Player.prototype, "x");
type("number")(Player.prototype, "y");
type("number")(Player.prototype, "z");
type("number")(Player.prototype, "rotation");
type("number")(Player.prototype, "hp");
type("string")(Player.prototype, "username");

class GameState extends Schema {
  constructor() {
    super();
    this.players = new MapSchema();
  }
}

type({ map: Player })(GameState.prototype, "players");

class PublicRoom extends Room {
  maxClients = 10;

  onCreate() {
    this.setState(new GameState());

    this.onMessage("move", (client, data) => {
      const player = this.state.players.get(client.sessionId);
      if (!player) return;

      if (
        typeof data.x !== "number" ||
        typeof data.z !== "number" ||
        typeof data.rotation !== "number"
      ) return;

      if (
        !Number.isFinite(data.x) ||
        !Number.isFinite(data.z) ||
        !Number.isFinite(data.rotation)
      ) return;

      player.x = Math.max(-45, Math.min(45, data.x));
      player.z = Math.max(-45, Math.min(45, data.z));
      player.rotation = data.rotation;
    });

    this.onMessage("attack", (client) => {
      const attacker = this.state.players.get(client.sessionId);
      if (!attacker) return;

      for (const [id, target] of this.state.players) {
        if (id === client.sessionId || target.hp <= 0) continue;

        const dx = target.x - attacker.x;
        const dz = target.z - attacker.z;

        if (Math.sqrt(dx * dx + dz * dz) <= 3.5) {
          target.hp = Math.max(0, target.hp - 20);
          break;
        }
      }
    });
  }

  onJoin(client, options) {
    const player = new Player();

    player.username =
      typeof options.username === "string"
        ? options.username.slice(0, 20)
        : "Player";

    player.x = Math.random() * 8 - 4;
    player.z = Math.random() * 8 - 4;

    this.state.players.set(client.sessionId, player);
    console.log(player.username + " masuk server");
  }

  onLeave(client) {
    const player = this.state.players.get(client.sessionId);

    if (player) {
      console.log(player.username + " keluar server");
    }

    this.state.players.delete(client.sessionId);
  }
}

const app = express();
const httpServer = createServer(app);

const gameServer = new Server({
  transport: new WebSocketTransport({
    server: httpServer
  })
});

gameServer.define("public", PublicRoom);

app.get("/", (req, res) => {
  res.send("Sword Battle 3D Server berjalan!");
});

app.get("/server-info", (req, res) => {
  res.json({
    name: "Sword Battle 3D",
    status: "online",
    maxPlayers: 10,
    room: "public"
  });
});

const PORT = process.env.PORT || 2567;

gameServer.listen(PORT);

console.log("Server berjalan di port " + PORT);
