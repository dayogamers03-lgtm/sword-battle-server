
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" }
});

const rooms = {};

app.get("/", (req, res) => {
  res.send("Sword Battle 3D Server Aktif!");
});

io.on("connection", (socket) => {
  console.log("Pemain terhubung:", socket.id);

  socket.on("joinRoom", (roomName) => {
    if (typeof roomName !== "string" || !roomName.trim()) return;

    roomName = roomName.trim().slice(0, 30);
    rooms[roomName] ??= [];

    if (rooms[roomName].length >= 10) {
      socket.emit("roomFull");
      return;
    }

    socket.join(roomName);
    rooms[roomName].push(socket.id);
    socket.data.roomName = roomName;

    socket.emit("joinedRoom", {
      room: roomName,
      players: rooms[roomName]
    });

    socket.to(roomName).emit("playerJoined", socket.id);
    io.to(roomName).emit("roomPlayers", rooms[roomName]);
  });

  socket.on("playerMove", (data) => {
    const room = socket.data.roomName;
    if (room) socket.to(room).emit("playerMoved", {
      id: socket.id,
      position: data
    });
  });

  socket.on("playerAttack", () => {
    const room = socket.data.roomName;
    if (room) socket.to(room).emit("playerAttacked", socket.id);
  });

  socket.on("disconnect", () => {
    const room = socket.data.roomName;
    if (!room || !rooms[room]) return;

    rooms[room] = rooms[room].filter(id => id !== socket.id);
    socket.to(room).emit("playerLeft", socket.id);
    io.to(room).emit("roomPlayers", rooms[room]);

    if (rooms[room].length === 0) delete rooms[room];
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log("Server berjalan di port " + PORT);
});
