import assert from "node:assert/strict";
import test from "node:test";
import {
  addDays,
  formatDate,
  isDate,
  isPastCutoff,
  isTime,
  japanDate,
  japanTime,
} from "../src/lib/dates.ts";
import { atCutoff, beforeCutoff, date, previousDate } from "./fixtures.js";

for (const [input, day, clock] of [
  ["2026-11-30T14:59:00Z", "2026-11-30", "23:59"],
  ["2026-11-30T15:00:00Z", "2026-12-01", "00:00"],
  ["2026-11-30T15:23:00Z", "2026-12-01", "00:23"],
  ["2026-12-31T15:37:00Z", "2027-01-01", "00:37"],
  ["2028-02-29T14:59:00Z", "2028-02-29", "23:59"],
]) {
  test(`日本時間の変換 ${input}`, () => {
    const instant = new Date(input);
    assert.equal(japanDate(instant), day);
    assert.equal(japanTime(instant), clock);
  });
}

for (const [input, valid] of [
  ["2026-01-01", true],
  ["2028-02-29", true],
  ["2026-04-30", true],
  ["2026-02-29", false],
  ["2026-04-31", false],
  ["2026-13-01", false],
  ["2026-00-01", false],
  ["2026-09-00", false],
  ["2026-9-1", false],
  ["2026-09-01 ", false],
]) {
  test(`暦日を検証 ${JSON.stringify(input)}`, () => assert.equal(isDate(input), valid));
}

for (const [input, valid] of [
  ["00:00", true],
  ["23:59", true],
  ["09:05", true],
  ["24:00", false],
  ["10:60", false],
  ["9:05", false],
  ["10:05:00", false],
  ["", false],
]) {
  test(`時刻を検証 ${JSON.stringify(input)}`, () => assert.equal(isTime(input), valid));
}

for (const [day, delta, expected] of [
  ["2026-11-30", 1, "2026-12-01"],
  ["2026-12-01", -1, "2026-11-30"],
  ["2027-01-01", -1, "2026-12-31"],
  ["2028-03-01", -1, "2028-02-29"],
]) {
  test(`${day} から ${delta} 日`, () => assert.equal(addDays(day, delta), expected));
}

test("日付表示に日本語の曜日を添える", () => assert.match(formatDate(date), /火/));
test("締切1分前は注文できる", () => assert.equal(isPastCutoff(date, "10:30", beforeCutoff), false));
test("締切時刻ちょうどから締め切る", () =>
  assert.equal(isPastCutoff(date, "10:30", atCutoff), true));
test("締切時刻を過ぎたら締め切る", () => {
  assert.equal(isPastCutoff(date, "10:30", new Date("2026-12-01T01:31:00Z")), true);
});
test("前日は今日の時刻に関わらず締切後", () => {
  assert.equal(isPastCutoff(previousDate, "23:59", beforeCutoff), true);
});
test("翌日は今日の時刻に関わらず締切前", () => {
  assert.equal(isPastCutoff("2026-12-02", "00:00", atCutoff), false);
});
