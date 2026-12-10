import {
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type SyntheticEvent,
} from "react";
import { cn } from "@/lib/utils";

const OTP_LENGTH = 6;
const FIRST_GROUP = [0, 1, 2] as const;
const SECOND_GROUP = [3, 4, 5] as const;

function clampSlotIndex(pos: number | null, length: number): number {
  const raw = pos ?? length;
  return Math.max(0, Math.min(raw, OTP_LENGTH - 1));
}

export type OtpStatus = "idle" | "checking" | "verified" | "error";

interface OtpInputProps {
  id: string;
  value: string;
  onChange: (nextValue: string) => void;
  onBlur?: () => void;
  onComplete?: (code: string) => void;
  status?: OtpStatus;
  disabled?: boolean;
  invalid?: boolean;
  autoFocus?: boolean;
}

export function OtpInput({
  id,
  value,
  onChange,
  onBlur,
  onComplete,
  status = "idle",
  disabled = false,
  invalid = false,
  autoFocus = false,
}: OtpInputProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [isFocused, setIsFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [digitVersions, setDigitVersions] = useState<number[]>(() =>
    Array.from({ length: OTP_LENGTH }, () => 0),
  );

  const isChecking = status === "checking";
  const isVerified = status === "verified";
  const isLocked = disabled || isChecking || isVerified;
  const currentSlot = clampSlotIndex(activeIndex, value.length);

  useLayoutEffect(() => {
    if (isVerified) return;

    const updateRingPosition = () => {
      const ring = ringRef.current;
      const slot = slotRefs.current[currentSlot];
      if (!ring || !slot) return;

      ring.style.transform = `translate3d(${slot.offsetLeft}px, ${slot.offsetTop}px, 0)`;
      ring.style.width = `${slot.offsetWidth}px`;
      ring.style.height = `${slot.offsetHeight}px`;
    };

    updateRingPosition();

    const container = containerRef.current;
    if (!container || typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(updateRingPosition);
    observer.observe(container);
    return () => observer.disconnect();
  }, [currentSlot, isVerified]);

  const applyDigits = (raw: string) => {
    const next = raw.replace(/\D/g, "").slice(0, OTP_LENGTH);
    if (next === value) return;

    setDigitVersions((prev) =>
      prev.map((version, index) =>
        next[index] && next[index] !== value[index] ? version + 1 : version,
      ),
    );

    setActiveIndex(clampSlotIndex(next.length, next.length));
    onChange(next);

    if (next.length === OTP_LENGTH) {
      onComplete?.(next);
    }
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (isLocked) return;
    applyDigits(e.target.value);
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    if (isLocked) return;
    const pasted = e.clipboardData.getData("text");
    if (!pasted) return;
    e.preventDefault();
    applyDigits(pasted);
  };

  const syncCaret = (e: SyntheticEvent<HTMLInputElement>) => {
    const pos = e.currentTarget.selectionStart;
    setActiveIndex(clampSlotIndex(pos, value.length));
  };

  if (isVerified) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex h-12 w-full items-center justify-center gap-2 rounded-md border border-success/30 bg-success-tint text-sm font-medium text-success transition-all duration-300"
      >
        <svg
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
          className="h-4 w-4 shrink-0"
        >
          <path
            d="M4.5 10.5L8.25 14.25L15.5 6.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="24"
            strokeDashoffset="24"
            className="animate-[otp-check-draw_320ms_ease-out_forwards]"
          />
        </svg>
        <span>Verified</span>
      </div>
    );
  }

  const renderSlot = (index: number) => {
    const digit = value[index] ?? "";
    const showCaret = isFocused && !isLocked && currentSlot === index && !digit;

    return (
      <div
        key={index}
        ref={(el) => {
          slotRefs.current[index] = el;
        }}
        className={cn(
          "relative flex h-12 flex-1 items-center justify-center overflow-hidden rounded-md border bg-canvas font-mono text-base font-semibold text-text-primary tabular-nums transition-colors duration-150",
          invalid || status === "error"
            ? "border-danger"
            : digit
              ? "border-text-muted/60"
              : "border-border-default",
          isChecking && "border-brand/40 bg-subtle/60 text-text-secondary",
        )}
      >
        {digit ? (
          <span
            key={digitVersions[index]}
            className="inline-block animate-[otp-digit-in_140ms_cubic-bezier(0.22,1,0.36,1)]"
          >
            {digit}
          </span>
        ) : showCaret ? (
          <span
            aria-hidden="true"
            className="h-5 w-0.5 rounded-full bg-brand animate-[otp-caret_1s_steps(1)_infinite]"
          />
        ) : null}

        {isChecking && (
          <span
            aria-hidden="true"
            style={{ animationDelay: `${index * 65}ms` }}
            className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-brand/10 animate-[otp-shimmer_1.1s_ease-in-out_infinite]"
          />
        )}
      </div>
    );
  };

  const showRing = isFocused && !isLocked;

  return (
    <div
      ref={containerRef}
      aria-busy={isChecking}
      className="relative flex w-full items-center gap-2 select-none"
    >
      <div
        ref={ringRef}
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute top-0 left-0 z-10 rounded-md ring-2 transition-[transform,width,height,opacity] duration-150 ease-out",
          invalid || status === "error" ? "ring-danger" : "ring-brand",
          showRing ? "opacity-100" : "opacity-0",
        )}
      />

      <div className="flex flex-1 items-center gap-1.5">
        {FIRST_GROUP.map(renderSlot)}
      </div>

      <span
        aria-hidden="true"
        className="w-3 shrink-0 text-center font-mono text-sm text-text-muted"
      >
        -
      </span>

      <div className="flex flex-1 items-center gap-1.5">
        {SECOND_GROUP.map(renderSlot)}
      </div>

      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]*"
        maxLength={OTP_LENGTH}
        autoFocus={autoFocus}
        disabled={isLocked}
        value={value}
        aria-label="6-digit verification code"
        aria-invalid={invalid || status === "error"}
        onChange={handleChange}
        onPaste={handlePaste}
        onSelect={syncCaret}
        onKeyUp={syncCaret}
        onFocus={(e) => {
          setIsFocused(true);
          syncCaret(e);
        }}
        onBlur={() => {
          setIsFocused(false);
          onBlur?.();
        }}
        className="absolute inset-0 z-20 h-full w-full cursor-text opacity-0 caret-transparent disabled:cursor-not-allowed"
      />
    </div>
  );
}