"use client";

import Link from "next/link";
import { formatDate, isPastCutoff, japanDate } from "@/lib/dates";
import { getDaySettings } from "@/lib/orders";
import { itemTotals, missingPeople, unpaidSummary } from "@/lib/totals";
import { useCollector } from "./collector-provider";
import { Icon } from "./icons";
import { Section, Status, yen } from "./ui";

export function HomeScreen() {
  const { data, now } = useCollector();
  const date = japanDate(now);
  const dayLink = `/orders/${date}`;
  const day = getDaySettings(data, date);
  const missing = missingPeople(data, date);
  const orders = data.orders.filter((order) => order.date === date);
  const totals = itemTotals(orders);
  const unpaid = unpaidSummary(data.orders);
  const closed = !day.reopened && isPastCutoff(date, day.cutoff, now);
  const activeCount = data.people.filter((person) => person.active).length;
  const submitted = activeCount - missing.length;

  return (
    <div className="home stack">
      <header className="home-header">
        <div>
          <p className="home-date">
            <Icon name="calendar" size={17} />
            {formatDate(date)}
          </p>
          <h1>今日のお弁当</h1>
        </div>
        <Link className="button" href={dayLink}>
          今日の注文を開く
          <Icon name="arrow" size={17} />
        </Link>
      </header>

      <div className="home-grid">
        <section className="missing-card" aria-labelledby="missing-heading">
          <header className="missing-header">
            <span className="dashboard-icon">
              <Icon name="users" />
            </span>
            <span className="cutoff-badge">
              <Icon name="clock" size={16} />
              {closed ? "締切済み" : day.reopened ? "受付再開中" : `締切 ${day.cutoff}`}
            </span>
          </header>
          <h2 id="missing-heading">今日の未提出</h2>
          <p className="dashboard-number">
            <strong>{missing.length}</strong>
            <span>人</span>
          </p>
          <div className="missing-progress">
            <progress
              max={Math.max(activeCount, 1)}
              value={submitted}
              aria-label="注文提出の進捗"
            />
            <span>
              {submitted} / {activeCount} 人が提出
            </span>
          </div>
          {missing.length ? (
            <ul className="name-list" aria-label="未提出のメンバー">
              {missing.slice(0, 5).map((person) => (
                <li key={person.id}>{person.name}</li>
              ))}
              {missing.length > 5 && <li>ほか {missing.length - 5} 人</li>}
            </ul>
          ) : (
            <p className="missing-note">
              {activeCount ? "受付対象の全員が提出済みです。" : "受付対象のメンバーがいません。"}
            </p>
          )}
        </section>

        <section className="panel unpaid-card" aria-labelledby="unpaid-heading">
          <header>
            <span className="dashboard-icon">
              <Icon name="wallet" />
            </span>
            <Status tone="warning">全日程</Status>
          </header>
          <h2 id="unpaid-heading">代金の未収</h2>
          <p className="dashboard-number">
            <strong>{unpaid.peopleCount}</strong>
            <span>人</span>
          </p>
          <p className="unpaid-amount">
            <span>未収の合計</span>
            <strong>{yen(unpaid.amount)}</strong>
          </p>
          <Link className="text-link" href="/payments">
            受け取り一覧へ
            <Icon name="arrow" size={16} />
          </Link>
        </section>
      </div>

      <Section
        title="店への発注メモ"
        description={data.shopName}
        className="home-memo"
        actions={
          <Link className="text-link" href={dayLink + "#order-memo"}>
            発注メモを開く
            <Icon name="arrow" size={16} />
          </Link>
        }
      >
        {totals.items.length ? (
          <>
            <div className="table-wrap" tabIndex={0} role="region" aria-label="今日の品目合計">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">品目</th>
                    <th scope="col" className="number">
                      数量
                    </th>
                    <th scope="col" className="number">
                      小計
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {totals.items.map((item) => (
                    <tr key={JSON.stringify([item.menuId, item.name, item.unitPrice])}>
                      <th scope="row">
                        <span className="memo-item">
                          <span className="item-dot" />
                          {item.name}
                        </span>
                      </th>
                      <td className="number">{item.quantity} 個</td>
                      <td className="number">{yen(item.amount)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <th scope="row">合計</th>
                    <td className="number">{totals.quantity} 個</td>
                    <td className="number">{yen(totals.amount)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </>
        ) : (
          <p className="empty">今日の注文が入ると、品目合計が表示されます。</p>
        )}
      </Section>
    </div>
  );
}
