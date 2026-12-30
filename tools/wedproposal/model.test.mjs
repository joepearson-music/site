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

import { agreement, terms } from "./src/agreement.js";
const contract = (s) =>
  agreement({ ...blank, ...terms, ...s }, { ...defaults, deposit: 20 });
test("Use 40% even on a legacy draft, round to cents and credit the deposit", () => {
  const sample = contract({ date: "2027-09-18" });
  assert.equal(sample.deposit, 1800);
  assert.equal(sample.balance, 2700);
  assert.equal(sample.due, "September 11, 2027");
  const cap = contract({ hours: 6, requests: true, count: 2 });
  assert.equal(cap.deposit, 2000);
  assert.equal(cap.balance, 3000);
  assert.match(cap.clauses[0][1][0], /separate written agreement/);
  assert.match(cap.clauses[4][1][0], /60 or fewer calendar days/);
  assert.match(
    cap.clauses[4][1][0],
    /100% of the fee \(\$5,000\), including the deposit/,
  );
  assert.match(cap.clauses[4][1][1], /3 months/);
});
test("Calculate calendar dates across a year boundary, leap day and midnight", () => {
  assert.equal(contract({ date: "2028-01-02" }).due, "December 26, 2027");
  assert.equal(contract({ date: "2028-03-07" }).due, "February 29, 2028");
  assert.equal(
    contract({ start: "00:30" }).access,
    "11:00 PM on the preceding day",
  );
  assert.match(contract({ start: "20:00" }).service, /next day/);
});
test("Changing service removes inactive rider content", () => {
  const state = {
    sets: "Two sets",
    djList: "First dance",
    requests: true,
    songs: "Piano repertoire",
  };
  assert.deepEqual(contract({ ...state, kind: "dj" }).extras, [
    ["DJ selections", "First dance"],
  ]);
  assert.deepEqual(contract({ ...state, kind: "piano" }).extras, [
    ["Piano sets and breaks", "Two sets"],
    ["Piano selections", "Piano repertoire"],
  ]);
});

test("DJ add-ons are independent, need venue Wi-Fi and respect the booking cap", () => {
  for (const kind of ["dj", "both", "piano"]) {
    for (const guestRequests of [false, true]) {
      for (const karaoke of [false, true]) {
        const input = { kind, guestRequests, karaoke };
        const q = contract(input);
        const count =
          kind === "piano" ? 0 : Number(guestRequests) + Number(karaoke);
        assert.equal(q.djExtras.length, count);
        assert.equal(q.total, contract({ kind }).total + 100 * count);
        assert.equal(q.deposit, q.total * 0.4);
        assert.equal(q.balance, q.total - q.deposit);
        assert.equal(q.clauses[1][1][0].includes("Wi-Fi"), count > 0);
        assert.equal(
          q.included.includes("live guest requests ($100)"),
          kind !== "piano" && guestRequests,
        );
        assert.equal(
          q.included.includes("karaoke ($100)"),
          kind !== "piano" && karaoke,
        );
        assert.equal(q.included.includes("Spotify"), kind !== "piano");
        assert.equal(q.included.includes("before the event"), kind !== "piano");
      }
    }
  }
  const q = contract({ hours: 6, guestRequests: true, karaoke: true });
  assert.equal(q.total, 5000);
  assert.equal(q.deposit, 2000);
  assert.deepEqual(q.rows.at(-1), ["Package cap", -200]);
});
test("Catering defaults to a hot meal and retains custom terms", () => {
  assert.match(contract({}).clauses[2][1][0], /hot meal/);
  assert.equal(
    contract({ catering: "Custom catering" }).clauses[2][1][0],
    "Custom catering",
  );
});
test("Each pair of piano slider settings preserves the booked time", () => {
  for (let ceremony = 0; ceremony <= 90; ceremony += 15) {
    for (let cocktail = 0; cocktail <= 120; cocktail += 15) {
      const q = calc({ kind: "piano", hours: 4, ceremony, cocktail });
      assert.equal(q.schedule.at(-1).duration, 240 - ceremony - cocktail);
      assert.equal(q.schedule.at(-1).end, "8:00 PM");
      assert.equal(q.total, 2500);
    }
  }
});
