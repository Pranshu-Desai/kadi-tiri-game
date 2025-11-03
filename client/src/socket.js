import { io } from "socket.io-client";

// ✅ Make sure this matches your server port (you said 4000)
const socket = io("http://localhost:4000", {
  transports: ["websocket"],
});

export default socket;
