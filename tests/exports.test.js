import assert from "node:assert/strict";
import test from "node:test";
import { buildOrderMemoCsv, buildOrdersCsv, csvCell, csvFilename } from "../src/lib/csv.ts";
import { date, fixture, previousDate } from "./fixtures.js";

for (const input of [
  "=1+1",
  "+2",
  "-3",
  "@SUM(1)",
  " =1",
  "\tdata",
  "\rdata",
  "\ndata",
  "＝1",
  "＋1",
  "－1",
  "＠1",
]) {
  test(`CSVで式の起点をエスケープする ${JSON.stringify(input)}`, () => {
    assert.equal(csvCell(input), `"'${input}"`);
  });
}

test("CSVで二重引用符とカンマを含む文字列を1セルに保つ", () => {
  assert.equal(csvCell('ごはん,"少なめ"'), '"ごはん,""少なめ"""');
});
test("CSVの数値は計算できる数値のまま出力する", () => assert.equal(csvCell(650), "650"));
test("注文CSVはUTF-8 BOMとCRLFを付ける", () => {
  const csv = buildOrdersCsv(fixture(), date);
  assert.ok(csv.startsWith('\uFEFF"日付",'));
  assert.ok(csv.endsWith("\r\n"));
  assert.equal(csv.split("\r\n").length, 5);
});
test("注文CSVは選んだ日に絞って注文内容と受取状況を出す", () => {
  const csv = buildOrdersCsv(fixture(), date);
  assert.match(csv, /"山田","鶏そぼろ弁当",650,1,650,"ごはん少なめ","未収"/);
  assert.match(csv, /"受付の佐藤","鶏そぼろ弁当",650,2,1300,"","受取済み"/);
  assert.ok(!csv.includes(previousDate));
});
test("注文CSVは停止済みのメニューも過去の記録に含める", () => {
  assert.match(buildOrdersCsv(fixture(), previousDate), /春野菜弁当/);
});
test("注文CSVはメンバー名・品目名・備考の文字列をそれぞれ対策する", () => {
  const data = fixture();
  data.people[0].name = "@山田";
  data.orders[0].lines[0].name = "=弁当";
  data.orders[0].note = " +備考";
  const csv = buildOrdersCsv(data, date);
  assert.match(csv, /"'@山田","'=弁当",650,1,650,"' \+備考"/);
});
test("発注メモCSVは品目の合計数と合計額を出す", () => {
  const csv = buildOrderMemoCsv(fixture(), date);
  assert.ok(csv.charCodeAt(0) === 0xfeff);
  assert.match(csv, /"鶏そぼろ弁当",650,3,1950/);
  assert.match(csv, /"合計","",5,2190/);
  assert.doesNotMatch(csv, /山田|少なめ/);
});
test("発注メモCSVは同一品目の単価が混在しても合計数量と金額を保つ", () => {
  const data = fixture();
  data.orders[1].lines[0].unitPrice = 700;
  const csv = buildOrderMemoCsv(data, date);
  assert.match(csv, /"鶏そぼろ弁当","混在",3,2050/);
  assert.match(csv, /"合計","",5,2290/);
});
test("発注メモCSVは仕出し先の名前も対策する", () => {
  const data = fixture();
  data.shopName = "=架空のお店";
  assert.match(buildOrderMemoCsv(data, date), /"'=架空のお店"/);
});
test("CSVはどちらも選んだ日付をファイル名に含める", () => {
  assert.match(csvFilename(date), /注文-2026-12-01\.csv$/);
  assert.match(csvFilename(date, "memo"), /発注メモ-2026-12-01\.csv$/);
});
