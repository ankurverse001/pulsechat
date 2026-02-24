import jwt from "jsonwebtoken";
import { nanoid } from "nanoid";
import { Message } from "../models/Message.js";
import { Room } from "../models/Room.js";

const ALLOWED_TTLS = [25, 40, 60];

const ensureRate = (socket) => {
  const now = Date.now();
  const windowMs = 10_000;
  const max = 6;
  if (!socket.data.rate) {
    socket.data.rate = { count: 0, resetAt: now + windowMs };
  }
  if (now > socket.data.rate.resetAt) {
    socket.data.rate = { count: 0, resetAt: now + windowMs };
  }
  socket.data.rate.count += 1;
  return socket.data.rate.count <= max;
};

export const registerSockets = (io) => {
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(new Error("Missing auth token"));
    }

    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      socket.data.user = {
        roomCode: payload.roomCode,
        nickname: payload.nickname,
      };
      return next();
    } catch (error) {
      return next(new Error("Invalid auth token"));
    }
  });

  io.on("connection", async (socket) => {
    const { roomCode, nickname } = socket.data.user || {};
    if (!roomCode) {
      socket.disconnect(true);
      return;
    }

    const room = await Room.findOne({ code: roomCode }).lean();
    if (!room) {
      socket.emit("room:error", { message: "Room not found" });
      socket.disconnect(true);
      return;
    }

    socket.join(roomCode);
    socket.emit("room:ready", {
      room: {
        code: room.code,
        name: room.name,
        createdAt: room.createdAt,
        lastActiveAt: room.lastActiveAt,
      },
      user: { nickname },
    });

    socket.on("message:send", async (payload, callback) => {
      if (!ensureRate(socket)) {
        callback?.({ ok: false, error: "Rate limit exceeded" });
        return;
      }

      const text = typeof payload?.text === "string" ? payload.text.trim() : "";
      const ttl = Number(payload?.ttl);
      const maxLength = Number(process.env.MAX_MESSAGE_LENGTH || 500);

      if (!text || text.length > maxLength) {
        callback?.({ ok: false, error: "Invalid message" });
        return;
      }

      if (!ALLOWED_TTLS.includes(ttl)) {
        callback?.({ ok: false, error: "Invalid timer" });
        return;
      }

      const now = new Date();
      const expiresAt = new Date(now.getTime() + ttl * 1000);

      const message = await Message.create({
        roomCode,
        messageId: nanoid(12),
        senderName: nickname,
        text,
        type: "text",
        createdAt: now,
        expiresAt,
      });

      await Room.updateOne(
        { code: roomCode },
        { $set: { lastActiveAt: new Date() } }
      );

      io.to(roomCode).emit("message:new", {
        messageId: message.messageId,
        senderName: message.senderName,
        text: message.text,
        type: message.type,
        imageUrl: message.imageUrl,
        thumbnailUrl: message.thumbnailUrl,
        width: message.width,
        height: message.height,
        createdAt: message.createdAt,
        expiresAt: message.expiresAt,
      });

      callback?.({ ok: true });
    });
  });
};
