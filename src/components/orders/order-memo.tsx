"use client";

import { useState } from "react";
import { useCollector } from "@/components/collector-provider";
import { InlineMessage, Section, yen } from "@/components/ui";
import { downloadFile } from "@/lib/backup";
import { buildOrderMemoCsv, csvFilename } from "@/lib/csv";
import { formatDate } from "@/lib/dates";
import { itemTotals } from "@/lib/totals";
import type { Order } from "@/lib/types";

export function OrderMemo({ date, orders }: { date: string; orders: Order[] }) {
  const { data } = useCollector();
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const total = itemTotals(orders);

  async function copyMemo() {
    const lines = total.items.map(
      (item) => `${item.name} × ${item.quantity}（${yen(item.amount)}）`,
    );
    const text = [
      `${formatDate(date)}の注文`,
      data.shopName,
      ...lines,
      `合計 ${total.quantity}点 / ${yen(total.amount)}`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(text);
      setMessage({ text: "発注メモをコピーしました。" });
    } catch {
      setMessage({ text: "コピーできませんでした。発注メモCSVをお使いください。", error: true });
    }
  }

  return (
    <Section id="order-memo" title="店への発注メモ" description={data.shopName}>
      {total.items.length ? (
        <div className="stack">
          <div className="table-wrap" tabIndex={0} role="region" aria-label="発注メモの品目別集計">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">品目</th>
                  <th scope="col" className="number">
                    数量
                  </th>
                  <th scope="col" className="number">
                    税込小計
                  </th>
                </tr>
              </thead>
              <tbody>
                {total.items.map((item) => (
                  <tr key={item.menuId}>
                    <th scope="row">
                      {item.name}{" "}
                      <span className="muted">
                        {item.unitPrice === null ? "（単価混在）" : `（${yen(item.unitPrice)}）`}
                      </span>
                    </th>
                    <td className="number">{item.quantity} 点</td>
                    <td className="number">{yen(item.amount)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row">合計</th>
                  <td className="number">{total.quantity} 点</td>
                  <td className="number">{yen(total.amount)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
          <div className="actions">
            <button className="button secondary" type="button" onClick={() => void copyMemo()}>
              発注メモをコピー
            </button>
            <button
              className="button secondary"
              type="button"
              onClick={() =>
                downloadFile(
                  buildOrderMemoCsv(data, date),
                  csvFilename(date, "memo"),
                  "text/csv;charset=utf-8",
                )
              }
            >
              発注メモCSV
            </button>
          </div>
          {message && <InlineMessage error={message.error}>{message.text}</InlineMessage>}
        </div>
      ) : (
        <p className="empty">注文を追加すると品目ごとの数量と金額が表示されます。</p>
      )}
    </Section>
  );
}
