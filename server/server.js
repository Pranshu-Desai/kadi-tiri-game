// server.js
import express from "express";
import http from "http";
import { Server } from "socket.io";
import cors from "cors";

const app = express();
app.use(cors());
const server = http.createServer(app);

const io = new Server(server, { cors: { origin: "*" } });

const PORT = 4000;
const rooms = {}; // { code: { players: [{id,name,hasPassed}], started, currentTurnIndex, currentHighestBid, highestBidderId } }

function genCode() {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  return Array.from({ length: 5 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

io.on("connection", (socket) => {
  console.log("🔌 connected", socket.id);

  // create room
  socket.on("create-room", () => {
    const code = genCode();
    rooms[code] = {
      players: [],
      started: false,
      currentTurnIndex: 0,
      currentHighestBid: 0,
      highestBidderId: null,
    };
    socket.join(code);
    socket.emit("room-created", code);
    console.log("room created", code);
  });

  socket.on("join-room", ({ code, name, isHost }) => {
    if (!rooms[code]) {
      socket.emit("error-message", "❌ Invalid room code");
      return;
    }

    if (rooms[code].players.find((p) => p.name === name)) {
      socket.emit("error-message", "⚠️ Name already taken in this room");
      return;
    }

    if (rooms[code].players.length >= 8) {
      socket.emit("error-message", "⚠️ Room is full (max 8 players)");
      return;
    }

    const player = { id: socket.id, name, isHost: !!isHost };
    rooms[code].players.push(player);
    socket.join(code);

    // Notify the player who joined
    socket.emit("room-joined", { code, players: rooms[code].players });

    // Notify everyone else in the room
    io.to(code).emit("update-players", rooms[code].players);

    console.log(`👤 ${name} joined room ${code} ${isHost ? "(Host)" : ""}`);
  });


  // start bidding (host should press)
  socket.on("start-bidding", (code) => {
    const room = rooms[code];
    if (!room) return;
    if (room.players.length !== 8) {
      socket.emit("error-message", "Need exactly 8 players to start bidding");
      return;
    }
    room.started = true;
    room.currentTurnIndex = 0;
    room.currentHighestBid = 0;
    room.highestBidderId = null;
    // emit initial bidding state
    io.to(code).emit("bidding-state", {
      players: room.players.map(p => ({ id: p.id, name: p.name, hasPassed: p.hasPassed })),
      currentTurnId: room.players[room.currentTurnIndex].id,
      currentHighestBid: room.currentHighestBid,
      highestBidderId: room.highestBidderId,
    });
    console.log(`bidding started ${code}`);
  });

  // place bid (client must send socket.id as playerId or server can check socket.id)
  socket.on("place-bid", ({ code, playerId, bidValue }) => {
    const room = rooms[code];
    if (!room || !room.started) return;
    // ensure correct player (use socket.id as authoritative)
    if (socket.id !== playerId) {
      socket.emit("bid-error", "Invalid player id.");
      return;
    }
    const currentPlayer = room.players[room.currentTurnIndex];
    if (!currentPlayer || currentPlayer.id !== socket.id) {
      socket.emit("bid-error", "Not your turn.");
      return;
    }
    if (typeof bidValue !== "number" || bidValue <= room.currentHighestBid) {
      socket.emit("bid-error", "Bid must be a number greater than current highest bid.");
      return;
    }

    room.currentHighestBid = bidValue;
    room.highestBidderId = socket.id;

    // broadcast updated state (including new highest bid)
    // then advance turn
    advanceTurnAndBroadcast(code);
  });

  // pass bid
  socket.on("pass-bid", ({ code, playerId }) => {
    const room = rooms[code];
    if (!room || !room.started) return;
    if (socket.id !== playerId) {
      socket.emit("bid-error", "Invalid player id.");
      return;
    }
    const cur = room.players[room.currentTurnIndex];
    if (!cur || cur.id !== socket.id) {
      socket.emit("bid-error", "Not your turn.");
      return;
    }
    // mark passed
    const p = room.players.find(pl => pl.id === socket.id);
    if (p) p.hasPassed = true;

    // check remaining active players
    const active = room.players.filter(pl => !pl.hasPassed);
    if (active.length === 1) {
      // bidding ended
      const winner = room.players.find(pl => pl.id === room.highestBidderId) || active[0];
      io.to(code).emit("bidding-ended", {
        winner: { id: winner.id, name: winner.name },
        finalBid: room.currentHighestBid,
      });
      room.started = false;
      console.log(`bidding ended ${code}, winner ${winner.name}`);
      return;
    }

    // advance turn and broadcast
    advanceTurnAndBroadcast(code);
  });

  // helper to advance turn and broadcast bidding-state
  function advanceTurnAndBroadcast(code) {
    const room = rooms[code];
    if (!room) return;
    const total = room.players.length;
    let next = (room.currentTurnIndex + 1) % total;
    // skip passed players
    let attempts = 0;
    while (room.players[next].hasPassed) {
      next = (next + 1) % total;
      if (++attempts > total) break;
    }
    room.currentTurnIndex = next;

    io.to(code).emit("bidding-state", {
      players: room.players.map(p => ({ id: p.id, name: p.name, hasPassed: p.hasPassed })),
      currentTurnId: room.players[room.currentTurnIndex].id,
      currentHighestBid: room.currentHighestBid,
      highestBidderId: room.highestBidderId,
    });
  }

  socket.on("disconnect", () => {
    console.log("disconnected", socket.id);
    // Remove disconnected player from any room
    for (const code of Object.keys(rooms)) {
      const room = rooms[code];
      const idx = room.players.findIndex(p => p.id === socket.id);
      if (idx !== -1) {
        const left = room.players.splice(idx, 1)[0];
        io.to(code).emit("room-updated", { players: room.players.map(p => ({ id: p.id, name: p.name, hasPassed: p.hasPassed })) });
        console.log(`${left.name} left ${code}`);
        // if bidding was started, you might want to handle re-evaluating bidding end — out of scope here
      }
    }
  });

});

server.listen(PORT, () => console.log(`Server running on ${PORT}`));
