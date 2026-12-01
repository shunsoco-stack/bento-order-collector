export const MAX_NAME_LENGTH = 60;
export const MAX_NOTE_LENGTH = 80;
export const MAX_PRICE = 1_000_000;
export const MAX_QUANTITY = 99;
export const MAX_ID_LENGTH = 80;

export function isId(value: string): boolean {
  return value.length > 0 && value.length <= MAX_ID_LENGTH && !/[^A-Za-z0-9_-]/.test(value);
}

export type Person = {
  id: string;
  name: string;
  active: boolean;
};

export type MenuCategory = "bento" | "side";

export type MenuItem = {
  id: string;
  name: string;
  category: MenuCategory;
  price: number;
  active: boolean;
};

export type OrderLine = {
  menuId: string;
  name: string;
  unitPrice: number;
  quantity: number;
};

export type Order = {
  date: string;
  personId: string;
  lines: OrderLine[];
  note: string;
  paid: boolean;
  updatedAt: string;
};

export type DaySettings = {
  date: string;
  cutoff: string;
  reopened: boolean;
};

export type AppData = {
  version: 1;
  officeName: string;
  shopName: string;
  defaultCutoff: string;
  people: Person[];
  menus: MenuItem[];
  orders: Order[];
  days: DaySettings[];
};
