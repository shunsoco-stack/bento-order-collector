import { isId, MAX_NAME_LENGTH } from "./types.ts";
import type { AppData, Person } from "./types.ts";

function assertCurrentPerson(current: Person | undefined, expected: Person | null): void {
  if (current === undefined && expected === null) {
    return;
  }

  if (
    !current ||
    !expected ||
    current.id !== expected.id ||
    current.name !== expected.name ||
    current.active !== expected.active
  ) {
    throw new Error("別の画面でメンバーが更新されました。開き直してから保存してください。");
  }
}

export function savePerson(data: AppData, person: Person, expected: Person | null): AppData {
  const current = data.people.find((entry) => entry.id === person.id);
  assertCurrentPerson(current, expected);

  const name = person.name.trim();
  if (!isId(person.id) || name.length === 0 || name.length > MAX_NAME_LENGTH) {
    throw new Error("メンバー名は1〜" + MAX_NAME_LENGTH + "文字で入力してください。");
  }

  const next = { ...person, name };
  return {
    ...data,
    people: current
      ? data.people.map((entry) => (entry.id === current.id ? next : entry))
      : [...data.people, next],
  };
}

export function deletePerson(data: AppData, expected: Person): AppData {
  const current = data.people.find((person) => person.id === expected.id);
  assertCurrentPerson(current, expected);

  if (data.orders.some((order) => order.personId === expected.id)) {
    throw new Error("注文が残っているため削除できません。注文対象から外す設定を使ってください。");
  }

  return { ...data, people: data.people.filter((person) => person.id !== expected.id) };
}
