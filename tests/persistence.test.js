import assert from "node:assert/strict";
import test from "node:test";
import { decodeBackup, encodeBackup, backupFilename } from "../src/lib/backup.ts";
import {
  STORAGE_KEY,
  readStorage,
  replaceStorage,
  transactStorage,
  writeStorage,
} from "../src/lib/storage.ts";
import { isAppData } from "../src/lib/validation.ts";
import { beforeCutoff, date, fixture, memoryStorage } from "./fixtures.js";

test("読み込みは保存キー boc:v1 を使う", () => {
  assert.equal(STORAGE_KEY, "boc:v1");
  readStorage({
    getItem: (key) => {
      assert.equal(key, "boc:v1");
      return null;
    },
  });
});
test("キーが存在しないときだけ初回の状態になる", () => {
  assert.deepEqual(readStorage(memoryStorage()), { kind: "missing" });
});
test("初回データを保存して再び同じ内容を読み込める", () => {
  const data = fixture();
  const storage = memoryStorage();
  const result = writeStorage(storage, data, null);
  assert.equal(result.ok, true);
  assert.deepEqual(readStorage(storage), { kind: "ready", raw: result.raw, data });
});

for (const raw of ["", " ", "not json", "null", "[]", "{}", '{"version":0}', '{"version":1}']) {
  test(`壊れた保存データ ${JSON.stringify(raw)} を保持する`, () => {
    const storage = memoryStorage(raw);
    const status = readStorage(storage);
    assert.equal(status.kind, "error");
    assert.equal(status.raw, raw);
    assert.equal(writeStorage(storage, fixture(), raw).ok, false);
    assert.equal(transactStorage(storage, () => ({ ok: true, data: fixture() })).ok, false);
    assert.equal(storage.writes, 0);
    assert.equal(storage.getItem(), raw);
  });
}

test("読み込みが拒否されると保存先のエラーを返す", () => {
  const status = readStorage({
    getItem() {
      throw new Error("Access denied");
    },
  });
  assert.equal(status.kind, "error");
  assert.match(status.message, /読み取れません/);
});
test("書き込みエラーがあっても変更前のコピーを読み込める", () => {
  const raw = JSON.stringify(fixture());
  const storage = {
    getItem: () => raw,
    setItem() {
      throw new Error("Quota exceeded");
    },
  };
  assert.equal(
    writeStorage(storage, { ...fixture(), shopName: "（架空）別のお店" }, raw).ok,
    false,
  );
  assert.equal(readStorage(storage).raw, raw);
});
test("作成時点より時計が巻き戻っても正しい保存データをそのまま読み込む", () => {
  const data = fixture();
  const earlierDeviceTime = "2026-11-30T23:00:00.000Z";
  assert.ok(data.orders.some((order) => order.updatedAt > earlierDeviceTime));
  const storage = memoryStorage(JSON.stringify(data));
  const status = readStorage(storage);
  assert.equal(status.kind, "ready");
  assert.deepEqual(status.data, data);
  assert.equal(storage.writes, 0);
});
test("別タブが初期化したデータを初回のつもりで上書きしない", () => {
  const raw = JSON.stringify(fixture());
  const storage = memoryStorage(raw);
  assert.equal(writeStorage(storage, fixture(), null).ok, false);
  assert.equal(storage.getItem(), raw);
  assert.equal(storage.writes, 0);
});
test("最新内容に変更を適用して保存する", () => {
  const data = { ...fixture(), officeName: "（架空）更新済み事業所" };
  const storage = memoryStorage(JSON.stringify(data));
  const result = transactStorage(storage, (latest) => ({
    ok: true,
    data: { ...latest, shopName: "（架空）別のお店" },
  }));
  assert.equal(result.ok, true);
  assert.equal(readStorage(storage).data.shopName, "（架空）別のお店");
  assert.equal(readStorage(storage).data.officeName, data.officeName);
});
test("読み込みから書き込みまでの間に他タブの保存があれば拒否する", () => {
  const storage = memoryStorage(JSON.stringify(fixture()));
  const newer = { ...fixture(), officeName: "（架空）別タブの事業所" };
  const result = transactStorage(storage, (latest) => {
    storage.setItem(STORAGE_KEY, JSON.stringify(newer));
    return { ok: true, data: { ...latest, shopName: "（架空）古い画面のお店" } };
  });
  assert.equal(result.ok, false);
  assert.deepEqual(readStorage(storage).data, newer);
  assert.equal(storage.writes, 1);
});
test("更新処理が失敗を返したら何も保存しない", () => {
  const raw = JSON.stringify(fixture());
  const storage = memoryStorage(raw);
  const refused = { ok: false, message: "重複しています" };
  assert.deepEqual(
    transactStorage(storage, () => refused),
    refused,
  );
  assert.equal(storage.writes, 0);
});
test("保存がない状態を取引処理から作り直さない", () => {
  const storage = memoryStorage();
  assert.equal(transactStorage(storage, () => ({ ok: true, data: fixture() })).ok, false);
  assert.equal(storage.writes, 0);
});
test("明示的な復元で、確認済みの壊れた保存データを置き換えられる", () => {
  const storage = memoryStorage("");
  assert.equal(replaceStorage(storage, fixture(), "").ok, true);
  assert.equal(readStorage(storage).kind, "ready");
});
test("復元時も確認後に他タブの変更があれば保存しない", () => {
  const current = JSON.stringify(fixture());
  const storage = memoryStorage(current);
  assert.equal(replaceStorage(storage, fixture(), "").ok, false);
  assert.equal(storage.getItem(), current);
  assert.equal(storage.writes, 0);
});
test("不正バックアップは唯一の保存コピーを置き換えない", () => {
  const current = JSON.stringify(fixture());
  const storage = memoryStorage(current);
  const invalid = { ...fixture(), version: 0 };
  assert.equal(replaceStorage(storage, invalid, current).ok, false);
  assert.equal(storage.getItem(), current);
  assert.equal(storage.writes, 0);
});

test("すべての注文と設定をJSONで往復できる", () => {
  const data = fixture();
  assert.deepEqual(decodeBackup(encodeBackup(data, beforeCutoff), beforeCutoff), {
    ok: true,
    data,
  });
});
test("UTF-8 BOMが付いたJSONも復元できる", () => {
  assert.equal(
    decodeBackup(`\uFEFF${encodeBackup(fixture(), beforeCutoff)}`, beforeCutoff).ok,
    true,
  );
});
test("JSONのファイル名に日本日付が含まれる", () =>
  assert.match(backupFilename(date), /2026-12-01\.json$/));
test("未来の作成日時を持つバックアップを拒否する", () => {
  const claimedDate = new Date("2026-12-03T00:00:00Z");
  assert.equal(decodeBackup(encodeBackup(fixture(), claimedDate), beforeCutoff).ok, false);
});
test("バックアップにはデータ本体だけでなく形式とバージョンも必要", () => {
  assert.equal(decodeBackup(JSON.stringify(fixture()), beforeCutoff).ok, false);
});

for (const [label, change] of [
  [
    "未知の形式",
    (backup) => {
      backup.format = "other-app";
    },
  ],
  [
    "未知のバージョン",
    (backup) => {
      backup.version = 2;
    },
  ],
  [
    "不正な作成日時",
    (backup) => {
      backup.exportedAt = "昨日";
    },
  ],
  [
    "注文を参照するメンバーの欠落",
    (backup) => {
      backup.data.people = [];
    },
  ],
]) {
  test(`バックアップを拒否する ${label}`, () => {
    const backup = JSON.parse(encodeBackup(fixture(), beforeCutoff));
    change(backup);
    assert.equal(decodeBackup(JSON.stringify(backup), beforeCutoff).ok, false);
  });
}

test("構造検証で正しい保存データを受け入れる", () => assert.equal(isAppData(fixture()), true));

for (const [label, change] of [
  [
    "空欄の事業所名",
    (data) => {
      data.officeName = "  ";
    },
  ],
  [
    "長すぎる仕出し先の名前",
    (data) => {
      data.shopName = "あ".repeat(61);
    },
  ],
  [
    "不正な既定時刻",
    (data) => {
      data.defaultCutoff = "24:00";
    },
  ],
  [
    "メンバー配列の欠落",
    (data) => {
      delete data.people;
    },
  ],
  [
    "重複メンバー",
    (data) => {
      data.people.push(data.people[0]);
    },
  ],
  [
    "不正なメンバーID",
    (data) => {
      data.people[3].id = "無効 ID";
    },
  ],
  [
    "不正な在籍フラグ",
    (data) => {
      data.people[0].active = "true";
    },
  ],
  [
    "重複メニュー",
    (data) => {
      data.menus.push(data.menus[0]);
    },
  ],
  [
    "不正なメニュー区分",
    (data) => {
      data.menus[0].category = "unknown";
    },
  ],
  [
    "負の価格",
    (data) => {
      data.menus[0].price = -1;
    },
  ],
  [
    "小数の価格",
    (data) => {
      data.menus[0].price = 1.2;
    },
  ],
  [
    "不正な注文日",
    (data) => {
      data.orders[0].date = "2026-11-31";
    },
  ],
  [
    "重複する記録",
    (data) => {
      data.orders.push(data.orders[0]);
    },
  ],
  [
    "注文する人が存在しない",
    (data) => {
      data.orders[0].personId = "p9";
    },
  ],
  [
    "注文品目がない",
    (data) => {
      data.orders[0].lines = [];
    },
  ],
  [
    "重複する明細行",
    (data) => {
      data.orders[0].lines.push(data.orders[0].lines[0]);
    },
  ],
  [
    "明細のメニューが存在しない",
    (data) => {
      data.orders[0].lines[0].menuId = "m9";
    },
  ],
  [
    "空の明細名",
    (data) => {
      data.orders[0].lines[0].name = "";
    },
  ],
  [
    "負の明細単価",
    (data) => {
      data.orders[0].lines[0].unitPrice = -1;
    },
  ],
  [
    "数量ゼロの明細",
    (data) => {
      data.orders[0].lines[0].quantity = 0;
    },
  ],
  [
    "不正なメモ",
    (data) => {
      data.orders[0].note = false;
    },
  ],
  [
    "不正な受取フラグ",
    (data) => {
      data.orders[0].paid = 1;
    },
  ],
  [
    "不正な更新時刻",
    (data) => {
      data.orders[0].updatedAt = "10:30";
    },
  ],
  [
    "重複する日別設定",
    (data) => {
      data.days.push(data.days[0]);
    },
  ],
  [
    "不正な日別締切",
    (data) => {
      data.days[0].cutoff = "不明";
    },
  ],
  [
    "不正な締切解除フラグ",
    (data) => {
      data.days[0].reopened = "false";
    },
  ],
]) {
  test(`保存データの構造を拒否する ${label}`, () => {
    const data = fixture();
    change(data);
    assert.equal(isAppData(data), false);
  });
}
