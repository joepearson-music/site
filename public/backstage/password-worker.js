"use strict";

// Everything runs in a disposable worker. No inputs or results leave the browser.
const smallPrimes = [];
for (let p = 2; p < 1000; p++) {
  if (smallPrimes.every(q => p % q)) smallPrimes.push(p);
}

function randomBelow(limit) {
  const bits = (limit - 1n).toString(2).length;
  const bytes = new Uint8Array(Math.ceil(bits / 8));
  for (;;) {
    crypto.getRandomValues(bytes);
    bytes[0] &= 255 >>> (8 * bytes.length - bits);
    let x = 0n;
    for (const byte of bytes) x = (x << 8n) + BigInt(byte);
    if (x < limit) return x;
  }
}

function isPrime(n) {
  if (n < 2n) return false;
  for (const p of smallPrimes) {
    if (BigInt(p * p) > n) return true;
    if (n % BigInt(p) === 0n) return false;
  }
  // Miller–Rabin. First 12 prime bases suffice below 2^64.
  let d = n - 1n, s = 0;
  while (!(d & 1n)) { d >>= 1n; s++; }
  const deterministic = n < (1n << 64n);
  for (let round = 0; round < (deterministic ? 12 : 32); round++) {
    let base = deterministic ? BigInt(smallPrimes[round]) : 2n + randomBelow(n - 3n);
    let x = 1n;
    for (let e = d; e; e >>= 1n) {
      if (e & 1n) x = x * base % n;
      base = base * base % n;
    }
    if (x === 1n || x === n - 1n) continue;
    for (let j = 1; j < s && x !== n - 1n; j++) x = x * x % n;
    if (x !== n - 1n) return false;
  }
  return true;
}

function randomPrime(digits) {
  if (digits === 1) return [2n, 3n, 5n, 7n][Number(randomBelow(4n))];
  const low = 10n ** BigInt(digits - 1);
  for (;;) {
    const candidate = low + 1n + 2n * randomBelow(9n * low / 2n);
    if (isPrime(candidate)) return candidate;
  }
}

// Invert the logarithmic integral for a starting position. Refine by exact
// counting in the supported range. Keep the full index when scaling big integers.
function estimate(index) {
  const n = Number(index);
  const log = Math.log(n);
  let ratio = log + Math.log(log) - 1;
  for (let step = 0; step < 4; step++) {
    const t = Math.log(n * ratio);
    let li = Math.log(t) + 0.5772156649015329, term = 1;
    for (let k = 1; k < 3 * t + 40; k++) {
      term *= t / k;
      li += term / k;
    }
    ratio += (1 - li / n) * t;
  }
  return index * BigInt(Math.round(ratio * 1e13)) / 10000000000000n;
}

function primeTable(limit) {
  const counts = new Uint32Array(limit + 1);
  const primes = [];
  for (let p = 2; p <= limit; p++) {
    if (!counts[p]) {
      primes.push(p);
      for (let j = p * p; j <= limit; j += p) counts[j] = 1;
    }
    counts[p] = primes.length;
  }
  return { counts, primes };
}

// Lehmer's prime-counting formula. All intermediate integers here fit in
// Number.MAX_SAFE_INTEGER. phi(x,a) counts integers <= x free of the first a primes.
function primeCounter({ counts, primes }) {
  const width = 32768;
  const rows = [Uint16Array.from({ length: width }, (_, i) => i)];
  for (let i = 0; i < 80; i++) {
    const prev = rows[i], row = new Uint16Array(width);
    for (let j = 0; j < width; j++) row[j] = prev[j] - prev[Math.floor(j / primes[i])];
    rows.push(row);
  }
  function phi(x, a) {
    if (!a) return x;
    if (x < width && a < rows.length) return rows[a][x];
    if (x < counts.length && x < primes[a] ** 2) return Math.max(1, counts[x] - a + 1);
    return phi(x, a - 1) - phi(Math.floor(x / primes[a - 1]), a - 1);
  }
  function pi(x) {
    if (x < counts.length) return counts[x];
    const a = counts[Math.floor(Math.sqrt(Math.sqrt(x)))];
    const b = counts[Math.floor(Math.sqrt(x))];
    let cube = Math.floor(Math.cbrt(x));
    if ((cube + 1) ** 3 <= x) cube++;
    if (cube ** 3 > x) cube--;
    const c = counts[cube];
    let total = phi(x, a) + (b + a - 2) * (b - a + 1) / 2;
    for (let i = a; i < b; i++) {
      const w = Math.floor(x / primes[i]);
      total -= pi(w);
      if (i < c) {
        const end = counts[Math.floor(Math.sqrt(w))];
        for (let j = i; j < end; j++) total -= pi(Math.floor(w / primes[j])) - j;
      }
    }
    return total;
  }
  return pi;
}

function makeLookup(digits) {
  if (digits > 11) return index => {
    let p = estimate(index) | 1n;
    while (!isPrime(p)) p += 2n;
    return p;
  };
  const table = primeTable(digits <= 5 ? [0, 20, 550, 8000, 105000, 1300000][digits] : 2500000);
  let pi;
  return index => {
    const n = Number(index);
    if (n <= table.primes.length) return BigInt(table.primes[n - 1]);
    if (!pi) pi = primeCounter(table);
    const start = Number(estimate(index));
    let rank = pi(start);
    const step = rank < n ? 1 : -1;
    // Sieve outwards in blocks. In reverse, include start itself if prime.
    const size = 65536;
    let lo = step > 0 ? start + 1 : start - size + 1;
    const composite = new Uint8Array(size);
    for (;; lo += step * size) {
      composite.fill(0);
      for (const p of table.primes) {
        if (p * p >= lo + size) break;
        for (let k = Math.max(p * p, Math.ceil(lo / p) * p) - lo; k < size; k += p)
          composite[k] = 1;
      }
      for (let i = step > 0 ? 0 : size - 1; i >= 0 && i < size; i += step) {
        if (composite[i]) continue;
        if (step > 0) rank++;
        if (rank === n) return BigInt(lo + i);
        if (step < 0) rank--;
      }
    }
  };
}

self.onmessage = ({ data: { digits, previous } }) => {
  if (!Number.isInteger(digits) || digits < 1 || digits > 100) throw Error("Invalid digit count");
  const lookup = makeLookup(digits);
  for (;;) {
    const a = randomPrime(digits), b = randomPrime(digits);
    if (a === b) continue;
    const x = lookup(a), y = lookup(b);
    if (x === y) continue;
    const result = ((x * y) ** 2n).toString();
    if (result === previous) continue;
    self.postMessage({ a: String(a), b: String(b), result, exact: digits <= 11 });
    return;
  }
};
