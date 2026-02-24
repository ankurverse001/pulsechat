import { useMemo } from "react";

type Props = {
  expiresAt: string;
};

export default function CountdownBar({ expiresAt }: Props) {
  const remainingSeconds = useMemo(() => {
    const remaining = new Date(expiresAt).getTime() - Date.now();
    return Math.max(0, remaining / 1000);
  }, [expiresAt]);

  if (remainingSeconds <= 0) return null;

  return (
    <div className="countdown">
      <span style={{ animationDuration: `${remainingSeconds}s` }} />
    </div>
  );
}
