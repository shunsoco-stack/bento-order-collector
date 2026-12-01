import { isDate, isTime } from "./dates.ts";
import {
  isId,
  MAX_NAME_LENGTH,
  MAX_NOTE_LENGTH,
  MAX_PRICE,
  MAX_QUANTITY,
  type AppData,
  type DaySettings,
  type MenuItem,
  type Order,
  type OrderLine,
  type Person,
} from "./types.ts";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isName(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= MAX_NAME_LENGTH;
}

function isPrice(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= MAX_PRICE;
}

export function isTimestamp(value: unknown): value is string {
  if (typeof value !== "string") return false;

  const time = new Date(value);
  return Number.isFinite(time.getTime()) && time.toISOString() === value;
}

function isPerson(value: unknown): value is Person {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    isId(value.id) &&
    isName(value.name) &&
    typeof value.active === "boolean"
  );
}

function isMenuItem(value: unknown): value is MenuItem {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    isId(value.id) &&
    isName(value.name) &&
    (value.category === "bento" || value.category === "side") &&
    isPrice(value.price) &&
    typeof value.active === "boolean"
  );
}

function isOrderLine(value: unknown): value is OrderLine {
  return (
    isRecord(value) &&
    typeof value.menuId === "string" &&
    isId(value.menuId) &&
    isName(value.name) &&
    isPrice(value.unitPrice) &&
    typeof value.quantity === "number" &&
    Number.isInteger(value.quantity) &&
    value.quantity >= 1 &&
    value.quantity <= MAX_QUANTITY
  );
}

function isDateValue(value: unknown): value is string {
  return typeof value === "string" && isDate(value);
}

function isTimeValue(value: unknown): value is string {
  return typeof value === "string" && isTime(value);
}

function hasUniqueKeys<T>(values: T[], key: (value: T) => string): boolean {
  return new Set(values.map(key)).size === values.length;
}

function isListOf<T>(value: unknown, isItem: (item: unknown) => item is T): value is T[] {
  return Array.isArray(value) && Array.from(value).every(isItem);
}

function isOrder(value: unknown): value is Order {
  return (
    isRecord(value) &&
    isDateValue(value.date) &&
    typeof value.personId === "string" &&
    isId(value.personId) &&
    isListOf(value.lines, isOrderLine) &&
    value.lines.length > 0 &&
    hasUniqueKeys(value.lines, (line) => line.menuId) &&
    typeof value.note === "string" &&
    value.note.length <= MAX_NOTE_LENGTH &&
    typeof value.paid === "boolean" &&
    isTimestamp(value.updatedAt)
  );
}

function isDaySettings(value: unknown): value is DaySettings {
  return (
    isRecord(value) &&
    isDateValue(value.date) &&
    isTimeValue(value.cutoff) &&
    typeof value.reopened === "boolean"
  );
}

export function isAppData(value: unknown): value is AppData {
  if (
    !isRecord(value) ||
    value.version !== 1 ||
    !isName(value.officeName) ||
    !isName(value.shopName) ||
    !isTimeValue(value.defaultCutoff) ||
    !isListOf(value.people, isPerson) ||
    !isListOf(value.menus, isMenuItem) ||
    !isListOf(value.orders, isOrder) ||
    !isListOf(value.days, isDaySettings)
  ) {
    return false;
  }

  const personIds = new Set(value.people.map((person) => person.id));
  const menuIds = new Set(value.menus.map((menu) => menu.id));

  return (
    personIds.size === value.people.length &&
    menuIds.size === value.menus.length &&
    hasUniqueKeys(value.orders, (order) => `${order.date}/${order.personId}`) &&
    hasUniqueKeys(value.days, (day) => day.date) &&
    value.orders.every(
      (order) =>
        personIds.has(order.personId) && order.lines.every((line) => menuIds.has(line.menuId)),
    )
  );
}
