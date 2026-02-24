import CountdownBar from "./CountdownBar";

export type ChatMessage = {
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
  status?: "live" | "leaving" | "uploading" | "failed";
  isSelf?: boolean;
  uploadProgress?: number;
  clientId?: string | null;
};

export default function MessageItem({
  messageId,
  senderName,
  text,
  type,
  imageUrl,
  thumbnailUrl,
  createdAt,
  expiresAt,
  status = "live",
  isSelf,
  uploadProgress,
  onRetry,
}: ChatMessage & { onRetry?: (id: string) => void }) {
  const baseUrl =
    process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
    "http://localhost:8080";
  const resolvedImage = imageUrl
    ? imageUrl.startsWith("http")
      ? imageUrl
      : `${baseUrl}${imageUrl}`
    : "";
  const resolvedThumbnail = thumbnailUrl
    ? thumbnailUrl.startsWith("http")
      ? thumbnailUrl
      : `${baseUrl}${thumbnailUrl}`
    : "";

  return (
    <div
      className={`message ${isSelf ? "message--self" : ""} ${
        status === "leaving" ? "message--leaving" : ""
      }`}
      data-id={messageId}
    >
      <div className="message__meta">
        <span className="message__sender">{senderName}</span>
        <span className="message__time">
          {new Date(createdAt).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </span>
      </div>
      {type === "image" && imageUrl ? (
        <div className="message__image-wrap">
          <img
            className="message__image"
            src={resolvedThumbnail || resolvedImage}
            srcSet={
              resolvedThumbnail
                ? `${resolvedThumbnail} 480w, ${resolvedImage} 960w`
                : undefined
            }
            sizes="(max-width: 600px) 480px, 960px"
            alt="Shared attachment"
            loading="lazy"
          />
          {(status === "uploading" || status === "failed") && (
            <div
              className={`message__overlay ${
                status === "failed" ? "message__overlay--error" : ""
              }`}
            >
              {status === "uploading" ? (
                <>
                  <div className="message__upload-bar">
                    <span style={{ width: `${uploadProgress ?? 0}%` }} />
                  </div>
                  <span className="message__upload-label">
                    Uploading {uploadProgress ?? 0}%
                  </span>
                </>
              ) : (
                <>
                  <span>Upload failed</span>
                  {onRetry && (
                    <button
                      type="button"
                      className="button button--secondary"
                      onClick={() => onRetry(messageId)}
                    >
                      Retry
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      ) : (
        <p className="message__text">{text}</p>
      )}
      {status === "live" && <CountdownBar expiresAt={expiresAt} />}
    </div>
  );
}
