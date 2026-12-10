const BYTE_UNITS = ["B", "KB", "MB", "GB", "TB"] as const;
const BIN_RETENTION_DAYS = 30;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

const DATE_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const RELATIVE_TIME_FORMATTER = new Intl.RelativeTimeFormat(undefined, {
  numeric: "auto",
});

export function formatBytes(bytes: number, decimals = 1): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";

  const unitIndex = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    BYTE_UNITS.length - 1,
  );

  if (unitIndex === 0) {
    return `${Math.round(bytes)} B`;
  }

  const value = bytes / Math.pow(1024, unitIndex);
  const formatted = value >= 100 ? value.toFixed(0) : value.toFixed(decimals);

  return `${formatted.replace(/\.0$/, "")} ${BYTE_UNITS[unitIndex]}`;
}

export function formatDate(input: string | Date | null | undefined): string {
  if (!input) return "—";
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return "—";

  return DATE_FORMATTER.format(date);
}

export function daysRemaining(
  deletedAt: string | Date | null | undefined,
  retentionDays = BIN_RETENTION_DAYS,
): number {
  if (!deletedAt) return 0;
  const deletedTime =
    deletedAt instanceof Date
      ? deletedAt.getTime()
      : new Date(deletedAt).getTime();
  if (Number.isNaN(deletedTime)) return 0;

  const expiresAt = deletedTime + retentionDays * MS_PER_DAY;
  return Math.max(0, Math.ceil((expiresAt - Date.now()) / MS_PER_DAY));
}

export function formatRelativeDate(dateInput: string | Date): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return "—";

  const diffSeconds = Math.round((date.getTime() - Date.now()) / 1000);
  const absSeconds = Math.abs(diffSeconds);

  if (absSeconds < 60) {
    return RELATIVE_TIME_FORMATTER.format(diffSeconds, "second");
  }

  const diffMinutes = Math.round(diffSeconds / 60);
  if (Math.abs(diffMinutes) < 60) {
    return RELATIVE_TIME_FORMATTER.format(diffMinutes, "minute");
  }

  const diffHours = Math.round(diffMinutes / 60);
  if (Math.abs(diffHours) < 24) {
    return RELATIVE_TIME_FORMATTER.format(diffHours, "hour");
  }

  const diffDays = Math.round(diffHours / 24);
  if (Math.abs(diffDays) < 30) {
    return RELATIVE_TIME_FORMATTER.format(diffDays, "day");
  }

  const diffMonths = Math.round(diffDays / 30);
  if (Math.abs(diffMonths) < 12) {
    return RELATIVE_TIME_FORMATTER.format(diffMonths, "month");
  }

  return RELATIVE_TIME_FORMATTER.format(Math.round(diffDays / 365), "year");
}