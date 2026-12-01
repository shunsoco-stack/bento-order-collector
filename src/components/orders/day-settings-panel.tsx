"use client";

import { useState, type FormEvent } from "react";
import { useCollector } from "@/components/collector-provider";
import { ConfirmDialog, InlineMessage, Section, Status } from "@/components/ui";
import { formatDate, isPastCutoff } from "@/lib/dates";
import { getDaySettings, saveDaySettings } from "@/lib/orders";
import type { DaySettings } from "@/lib/types";

interface CutoffDraft {
  expected: DaySettings;
  value: string;
}

export function DaySettingsPanel({ date }: { date: string }) {
  const { data, now, mutate } = useCollector();
  const settings = getDaySettings(data, date);
  const closed = !settings.reopened && isPastCutoff(date, settings.cutoff, now);
  const [draft, setDraft] = useState<CutoffDraft | null>(null);
  const [reopenTarget, setReopenTarget] = useState<DaySettings | null>(null);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const [saving, setSaving] = useState(false);

  async function update(expected: DaySettings, next: DaySettings, success: string) {
    setSaving(true);
    setMessage(null);

    const result = await mutate((latest, savedAt) => {
      const current = getDaySettings(latest, date);
      const currentClosed = !current.reopened && isPastCutoff(date, current.cutoff, savedAt);
      const extendsExpiredCutoff =
        next.cutoff !== current.cutoff && !isPastCutoff(date, next.cutoff, savedAt);

      if (currentClosed && !next.reopened && extendsExpiredCutoff) {
        throw new Error("過ぎた締切を延ばすには、先に注文の受付を再開してください。");
      }

      return saveDaySettings(latest, next, expected);
    });

    setSaving(false);
    setMessage(result.ok ? { text: success } : { text: result.message, error: true });
    return result.ok;
  }

  async function editCutoff(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;

    if (
      await update(
        draft.expected,
        { ...draft.expected, cutoff: draft.value },
        "締切時刻を保存しました。",
      )
    ) {
      setDraft(null);
    }
  }

  return (
    <Section
      title="仕出し先と締切"
      actions={
        !draft && (
          <button
            className="button secondary"
            type="button"
            disabled={saving}
            onClick={() => {
              setMessage(null);
              setDraft({ expected: settings, value: settings.cutoff });
            }}
          >
            締切時刻を変更
          </button>
        )
      }
    >
      <div className="stack">
        <div className="day-information">
          <strong>{data.shopName}</strong>
          <span>締切 {settings.cutoff}（日本時間）</span>
          <Status tone={closed ? "warning" : "good"}>
            {closed ? "締切済み" : settings.reopened ? "再受付中" : "受付中"}
          </Status>
        </div>
        {closed && (
          <InlineMessage>
            締切を過ぎています。注文の追加・変更・取り消しは受付を再開してから行えます。
          </InlineMessage>
        )}
        {draft ? (
          <form className="actions" onSubmit={editCutoff}>
            <label className="field">
              <span>この日の締切時刻（日本時間）</span>
              <input
                type="time"
                required
                value={draft.value}
                onChange={(event) => setDraft({ ...draft, value: event.target.value })}
              />
            </label>
            <button className="button" type="submit" disabled={saving}>
              締切時刻を保存
            </button>
            <button
              className="button secondary"
              type="button"
              disabled={saving}
              onClick={() => {
                setDraft(null);
                setMessage(null);
              }}
            >
              キャンセル
            </button>
          </form>
        ) : (
          <div className="actions">
            {closed && (
              <button
                className="button secondary"
                type="button"
                disabled={saving}
                onClick={() => setReopenTarget(settings)}
              >
                受付を再開
              </button>
            )}
            {settings.reopened && (
              <button
                className="button secondary"
                type="button"
                disabled={saving}
                onClick={() =>
                  void update(
                    settings,
                    { ...settings, reopened: false },
                    "設定した締切時刻を適用しました。",
                  )
                }
              >
                締切時刻を再適用
              </button>
            )}
          </div>
        )}
        {message && <InlineMessage error={message.error}>{message.text}</InlineMessage>}
      </div>
      {reopenTarget && (
        <ConfirmDialog
          title="注文の受付を再開しますか？"
          description={`${formatDate(date)}の注文を追加・変更・取り消しできるようになります。`}
          confirmLabel="受付を再開"
          onCancel={() => setReopenTarget(null)}
          onConfirm={() => {
            setReopenTarget(null);
            void update(
              reopenTarget,
              { ...reopenTarget, reopened: true },
              "注文の受付を再開しました。",
            );
          }}
        />
      )}
    </Section>
  );
}
