const date = "2026-12-01";
const previousDate = "2026-11-30";
const beforeCutoff = new Date("2026-12-01T01:29:00.000Z");
const atCutoff = new Date("2026-12-01T01:30:00.000Z");

function fixture() {
  return {
    version: 1,
    officeName: "（架空）試験オフィス",
    shopName: "（架空）試験弁当",
    defaultCutoff: "10:30",
    people: [
      { id: "p1", name: "山田", active: true },
      { id: "p2", name: "受付の佐藤", active: true },
      { id: "p3", name: "鈴木", active: true },
      { id: "p4", name: "田中", active: false },
    ],
    menus: [
      { id: "m1", name: "鶏そぼろ弁当", category: "bento", price: 650, active: true },
      { id: "m2", name: "みそ汁", category: "side", price: 120, active: true },
      { id: "m3", name: "春野菜弁当", category: "bento", price: 700, active: false },
    ],
    orders: [
      {
        date,
        personId: "p1",
        lines: [
          { menuId: "m1", name: "鶏そぼろ弁当", unitPrice: 650, quantity: 1 },
          { menuId: "m2", name: "みそ汁", unitPrice: 120, quantity: 2 },
        ],
        note: "ごはん少なめ",
        paid: false,
        updatedAt: "2026-12-01T00:10:00.000Z",
      },
      {
        date,
        personId: "p2",
        lines: [{ menuId: "m1", name: "鶏そぼろ弁当", unitPrice: 650, quantity: 2 }],
        note: "",
        paid: true,
        updatedAt: "2026-12-01T00:14:00.000Z",
      },
      {
        date: previousDate,
        personId: "p1",
        lines: [{ menuId: "m3", name: "春野菜弁当", unitPrice: 700, quantity: 1 }],
        note: "",
        paid: false,
        updatedAt: "2026-11-30T00:02:00.000Z",
      },
      {
        date: previousDate,
        personId: "p3",
        lines: [{ menuId: "m2", name: "みそ汁", unitPrice: 120, quantity: 1 }],
        note: "",
        paid: false,
        updatedAt: "2026-11-30T01:00:00.000Z",
      },
    ],
    days: [{ date: previousDate, cutoff: "10:00", reopened: false }],
  };
}

function draft(fields = {}) {
  return {
    date,
    personId: "p3",
    lines: [{ menuId: "m1", quantity: 1 }],
    note: "",
    ...fields,
  };
}

function memoryStorage(initial = null) {
  let raw = initial;
  let writes = 0;

  return {
    getItem() {
      return raw;
    },
    setItem(key, value) {
      if (key !== "boc:v1") throw new Error(`Unexpected storage key ${key}`);
      raw = value;
      writes += 1;
    },
    get writes() {
      return writes;
    },
  };
}

export { date, previousDate, beforeCutoff, atCutoff, fixture, draft, memoryStorage };
