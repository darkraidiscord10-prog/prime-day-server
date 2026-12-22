
const express = require("express");
const http = require("http");
const WebSocket = require("ws");
const crypto = require("crypto");

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

app.use(express.json({ limit: "20kb" }));

const TOKEN = process.env.PRIME_DAY_TOKEN;

app.get("/", (req, res) => {
  res.send("Prime Day Server is online!");
});

app.post("/webhook", (req, res) => {
  const token = req.query.token;

  if (!TOKEN || !token ||
      !crypto.timingSafeEqual(
        Buffer.from(token),
        Buffer.from(TOKEN)
      )) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const event = req.body;

  if (!event || !["PRE_SIGNAL", "ENTRY_CONFIRMED"].includes(event.type)) {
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
