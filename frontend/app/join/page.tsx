"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { joinRoom } from "../../lib/api";

export default function JoinRoom() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [nickname, setNickname] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (code.trim().length < 4) {
      setError("Please enter a valid room code.");
      return;
    }

    if (nickname.trim().length < 2) {
      setError("Please enter a nickname (at least 2 characters).");
      return;
    }

    setLoading(true);
    try {
      const response = await joinRoom({
        code: code.trim().toUpperCase(),
        nickname: nickname.trim(),
      });

      if (typeof window !== "undefined") {
        sessionStorage.setItem(
          `pulsechat:${response.room.code}`,
          JSON.stringify({
            token: response.token,
            room: response.room,
            nickname: nickname.trim(),
            messages: response.messages,
          })
        );
      }

      router.push(`/room/${response.room.code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not join room");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <section className="card card--glow">
        <h1 className="section__title">Join an existing room</h1>
        <p className="helper">
          Paste a room code or link and enter your nickname.
        </p>
        <form className="form" onSubmit={handleSubmit}>
          <div>
            <label className="label">Room code</label>
            <input
              className="input"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="E5F9KQ"
              required
            />
          </div>
          <div>
            <label className="label">Your nickname</label>
            <input
              className="input"
              value={nickname}
              onChange={(event) => setNickname(event.target.value)}
              placeholder="VelvetWave"
              required
            />
          </div>
          {error && <div className="notice">{error}</div>}
          <button className="button button--primary" disabled={loading}>
            {loading ? "Joining..." : "Join room"}
          </button>
        </form>
      </section>
    </div>
  );
}
