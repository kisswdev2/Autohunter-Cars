import test from "node:test";
import assert from "node:assert/strict";
import { estimate, cars } from "./app/model.ts";
test("VAT on fee only", () =>
  assert.deepEqual(estimate(4000, 6000, 4600), {
    total: 4600,
    fees: 500,
    tax: 100,
    saving: 1400,
    max: 4000,
  }));
test("hammer VAT and costs", () =>
  assert.equal(estimate(4000, 6000, 5500, 12.5, 20, true, 100).max, 4000));
test("all demo bid limits respect budget", () => {
  for (const c of cars) {
    const { max } = estimate(c.bid, c.value);
    assert.ok(
      estimate(max, c.value).total <= 10000 &&
        estimate(max + 1, c.value).total > 10000,
    );
  }
});
