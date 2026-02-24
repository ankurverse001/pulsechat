type Props = {
  status: "connected" | "connecting" | "disconnected";
};

const labels: Record<Props["status"], string> = {
  connected: "Live",
  connecting: "Connecting",
  disconnected: "Offline",
};

export default function ConnectionBadge({ status }: Props) {
  return (
    <span className={`badge badge--${status}`}>{labels[status]}</span>
  );
}
