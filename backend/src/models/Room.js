import mongoose from "mongoose";

const roomSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, index: true },
    name: { type: String, trim: true, maxlength: 80 },
    createdAt: { type: Date, default: Date.now },
    lastActiveAt: { type: Date, default: Date.now, index: true },
  },
  { versionKey: false }
);

export const Room = mongoose.model("Room", roomSchema);
