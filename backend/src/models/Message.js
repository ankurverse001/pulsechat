import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    roomCode: { type: String, required: true, index: true },
    messageId: { type: String, required: true, unique: true, index: true },
    senderName: { type: String, required: true, trim: true, maxlength: 40 },
    type: { type: String, enum: ["text", "image"], default: "text" },
    text: { type: String, trim: true, maxlength: 500, default: "" },
    imageUrl: { type: String },
    thumbnailUrl: { type: String },
    imageKey: { type: String },
    thumbnailKey: { type: String },
    imagePath: { type: String },
    mimeType: { type: String },
    size: { type: Number },
    width: { type: Number },
    height: { type: Number },
    createdAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true, index: true },
  },
  { versionKey: false }
);

messageSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Message = mongoose.model("Message", messageSchema);
