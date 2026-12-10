import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

const RESEND_COOLDOWN_SECONDS = 60;

interface ResendOtpButtonProps {
  disabled: boolean;
  isSending: boolean;
  onResend: (startCooldown: () => void) => void;
}

export function ResendOtpButton({
  disabled,
  isSending,
  onResend,
}: ResendOtpButtonProps) {
  const [secondsLeft, setSecondsLeft] = useState(0);
  const isCoolingDown = secondsLeft > 0;

  useEffect(() => {
    if (!isCoolingDown) return;

    const timerId = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timerId);
  }, [isCoolingDown]);

  return (
    <Button
      type="button"
      variant="link"
      disabled={disabled || isSending || isCoolingDown}
      onClick={() => onResend(() => setSecondsLeft(RESEND_COOLDOWN_SECONDS))}
      className="h-auto shrink-0 p-0 text-xs font-medium text-brand hover:text-brand-hover disabled:text-text-muted disabled:no-underline tabular-nums"
    >
      {isSending
        ? "Sending…"
        : isCoolingDown
          ? `Resend in ${secondsLeft}s`
          : "Resend code"}
    </Button>
  );
}