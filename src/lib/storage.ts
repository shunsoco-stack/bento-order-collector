import type { AppData } from "./types.ts";
import { isAppData } from "./validation.ts";

export const STORAGE_KEY = "boc:v1";

export type StoragePort = Pick<Storage, "getItem" | "setItem">;
export type StorageState =
  | { kind: "ready"; data: AppData; raw: string }
  | { kind: "missing" }
  | { kind: "error"; message: string; raw?: string };

type Failure = { ok: false; message: string };
type WriteResult = { ok: true; raw: string } | Failure;
type Change = { ok: true; data: AppData } | Failure;

const readError = "保存先を読み取れません。ブラウザーの保存設定を確認してください。";
const dataError = "保存データの形式に問題があります。保存されていた内容は保持しています。";
const conflict =
  "別のタブで保存データが変わりました。最新の画面を確認して、もう一度操作してください。";

function parseData(raw: string): AppData | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    return isAppData(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function readStorage(storage: StoragePort): StorageState {
  let raw: string | null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return { kind: "error", message: readError };
  }

  if (raw === null) return { kind: "missing" };

  const data = parseData(raw);
  return data ? { kind: "ready", data, raw } : { kind: "error", message: dataError, raw };
}

function saveIfCurrent(
  storage: StoragePort,
  data: AppData,
  expectedRaw: string | null,
): WriteResult {
  if (!isAppData(data)) return { ok: false, message: "保存するデータの形式に問題があります。" };

  try {
    const raw = JSON.stringify(data);
    if (storage.getItem(STORAGE_KEY) !== expectedRaw) return { ok: false, message: conflict };

    storage.setItem(STORAGE_KEY, raw);
    return { ok: true, raw };
  } catch {
    return {
      ok: false,
      message: "保存できませんでした。ブラウザーの空き容量や保存設定を確認してください。",
    };
  }
}

export function writeStorage(
  storage: StoragePort,
  data: AppData,
  expectedRaw: string | null,
): WriteResult {
  if (expectedRaw !== null && !parseData(expectedRaw)) return { ok: false, message: dataError };

  return saveIfCurrent(storage, data, expectedRaw);
}

// A backup or reset must be confirmed before replacing the exact copy shown to the user.
export function replaceStorage(
  storage: StoragePort,
  data: AppData,
  expectedRaw: string | null,
): WriteResult {
  return saveIfCurrent(storage, data, expectedRaw);
}

export function transactStorage(
  storage: StoragePort,
  change: (data: AppData) => Change,
): ({ raw: string } & Extract<Change, { ok: true }>) | Failure {
  const current = readStorage(storage);
  if (current.kind === "error") return { ok: false, message: current.message };
  if (current.kind === "missing") return { ok: false, message: "保存データが見つかりません。" };

  const result = change(current.data);
  if (!result.ok) return result;

  const written = saveIfCurrent(storage, result.data, current.raw);
  return written.ok ? { ok: true, data: result.data, raw: written.raw } : written;
}

export async function withStorageLock<T>(run: () => T): Promise<T> {
  if (typeof navigator !== "undefined" && navigator.locks) {
    return navigator.locks.request(STORAGE_KEY, run);
  }

  return run();
}
