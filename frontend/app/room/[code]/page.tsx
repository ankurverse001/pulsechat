"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import type { Socket } from "socket.io-client";
import ChatInput from "../../../components/ChatInput";
import ConnectionBadge from "../../../components/ConnectionBadge";
import MessageList from "../../../components/MessageList";
import type { ChatMessage } from "../../../components/MessageItem";
import { createSocket } from "../../../lib/socket";
import {
  joinRoom,
  type Room,
  type Message,
} from "../../../lib/api";
import { uploadImageWithProgress } from "../../../lib/upload";

const STORAGE_PREFIX = "pulsechat:";

export default function RoomPage() {
  const params = useParams();
  const router = useRouter();
  const socketRef = useRef<Socket | null>(null);
  const previewUrlsRef = useRef<Map<string, string>>(new Map());
  const uploadFilesRef = useRef<Map<string, { file: File; ttl: number }>>(
    new Map()
  );

  const roomCode = useMemo(() => {
    const code = params?.code;
    return typeof code === "string" ? code.toUpperCase() : "";
  }, [params]);

  const [room, setRoom] = useState<Room | null>(null);
  const [nickname, setNickname] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [status, setStatus] = useState<
    "connected" | "connecting" | "disconnected"
  >("connecting");
  const [error, setError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);

  const revokePreview = (clientId: string) => {
    const url = previewUrlsRef.current.get(clientId);
    if (url) {
      URL.revokeObjectURL(url);
      previewUrlsRef.current.delete(clientId);
    }
  };

  useEffect(() => {
    if (!roomCode || typeof window === "undefined") return;
    const stored = sessionStorage.getItem(`${STORAGE_PREFIX}${roomCode}`);
    if (!stored) {
      setStatus("disconnected");
      return;
    }

    try {
      const parsed = JSON.parse(stored) as {
        token: string;
        room: Room;
        nickname: string;
        messages?: Message[];
      };
      setRoom(parsed.room);
      setNickname(parsed.nickname);
      setToken(parsed.token);
      setMessages(
        (parsed.messages || []).map((message) => ({
          ...message,
          status: "live",
        }))
      );
    } catch {
      setStatus("disconnected");
    }
  }, [roomCode]);

  useEffect(() => {
    if (!token) return;

    const socket = createSocket(token);
    socketRef.current = socket;
    setStatus("connecting");

    socket.on("connect", () => setStatus("connected"));
    socket.on("disconnect", () => setStatus("disconnected"));
    socket.on("connect_error", (err) => {
      setError(err.message || "Connection failed");
      setStatus("disconnected");
    });

    socket.on("room:ready", (payload) => {
      if (payload?.room) {
        setRoom(payload.room);
      }
    });

    socket.on("room:error", (payload) => {
      setError(payload?.message || "Room error");
      setStatus("disconnected");
    });

    socket.on("message:new", (message: Message) => {
      setMessages((prev) => {
        if (message.clientId) {
          const index = prev.findIndex(
            (item) =>
              item.clientId === message.clientId ||
              item.messageId === message.clientId
          );
          if (index !== -1) {
            revokePreview(message.clientId);
            uploadFilesRef.current.delete(message.clientId);
            const next = [...prev];
            next[index] = { ...message, status: "live" };
            return next.sort(
              (a, b) =>
                new Date(a.createdAt).getTime() -
                new Date(b.createdAt).getTime()
            );
          }
        }
        if (prev.some((item) => item.messageId === message.messageId)) {
          return prev;
        }
        return [...prev, { ...message, status: "live" }].sort(
          (a, b) =>
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
      });
    });

    socket.on("message:delete", ({ messageId }: { messageId: string }) => {
      setMessages((prev) =>
        prev.map((message) =>
          message.messageId === messageId
            ? { ...message, status: "leaving" }
            : message
        )
      );
      setTimeout(() => {
        setMessages((prev) =>
          prev.filter((message) => message.messageId !== messageId)
        );
      }, 260);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token]);

  useEffect(() => {
    return () => {
      previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      previewUrlsRef.current.clear();
      uploadFilesRef.current.clear();
    };
  }, []);

  const handleSend = (payload: { text: string; ttl: number }) => {
    setError(null);
    if (!socketRef.current) return;
    socketRef.current.emit("message:send", payload, (ack: any) => {
      if (!ack?.ok) {
        setError(ack?.error || "Message not sent");
      }
    });
  };

  const startImageUpload = async (payload: {
    file: File;
    ttl: number;
    clientId: string;
  }) => {
    if (!token) return;
    uploadFilesRef.current.set(payload.clientId, {
      file: payload.file,
      ttl: payload.ttl,
    });

    const existingPreview = previewUrlsRef.current.get(payload.clientId);
    const previewUrl = existingPreview || URL.createObjectURL(payload.file);
    if (!existingPreview) {
      previewUrlsRef.current.set(payload.clientId, previewUrl);
    }

    const optimistic: ChatMessage = {
      messageId: payload.clientId,
      clientId: payload.clientId,
      senderName: nickname || "You",
      text: "",
      type: "image",
      imageUrl: previewUrl,
      thumbnailUrl: previewUrl,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + payload.ttl * 1000).toISOString(),
      status: "uploading",
      uploadProgress: 0,
    };

    setMessages((prev) => {
      const index = prev.findIndex(
        (item) => item.messageId === payload.clientId
      );
      if (index === -1) {
        return [...prev, optimistic].sort(
          (a, b) =>
            new Date(a.createdAt).getTime() -
            new Date(b.createdAt).getTime()
        );
      }
      const next = [...prev];
      next[index] = { ...prev[index], ...optimistic };
      return next.sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
    });

    try {
      const response = await uploadImageWithProgress({
        token,
        file: payload.file,
        ttl: payload.ttl,
        clientId: payload.clientId,
        onProgress: (progress) => {
          setMessages((prev) =>
            prev.map((message) =>
              message.messageId === payload.clientId
                ? { ...message, uploadProgress: progress }
                : message
            )
          );
        },
      });

      if (response?.message?.messageId) {
        revokePreview(payload.clientId);
        uploadFilesRef.current.delete(payload.clientId);
        setMessages((prev) => {
          const index = prev.findIndex(
            (item) =>
              item.messageId === payload.clientId ||
              item.clientId === payload.clientId
          );
          if (index === -1) return prev;
          const next = [...prev];
          next[index] = { ...response.message, status: "live" };
          return next.sort(
            (a, b) =>
              new Date(a.createdAt).getTime() -
              new Date(b.createdAt).getTime()
          );
        });
      }
    } catch (err) {
      setMessages((prev) =>
        prev.map((message) =>
          message.messageId === payload.clientId
            ? { ...message, status: "failed" }
            : message
        )
      );
      setError(err instanceof Error ? err.message : "Image not sent");
    }
  };

  const handleSendImage = async (payload: { file: File; ttl: number }) => {
    setError(null);
    const clientId =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `tmp-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    await startImageUpload({ file: payload.file, ttl: payload.ttl, clientId });
  };

  const handleRetryUpload = async (id: string) => {
    const meta = uploadFilesRef.current.get(id);
    if (!meta) return;
    setError(null);
    await startImageUpload({ file: meta.file, ttl: meta.ttl, clientId: id });
  };

  const handleJoin = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (nickname.trim().length < 2) {
      setError("Please enter a nickname (at least 2 characters).");
      return;
    }

    setJoining(true);
    try {
      const response = await joinRoom({
        code: roomCode,
        nickname: nickname.trim(),
      });
      setNickname(nickname.trim());
      setRoom(response.room);
      setToken(response.token);
      setMessages(
        response.messages.map((message) => ({ ...message, status: "live" }))
      );
      if (typeof window !== "undefined") {
        sessionStorage.setItem(
          `${STORAGE_PREFIX}${response.room.code}`,
          JSON.stringify({
            token: response.token,
            room: response.room,
            nickname: nickname.trim(),
            messages: response.messages,
          })
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not join room");
    } finally {
      setJoining(false);
    }
  };

  const handleCopy = async () => {
    if (typeof window === "undefined") return;
    const link = window.location.href;
    await navigator.clipboard.writeText(link);
  };

  if (!roomCode) {
    return null;
  }

  if (!token) {
    return (
      <div className="page">
        <section className="card card--glow">
          <h1 className="section__title">Enter the glow room</h1>
          <p className="helper">
            Room code <strong>{roomCode}</strong> is ready. Choose a nickname to
            join.
          </p>
          <form className="form" onSubmit={handleJoin}>
            <div>
              <label className="label">Nickname</label>
              <input
                className="input"
                value={nickname}
                onChange={(event) => setNickname(event.target.value)}
                placeholder="VelvetWave"
                required
              />
            </div>
            {error && <div className="notice">{error}</div>}
            <button className="button button--primary" disabled={joining}>
              {joining ? "Joining..." : "Join room"}
            </button>
          </form>
        </section>
      </div>
    );
  }

  return (
    <div className="page">
      <section className="chat-shell">
        <div className="chat-header card">
          <div className="chat-header__row">
            <div>
              <h1 className="section__title">{room?.name || "Private Room"}</h1>
              <p className="helper">
                Messages self-destruct on the timer you choose.
              </p>
            </div>
            <ConnectionBadge status={status} />
          </div>
          <div className="chat-header__row">
            <div className="room-code">
              <span>Room code:</span>
              <strong>{roomCode}</strong>
              <button type="button" onClick={handleCopy}>
                Copy link
              </button>
            </div>
            <button
              type="button"
              className="button button--secondary"
              onClick={() => router.push("/join")}
            >
              Switch room
            </button>
          </div>
        </div>

        {error && <div className="notice">{error}</div>}

        <MessageList
          messages={messages}
          nickname={nickname}
          onRetryUpload={handleRetryUpload}
        />

        <div className="card">
          <ChatInput
            onSend={handleSend}
            onSendImage={handleSendImage}
            disabled={status !== "connected"}
          />
        </div>
      </section>
    </div>
  );
}
