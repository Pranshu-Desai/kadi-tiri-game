import React from "react";
import socket from "../socket";

/**
 * Props:
 * - roomCode (string)
 * - playerName (string)
 * - setStage (fn) -> used to move to the "partners" stage after selecting trump
 */
export default function TrumpSelection({ roomCode, playerName, setStage }) {
  const suits = ["♠", "♥", "♦", "♣"];

  const chooseTrump = (s) => {
    if (!roomCode) return alert("Room code missing");
    // Emit selected trump to server. Server should validate bidder identity.
    socket.emit("selectTrump", { roomCode, suit: s, bidder: playerName });

    // optimistically move to partner selection
    setStage("partners");
    socket.emit("dealCards", { roomCode, players: playerName });
  };

  return (
    <div className="trump-selection">
      <h2>🎯 Select Trump (Sir)</h2>
      <p className="hint">Choose the trump suit for this round</p>
      <div style={{ display: "flex", justifyContent: "center", gap: 12, marginTop: 12 }}>
        {suits.map((s) => (
          <button
            key={s}
            onClick={() => chooseTrump(s)}
            style={{
              padding: "12px 18px",
              fontSize: 22,
              borderRadius: 8,
              cursor: "pointer",
            }}
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}
