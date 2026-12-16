// Run with node --test scripts/test-password.cjs (Node 22+).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const { webcrypto } = require("node:crypto");
const code = fs.readFileSync(require.resolve("../public/backstage/password-worker.js"), "utf8");
const self = {};
const context = vm.createContext({ self, crypto: webcrypto });
vm.runInContext(code, context);

test("one-based prime positions and exact counting past the sieve", () => {
  const lookup = context.makeLookup(11);
  for (const [index, prime] of [
    [2, 3], [3, 5], [5, 11], [7, 17], [100000, 1299709],
    [1000000, 15485863], [10000000, 179424673], [1000000000, 22801763489],
    [10000000000, 252097800623],
  ]) assert.equal(lookup(BigInt(index)), BigInt(prime));
});

test("one-digit rerolls use distinct primes and change the square", () => {
  const at = { 2: 3, 3: 5, 5: 11, 7: 17 };
  let previous;
  self.postMessage = ({ a, b, result, exact }) => {
    assert.equal(exact, true);
    assert.notEqual(a, b);
    assert.notEqual(result, previous);
    assert.equal(result, String((at[a] * at[b]) ** 2));
    previous = result;
  };
  for (let i = 0; i < 12; i++) self.onmessage({ data: { digits: 1, previous } });
});

test("larger lookups mark estimates and keep the complete square", () => {
  self.postMessage = ({ a, b, result, exact }) => {
    assert.equal(exact, false);
    assert.equal(a.length, 100);
    assert.equal(b.length, 100);
    assert.notEqual(a, b);
    const lookup = context.makeLookup(100);
    assert.equal(result, String((lookup(BigInt(a)) * lookup(BigInt(b))) ** 2n));
  };
  self.onmessage({ data: { digits: 100 } });
});
