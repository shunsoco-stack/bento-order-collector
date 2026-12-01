import { addDays, japanDate } from "./dates.ts";
import type { AppData, MenuItem, Order, OrderLine } from "./types.ts";

type SeedLine = [menuId: string, quantity?: number];

type SeedOrder = {
  personId: string;
  items: SeedLine[];
  time: string;
  note?: string;
  paid?: boolean;
};

const seedMenus: MenuItem[] = [
  { id: "karaage", name: "鶏のから揚げ弁当", category: "bento", price: 680, active: true },
  { id: "saba", name: "さばの塩焼き弁当", category: "bento", price: 720, active: true },
  { id: "vegetable", name: "彩り野菜弁当", category: "bento", price: 650, active: true },
  { id: "soup", name: "具だくさんみそ汁", category: "side", price: 120, active: true },
  { id: "croquette", name: "かぼちゃコロッケ弁当", category: "bento", price: 620, active: false },
];

const todayOrders: SeedOrder[] = [
  { personId: "yamada", items: [["karaage"], ["soup"]], time: "08:22", note: "ごはん少なめ" },
  { personId: "tanaka", items: [["vegetable"]], time: "08:48", paid: true },
  { personId: "ito", items: [["karaage", 2]], time: "09:04", note: "来客分を含む" },
  { personId: "kobayashi", items: [["saba"], ["soup"]], time: "09:17", paid: true },
];

const yesterdayOrders: SeedOrder[] = [
  { personId: "sato", items: [["saba"], ["soup"]], time: "08:17", paid: true },
  { personId: "yamada", items: [["vegetable"]], time: "08:26", paid: true },
  { personId: "suzuki", items: [["karaage"]], time: "08:49", paid: true },
  { personId: "tanaka", items: [["saba"]], time: "09:03", note: "お箸不要" },
  {
    personId: "ito",
    items: [["karaage"], ["soup", 2]],
    time: "09:28",
    note: "みそ汁1つは来客分",
    paid: true,
  },
  { personId: "kobayashi", items: [["vegetable"]], time: "09:46", paid: true },
];

const twoDaysAgoOrders: SeedOrder[] = [
  { personId: "yamada", items: [["saba"]], time: "08:09", paid: true },
  { personId: "sato", items: [["croquette"]], time: "08:36", paid: true },
  { personId: "suzuki", items: [["vegetable"], ["soup"]], time: "08:57", paid: true },
  { personId: "ito", items: [["karaage"]], time: "09:11", paid: true },
  { personId: "kobayashi", items: [["croquette"], ["soup"]], time: "09:24", note: "お箸1膳" },
  { personId: "mori", items: [["karaage"]], time: "10:02", paid: true },
];

const fourDaysAgoOrders: SeedOrder[] = [
  { personId: "yamada", items: [["croquette"]], time: "08:12", paid: true },
  { personId: "sato", items: [["vegetable"], ["soup"]], time: "08:31", paid: true },
  { personId: "suzuki", items: [["karaage"]], time: "08:43", note: "ごはん少なめ" },
  { personId: "tanaka", items: [["saba"]], time: "09:08", paid: true },
  { personId: "ito", items: [["vegetable"]], time: "09:21", paid: true },
  { personId: "kobayashi", items: [["saba"], ["soup"]], time: "09:35", paid: true },
  { personId: "mori", items: [["croquette"]], time: "09:52", paid: true },
];

function makeOrders(date: string, entries: SeedOrder[], now: Date): Order[] {
  return entries.map((entry) => {
    const receivedAt = new Date(date + "T" + entry.time + ":00+09:00");
    const updatedAt = new Date(Math.min(now.getTime(), receivedAt.getTime())).toISOString();
    const lines = entry.items.map(([menuId, quantity = 1]): OrderLine => {
      const menu = seedMenus.find((item) => item.id === menuId);
      if (!menu) {
        throw new Error("既定データの品目を見つけられませんでした。");
      }
      return { menuId, name: menu.name, unitPrice: menu.price, quantity };
    });
    return {
      date,
      personId: entry.personId,
      lines,
      note: entry.note ?? "",
      paid: entry.paid ?? false,
      updatedAt,
    };
  });
}

export function createSeed(now: Date): AppData {
  const today = japanDate(now);
  const yesterday = addDays(today, -1);
  const twoDaysAgo = addDays(today, -2);
  const fourDaysAgo = addDays(today, -4);

  return {
    version: 1,
    officeName: "（架空）東口オフィス",
    shopName: "（架空）ひなた弁当",
    defaultCutoff: "10:30",
    people: [
      { id: "yamada", name: "山田", active: true },
      { id: "sato", name: "受付の佐藤", active: true },
      { id: "suzuki", name: "鈴木", active: true },
      { id: "tanaka", name: "田中", active: true },
      { id: "ito", name: "伊藤", active: true },
      { id: "kobayashi", name: "小林", active: true },
      { id: "mori", name: "森", active: true },
    ],
    menus: seedMenus.map((menu) => ({ ...menu })),
    orders: [
      ...makeOrders(today, todayOrders, now),
      ...makeOrders(yesterday, yesterdayOrders, now),
      ...makeOrders(twoDaysAgo, twoDaysAgoOrders, now),
      ...makeOrders(fourDaysAgo, fourDaysAgoOrders, now),
    ],
    days: [
      { date: yesterday, cutoff: "10:00", reopened: false },
      { date: fourDaysAgo, cutoff: "10:15", reopened: false },
    ],
  };
}
