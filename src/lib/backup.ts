import type { AppData } from "./types.ts";
import { isAppData, isTimestamp } from "./validation.ts";

const format = "bento-order-collector";

export function encodeBackup(data: AppData, now: Date): string {
  return JSON.stringify({ format, version: 1, exportedAt: now.toISOString(), data }, null, 2);
}

export function decodeBackup(
  text: string,
  now: Date,
): { ok: true; data: AppData } | { ok: false; message: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text.replace(/^\uFEFF/u, ""));
  } catch {
    return {
      ok: false,
      message: "JSONを読み取れません。書き出したバックアップを選択してください。",
    };
  }

  if (
    typeof parsed !== "object" ||
    parsed === null ||
    !("format" in parsed) ||
    parsed.format !== format ||
    !("version" in parsed) ||
    parsed.version !== 1 ||
    !("exportedAt" in parsed) ||
    !isTimestamp(parsed.exportedAt) ||
    !("data" in parsed) ||
    !isAppData(parsed.data)
  ) {
    return { ok: false, message: "このファイルは対応するバックアップ形式ではありません。" };
  }

  if (new Date(parsed.exportedAt).getTime() > now.getTime()) {
    return {
      ok: false,
      message: "バックアップの作成日時が未来です。端末の日時設定を確認してください。",
    };
  }

  return { ok: true, data: parsed.data };
}

export function backupFilename(date: string): string {
  return `お弁当とりまとめ-${date}.json`;
}

export function downloadFile(text: string, filename: string, mediaType: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: mediaType }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
