import React, { useState } from "react";
import Lobby from "./components/Lobby";
import Bidding from "./components/Bidding";
import TrumpSelection from "./components/TrumpSelection";
import "./App.css";

function App() {
  const [phase, setPhase] = useState("lobby");
  const [roomCode, setRoomCode] = useState("");
  const [playerName, setPlayerName] = useState("");
  const [biddingWinner, setBiddingWinner] = useState("");

  // ✅ Called when player successfully joins or creates a room
  const handleRoomJoined = (code, name) => {
    setRoomCode(code);
    setPlayerName(name);
  };

  // ✅ Called when host starts bidding phase
  const handleStartBidding = (code) => {
    setRoomCode(code);
    setPhase("bidding");
  };

  // ✅ Called when trump is selected
  const handleTrumpSelect = (winner) => {
    setBiddingWinner(winner);
    setPhase("trump");
  };

  return (
    <div className="App">
      {phase === "lobby" && (
        <Lobby
          onRoomJoined={handleRoomJoined}
          onStartBidding={handleStartBidding}
        />
      )}

      {phase === "bidding" && (
        <Bidding
          roomCode={roomCode}
          playerName={playerName}
          onTrumpSelect={handleTrumpSelect}
        />
      )}

      {phase === "trump" && (
        <TrumpSelection roomCode={roomCode} biddingWinner={biddingWinner} />
      )}
    </div>
  );
}

export default App;
