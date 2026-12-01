import assert from "node:assert/strict";
import test from "node:test";
import { saveMenu, saveShop } from "../src/lib/menus.ts";
import {
  findOrder,
  getDaySettings,
  saveDaySettings,
  saveOrder,
  setPaid,
} from "../src/lib/orders.ts";
import { deletePerson, savePerson } from "../src/lib/people.ts";
import { itemTotals, missingPeople, orderAmount, unpaidSummary } from "../src/lib/totals.ts";
import { transactStorage } from "../src/lib/storage.ts";
import {
  atCutoff,
  beforeCutoff,
  date,
  draft,
  fixture,
  memoryStorage,
  previousDate,
} from "./fixtures.js";

test("同じ日の同じ品目を合算する", () => {
  const data = fixture();
  const totals = itemTotals(data.orders.filter((order) => order.date === date));
  assert.deepEqual(
    totals.items.find((item) => item.menuId === "m1"),
    {
      menuId: "m1",
      name: "鶏そぼろ弁当",
      unitPrice: 650,
      quantity: 3,
      amount: 1950,
    },
  );
  assert.equal(totals.quantity, 5);
  assert.equal(totals.amount, 2190);
});

test("空の品目合計は数量も金額もゼロ", () => {
  assert.deepEqual(itemTotals([]), { items: [], quantity: 0, amount: 0 });
});
test("注文金額にはサイドの複数個も含める", () =>
  assert.equal(orderAmount(fixture().orders[0]), 890));
test("未提出は在籍メンバーだけを日付ごとに数える", () => {
  const data = fixture();
  assert.deepEqual(
    missingPeople(data, date).map((person) => person.id),
    ["p3"],
  );
  assert.deepEqual(
    missingPeople(data, previousDate).map((person) => person.id),
    ["p2"],
  );
});
test("注文のない日は在籍メンバー全員が未提出", () => {
  assert.deepEqual(
    missingPeople(fixture(), "2026-12-02").map((person) => person.id),
    ["p1", "p2", "p3"],
  );
});
test("未収は同じ人の複数日分を合算し、人数は重複させない", () => {
  const summary = unpaidSummary(fixture().orders);
  assert.equal(summary.orders.length, 3);
  assert.equal(summary.peopleCount, 2);
  assert.equal(summary.amount, 1710);
  assert.equal(summary.orders[0].date, previousDate);
});
test("支払済みだけなら未収の件数、人数、金額はゼロ", () => {
  assert.deepEqual(unpaidSummary(fixture().orders.filter((order) => order.paid)), {
    orders: [],
    peopleCount: 0,
    amount: 0,
  });
});
test("未提出の注文は null を返す", () => assert.equal(findOrder(fixture(), date, "p3"), null));
test("日別締切が未設定なら既定値を返す", () => {
  assert.deepEqual(getDaySettings(fixture(), date), { date, cutoff: "10:30", reopened: false });
});
test("日別締切があればその日の設定を優先する", () => {
  assert.equal(getDaySettings(fixture(), previousDate).cutoff, "10:00");
});
test("新規注文で品名・単価を保持し短い備考を保存する", () => {
  const data = fixture();
  const updated = saveOrder(data, draft({ note: " ごはん少なめ " }), null, beforeCutoff);
  const saved = findOrder(updated, date, "p3");
  assert.deepEqual(saved.lines, [
    { menuId: "m1", name: "鶏そぼろ弁当", unitPrice: 650, quantity: 1 },
  ]);
  assert.equal(saved.note, "ごはん少なめ");
  assert.equal(saved.paid, false);
  assert.equal(data.orders.length, 4);
  assert.equal(updated.orders.length, 5);
});
test("同じ人の同じ日の新規送信を拒否する", () => {
  assert.throws(() => saveOrder(fixture(), draft({ personId: "p1" }), null, beforeCutoff));
});
test("最新の注文を開いて更新してもその人の注文は一件", () => {
  const data = fixture();
  const existing = findOrder(data, date, "p1");
  const updated = saveOrder(data, draft({ personId: "p1", note: "変更" }), existing, beforeCutoff);
  assert.equal(
    updated.orders.filter((order) => order.date === date && order.personId === "p1").length,
    1,
  );
  assert.equal(findOrder(updated, date, "p1").note, "変更");
});
test("翌日など、シードにない有効な日にも注文できる", () => {
  const nextDate = "2026-12-02";
  const result = saveOrder(fixture(), draft({ date: nextDate }), null, atCutoff);
  assert.equal(findOrder(result, nextDate, "p3").date, nextDate);
});
test("締切時刻の新規注文を拒否する", () => {
  assert.throws(() => saveOrder(fixture(), draft(), null, atCutoff));
});
test("締切後に既存注文の変更を拒否する", () => {
  const data = fixture();
  const existing = findOrder(data, date, "p1");
  assert.throws(() => saveOrder(data, draft({ personId: "p1" }), existing, atCutoff));
});
test("日別の締切解除で締切後に注文を入力できる", () => {
  const data = fixture();
  const expected = getDaySettings(data, date);
  const reopened = saveDaySettings(data, { ...expected, reopened: true }, expected);
  assert.ok(findOrder(saveOrder(reopened, draft(), null, atCutoff), date, "p3"));
});
test("締切設定も古い画面からの変更を拒否する", () => {
  const data = fixture();
  const expected = getDaySettings(data, date);
  const newer = saveDaySettings(data, { ...expected, cutoff: "11:00" }, expected);
  assert.throws(() => saveDaySettings(newer, { ...expected, cutoff: "09:00" }, expected));
});

for (const [label, fields] of [
  ["販売終了品の新規注文", { lines: [{ menuId: "m3", quantity: 1 }] }],
  ["未知のメニュー", { lines: [{ menuId: "m9", quantity: 1 }] }],
  ["空の品目", { lines: [] }],
  ["数量ゼロ", { lines: [{ menuId: "m1", quantity: 0 }] }],
  ["負の数量", { lines: [{ menuId: "m1", quantity: -1 }] }],
  ["小数の数量", { lines: [{ menuId: "m1", quantity: 0.5 }] }],
  ["上限を超えた数量", { lines: [{ menuId: "m1", quantity: 100 }] }],
  [
    "重複する品目",
    {
      lines: [
        { menuId: "m1", quantity: 1 },
        { menuId: "m1", quantity: 2 },
      ],
    },
  ],
  ["長すぎる備考", { note: "あ".repeat(81) }],
  ["改行を含む備考", { note: "少なめ\n別添え" }],
  ["休止メンバーの新規注文", { personId: "p4" }],
  ["存在しないメンバー", { personId: "p9" }],
  ["存在しない日付", { date: "2026-11-31" }],
]) {
  test(`${label}を拒否する`, () =>
    assert.throws(() => saveOrder(fixture(), draft(fields), null, beforeCutoff)));
}

test("メニューの改名、値上げ後も既存記録の金額を保持する", () => {
  const data = fixture();
  const menu = data.menus[0];
  const newer = saveMenu(data, { ...menu, name: "そぼろ特製弁当", price: 760 }, menu);
  const result = saveOrder(newer, draft(), null, beforeCutoff);
  assert.equal(orderAmount(findOrder(result, date, "p1")), 890);
  assert.equal(orderAmount(findOrder(result, date, "p3")), 760);
});
test("販売終了品の過去の品目と金額が残る", () => {
  const data = fixture();
  assert.equal(data.menus[2].active, false);
  assert.equal(orderAmount(findOrder(data, previousDate, "p1")), 700);
});
test("受取済みへの更新は締切を過ぎても行える", () => {
  const data = fixture();
  const existing = findOrder(data, date, "p1");
  const paid = setPaid(data, existing, true, atCutoff);
  assert.equal(findOrder(paid, date, "p1").paid, true);
  assert.equal(unpaidSummary(paid.orders).amount, 820);
});
test("受取済み注文で金額が変わった場合は再確認できる", () => {
  const data = fixture();
  const expected = findOrder(data, date, "p2");
  const updated = saveOrder(data, draft({ personId: "p2" }), expected, beforeCutoff);
  assert.equal(findOrder(updated, date, "p2").paid, false);
});
test("時計を巻き戻しても更新の識別子が前回と衝突しない", () => {
  const data = fixture();
  const old = findOrder(data, date, "p1");
  const earlier = new Date("2026-12-01T00:00:00.000Z");
  const updated = saveOrder(data, draft({ personId: "p1" }), old, earlier);
  assert.notEqual(findOrder(updated, date, "p1").updatedAt, old.updatedAt);
});
test("別タブで先に保存された同一レコードを古い注文フォームで上書きしない", () => {
  const storage = memoryStorage(JSON.stringify(fixture()));
  const opened = findOrder(fixture(), date, "p1");
  const change = (note) =>
    transactStorage(storage, (data) => {
      try {
        return {
          ok: true,
          data: saveOrder(data, draft({ personId: "p1", note }), opened, beforeCutoff),
        };
      } catch (error) {
        return { ok: false, message: error.message };
      }
    });

  assert.equal(change("先に保存").ok, true);
  const stale = change("古い画面からの変更");
  assert.equal(stale.ok, false);
  assert.match(stale.message, /更新/);
  assert.equal(findOrder(JSON.parse(storage.getItem()), date, "p1").note, "先に保存");
  assert.equal(storage.writes, 1);
});
test("他タブの受取更新を古い注文フォームで上書きしない", () => {
  const data = fixture();
  const opened = findOrder(data, date, "p1");
  const newer = setPaid(data, opened, true, beforeCutoff);
  assert.throws(() => saveOrder(newer, draft({ personId: "p1" }), opened, beforeCutoff));
});
test("他タブの注文更新を古い受取操作で上書きしない", () => {
  const data = fixture();
  const opened = findOrder(data, date, "p1");
  const newer = saveOrder(data, draft({ personId: "p1" }), opened, beforeCutoff);
  assert.throws(() => setPaid(newer, opened, true, beforeCutoff));
});
test("直近の注文が紐づくメンバーを削除できない", () => {
  const data = fixture();
  assert.throws(() => deletePerson(data, data.people[0]));
});
test("注文のないメンバーは削除できる", () => {
  const data = fixture();
  assert.equal(
    deletePerson(data, data.people[3]).people.some((person) => person.id === "p4"),
    false,
  );
});
test("メンバーの変更も古い画面からの保存を拒否する", () => {
  const data = fixture();
  const old = data.people[0];
  const updated = savePerson(data, { ...old, name: "総務の山田" }, old);
  assert.throws(() => savePerson(updated, { ...old, name: "倉庫の山田" }, old));
});
test("仕出し先と既定時刻を変更できる", () => {
  const data = fixture();
  const updated = saveShop(data, { shopName: "（架空）さくら弁当", defaultCutoff: "09:15" }, data);
  assert.equal(updated.shopName, "（架空）さくら弁当");
  assert.equal(getDaySettings(updated, date).cutoff, "09:15");
  assert.equal(getDaySettings(updated, previousDate).cutoff, "10:00");
});

test("既定締切を遅く変更しても、締切済みの今日は確認なしで再開しない", () => {
  const data = fixture();
  const now = new Date("2026-12-01T02:00:00Z");
  const updated = saveShop(data, { shopName: data.shopName, defaultCutoff: "12:00" }, data, now);
  assert.equal(getDaySettings(updated, date).cutoff, "10:30");
  assert.equal(getDaySettings(updated, "2026-12-02").cutoff, "12:00");
});
