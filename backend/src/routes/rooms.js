import express from "express";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { Room } from "../models/Room.js";
import { Message } from "../models/Message.js";
import { buildRoomCode } from "../utils/roomCode.js";
import { validateBody } from "../middleware/validate.js";

const router = express.Router();

const nicknameSchema = z
  .string()
  .trim()
  .min(2, "Nickname too short")
  .max(24, "Nickname too long")
  .regex(/^[a-zA-Z0-9_\-\s]+$/, "Nickname contains invalid characters");

const createRoomSchema = z.object({
  name: z.string().trim().min(2).max(60).optional(),
  nickname: nicknameSchema,
});

const joinRoomSchema = z.object({
  code: z.string().trim().min(4).max(10),
  nickname: nicknameSchema,
});

const makeToken = ({ roomCode, nickname }, secret) =>
  jwt.sign({ roomCode, nickname }, secret, { expiresIn: "7d" });

router.post("/", validateBody(createRoomSchema), async (req, res) => {
  const { name, nickname } = req.validated;
  const roomCodeLength = Number(process.env.ROOM_CODE_LENGTH || 6);
  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret) {
    return res.status(500).json({ error: "Server missing JWT secret" });
  }

  let code = buildRoomCode(roomCodeLength);
  let attempts = 0;

  while (attempts < 5) {
    const existing = await Room.findOne({ code }).lean();
    if (!existing) break;
    code = buildRoomCode(roomCodeLength);
    attempts += 1;
  }

  if (attempts >= 5) {
    return res.status(500).json({ error: "Could not generate room code" });
  }

  const room = await Room.create({
    code,
    name: name || "Private Room",
    createdAt: new Date(),
    lastActiveAt: new Date(),
  });

  const token = makeToken({ roomCode: room.code, nickname }, jwtSecret);

  return res.status(201).json({
    room: {
      code: room.code,
      name: room.name,
      createdAt: room.createdAt,
      lastActiveAt: room.lastActiveAt,
    },
    token,
  });
});

router.post("/join", validateBody(joinRoomSchema), async (req, res) => {
  const { code, nickname } = req.validated;
  const room = await Room.findOne({ code: code.toUpperCase() });
  if (!room) {
    return res.status(404).json({ error: "Room not found" });
  }

  room.lastActiveAt = new Date();
  await room.save();

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    return res.status(500).json({ error: "Server missing JWT secret" });
  }

  const token = makeToken({ roomCode: room.code, nickname }, jwtSecret);

  const messages = await Message.find({
    roomCode: room.code,
    expiresAt: { $gt: new Date() },
  })
    .sort({ createdAt: 1 })
    .lean();

  return res.json({
    room: {
      code: room.code,
      name: room.name,
      createdAt: room.createdAt,
      lastActiveAt: room.lastActiveAt,
    },
    token,
    messages: messages.map((message) => ({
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
    })),
  });
});

router.get("/:code", async (req, res) => {
  const code = req.params.code.toUpperCase();
  const room = await Room.findOne({ code }).lean();
  if (!room) {
    return res.status(404).json({ error: "Room not found" });
  }

  return res.json({
    room: {
      code: room.code,
      name: room.name,
      createdAt: room.createdAt,
      lastActiveAt: room.lastActiveAt,
    },
  });
});

export default router;
