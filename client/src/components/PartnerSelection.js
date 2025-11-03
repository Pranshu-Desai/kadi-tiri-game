import React, { useEffect, useState } from "react";
import socket from "../socket";

export default function PartnerSelection({ roomCode, playerName, setStage }) {
  const [hand, setHand] = useState([]);
  const [selected, setSelected] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    socket.emit("getMyHand", { roomCode, name: playerName });
    socket.on("myHand", (cards) => setHand(cards));

    return () => {
      socket.off("myHand");
    };
  }, [roomCode, playerName]);

  const toggleCard = (card) => {
    if (selected.includes(card)) {
      setSelected(selected.filter((c) => c !== card));
    } else if (selected.length < 3) {
      setSelected([...selected, card]);
    } else {
      setError("You can only select up to 3 partner cards.");
      setTimeout(() => setError(""), 2000);
    }
  };

  const confirmPartners = () => {
    if (selected.length === 0) {
      setError("Select at least one partner card.");
      return;
    }
    socket.emit("selectPartners", {
      roomCode,
      bidder: playerName,
      partnerCards: selected,
    });
    setStage("waiting");
  };

  return (
    <div className="partner-selection">
      <h2>🤝 Select Up to 3 Partner Cards</h2>
      <p>Your hand (click to select):</p>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: 6,
          marginTop: 12,
        }}
      >
        {hand.map((card) => (
          <div
            key={card}
            onClick={() => toggleCard(card)}
            style={{
              padding: "10px 14px",
              borderRadius: 8,
              cursor: "pointer",
              border: selected.includes(card)
                ? "2px solid gold"
                : "1px solid #ccc",
              backgroundColor: selected.includes(card)
                ? "#2b2b2b"
                : "#1a1a1a",
            }}
          >
            {card}
          </div>
        ))}
      </div>

      {error && (
        <p style={{ color: "orange", marginTop: 10 }}>{error}</p>
      )}

      <div style={{ marginTop: 20 }}>
        <button
          onClick={confirmPartners}
          style={{
            padding: "10px 20px",
            borderRadius: 8,
            backgroundColor: "#3b82f6",
            color: "#fff",
          }}
        >
          ✅ Confirm Partners
        </button>
      </div>
    </div>
  );
}
