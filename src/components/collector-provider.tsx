"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { createSeed } from "@/lib/seed";
import {
  readStorage,
  replaceStorage,
  STORAGE_KEY,
  transactStorage,
  withStorageLock,
  writeStorage,
} from "@/lib/storage";
import type { AppData } from "@/lib/types";

type Snapshot = ReturnType<typeof readStorage> | { kind: "error"; message: string; raw: null };
type Change = (latest: AppData, now: Date) => AppData;
type Result = { ok: true } | { ok: false; message: string };

type Session = {
  snapshot: Snapshot | null;
  now: Date | null;
  mutate: (change: Change) => Promise<Result>;
  replace: (data: AppData, expectedRaw: string | null) => Promise<Result>;
};

const CollectorContext = createContext<Session | null>(null);

function unreadable(): Snapshot {
  return {
    kind: "error",
    message:
      "ブラウザーの保存領域を開けません。保存を許可してから、このページを開き直してください。",
  };
}

function readCurrent(): Snapshot {
  try {
    return readStorage(window.localStorage);
  } catch {
    return unreadable();
  }
}

export function CollectorProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    let mounted = true;

    function refresh() {
      setSnapshot(readCurrent());
      setNow(new Date());
    }

    void withStorageLock(() => {
      const current = readCurrent();
      if (current.kind !== "missing") return current;

      const result = writeStorage(window.localStorage, createSeed(new Date()), null);
      if (!result.ok && readCurrent().kind === "missing") {
        return { kind: "error", message: result.message, raw: null } as const;
      }
      return readCurrent();
    }).then(
      (current) => {
        if (mounted) {
          setSnapshot(current);
          setNow(new Date());
        }
      },
      () => {
        if (mounted) {
          setSnapshot(unreadable());
          setNow(new Date());
        }
      },
    );

    function onStorage(event: StorageEvent) {
      if (event.key === STORAGE_KEY || event.key === null) refresh();
    }

    const timer = window.setInterval(() => setNow(new Date()), 15_000);
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", refresh);
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }

    return () => {
      mounted = false;
      window.clearInterval(timer);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  const mutate = useCallback(async (change: Change): Promise<Result> => {
    try {
      const result = await withStorageLock(() =>
        transactStorage(window.localStorage, (latest) => {
          try {
            return { ok: true, data: change(latest, new Date()) };
          } catch (error) {
            return {
              ok: false,
              message: error instanceof Error ? error.message : "変更を保存できませんでした。",
            };
          }
        }),
      );
      setSnapshot(readCurrent());
      setNow(new Date());
      return result.ok ? { ok: true } : result;
    } catch {
      return { ok: false, message: "保存領域にアクセスできませんでした。" };
    }
  }, []);

  const replace = useCallback(
    async (data: AppData, expectedRaw: string | null): Promise<Result> => {
      try {
        const result = await withStorageLock(() =>
          replaceStorage(window.localStorage, data, expectedRaw),
        );
        setSnapshot(readCurrent());
        setNow(new Date());
        return result.ok ? { ok: true } : result;
      } catch {
        return { ok: false, message: "保存領域にアクセスできませんでした。" };
      }
    },
    [],
  );

  return (
    <CollectorContext.Provider value={{ snapshot, now, mutate, replace }}>
      {children}
    </CollectorContext.Provider>
  );
}

export function useCollectorSession() {
  const session = useContext(CollectorContext);
  if (!session) throw new Error("保存データの初期化が必要です。");
  return session;
}

export function useCollector() {
  const { snapshot, now, mutate } = useCollectorSession();
  if (snapshot?.kind !== "ready" || !now) throw new Error("保存データの読み込みが必要です。");
  return { data: snapshot.data, now, mutate };
}

export function DataReady({ children }: { children: ReactNode }) {
  const { snapshot, now } = useCollectorSession();

  if (!snapshot || !now) {
    return (
      <p className="panel empty" role="status">
        保存データを読み込んでいます…
      </p>
    );
  }

  if (snapshot.kind !== "ready") {
    return (
      <div className="panel stack" role="alert">
        <h1>保存データを開けません</h1>
        <p>{snapshot.kind === "error" ? snapshot.message : "保存データが見つかりません。"}</p>
        <div className="actions">
          <Link className="button" href="/backup">
            バックアップと復元
          </Link>
        </div>
      </div>
    );
  }

  return children;
}
