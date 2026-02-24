export type Room = {
  code: string;
  name: string;
  createdAt: string;
  lastActiveAt: string;
};

export type Message = {
  messageId: string;
  senderName: string;
  text: string;
  type?: "text" | "image";
  imageUrl?: string;
  thumbnailUrl?: string;
  width?: number;
  height?: number;
  createdAt: string;
  expiresAt: string;
  clientId?: string | null;
};

const API_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:8080";

const handleResponse = async (response: Response) => {
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error || "Request failed");
  }
  return payload;
};

export const createRoom = async (payload: {
  name?: string;
  nickname: string;
}) => {
  const response = await fetch(`${API_URL}/api/rooms`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return handleResponse(response) as Promise<{ room: Room; token: string }>;
};

export const joinRoom = async (payload: {
  code: string;
  nickname: string;
}) => {
  const response = await fetch(`${API_URL}/api/rooms/join`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return handleResponse(response) as Promise<{
    room: Room;
    token: string;
    messages: Message[];
  }>;
};

export const uploadImageMessage = async (payload: {
  token: string;
  file: File;
  ttl: number;
}) => {
  const form = new FormData();
  form.append("image", payload.file);
  form.append("ttl", String(payload.ttl));

  const response = await fetch(`${API_URL}/api/messages/image`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${payload.token}`,
    },
    body: form,
  });

  return handleResponse(response) as Promise<{ message: Message }>;
};

export const fetchRoom = async (code: string) => {
  const response = await fetch(`${API_URL}/api/rooms/${code}`);
  return handleResponse(response) as Promise<{ room: Room }>;
};
