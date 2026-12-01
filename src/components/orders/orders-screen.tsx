"use client";

import Link from "next/link";
import { useState } from "react";
import { useCollector } from "@/components/collector-provider";
import { PageHeader, Section, Status, yen } from "@/components/ui";
import { formatDate, isDate, isPastCutoff, japanDate } from "@/lib/dates";
import { getDaySettings } from "@/lib/orders";
import { groupOrdersByDate, itemTotals, missingPeople } from "@/lib/totals";

export function OrdersScreen() {
  const { data, now } = useCollector();
  const [filter, setFilter] = useState("");
  const today = japanDate(now);
  const ordersByDate = groupOrdersByDate(data.orders);
  const dates = isDate(filter)
    ? [filter]
    : [...new Set([today, ...ordersByDate.keys(), ...data.days.map(({ date }) => date)])]
        .sort()
        .reverse();

  return (
    <div className="stack">
      <PageHeader
        title="注文一覧"
        description="日付を選んで注文、未提出、店への発注メモを確認できます。"
      >
        <Link className="button" href={`/orders/${today}`}>
          今日の注文を開く
        </Link>
      </PageHeader>
      <Section title="日付で絞り込む">
        <div className="actions">
          <label className="field">
            <span>注文日</span>
            <input type="date" value={filter} onChange={(event) => setFilter(event.target.value)} />
          </label>
          <button
            className="button secondary"
            type="button"
            onClick={() => setFilter("")}
            disabled={!filter}
          >
            絞り込みを解除
          </button>
        </div>
      </Section>
      <Section title="日別の注文">
        <div className="table-wrap" tabIndex={0} role="region" aria-label="日別の注文一覧">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">注文日</th>
                <th scope="col">締切</th>
                <th scope="col" className="number">
                  提出
                </th>
                <th scope="col" className="number">
                  未提出
                </th>
                <th scope="col" className="number">
                  合計金額
                </th>
              </tr>
            </thead>
            <tbody>
              {dates.map((date) => {
                const orders = ordersByDate.get(date) ?? [];
                const { cutoff, reopened } = getDaySettings(data, date);
                const closed = !reopened && isPastCutoff(date, cutoff, now);
                const missing = missingPeople(data, date).length;
                const total = itemTotals(orders);

                return (
                  <tr key={date}>
                    <th scope="row">
                      <Link className="text-link" href={`/orders/${date}`}>
                        {formatDate(date)}
                      </Link>
                      {date === today && <Status tone="accent">今日</Status>}
                    </th>
                    <td>
                      <Status tone={closed ? "neutral" : "good"}>
                        {closed ? "締切済み" : reopened ? "再受付中" : `${cutoff} まで`}
                      </Status>
                    </td>
                    <td className="number">{orders.length} 人</td>
                    <td className="number">{missing} 人</td>
                    <td className="number">{yen(total.amount)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}
