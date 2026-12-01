import { isDate, isPastCutoff, isTime } from "./dates.ts";
import { orderAmount } from "./totals.ts";
import { MAX_NOTE_LENGTH, MAX_QUANTITY } from "./types.ts";
import type { AppData, DaySettings, Order, OrderLine } from "./types.ts";

type DraftLine = Pick<OrderLine, "menuId" | "quantity">;

type OrderDraft = Pick<Order, "date" | "personId" | "note"> & {
  lines: DraftLine[];
};

export function findOrder(data: AppData, date: string, personId: string): Order | null {
  return data.orders.find((order) => order.date === date && order.personId === personId) ?? null;
}

export function sameOrder(left: Order | null, right: Order | null): boolean {
  if (!left || !right) {
    return left === right;
  }

  return (
    left.date === right.date &&
    left.personId === right.personId &&
    left.note === right.note &&
    left.paid === right.paid &&
    left.updatedAt === right.updatedAt &&
    left.lines.length === right.lines.length &&
    left.lines.every((line, index) => {
      const other = right.lines[index];
      return (
        line.menuId === other.menuId &&
        line.name === other.name &&
        line.unitPrice === other.unitPrice &&
        line.quantity === other.quantity
      );
    })
  );
}

function assertCurrentOrder(current: Order | null, expected: Order | null): void {
  if (!sameOrder(current, expected)) {
    throw new Error("別の画面でこの注文が更新されました。開き直してから保存してください。");
  }
}

export function getDaySettings(data: AppData, date: string): DaySettings {
  return (
    data.days.find((day) => day.date === date) ?? {
      date,
      cutoff: data.defaultCutoff,
      reopened: false,
    }
  );
}

function assertOpen(data: AppData, date: string, now: Date): void {
  const day = getDaySettings(data, date);
  if (!day.reopened && isPastCutoff(date, day.cutoff, now)) {
    throw new Error("締切を過ぎました。注文を変更するには締切ロックを解除してください。");
  }
}

function nextUpdatedAt(now: Date, current: Order | null): string {
  const timestamp = current
    ? Math.max(now.getTime(), Date.parse(current.updatedAt) + 1)
    : now.getTime();
  return new Date(timestamp).toISOString();
}

function writeOrder(data: AppData, current: Order | null, next: Order): AppData {
  const orders = current
    ? data.orders.map((order) => (order === current ? next : order))
    : [...data.orders, next];
  return { ...data, orders };
}

function prepareLines(data: AppData, drafts: DraftLine[], current: Order | null): OrderLine[] {
  if (drafts.length === 0) {
    throw new Error("注文する品目を1品以上選んでください。");
  }

  const usedItems = new Set<string>();
  return drafts.map((draft) => {
    if (!Number.isInteger(draft.quantity) || draft.quantity < 1 || draft.quantity > MAX_QUANTITY) {
      throw new Error("数量は1〜" + MAX_QUANTITY + "の整数で入力してください。");
    }
    if (usedItems.has(draft.menuId)) {
      throw new Error("同じ品目の数量は1行にまとめてください。");
    }
    usedItems.add(draft.menuId);

    const historical = current?.lines.find((line) => line.menuId === draft.menuId);
    const menu = data.menus.find((item) => item.id === draft.menuId);
    if (!menu?.active && (!historical || draft.quantity > historical.quantity)) {
      throw new Error("販売終了した品目は追加したり数量を増やしたりできません。");
    }

    if (historical) {
      return { ...historical, quantity: draft.quantity };
    }
    if (!menu) {
      throw new Error("品目を見つけられませんでした。");
    }
    return {
      menuId: menu.id,
      name: menu.name,
      unitPrice: menu.price,
      quantity: draft.quantity,
    };
  });
}

export function saveOrder(
  data: AppData,
  draft: OrderDraft,
  expected: Order | null,
  now: Date,
): AppData {
  if (!isDate(draft.date)) {
    throw new Error("注文の日付を確認してください。");
  }

  const current = findOrder(data, draft.date, draft.personId);
  if (!expected && current) {
    throw new Error("同じ日の注文はすでに1件あります。開き直してから変更してください。");
  }
  assertCurrentOrder(current, expected);
  assertOpen(data, draft.date, now);

  const person = data.people.find((entry) => entry.id === draft.personId);
  if (!person || (!person.active && !current)) {
    throw new Error("注文対象のメンバーを選んでください。");
  }

  const note = draft.note.trim();
  if (note.length > MAX_NOTE_LENGTH || /[\r\n]/.test(note)) {
    throw new Error("備考は1行、" + MAX_NOTE_LENGTH + "文字以内で入力してください。");
  }

  const lines = prepareLines(data, draft.lines, current);
  const next: Order = {
    date: draft.date,
    personId: draft.personId,
    lines,
    note,
    paid: false,
    updatedAt: nextUpdatedAt(now, current),
  };
  next.paid = Boolean(current?.paid && orderAmount(current) === orderAmount(next));

  return writeOrder(data, current, next);
}

export function setPaid(data: AppData, expected: Order, paid: boolean, now: Date): AppData {
  const current = findOrder(data, expected.date, expected.personId);
  assertCurrentOrder(current, expected);
  if (!current || current.paid === paid) {
    return data;
  }

  return writeOrder(data, current, { ...current, paid, updatedAt: nextUpdatedAt(now, current) });
}

export function saveDaySettings(data: AppData, next: DaySettings, expected: DaySettings): AppData {
  if (!isDate(next.date) || !isTime(next.cutoff)) {
    throw new Error("日付と締切時刻を確認してください。");
  }

  const current = getDaySettings(data, next.date);
  if (
    current.date !== expected.date ||
    current.cutoff !== expected.cutoff ||
    current.reopened !== expected.reopened
  ) {
    throw new Error("別の画面で締切が更新されました。開き直してから保存してください。");
  }

  const existing = data.days.some((day) => day.date === next.date);
  const days = existing
    ? data.days.map((day) => (day.date === next.date ? next : day))
    : [...data.days, next];
  return { ...data, days };
}

export function deleteOrder(data: AppData, expected: Order, now: Date): AppData {
  const current = findOrder(data, expected.date, expected.personId);
  assertCurrentOrder(current, expected);
  assertOpen(data, expected.date, now);
  return { ...data, orders: data.orders.filter((order) => order !== current) };
}
