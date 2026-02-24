import { customAlphabet } from "nanoid";

const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const buildRoomCode = (length = 6) => {
  const nanoid = customAlphabet(alphabet, length);
  return nanoid();
};
