import React, { useEffect, useState } from "react";
import socket from "../socket";
import "../Lobby.css";

export default function Lobby({ onRoomJoined, onStartBidding }) {
  const [roomCode, setRoomCode] = useState("");
  const [name, setName] = useState("");
  const [players, setPlayers] = useState([]);
  const [isHost, setIsHost] = useState(false);
  const [createdRoomCode, setCreatedRoomCode] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    // when room is created by the host
    socket.on("room-created", (code) => {
      setCreatedRoomCode(code);
      setIsHost(true);
      setRoomCode(code);
      console.log("Room created:", code);
    });

    // when any player joins
    socket.on("room-joined", ({ code, players }) => {
      setRoomCode(code);
      setPlayers(players);
      setError("");
      if (onRoomJoined) onRoomJoined(code, name);
    });

    // update when players join or leave
    socket.on("update-players", (list) => {
      setPlayers(list);
    });

    socket.on("error-message", (msg) => {
      setError(msg);
    });

    return () => {
      socket.off("room-created");
      socket.off("room-joined");
      socket.off("update-players");
      socket.off("error-message");
    };
  }, [name, onRoomJoined]);

  const handleCreateRoom = () => {
    socket.emit("create-room");
  };

  const handleJoinRoom = (asHost = false) => {
    if (!name.trim()) return alert("Please enter your name");
    const codeToJoin = createdRoomCode || roomCode;
    if (!codeToJoin) return alert("Please enter or create a room code");

    socket.emit("join-room", { code: codeToJoin, name, isHost: asHost });
  };

  const handleStartBidding = () => {
    if (players.length !== 8) {
      alert("You need exactly 8 players to start bidding!");
      return;
    }
    socket.emit("start-bidding", roomCode);
    if (onStartBidding) onStartBidding(roomCode);
  };

  return (
    <div className="lobby-container">
      <h1 className="title">🃏 Kadi Tiri - Lobby</h1>

      {error && <p className="error">{error}</p>}

      {/* ===== Step 1: Create Room ===== */}
      {!createdRoomCode && (
        <div className="create-section">
          <button className="btn" onClick={handleCreateRoom}>
            Create Room
          </button>

          <div className="join-section">
            <input
              type="text"
              placeholder="Enter Room Code"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
            />
            <input
              type="text"
              placeholder="Enter Your Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <button className="btn" onClick={() => handleJoinRoom(false)}>
              Join Room
            </button>
          </div>
        </div>
      )}

      {/* ===== Step 2: Host Joins Created Room ===== */}
      {createdRoomCode && (
        <div className="room-info">
          <h2>Room Created 🎉</h2>
          <p>
            Share this code: <b>{createdRoomCode}</b>
          </p>

          {!players.some((p) => p.name === name) && (
            <>
              <input
                type="text"
                placeholder="Enter Your Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <button className="btn" onClick={() => handleJoinRoom(true)}>
                Join as Host
              </button>
            </>
          )}
        </div>
      )}

      {/* ===== Step 3: Show Player List ===== */}
      {players.length > 0 && (
        <div className="player-list">
          <h3>Players ({players.length}/8)</h3>
          <ul>
            {players.map((p, i) => (
              <li key={i}>
                {p.name}{" "}
                {p.isHost && <strong style={{ color: "darkorange" }}>(Host)</strong>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* ===== Step 4: Host Starts Bidding ===== */}
      {isHost && players.length === 8 && (
        <button className="btn start-btn" onClick={handleStartBidding}>
          Start Bidding
        </button>
      )}
    </div>
  );
}
