
const express = require("express");
const http = require("http");
const WebSocket = require("ws");
const crypto = require("crypto");

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ noServer: true });

app.use(express.json({ limit: "20kb" }));

const TOKEN = process.env.PRIME_DAY_TOKEN;

function validToken(received) {
  if (!TOKEN || typeof received !== "string") return false;

  const a = Buffer.from(received);
  const b = Buffer.from(TOKEN);

  return a.length === b.length &&
    crypto.timingSafeEqual(a, b);
}

app.get("/", (req, res) => {
  res.send("Prime Day Server is online!");
});

server.on("upgrade", (req, socket, head) => {
  const url = new URL(req.url, "http://localhost");

  if (url.pathname !== "/ws" ||
      !validToken(url.searchParams.get("token"))) {
    socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
    socket.destroy();
    return;
  }

  wss.handleUpgrade(req, socket, head, ws => {
    wss.emit("connection", ws, req);
  });
});

app.post("/webhook", (req, res) => {
  if (!validToken(req.query.token)) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const event = req.body;

  if (!event ||
      !["PRE_SIGNAL", "ENTRY_CONFIRMED"].includes(event.type)) {
    return res.status(400).json({ error: "Invalid event" });
  }

  const message = JSON.stringify(event);

  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });

  res.json({ ok: true });
});

server.listen(process.env.PORT || 3000, "0.0.0.0", () => {
  console.log("Prime Day Server online");
});
