import React, { useEffect, useRef, useState } from "react";

// Web MIDI is optional. Request access only on a deliberate click, without
// system-exclusive messages. An input chord stays on the page after release.
interface Port {
  id: string;
  state: string;
  onmidimessage: ((event: { data: Uint8Array }) => void) | null;
}
interface Access {
  inputs: { forEach: (fn: (port: Port) => void) => void };
  onstatechange: (() => void) | null;
}
export default function MidiInput({ onInput }: { onInput: (held: number[], midi: number) => void }) {
  const [access, setAccess] = useState<Access | null>(null);
  const [status, setStatus] = useState("");
  const [pending, setPending] = useState(false);
  const receive = useRef(onInput);
  useEffect(() => {
    receive.current = onInput;
  }, [onInput]);
  useEffect(() => {
    if (!access) return;
    const held = new Map<string, number>();
    const connected = new Set<Port>();
    const detach = () => {
      connected.forEach((port) => {
        port.onmidimessage = null;
      });
      connected.clear();
      held.clear();
    };
    function bind() {
      detach();
      access?.inputs.forEach((port) => {
        if (port.state !== "connected") return;
        connected.add(port);
        port.onmidimessage = ({ data }) => {
          const [status, midi, velocity] = Array.from(data);
          const type = status & 240;
          const key = port.id + "/" + (status & 15) + "/" + midi;
          if (type === 144 && velocity > 0) {
            held.set(key, midi);
            receive.current(Array.from(new Set(Array.from(held.values()))), midi);
          } else if (type === 128 || type === 144) {
            held.delete(key);
          } else if (type === 176 && (midi === 120 || midi === 123)) held.clear();
        };
      });
      setStatus(connected.size ? "" : "Waiting for a MIDI keyboard");
    }
    bind();
    access.onstatechange = bind;
    return () => {
      access.onstatechange = null;
      detach();
    };
  }, [access]);
  async function toggle() {
    setStatus("");
    if (access) {
      setAccess(null);
      return;
    }
    const nav = navigator as unknown as { requestMIDIAccess?: () => Promise<Access> };
    if (!nav.requestMIDIAccess) {
      setStatus("MIDI input is unavailable in this browser.");
      return;
    }
    setPending(true);
    try {
      setAccess(await nav.requestMIDIAccess());
    } catch {
      setStatus("MIDI permission was declined or unavailable.");
    } finally {
      setPending(false);
    }
  }
  return (
    <>
      <button
        type="button"
        className="th-midi"
        aria-pressed={!!access}
        disabled={pending}
        onClick={toggle}
        title="Use a MIDI keyboard"
      >
        <svg
          width="17"
          height="15"
          viewBox="0 0 20 16"
          fill="none"
          stroke="currentColor"
          aria-hidden="true"
        >
          <rect x="1" y="1" width="18" height="14" rx="1.8" />
          <path d="M7 8v7m6-7v7" />
          <path d="M7 1v8m6-8v8" strokeWidth="3" />
        </svg>
        {pending ? "Connecting…" : access ? "MIDI on" : "MIDI in"}
      </button>
      {status && <small role="status">{status}</small>}
    </>
  );
}
