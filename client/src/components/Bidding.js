// src/components/Bidding.js
import React, { useEffect, useState } from "react";
import socket from "../socket";
import "./Bidding.css";

export default function Bidding({ roomCode, playerName, onBiddingComplete }) {
  const [players, setPlayers] = useState([]); // {id,name,hasPassed}
  const [currentTurnId, setCurrentTurnId] = useState(null);
  const [currentHighestBid, setCurrentHighestBid] = useState(0);
  const [highestBidderId, setHighestBidderId] = useState(null);
  const [bidInput, setBidInput] = useState("");
  const [ended, setEnded] = useState(false);
  const [winner, setWinner] = useState(null);
  const mySocketId = socket.id; // might be undefined immediately, but fine

  useEffect(() => {
    // Request to join bidding room UI (not changing server state)
    // server already knows players; we listen for bidding-state events

    socket.on("bidding-state", (data) => {
      setPlayers(data.players || []);
      setCurrentTurnId(data.currentTurnId || null);
      setCurrentHighestBid(data.currentHighestBid || 0);
      setHighestBidderId(data.highestBidderId || null);
    });

    socket.on("bidding-ended", (data) => {
      setEnded(true);
      setWinner(data.winner);
      if (onBiddingComplete) onBiddingComplete(data);
    });

    socket.on("bid-error", (msg) => {
      alert(msg);
    });

    // room-updated might be emitted (if someone joined/left)
    socket.on("room-updated", ({ players }) => {
      setPlayers(players || []);
    });

    return () => {
      socket.off("bidding-state");
      socket.off("bidding-ended");
      socket.off("bid-error");
      socket.off("room-updated");
    };
  }, [onBiddingComplete]);

  const isMyTurn = currentTurnId === socket.id; // socket.id is authoritative
  const highestBidderName = players.find(p => p.id === highestBidderId)?.name ?? "—";

  const handlePlaceBid = () => {
    const v = Number(bidInput);
    if (!v || v <= currentHighestBid) {
      alert("Enter a number greater than current highest bid");
      return;
    }
    socket.emit("place-bid", { code: roomCode, playerId: socket.id, bidValue: v });
    setBidInput("");
  };

  const handlePass = () => {
    socket.emit("pass-bid", { code: roomCode, playerId: socket.id });
  };

  return (
    <div className="bidding-container">
      <h2>🃏 Bidding Phase</h2>
      <p><strong>Room:</strong> {roomCode}</p>

      <div className="bidding-info">
        <p><strong>Current Highest Bid:</strong> {currentHighestBid}</p>
        <p><strong>Highest Bidder:</strong> {highestBidderName}</p>
        <p><strong>Current Turn:</strong> {players.find(p => p.id === currentTurnId)?.name ?? "—"}</p>
      </div>

      <div className="players-list">
        <h3>Players</h3>
        <ul>
          {players.map((p) => (
            <li key={p.id} className={p.hasPassed ? "inactive-player" : (p.id === currentTurnId ? "active-player" : "")}>
              {p.name} {p.hasPassed ? " (Passed)" : (p.id === socket.id ? " (You)" : "")}
            </li>
          ))}
        </ul>
      </div>

      {!ended && isMyTurn && (
        <div className="bidding-controls">
          <input
            type="number"
            placeholder={`Enter > ${currentHighestBid}`}
            value={bidInput}
            onChange={(e) => setBidInput(e.target.value)}
          />
          <button onClick={handlePlaceBid}>Bid</button>
          <button onClick={handlePass}>Pass</button>
        </div>
      )}

      {ended && winner && (
        <div className="bidding-end">
          <h3>🏆 Winner: {winner.name}</h3>
          <p>Final Bid: {currentHighestBid}</p>
        </div>
      )}

      {!ended && !isMyTurn && (
        <p>Waiting for {players.find(p => p.id === currentTurnId)?.name ?? "—"} to play...</p>
      )}
    </div>
  );
}
