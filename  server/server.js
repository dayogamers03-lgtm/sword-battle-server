
import express from "express";
import { createServer } from "http";
import {
  Server,
  Room,
  matchMaker
} from "colyseus";
import { WebSocketTransport } from "@colyseus/ws-transport";
import {
  Schema,
  MapSchema,
  defineTypes
} from "@colyseus/schema";

const app = express();
app.use(express.json());

class PlayerState extends Schema {
  constructor() {
    super();
    this.username = "Player";
    this.x = 0;
    this.z = 0;
    this.rotation = 0;
    this.hp = 100;
  }
}

defineTypes(PlayerState, {
  username: "string",
  x: "number",
  z: "number",
  rotation: "number",
  hp: "number"
});

class GameState extends Schema {
  constructor() {
    super();
    this.players = new MapSchema();
  }
}

defineTypes(GameState, {
  players: { map: PlayerState }
});

class PublicRoom extends Room {
  onCreate() {
    this.maxClients = 10;
    this.setState(new GameState());

    this.onMessage("move", (client, data) => {
      const player = this.state.players.get(client.sessionId);
      if (!player || !data) return;

      const x = Number(data.x);
      const z = Number(data.z);
      const rotation = Number(data.rotation);

      if (![x, z, rotation].every(Number.isFinite)) return;

      player.x = Math.max(-45, Math.min(45, x));
      player.z = Math.max(-45, Math.min(45, z));
      player.rotation = rotation;
    });

    this.onMessage("attack", (client, data) => {
      const attacker = this.state.players.get(client.sessionId);
      const target = this.state.players.get(data?.targetId);

      if (!attacker || !target || target.hp <= 0) return;
      if (attacker === target) return;

      const distance = Math.hypot(
        attacker.x - target.x,
        attacker.z - target.z
      );

      if (distance > 3.5) return;

      target.hp = Math.max(0, target.hp - 25);

      this.broadcast("player-attacked", {
        attacker: client.sessionId,
        target: data.targetId,
        hp: target.hp
      });
    });
  }

  onJoin(client, options) {
    const player = new PlayerState();

    const username = String(options?.username || "Player")
      .replace(/[^a-zA-Z0-9_]/g, "")
      .slice(0, 18);

    player.username = username || "Player";

    player.x = Math.random() * 8 - 4;
    player.z = Math.random() * 8 - 4;

    this.state.players.set(client.sessionId, player);
  }

  onLeave(client) {
    this.state.players.delete(client.sessionId);
  }
}

const httpServer = createServer(app);

const gameServer = new Server({
  transport: new WebSocketTransport({
    server: httpServer
  })
});

gameServer.define("public", PublicRoom);

let publicRoomId = null;

app.get("/", (req, res) => {
  res.send("Sword Battle 3D Multiplayer Server is running!");
});

app.get("/health", (req, res) => {
  res.json({ status: "online" });
});

app.get("/server-info", (req, res) => {
  res.json({
    name: "SERVER INDONESIA",
    roomId: publicRoomId,
    maxPlayers: 10,
    players: publicRoomId
      ? gameServer
      : null
  });
});

const PORT = process.env.PORT || 2567;

async function startServer() {
  await gameServer.listen(PORT);

  const room = await matchMaker.createRoom("public", {});
  publicRoomId = room.roomId;

  console.log("Server berjalan di port:", PORT);
  console.log("Public room:", publicRoomId);
}

startServer().catch(error => {
  console.error("Gagal menjalankan server:", error);
  process.exit(1);
});
