"use client";

import { Section, Status, yen } from "@/components/ui";
import { orderAmount } from "@/lib/totals";
import type { Order, Person } from "@/lib/types";

interface OrderRecordsProps {
  closed: boolean;
  orders: Order[];
  people: Person[];
  onEdit: (order: Order) => void;
  onDelete: (order: Order) => void;
}

export function OrderRecords({ closed, orders, people, onEdit, onDelete }: OrderRecordsProps) {
  const names = new Map(people.map((person) => [person.id, person.name]));

  return (
    <Section title="提出済みの注文" description={`${orders.length}人から提出されています。`}>
      {orders.length > 0 ? (
        <div className="record-list">
          {orders.map((order) => {
            const name = names.get(order.personId) ?? "メンバー";

            return (
              <article className="record-row" key={order.personId}>
                <div>
                  <strong>{name}</strong>{" "}
                  <Status tone={order.paid ? "good" : "warning"}>
                    {order.paid ? "支払済み" : "未収"}
                  </Status>
                  <ul aria-label={`${name}さんの注文内容`}>
                    {order.lines.map((line) => (
                      <li key={line.menuId}>
                        {line.name} × {line.quantity}
                      </li>
                    ))}
                  </ul>
                  {order.note && <p className="muted">備考・{order.note}</p>}
                </div>
                <strong>{yen(orderAmount(order))}</strong>
                <div className="actions">
                  <button
                    className="button secondary small"
                    type="button"
                    aria-label={`${name}さんの注文を編集`}
                    onClick={() => onEdit(order)}
                    disabled={closed}
                  >
                    編集
                  </button>
                  <button
                    className="button secondary small"
                    type="button"
                    aria-label={`${name}さんの注文を取り消す`}
                    onClick={() => onDelete(order)}
                    disabled={closed}
                  >
                    取り消す
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <p className="empty">この日の注文はまだありません。</p>
      )}
    </Section>
  );
}
