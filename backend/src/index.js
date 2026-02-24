import http from "http";
import fs from "fs/promises";
import path from "path";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";
import { Server as SocketServer } from "socket.io";
import { connectDb } from "./db.js";
import roomsRouter from "./routes/rooms.js";
import messagesRouter from "./routes/messages.js";
import { apiRateLimiter } from "./middleware/rateLimit.js";
import { registerSockets } from "./sockets/index.js";
import { startMessageExpirySweep } from "./jobs/messageExpiry.js";

dotenv.config();

const app = express();
const server = http.createServer(app);

const clientOrigin = process.env.CLIENT_ORIGIN || "http://localhost:3000";
const uploadDir = process.env.UPLOAD_DIR || "uploads";

app.use(helmet());
app.use(
  cors({
    origin: clientOrigin,
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));

app.use(
  "/api",
  apiRateLimiter({
    windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 60000),
    max: Number(process.env.RATE_LIMIT_MAX || 120),
  })
);

app.get("/health", (req, res) => {
  res.json({ ok: true });
});

app.use("/api/rooms", roomsRouter);
app.use("/api/messages", messagesRouter);
app.use("/uploads", express.static(path.resolve(uploadDir)));

app.use((err, req, res, next) => {
  if (err?.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({ error: "Image too large" });
  }
  if (err?.message === "Only images are allowed") {
    return res.status(400).json({ error: err.message });
  }
  return res.status(500).json({ error: "Server error" });
});

const io = new SocketServer(server, {
  cors: {
    origin: clientOrigin,
    methods: ["GET", "POST"],
  },
});

app.set("io", io);
registerSockets(io);

const boot = async () => {
  const port = Number(process.env.PORT || 8080);
  await connectDb(process.env.MONGO_URI);
  await fs.mkdir(uploadDir, { recursive: true });

  startMessageExpirySweep(io, Number(process.env.MESSAGE_SWEEP_MS || 1000));

  server.listen(port, () => {
    console.log(`Server listening on ${port}`);
  });
};

boot().catch((error) => {
  console.error("Failed to start server", error);
  process.exit(1);
});
