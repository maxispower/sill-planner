import type { Money, Budget } from "../db/db";
export const categories = [
  "Food",
  "Home",
  "Travel",
  "Shopping",
  "Health",
  "Leisure",
  "Bills",
  "Salary",
  "Other",
];
export function categoryFor(note: string) {
  const rules = [
    /\b(groceries|lunch|dinner|food|coffee|tea|breakfast|restaurant)\b/i,
    /\b(rent|home|furniture)\b/i,
    /\b(bus|taxi|fuel|train|flight|uber|petrol)\b/i,
    /\b(clothes|shoes|shopping)\b/i,
    /\b(gym|health|doctor|medicine)\b/i,
    /\b(movie|tickets|games|books)\b/i,
    /\b(electricity|internet|bill|phone)\b/i,
    /\b(salary|paycheck)\b/i,
  ];
  return categories[rules.findIndex((re) => re.test(note))] ?? "Other";
}
export function ledger(month: string, entries: Money[], budgets: Budget[]) {
  const rows = entries
    .filter((r) => !r.deletedAt && r.date.startsWith(month + "-"))
    .sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt - a.updatedAt);
  const limits = new Map(
    budgets
      .filter((b) => !b.deletedAt && b.month === month)
      .map((b) => [b.category, Math.round(b.limit * 100)]),
  );
  let income = 0,
    spent = 0;
  const amounts = new Map<string, number>();
  for (const r of rows) {
    const n = Math.round(r.amount * 100);
    if (r.type === "in") income += n;
    else {
      spent += n;
      amounts.set(r.category, (amounts.get(r.category) ?? 0) + n);
    }
  }
  const cap = limits.get("Total");
  const breakdown = categories
    .map((category) => ({
      category,
      used: amounts.get(category) ?? 0,
      limit: limits.get(category),
    }))
    .filter((b) => b.used || b.limit)
    .sort((a, b) => b.used - a.used);
  return {
    rows,
    spent,
    income,
    net: income - spent,
    cap,
    left: cap === undefined ? undefined : cap - spent,
    breakdown,
  };
}
