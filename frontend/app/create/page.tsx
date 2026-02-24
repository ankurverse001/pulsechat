"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createRoom } from "../../lib/api";

export default function CreateRoom() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [nickname, setNickname] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (nickname.trim().length < 2) {
      setError("Please enter a nickname (at least 2 characters).");
      return;
    }

    setLoading(true);
    try {
      const response = await createRoom({
        name: name.trim() || undefined,
        nickname: nickname.trim(),
      });

      if (typeof window !== "undefined") {
        sessionStorage.setItem(
          `pulsechat:${response.room.code}`,
          JSON.stringify({
            token: response.token,
            room: response.room,
            nickname: nickname.trim(),
            messages: [],
          })
        );
      }

      router.push(`/room/${response.room.code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create room");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <section className="card card--glow">
        <h1 className="section__title">Create a private room</h1>
        <p className="helper">
          Your room will be saved forever and can be rejoined anytime using the
          code.
        </p>
        <form className="form" onSubmit={handleSubmit}>
          <div>
            <label className="label">Room name</label>
            <input
              className="input"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Late Night Notes"
            />
          </div>
          <div>
            <label className="label">Your nickname</label>
            <input
              className="input"
              value={nickname}
              onChange={(event) => setNickname(event.target.value)}
              placeholder="SoftGlow"
              required
            />
          </div>
          {error && <div className="notice">{error}</div>}
          <button className="button button--primary" disabled={loading}>
            {loading ? "Creating..." : "Create room"}
          </button>
        </form>
      </section>
    </div>
  );
}
