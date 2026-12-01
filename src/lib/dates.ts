const dateFormat = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const timeFormat = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const weekdayFormat = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  weekday: "short",
});

export function japanDate(now: Date): string {
  const parts = dateFormat.formatToParts(now);
  const year = parts.find((part) => part.type === "year")?.value.padStart(4, "0");
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;
  return [year, month, day].join("-");
}

export function japanTime(now: Date): string {
  return timeFormat.format(now);
}

export function isDate(value: string): boolean {
  if (value.length !== 10 || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) {
    return false;
  }

  const parsed = new Date(value + "T00:00:00Z");
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function isTime(value: string): boolean {
  return value.length === 5 && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function addDays(date: string, delta: number): string {
  const result = new Date(date + "T00:00:00Z");
  result.setUTCDate(result.getUTCDate() + delta);
  return result.toISOString().slice(0, 10);
}

export function formatDate(date: string): string {
  const weekday = weekdayFormat.format(new Date(date + "T00:00:00+09:00"));
  return date + "（" + weekday + "）";
}

export function isPastCutoff(date: string, cutoff: string, now: Date): boolean {
  const today = japanDate(now);
  return date < today || (date === today && japanTime(now) >= cutoff);
}
