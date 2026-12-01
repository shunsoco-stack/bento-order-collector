"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useCollector } from "@/components/collector-provider";
import { ConfirmDialog, InlineMessage, PageHeader, Section } from "@/components/ui";
import { downloadFile } from "@/lib/backup";
import { buildOrdersCsv, csvFilename } from "@/lib/csv";
import { formatDate, isPastCutoff } from "@/lib/dates";
import { deleteOrder, getDaySettings } from "@/lib/orders";
import { missingPeople } from "@/lib/totals";
import type { Order, Person } from "@/lib/types";
import { DaySettingsPanel } from "./day-settings-panel";
import { OrderEditor } from "./order-editor";
import { OrderMemo } from "./order-memo";
import { OrderRecords } from "./order-records";

interface EditingOrder {
  session: number;
  person: Person;
  expected: Order | null;
}

export function DailyOrdersScreen({ date }: { date: string }) {
  const { data, now, mutate } = useCollector();
  const [editor, setEditor] = useState<EditingOrder | null>(null);
  const editorSession = useRef(0);
  const notice = useRef<HTMLDivElement>(null);
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const orders = data.orders.filter((order) => order.date === date);
  const missing = missingPeople(data, date);
  const settings = getDaySettings(data, date);
  const closed = !settings.reopened && isPastCutoff(date, settings.cutoff, now);
  const cancelTargetName = data.people.find((person) => person.id === cancelTarget?.personId)?.name;

  useEffect(() => {
    if (message) notice.current?.focus();
  }, [message]);

  function openEditor(person: Person, expected: Order | null) {
    setMessage(null);
    editorSession.current += 1;
    setEditor({ session: editorSession.current, person, expected });
  }

  async function removeOrder(order: Order) {
    setCancelTarget(null);
    setMessage(null);
    const result = await mutate((latest, savedAt) => deleteOrder(latest, order, savedAt));
    if (result.ok) {
      setEditor((current) => (current?.expected?.personId === order.personId ? null : current));
    }
    setMessage(
      result.ok ? { text: "注文を取り消しました。" } : { text: result.message, error: true },
    );
  }

  return (
    <div className="stack">
      <PageHeader
        title={formatDate(date)}
        description="未提出と品目の合計を確認し、注文をまとめます。"
      >
        <Link className="button secondary" href="/orders">
          注文一覧へ
        </Link>
        <button
          className="button secondary"
          type="button"
          disabled={!orders.length}
          onClick={() =>
            downloadFile(buildOrdersCsv(data, date), csvFilename(date), "text/csv;charset=utf-8")
          }
        >
          注文CSV
        </button>
      </PageHeader>

      <DaySettingsPanel date={date} />
      <Section title={`未提出 ${missing.length}人`}>
        {missing.length > 0 ? (
          <ul className="record-list">
            {missing.map((person) => (
              <li className="record-row" key={person.id}>
                <strong>{person.name}</strong>
                <button
                  className="button secondary small"
                  type="button"
                  aria-label={`${person.name}さんの注文を入力`}
                  disabled={closed}
                  onClick={() => openEditor(person, null)}
                >
                  注文を入力
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">
            {data.people.some((person) => person.active)
              ? "受付対象のメンバーは全員提出済みです。"
              : "受付対象のメンバーはいません。"}
          </p>
        )}
      </Section>
      {message && (
        <div ref={notice} tabIndex={-1}>
          <InlineMessage error={message.error}>{message.text}</InlineMessage>
        </div>
      )}
      {editor && (
        <OrderEditor
          key={editor.session}
          date={date}
          person={editor.person}
          expected={editor.expected}
          closed={closed}
          onCancel={() => setEditor(null)}
          onSaved={(text) => {
            setEditor((current) => (current?.session === editor.session ? null : current));
            setMessage({ text });
          }}
        />
      )}
      <OrderMemo date={date} orders={orders} />
      <OrderRecords
        closed={closed}
        orders={orders}
        people={data.people}
        onDelete={setCancelTarget}
        onEdit={(order) => {
          const person = data.people.find(({ id }) => id === order.personId);
          if (person) openEditor(person, order);
        }}
      />
      {cancelTarget && (
        <ConfirmDialog
          title="注文を取り消しますか？"
          description={`${cancelTargetName ? `${cancelTargetName}さんの` : ""}注文と受け取り状況が削除され、発注メモの合計からも外れます。`}
          confirmLabel="注文を取り消す"
          onCancel={() => setCancelTarget(null)}
          onConfirm={() => void removeOrder(cancelTarget)}
        />
      )}
    </div>
  );
}
