import { test } from "node:test";
import assert from "node:assert/strict";
import { quote, defaults, blank } from "./src/model.js";
const calc = (state) => quote({ ...blank, ...state }, defaults);
test("Four through six hours in half-hour increments", () => {
  for (const [kind, totals] of Object.entries({
    dj: [2000, 2150, 2300, 2450, 2600],
    piano: [2500, 2650, 2800, 2950, 3100],
    both: [4000, 4250, 4500, 4750, 5000],
  })) {
    totals.forEach((total, i) => {
      const hours = 4 + i / 2;
      const actual = calc({ kind, hours });
      assert.equal(actual.total, total);
      assert.equal(
        actual.schedule.reduce((t, s) => t + s.duration, 0),
        hours * 60,
      );
    });
  }
});
test("Piano fees are per new song, DJ requests are free", () => {
  const songs = { requests: true, count: 2, djList: "first dance" };
  assert.equal(calc({ ...songs, kind: "dj" }).total, 2300);
  assert.equal(calc({ ...songs, kind: "both" }).total, 4700);
  assert.equal(calc({ ...songs, kind: "piano" }).total, 3000);
  assert.equal(calc({ ...songs, requests: false, kind: "piano" }).total, 2800);
});
test("Capped total and included services", () => {
  const q = calc({
    hours: 6,
    requests: true,
    count: 2,
    fee: true,
    amount: 100,
  });
  assert.equal(q.total, 5000);
  assert.equal(q.rows.at(-1)[1], -300);
  assert.ok(q.included.includes("2 new piano arrangements"));
  assert.equal(q.schedule.at(-1).end, "10:00 PM");
});
