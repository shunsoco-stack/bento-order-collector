"use client";

import Link from "next/link";
import { useState } from "react";
import { useCollector } from "@/components/collector-provider";
import { InlineMessage, PageHeader, Section, Status, yen } from "@/components/ui";
import { formatDate, isDate } from "@/lib/dates";
import { setPaid } from "@/lib/orders";
import { orderAmount, unpaidSummary } from "@/lib/totals";
import type { Order } from "@/lib/types";

export function PaymentsScreen() {
  const { data, mutate } = useCollector();
  const [date, setDate] = useState("");
  const [status, setStatus] = useState("all");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const selectedDate = isDate(date) ? date : null;
  const orders = selectedDate
    ? data.orders.filter((order) => order.date === selectedDate)
    : data.orders;
  const unpaid = unpaidSummary(orders);
  const names = new Map(data.people.map((person) => [person.id, person.name]));
  const visibleOrders = orders
    .filter((order) => status === "all" || order.paid === (status === "paid"))
    .sort((a, b) => Number(a.paid) - Number(b.paid) || b.date.localeCompare(a.date));

  async function togglePaid(order: Order) {
    setSaving(true);
    setMessage(null);
    const paid = !order.paid;
    const result = await mutate((latest, now) => setPaid(latest, order, paid, now));
    setSaving(false);
    if (result.ok) {
      const name = names.get(order.personId) ?? "メンバー";
      setMessage({
        text: `${name}さんの${order.date}の注文を${paid ? "支払済み" : "未収"}にしました。`,
      });
    } else {
      setMessage({ text: result.message, error: true });
    }
  }

  return (
    <div className="stack">
      <PageHeader
        title="代金の受け取り"
        description="お弁当代を受け取った注文を支払済みにします。"
      />
      <div className="summary-grid">
        <div className="summary-card">
          <p className="summary-label">未収の人数</p>
          <p className="summary-value">{unpaid.peopleCount} 人</p>
          <p className="muted">未収の注文 {unpaid.orders.length} 件</p>
        </div>
        <div className="summary-card">
          <p className="summary-label">未収の金額</p>
          <p className="summary-value">{yen(unpaid.amount)}</p>
          <p className="muted">{selectedDate ? formatDate(selectedDate) : "すべての注文日"}</p>
        </div>
      </div>
      <Section title="受け取り状況">
        <div className="stack">
          <div className="actions">
            <label className="field">
              <span>注文日</span>
              <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
            </label>
            <label className="field">
              <span>状態</span>
              <select value={status} onChange={(event) => setStatus(event.target.value)}>
                <option value="all">すべて</option>
                <option value="unpaid">未収</option>
                <option value="paid">支払済み</option>
              </select>
            </label>
            <button
              className="button secondary"
              type="button"
              disabled={!date && status === "all"}
              onClick={() => {
                setDate("");
                setStatus("all");
              }}
            >
              絞り込みを解除
            </button>
          </div>
          {message && <InlineMessage error={message.error}>{message.text}</InlineMessage>}
          {visibleOrders.length ? (
            <div
              className="table-wrap"
              tabIndex={0}
              role="region"
              aria-label="注文代金の受け取り一覧"
            >
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">メンバー</th>
                    <th scope="col">注文日</th>
                    <th scope="col" className="number">
                      税込金額
                    </th>
                    <th scope="col">状態</th>
                    <th scope="col">受け取りを記録</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleOrders.map((order) => {
                    const name = names.get(order.personId) ?? "メンバー";
                    const action = order.paid ? "未収に戻す" : "支払済みにする";

                    return (
                      <tr key={JSON.stringify([order.date, order.personId])}>
                        <th scope="row">{name}</th>
                        <td>
                          <Link className="text-link" href={`/orders/${order.date}`}>
                            {order.date}
                          </Link>
                        </td>
                        <td className="number">{yen(orderAmount(order))}</td>
                        <td>
                          <Status tone={order.paid ? "good" : "warning"}>
                            {order.paid ? "支払済み" : "未収"}
                          </Status>
                        </td>
                        <td>
                          <button
                            className="button secondary small"
                            type="button"
                            disabled={saving}
                            aria-label={`${name}さんの${order.date}の注文を${action}`}
                            onClick={() => void togglePaid(order)}
                          >
                            {action}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="empty">条件に一致する注文がありません。</p>
          )}
        </div>
      </Section>
    </div>
  );
}
