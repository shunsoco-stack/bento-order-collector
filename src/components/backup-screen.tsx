"use client";

import { useState, type ChangeEvent } from "react";
import { backupFilename, decodeBackup, downloadFile, encodeBackup } from "@/lib/backup";
import { japanDate } from "@/lib/dates";
import { createSeed } from "@/lib/seed";
import type { AppData } from "@/lib/types";
import { useCollectorSession } from "./collector-provider";
import { Icon } from "./icons";
import { ConfirmDialog, InlineMessage, PageHeader, Section } from "./ui";

type Pending =
  { kind: "import"; data: AppData; raw: string | null } | { kind: "reset"; raw: string | null };

export function BackupScreen() {
  const { snapshot, now, replace } = useCollectorSession();
  const [pending, setPending] = useState<Pending | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const data = snapshot?.kind === "ready" ? snapshot.data : null;
  const observedRaw = snapshot?.kind === "missing" ? null : snapshot?.raw;

  async function selectFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file || observedRaw === undefined || busy) return;
    setBusy(true);
    setMessage(null);
    try {
      const result = decodeBackup(await file.text(), new Date());
      if (result.ok) {
        setPending({ kind: "import", data: result.data, raw: observedRaw });
      } else {
        setMessage({ text: result.message, error: true });
      }
    } catch {
      setMessage({ text: "選んだファイルを読み込めませんでした。", error: true });
    } finally {
      setBusy(false);
    }
  }

  function exportBackup() {
    if (!data) return;
    const exportedAt = new Date();
    downloadFile(
      encodeBackup(data, exportedAt),
      backupFilename(japanDate(exportedAt)),
      "application/json",
    );
    setMessage({ text: "バックアップを書き出しました。", error: false });
  }

  async function confirmReplacement() {
    if (!pending || busy) return;
    setPending(null);
    setBusy(true);
    const result = await replace(
      pending.kind === "import" ? pending.data : createSeed(new Date()),
      pending.raw,
    );
    setBusy(false);
    setMessage({
      text: result.ok
        ? pending.kind === "import"
          ? "バックアップを復元しました。"
          : "既定データに戻しました。"
        : result.message,
      error: !result.ok,
    });
  }

  return (
    <div className="stack">
      <PageHeader
        title="バックアップ"
        description="このブラウザーの注文や設定を、JSON ファイルに保存・復元できます。"
      />
      {snapshot?.kind === "error" && <InlineMessage error>{snapshot.message}</InlineMessage>}
      {snapshot?.kind === "missing" && (
        <InlineMessage error>保存データが見つかりません。</InlineMessage>
      )}
      {message && <InlineMessage error={message.error}>{message.text}</InlineMessage>}

      <Section
        title="バックアップを書き出す"
        description="メンバー、メニュー、注文、代金の受け取り状況、締切設定をまとめて保存します。"
      >
        <div className="actions">
          <button className="button" type="button" disabled={!data || busy} onClick={exportBackup}>
            <Icon name="backup" size={18} />
            バックアップを書き出す（JSON）
          </button>
          {snapshot?.kind === "error" && typeof observedRaw === "string" && (
            <button
              className="button secondary"
              type="button"
              onClick={() =>
                downloadFile(observedRaw, "boc-damaged-data.txt", "text/plain;charset=utf-8")
              }
            >
              現在の保存内容を取り出す
            </button>
          )}
        </div>
      </Section>

      <Section
        title="バックアップを復元する"
        description="お弁当とりまとめから書き出した JSON を選択してください。復元すると、このブラウザーの保存内容が入れ替わります。"
      >
        <div className="actions">
          <div className="file-picker">
            <input
              className="visually-hidden"
              id="backup-file"
              type="file"
              accept=".json,application/json"
              disabled={observedRaw === undefined || busy || !now}
              onChange={selectFile}
            />
            <label className="button secondary" htmlFor="backup-file">
              バックアップを読み込む（JSON）
            </label>
          </div>
        </div>
      </Section>

      <Section
        title="既定データに戻す"
        description="保存内容を置き換え、今日を基準にしたデモ用の架空データを作り直します。"
      >
        <div className="actions">
          <button
            className="button danger"
            type="button"
            disabled={observedRaw === undefined || busy || !now}
            onClick={() => {
              if (observedRaw !== undefined) setPending({ kind: "reset", raw: observedRaw });
            }}
          >
            既定データに戻す
          </button>
        </div>
      </Section>

      {pending && (
        <ConfirmDialog
          title={
            pending.kind === "import" ? "バックアップを復元しますか？" : "既定データに戻しますか？"
          }
          description={
            pending.kind === "import"
              ? "いまの保存内容を、選んだバックアップの内容で置き換えます。"
              : "今までの注文や設定を置き換え、デモ用のデータを作り直します。"
          }
          confirmLabel={pending.kind === "import" ? "復元する" : "既定データに戻す"}
          onCancel={() => setPending(null)}
          onConfirm={() => void confirmReplacement()}
        />
      )}
    </div>
  );
}
