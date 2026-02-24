import MessageItem, { ChatMessage } from "./MessageItem";

type Props = {
  messages: ChatMessage[];
  nickname?: string;
  onRetryUpload?: (id: string) => void;
};

export default function MessageList({
  messages,
  nickname,
  onRetryUpload,
}: Props) {
  return (
    <div className="message-list">
      {messages.length === 0 ? (
        <div className="message-empty">
          <p>No messages yet.</p>
          <span>Say hello and the magic starts.</span>
        </div>
      ) : (
        messages.map((message) => (
          <MessageItem
            key={message.messageId}
            {...message}
            isSelf={message.senderName === nickname}
            onRetry={onRetryUpload}
          />
        ))
      )}
    </div>
  );
}
