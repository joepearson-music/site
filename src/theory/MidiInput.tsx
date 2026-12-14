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
export default function MidiInput({ onInput }: { onInput: (held: number[], down?: number) => void }) {
  const [access, setAccess] = useState<Access | null>(null);
  const [status, setStatus] = useState("");
  const [pending, setPending] = useState(false);
  const receive = useRef(onInput);
  useEffect(() => {
    receive.current = onInput;
  }, [onInput]);
  useEffect(() => {
    if (!access) return;
    // Keep ownership per port and channel. Releasing one of two unisons,
    // or connecting another device, must not extinguish the other voice.
    const connected = new Map<Port, Map<number, number>>();
    function notify(down?: number) {
      const notes = Array.from(connected.values()).flatMap((channel) => Array.from(channel.values()));
      receive.current(Array.from(new Set(notes)), down);
    }
    function bind() {
      const current = new Set<Port>();
      access?.inputs.forEach((port) => {
        if (port.state !== "connected") return;
        current.add(port);
        if (connected.has(port)) return;
        const held = new Map<number, number>();
        connected.set(port, held);
        port.onmidimessage = ({ data }) => {
          const [status, midi, velocity] = Array.from(data);
          const type = status & 240;
          const channel = status & 15;
          const key = 128 * channel + midi;
          if (type === 144 && velocity > 0) {
            held.set(key, midi);
            notify(midi);
          } else if (type === 128 || type === 144) {
            if (held.delete(key)) notify();
          } else if (type === 176 && (midi === 120 || midi === 123)) {
            held.forEach((_, id) => {
              if (Math.floor(id / 128) === channel) held.delete(id);
            });
            notify();
          }
        };
      });
      connected.forEach((_, port) => {
        if (current.has(port)) return;
        port.onmidimessage = null;
        connected.delete(port);
        notify();
      });
      setStatus(connected.size ? "" : "Waiting for a MIDI keyboard");
    }
    bind();
    access.onstatechange = bind;
    return () => {
      access.onstatechange = null;
      connected.forEach((_, port) => {
        port.onmidimessage = null;
      });
      connected.clear();
      notify();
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
        <svg width="17" height="15" viewBox="0 0 20 16" fill="none" stroke="currentColor" aria-hidden="true">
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
