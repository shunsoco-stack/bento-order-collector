import type { AppData, Order, OrderLine, Person } from "./types.ts";

type ItemTotal = Omit<OrderLine, "unitPrice"> & {
  unitPrice: number | null;
  amount: number;
};

export function orderAmount(order: Order): number {
  return order.lines.reduce((total, line) => total + line.unitPrice * line.quantity, 0);
}

export function itemTotals(orders: Order[]): {
  items: ItemTotal[];
  quantity: number;
  amount: number;
} {
  const byItem = new Map<string, { total: ItemTotal; updatedAt: string }>();
  let quantity = 0;
  let amount = 0;

  for (const order of orders) {
    for (const line of order.lines) {
      const lineAmount = line.unitPrice * line.quantity;
      const item = byItem.get(line.menuId);

      if (item) {
        item.total.quantity += line.quantity;
        item.total.amount += lineAmount;
        if (item.total.unitPrice !== line.unitPrice) {
          item.total.unitPrice = null;
        }
        if (order.updatedAt > item.updatedAt) {
          item.total.name = line.name;
          item.updatedAt = order.updatedAt;
        }
      } else {
        byItem.set(line.menuId, {
          total: { ...line, amount: lineAmount },
          updatedAt: order.updatedAt,
        });
      }
      quantity += line.quantity;
      amount += lineAmount;
    }
  }

  return { items: Array.from(byItem.values(), ({ total }) => total), quantity, amount };
}

export function missingPeople(data: AppData, date: string): Person[] {
  const submitted = new Set(
    data.orders.filter((order) => order.date === date).map((order) => order.personId),
  );
  return data.people.filter((person) => person.active && !submitted.has(person.id));
}

export function unpaidSummary(orders: Order[]): {
  orders: Order[];
  peopleCount: number;
  amount: number;
} {
  const unpaid = orders.filter((order) => !order.paid);
  unpaid.sort((left, right) => left.date.localeCompare(right.date));
  return {
    orders: unpaid,
    peopleCount: new Set(unpaid.map((order) => order.personId)).size,
    amount: unpaid.reduce((total, order) => total + orderAmount(order), 0),
  };
}

export function groupOrdersByDate(orders: Order[]): Map<string, Order[]> {
  const byDate = new Map<string, Order[]>();
  for (const order of orders) {
    const day = byDate.get(order.date);
    if (day) {
      day.push(order);
    } else {
      byDate.set(order.date, [order]);
    }
  }
  return byDate;
}
