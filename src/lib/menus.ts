import { isPastCutoff, isTime, japanDate } from "./dates.ts";
import { isId, MAX_NAME_LENGTH, MAX_PRICE } from "./types.ts";
import type { AppData, MenuItem } from "./types.ts";

type ShopSettings = Pick<AppData, "shopName" | "defaultCutoff">;

function sameMenu(current: MenuItem | undefined, expected: MenuItem | null): boolean {
  if (!current || !expected) {
    return current === undefined && expected === null;
  }

  return (
    current.id === expected.id &&
    current.name === expected.name &&
    current.category === expected.category &&
    current.price === expected.price &&
    current.active === expected.active
  );
}

export function saveMenu(data: AppData, menu: MenuItem, expected: MenuItem | null): AppData {
  const current = data.menus.find((item) => item.id === menu.id);
  if (!sameMenu(current, expected)) {
    throw new Error("別の画面でメニューが更新されました。開き直してから保存してください。");
  }

  const name = menu.name.trim();
  if (!isId(menu.id) || name.length === 0 || name.length > MAX_NAME_LENGTH) {
    throw new Error("品目名は1〜" + MAX_NAME_LENGTH + "文字で入力してください。");
  }

  if (!Number.isSafeInteger(menu.price) || menu.price < 0 || menu.price > MAX_PRICE) {
    throw new Error("税込価格は0〜1,000,000円の整数で入力してください。");
  }

  if (menu.category !== "bento" && menu.category !== "side") {
    throw new Error("品目の種類を選んでください。");
  }

  const next = { ...menu, name };
  return {
    ...data,
    menus: current
      ? data.menus.map((item) => (item.id === current.id ? next : item))
      : [...data.menus, next],
  };
}

export function saveShop(
  data: AppData,
  next: ShopSettings,
  expected: ShopSettings,
  now?: Date,
): AppData {
  if (data.shopName !== expected.shopName || data.defaultCutoff !== expected.defaultCutoff) {
    throw new Error("別の画面で仕出し先の設定が更新されました。開き直してから保存してください。");
  }

  const shopName = next.shopName.trim();
  if (shopName.length === 0 || shopName.length > MAX_NAME_LENGTH) {
    throw new Error("仕出し先の名前は1〜" + MAX_NAME_LENGTH + "文字で入力してください。");
  }

  if (!isTime(next.defaultCutoff)) {
    throw new Error("既定の締切時刻を入力してください。");
  }

  const days = data.days;
  if (now) {
    const today = japanDate(now);
    const wasClosed = isPastCutoff(today, data.defaultCutoff, now);
    const wouldOpen = !isPastCutoff(today, next.defaultCutoff, now);
    if (wasClosed && wouldOpen && !days.some((day) => day.date === today)) {
      return {
        ...data,
        shopName,
        defaultCutoff: next.defaultCutoff,
        days: [...days, { date: today, cutoff: data.defaultCutoff, reopened: false }],
      };
    }
  }

  return { ...data, shopName, defaultCutoff: next.defaultCutoff };
}
