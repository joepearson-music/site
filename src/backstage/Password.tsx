import React, { useEffect, useRef, useState } from "react";
import { prepareMargins } from "../layout/graphics";
import "../layout/Portfolio.css";
import "./Password.css";

type Roll = { a: string; b: string; result: string; exact: boolean };

function Copy({ value }: { value: string }) {
  const [label, setLabel] = useState("Copy");
  useEffect(() => {
    if (label === "Copy") return;
    const timer = window.setTimeout(() => setLabel("Copy"), 2200);
    return () => window.clearTimeout(timer);
  }, [label]);
  return <button type="button" disabled={!value} onClick={async () => {
    try {
      await navigator.clipboard.writeText(value);
      setLabel("Copied");
    } catch {
      setLabel("Select to copy");
    }
  }}>
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="8" y="8" width="12" height="13" rx="1.5" />
      <path d="M15 5V3H3v13h2" />
    </svg>
    <span aria-live="polite">{label}</span>
  </button>;
}

// Encode the square as an unsigned big-endian integer. Even a 410-digit
// result fits RSA-2048 OAEP with SHA-256 in this representation.
async function encryptSquare(pem: string, result: string) {
  const match = pem.trim().match(/^-----BEGIN PUBLIC KEY-----([A-Za-z0-9+/=\s]+)-----END PUBLIC KEY-----$/);
  if (!match) throw Error("Expected SPKI public key");
  const der = Uint8Array.from(atob(match[1].replace(/\s/g, "")), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("spki", der, { name: "RSA-OAEP", hash: "SHA-256" }, false, ["encrypt"]);
  if ((key.algorithm as RsaKeyAlgorithm).modulusLength < 2048) throw Error("Key too short");
  const hex = BigInt(result).toString(16);
  const bytes = (hex.length % 2 ? "0" + hex : hex).match(/../g)!;
  const encrypted = await crypto.subtle.encrypt({ name: "RSA-OAEP" }, key, Uint8Array.from(bytes, b => parseInt(b, 16)));
  return btoa(Array.from(new Uint8Array(encrypted), b => String.fromCharCode(b)).join(""));
}

function Encryption({ result }: { result: string }) {
  const [pem, setPem] = useState("");
  const [cipher, setCipher] = useState("");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  async function encrypt() {
    setBusy(true);
    setError(false);
    setCipher("");
    try { setCipher(await encryptSquare(pem, result)); }
    catch { setError(true); }
    finally { setBusy(false); }
  }
  return <details>
    <summary>Encrypt with RSA</summary>
    <p>Paste a recipient’s public key (SPKI, 2048 bits or more). Only the matching private key can decrypt the output.</p>
    <textarea aria-label="RSA public key" placeholder="-----BEGIN PUBLIC KEY-----" rows={4}
      spellCheck={false} value={pem} disabled={busy}
      onChange={e => { setPem(e.target.value); setCipher(""); setError(false); }} />
    <button type="button" disabled={!pem.trim() || busy} onClick={encrypt}>Encrypt result</button>
    {error && <p role="alert">Couldn’t encrypt. Check the public key and its format.</p>}
    {cipher && <>
      <p>Base64 · RSA-OAEP / SHA-256 · unsigned big-endian integer</p>
      <code>{cipher}</code>
      <Copy key={cipher} value={cipher} />
    </>}
  </details>;
}

export default function Password() {
  const art = useRef<HTMLDivElement>(null);
  const previous = useRef("");
  const [digits, setDigits] = useState(5);
  const [turn, setTurn] = useState(0);
  const [roll, setRoll] = useState<Roll | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const title = document.title;
    document.title = "Password | Joe Pearson";
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.append(meta);
    let active = true;
    let dispose: (() => void) | undefined;
    prepareMargins({ title: "Password", path: "/backstage/password", topic: "education" })
      .then(mount => { if (active && art.current) dispose = mount(art.current); })
      .catch(() => { /* The artwork is decorative. */ });
    return () => { active = false; dispose?.(); meta.remove(); document.title = title; };
  }, []);

  useEffect(() => {
    let worker: Worker | undefined;
    let active = true;
    function fail() {
      worker?.terminate();
      if (active) setFailed(true);
    }
    const timer = window.setTimeout(() => {
      try {
        worker = new Worker("/backstage/password-worker.js");
        worker.onerror = fail;
        worker.onmessage = ({ data }: MessageEvent<Roll>) => {
          worker?.terminate();
          if (!active) return;
          previous.current = data.result;
          setRoll(data);
        };
        worker.postMessage({ digits, previous: previous.current });
      } catch { fail(); }
    }, 100);
    return () => { active = false; window.clearTimeout(timer); worker?.terminate(); };
  }, [digits, turn]);

  function generate(next: number) {
    setRoll(null);
    setFailed(false);
    setDigits(next);
    setTurn(t => t + 1);
  }

  const result = roll?.result || "";
  return <div className="portfolio password-page">
    <div className="portfolio-art" ref={art} aria-hidden="true">
      <div data-side="left" /><div data-side="right" />
    </div>
    <main>
      <header>
        <div>
          <a href="/backstage">← Backstage</a>
          <h1>Password</h1>
        </div>
        <svg className="password-seal" viewBox="-55 -55 110 110" aria-hidden="true">
          {Array.from({ length: 36 }, (_, i) =>
            <ellipse key={i} rx="49" ry="21" transform={`rotate(${i * 5})`} />)}
        </svg>
      </header>
      <div className="password-row">
        <label htmlFor="prime-digits">Digits per prime</label>
        <strong>{digits}</strong>
      </div>
      <input id="prime-digits" type="range" min="1" max="100" step="1" value={digits}
        onChange={e => generate(e.target.valueAsNumber)} />
      <div className="password-scale" aria-hidden="true"><span>1</span><span>100</span></div>
      <dl>
        <div><dt>Prime A</dt><dd>{roll?.a || "—"}</dd></div>
        <div><dt>Prime B</dt><dd>{roll?.b || "—"}</dd></div>
      </dl>
      <section aria-label="Squared product" aria-busy={!roll && !failed}>
        <div className="password-row">
          <h2>{roll && !roll.exact ? "Estimated result" : "Result"}</h2>
          {result && <span>{result.length} digits</span>}
        </div>
        <output className={result.length > 60 ? "long" : ""}>
          {failed ? "Generation failed. Try rerolling." : result || "Calculating…"}
        </output>
        {roll && !roll.exact && <p>Above 11 digits, the generator uses primes near the estimated positions. The result squares their product. Their exact ranks are unknown.</p>}
      </section>
      <div className="password-actions">
        <button type="button" onClick={() => generate(digits)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10a8 8 0 1 0-1 6M20 4v6h-6" /></svg>
          Reroll
        </button>
        <Copy key={result} value={result} />
      </div>
      <footer>
        {roll?.exact && <p>The primes at positions A and B are superprimes. Count 2 as the first prime, multiply the two superprimes, then square the product.</p>}
        {roll && !roll.exact && <p>Large numbers are checked with a probabilistic primality test.</p>}
        <p>For experiments only. Anyone with A and B can reproduce the number.</p>
        {result && <Encryption key={result} result={result} />}
      </footer>
    </main>
  </div>;
}
