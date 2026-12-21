import assert from "node:assert/strict";
import test from "node:test";
import { calculate } from "../src/models/loyalty.ts";

const purchase = { balance: 10, bill: 4005, spent: 5, rate: 1000 };
test("each point covers one MMK and only the amount paid earns points", () => {
  assert.deepEqual(calculate(purchase), { paid: 4000, earned: 4, closing: 9 });
});
test("earn-only purchases round down at the configured rate", () => {
  assert.deepEqual(calculate({ ...purchase, bill: 999, spent: 0, rate: 500 }), {
    paid: 999,
    earned: 1,
    closing: 11,
  });
});
test("points may cover the full purchase", () => {
  assert.deepEqual(calculate({ ...purchase, bill: 5 }), {
    paid: 0,
    earned: 0,
    closing: 5,
  });
});
test("reject invalid purchases and unsafe balances", () => {
  for (const change of [
    { spent: 11 },
    { bill: 4 },
    { spent: -1 },
    { spent: 1.5 },
    { bill: 0 },
    { bill: 5.2 },
    { rate: 0 },
    { rate: 1.1 },
    { balance: Number.MAX_SAFE_INTEGER, spent: 0 },
  ]) {
    assert.equal(
      calculate({ ...purchase, ...change }),
      null,
      JSON.stringify(change),
    );
  }
});
