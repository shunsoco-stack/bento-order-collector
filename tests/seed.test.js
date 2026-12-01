import assert from "node:assert/strict";
import test from "node:test";
import { addDays, japanDate } from "../src/lib/dates.ts";
import { createSeed } from "../src/lib/seed.ts";
import { missingPeople, unpaidSummary } from "../src/lib/totals.ts";
import { isAppData } from "../src/lib/validation.ts";

for (const input of [
  "2026-11-30T15:03:00.000Z",
  "2026-11-30T14:55:00.000Z",
  "2026-12-31T15:00:00.000Z",
  "2028-02-29T07:24:00.000Z",
]) {
  test(`シードの注文が開いた日本日付に追随する ${input}`, () => {
    const now = new Date(input);
    const today = japanDate(now);
    const data = createSeed(now);
    assert.equal(isAppData(data), true);
    assert.ok(data.orders.some((order) => order.date === today));
    assert.ok(data.orders.every((order) => order.date <= today));
    assert.ok(data.orders.every((order) => new Date(order.updatedAt) <= now));
    assert.ok(missingPeople(data, today).length >= 2);
    const pending = unpaidSummary(data.orders);
    assert.ok(pending.orders.length >= 2);
    assert.ok(pending.orders.some((order) => order.date < today));
  });
}

test("架空の事業所に少人数と今日の弁当・サイドを用意する", () => {
  const data = createSeed(new Date("2026-11-30T15:03:00.000Z"));
  assert.equal(data.officeName, "（架空）東口オフィス");
  assert.match(data.shopName, /^（架空）/);
  assert.ok(data.people.length >= 5 && data.people.length <= 8);
  const available = data.menus.filter((menu) => menu.active);
  assert.ok(available.length >= 3 && available.length <= 5);
  assert.ok(available.some((menu) => menu.category === "bento"));
  assert.ok(available.some((menu) => menu.category === "side"));
});
test("直近の注文はおおむね揃い、備考・数量・品目の組合せにばらつきがある", () => {
  const now = new Date("2026-11-30T15:03:00.000Z");
  const data = createSeed(now);
  const beforeToday = data.orders.filter((order) => order.date < japanDate(now));
  const previous = beforeToday.filter((order) => order.date === addDays(japanDate(now), -1));
  assert.ok(previous.length >= Math.floor(data.people.length * 0.7));
  assert.ok(new Set(beforeToday.map((order) => order.date)).size >= 2);
  assert.ok(beforeToday.some((order) => order.note === ""));
  assert.ok(new Set(beforeToday.map((order) => order.note).filter(Boolean)).size >= 2);
  assert.ok(new Set(beforeToday.map((order) => order.lines.length)).size >= 2);
  assert.ok(beforeToday.some((order) => order.lines.some((line) => line.quantity >= 2)));
});
