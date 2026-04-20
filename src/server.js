const app = require("./app.js");
require("./workers/log.worker");

const http = require("http");
const { Server } = require("socket.io");

const PORT = 3000;

//  Create HTTP server
const server = http.createServer(app);

//  Attach socket.io
const io = new Server(server, {
  cors: {
    origin: "*",
  },
});

// Make globally available
global.io = io;

io.on("connection", (socket) => {
  console.log("🟢 Client connected:", socket.id);

  socket.on("disconnect", () => {
    console.log(" Client disconnected:", socket.id);
  });
});

// FIX your root route (don’t override everything)
app.get("/", (req, res) => {
  res.send("Welcome to the Log Management System API");
});

server.listen(PORT, () => {
  console.log(` Server running on port ${PORT}`);
});
