import express from "express";
import multer from "multer";
import sharp from "sharp";
import { nanoid } from "nanoid";
import { Message } from "../models/Message.js";
import { Room } from "../models/Room.js";
import { requireAuth } from "../middleware/auth.js";
import { saveObject, getLocalUrl, deleteObjects } from "../storage/index.js";

const router = express.Router();

const ALLOWED_TTLS = [25, 40, 60];

const imageUpload = (req, res, next) => {
  const maxImageMb = Number(process.env.MAX_IMAGE_MB || 5);
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxImageMb * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
      if (file.mimetype && file.mimetype.startsWith("image/")) {
        cb(null, true);
      } else {
        cb(new Error("Only images are allowed"));
      }
    },
  });

  return upload.single("image")(req, res, next);
};

const buildKey = (prefix) => `${prefix}/${nanoid(12)}.jpg`;

router.post("/image", requireAuth, imageUpload, async (req, res) => {
  const ttl = Number(req.body?.ttl);
  if (!ALLOWED_TTLS.includes(ttl)) {
    return res.status(400).json({ error: "Invalid timer" });
  }

  const file = req.file;
  if (!file) {
    return res.status(400).json({ error: "Missing image" });
  }

  const { roomCode, nickname } = req.user;
  const clientId =
    typeof req.body?.clientId === "string" && req.body.clientId.length <= 64
      ? req.body.clientId
      : null;
  const room = await Room.findOne({ code: roomCode }).lean();
  if (!room) {
    return res.status(404).json({ error: "Room not found" });
  }

  const maxWidth = Number(process.env.IMAGE_MAX_WIDTH || 1280);
  const thumbWidth = Number(process.env.IMAGE_THUMB_WIDTH || 320);
  const quality = Number(process.env.IMAGE_QUALITY || 80);

  const now = new Date();
  const expiresAt = new Date(now.getTime() + ttl * 1000);
  const messageId = nanoid(12);

  const fullKey = buildKey("images");
  const thumbKey = buildKey("thumbs");

  const imageSharp = sharp(file.buffer).rotate();
  const metadata = await imageSharp.metadata();

  const fullBuffer = await imageSharp
    .clone()
    .resize({ width: maxWidth, withoutEnlargement: true })
    .jpeg({ quality })
    .toBuffer();

  const thumbBuffer = await imageSharp
    .clone()
    .resize({ width: thumbWidth, withoutEnlargement: true })
    .jpeg({ quality: Math.max(60, quality - 10) })
    .toBuffer();

  const cacheControl = "public, max-age=31536000, immutable";
  const baseUrl =
    process.env.PUBLIC_BASE_URL || `${req.protocol}://${req.get("host")}`;

  let imageUrl = "";
  let thumbnailUrl = "";

  try {
    imageUrl =
      (await saveObject({
        key: fullKey,
        buffer: fullBuffer,
        contentType: "image/jpeg",
        cacheControl,
      })) || getLocalUrl(fullKey, baseUrl);

    thumbnailUrl =
      (await saveObject({
        key: thumbKey,
        buffer: thumbBuffer,
        contentType: "image/jpeg",
        cacheControl,
      })) || getLocalUrl(thumbKey, baseUrl);
  } catch (error) {
    await deleteObjects([fullKey, thumbKey]);
    return res.status(500).json({ error: "Failed to store image" });
  }

  let message;
  try {
    message = await Message.create({
      roomCode,
      messageId,
      senderName: nickname,
      text: "",
      type: "image",
      imageUrl,
      thumbnailUrl,
      imageKey: fullKey,
      thumbnailKey: thumbKey,
      mimeType: "image/jpeg",
      size: fullBuffer.length,
      width: metadata.width || null,
      height: metadata.height || null,
      createdAt: now,
      expiresAt,
    });
  } catch (error) {
    await deleteObjects([fullKey, thumbKey]);
    return res.status(500).json({ error: "Failed to save message" });
  }

  await Room.updateOne(
    { code: roomCode },
    { $set: { lastActiveAt: new Date() } }
  );

  const io = req.app.get("io");
  if (io) {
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
      clientId,
    });
  }

  return res.status(201).json({
    message: {
      messageId: message.messageId,
      senderName: message.senderName,
      text: message.text,
      type: message.type,
      imageUrl: message.imageUrl,
      thumbnailUrl: message.thumbnailUrl,
      createdAt: message.createdAt,
      expiresAt: message.expiresAt,
      clientId,
    },
  });
});

export default router;
