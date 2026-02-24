import { useRef, useState } from "react";

const TTL_OPTIONS = [25, 40, 60];

type Props = {
  onSend: (payload: { text: string; ttl: number }) => void;
  onSendImage?: (payload: { file: File; ttl: number }) => void;
  disabled?: boolean;
};

export default function ChatInput({ onSend, onSendImage, disabled }: Props) {
  const [text, setText] = useState("");
  const [ttl, setTtl] = useState(40);
  const [image, setImage] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    onSend({ text: trimmed, ttl });
    setText("");
  };

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] || null;
    setImage(file);
  };

  const handleSendImage = () => {
    if (!image || !onSendImage) return;
    onSendImage({ file: image, ttl });
    setImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <form className="chat-input" onSubmit={handleSubmit}>
      <div className="chat-input__field">
        <textarea
          className="input input--area"
          placeholder="Write something sweet..."
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={2}
          maxLength={500}
          disabled={disabled}
        />
      </div>
      <div className="chat-input__controls">
        <div className="ttl-group">
          {TTL_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              className={`ttl-chip ${ttl === option ? "ttl-chip--active" : ""}`}
              onClick={() => setTtl(option)}
              disabled={disabled}
            >
              {option}s
            </button>
          ))}
        </div>
        <div className="chat-actions">
          <label className="button button--secondary" aria-disabled={disabled}>
            <input
              type="file"
              accept="image/*"
              ref={fileInputRef}
              onChange={handleImageChange}
              disabled={disabled}
              hidden
            />
            Photo
          </label>
          <button
            type="button"
            className="button button--secondary"
            onClick={handleSendImage}
            disabled={disabled || !image}
          >
            Send Photo
          </button>
          <button className="button button--primary" disabled={disabled}>
            Send
          </button>
        </div>
        {image && (
          <div className="helper">Selected photo: {image.name}</div>
        )}
      </div>
    </form>
  );
}
