import { itemTotals } from "./totals.ts";
import type { AppData } from "./types.ts";

type CsvCell = string | number;

export function csvCell(value: CsvCell): string {
  if (typeof value === "number") return String(value);

  // Excel can interpret formula prefixes after whitespace and line breaks.
  const mustEscape = /^[\t\r\n]|^[\s\uFEFF]*[=+\-@＝＋－＠]/u.test(value);
  const safe = mustEscape ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

function csvFile(rows: CsvCell[][]): string {
  return `\uFEFF${rows.map((row) => row.map(csvCell).join(",")).join("\r\n")}\r\n`;
}

export function buildOrdersCsv(data: AppData, date: string): string {
  const people = new Map(data.people.map((person) => [person.id, person.name]));
  const rows: CsvCell[][] = [
    ["日付", "メンバー", "品目", "単価（税込）", "数量", "小計（税込）", "備考", "受取状況"],
  ];

  for (const order of data.orders) {
    if (order.date !== date) continue;

    for (const line of order.lines) {
      rows.push([
        order.date,
        people.get(order.personId) ?? order.personId,
        line.name,
        line.unitPrice,
        line.quantity,
        line.unitPrice * line.quantity,
        order.note,
        order.paid ? "受取済み" : "未収",
      ]);
    }
  }

  return csvFile(rows);
}

export function buildOrderMemoCsv(data: AppData, date: string): string {
  const totals = itemTotals(data.orders.filter((order) => order.date === date));
  const rows: CsvCell[][] = [["日付", "仕出し先", "品目", "単価（税込）", "数量", "小計（税込）"]];

  for (const item of totals.items) {
    rows.push([
      date,
      data.shopName,
      item.name,
      item.unitPrice ?? "混在",
      item.quantity,
      item.amount,
    ]);
  }

  rows.push([date, data.shopName, "合計", "", totals.quantity, totals.amount]);
  return csvFile(rows);
}

export function csvFilename(date: string, kind: "orders" | "memo" = "orders"): string {
  return `お弁当${kind === "memo" ? "発注メモ" : "注文"}-${date}.csv`;
}
