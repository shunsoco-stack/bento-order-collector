"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useCollector } from "@/components/collector-provider";
import { InlineMessage, Section, Status, yen } from "@/components/ui";
import { saveOrder } from "@/lib/orders";
import { MAX_NOTE_LENGTH, MAX_QUANTITY, type Order, type Person } from "@/lib/types";

interface OrderEditorProps {
  date: string;
  person: Person;
  expected: Order | null;
  closed: boolean;
  onCancel: () => void;
  onSaved: (message: string) => void;
}

export function OrderEditor({
  date,
  person,
  expected,
  closed,
  onCancel,
  onSaved,
}: OrderEditorProps) {
  const { data, mutate } = useCollector();
  const [quantities, setQuantities] = useState(
    () => new Map(expected?.lines.map((line) => [line.menuId, String(line.quantity)])),
  );
  const [note, setNote] = useState(expected?.note ?? "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const heading = useRef<HTMLParagraphElement>(null);
  const originalLines = new Map(expected?.lines.map((line) => [line.menuId, line]));
  const choices = data.menus
    .filter((item) => item.active || originalLines.has(item.id) || quantities.has(item.id))
    .map((item) => {
      const original = originalLines.get(item.id);

      return {
        id: item.id,
        name: original?.name ?? item.name,
        price: original?.unitPrice ?? item.price,
        category: item.category,
        active: item.active,
        max: item.active ? MAX_QUANTITY : (original?.quantity ?? 0),
      };
    });
  const draftTotal = choices.reduce((total, item) => {
    const quantity = Number(quantities.get(item.id) ?? 0);
    return Number.isSafeInteger(quantity) && quantity >= 0 ? total + item.price * quantity : total;
  }, 0);

  useEffect(() => {
    heading.current?.focus();
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");

    const lines = Array.from(quantities)
      .map(([menuId, value]) => ({ menuId, quantity: Number(value) }))
      .filter(({ quantity }) => quantity !== 0);
    const result = await mutate((latest, now) =>
      saveOrder(latest, { date, personId: person.id, lines, note }, expected, now),
    );

    setSaving(false);

    if (result.ok) {
      onSaved(
        expected
          ? `${person.name}さんの注文を更新しました。`
          : `${person.name}さんの注文を追加しました。`,
      );
    } else {
      setError(result.message);
    }
  }

  return (
    <Section title={expected ? "注文を編集" : "注文を追加"}>
      <form className="stack" onSubmit={submit}>
        <p ref={heading} tabIndex={-1}>
          <strong>{person.name}さんの注文</strong>
        </p>
        {!expected && <p className="muted">1人につき1日1件にまとめます。</p>}
        {closed && (
          <InlineMessage error>締切を過ぎています。保存には受付の再開が必要です。</InlineMessage>
        )}
        {choices.length === 0 ? (
          <p className="empty">販売中のメニューがありません。</p>
        ) : (
          <div className="record-list">
            {choices.map((item, index) => (
              <div className="record-row" key={item.id}>
                <label htmlFor={`order-quantity-${index}`}>
                  <strong>{item.name}</strong>{" "}
                  <span className="muted">
                    {item.category === "bento" ? "弁当" : "サイド"} · {yen(item.price)}
                  </span>{" "}
                  {!item.active && <Status tone="neutral">販売終了</Status>}
                </label>
                <input
                  className="quantity-input"
                  id={`order-quantity-${index}`}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={item.max}
                  step={1}
                  aria-label={`${item.name}の数量`}
                  value={quantities.get(item.id) ?? "0"}
                  onChange={(event) =>
                    setQuantities((previous) => new Map(previous).set(item.id, event.target.value))
                  }
                />
              </div>
            ))}
          </div>
        )}
        {choices.some((item) => !item.active) && (
          <p className="muted">販売終了の品は、保存済みの数量まで指定できます。</p>
        )}
        <label className="field">
          <span>備考（任意・{MAX_NOTE_LENGTH}文字以内）</span>
          <input
            maxLength={MAX_NOTE_LENGTH}
            type="text"
            placeholder="ごはん少なめ"
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </label>
        {expected?.paid && (
          <p className="muted">合計金額を変更すると、この注文は未収に戻ります。</p>
        )}
        {error && <InlineMessage error>{error}</InlineMessage>}
        <div className="actions">
          <strong>注文金額 {yen(draftTotal)}</strong>
          <button
            className="button"
            type="submit"
            disabled={saving || closed || choices.length === 0}
          >
            注文を保存
          </button>
          <button className="button secondary" type="button" disabled={saving} onClick={onCancel}>
            キャンセル
          </button>
        </div>
      </form>
    </Section>
  );
}
