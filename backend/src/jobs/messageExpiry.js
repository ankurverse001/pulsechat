import fs from "fs/promises";
import { Message } from "../models/Message.js";
import { deleteObjects } from "../storage/index.js";

export const startMessageExpirySweep = (io, intervalMs = 1000) => {
  const tick = async () => {
    const now = new Date();
    const expired = await Message.find({ expiresAt: { $lte: now } })
      .select("messageId roomCode type imagePath imageKey thumbnailKey")
      .limit(200)
      .lean();

    if (!expired.length) return;

    const ids = expired.map((msg) => msg._id);
    await Message.deleteMany({ _id: { $in: ids } });

    const imageKeys = [];
    await Promise.all(
      expired.map(async (msg) => {
        if (msg.type !== "image") return;
        if (msg.imageKey) imageKeys.push(msg.imageKey);
        if (msg.thumbnailKey) imageKeys.push(msg.thumbnailKey);
        if (msg.imagePath) {
          try {
            await fs.unlink(msg.imagePath);
          } catch {
            // Ignore missing files
          }
        }
      })
    );

    if (imageKeys.length) {
      await deleteObjects(imageKeys);
    }

    expired.forEach((msg) => {
      io.to(msg.roomCode).emit("message:delete", {
        messageId: msg.messageId,
      });
    });
  };

  const interval = setInterval(() => {
    tick().catch(() => undefined);
  }, intervalMs);

  return () => clearInterval(interval);
};
