import assert from "node:assert/strict";
import { growth } from "../src/lib/growth.ts";
const h = {
  createdAt: new Date(2026, 0, 1).getTime(),
  days: [0, 1, 2, 3, 4, 5, 6],
  target: 2,
};
const date = (i) => "2026-01-" + String(i).padStart(2, "0");
const rows = new Map(Array.from({ length: 30 }, (_, i) => [date(i + 1), 2]));
const test = () => growth(h, date(30), rows);
assert.deepEqual(test(), {
  streak: 30,
  best: 30,
  bank: 3,
  stage: 5,
  droop: false,
});
rows.set(date(8), 1);
assert.equal(test().streak, 29);
assert.equal(test().bank, 3);
for (let i = 9; i <= 15; i++) rows.delete(date(i));
assert.deepEqual(growth(h, date(16), new Map([...rows].slice(0, 8))), {
  streak: 0,
  best: 7,
  bank: 0,
  stage: 2,
  droop: true,
});
assert.equal(test().streak, 15);
assert.equal(growth({ ...h, days: [4] }, date(30), rows).streak, 2);
