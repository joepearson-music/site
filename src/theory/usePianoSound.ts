import { useEffect, useRef, useState } from "react";
import { midiToFrequency } from "../backstage/components/fingerboardModel";

type Voice = { gain: GainNode; oscillators: OscillatorNode[] };
export type Tone = "piano" | "sine";

// Give the keyboard continuous voices, independent of the fixed-length
// previews on the staff. Upper partials decay faster than the fundamental.
export default function usePianoSound() {
  const context = useRef<AudioContext>();
  const voices = useRef(new Map<number, Voice>());
  const [error, setError] = useState("");
  useEffect(() => {
    const current = voices.current;
    return () => {
      current.clear();
      if (context.current) void context.current.close().catch(() => {});
      context.current = undefined;
    };
  }, []);

  function start() {
    try {
      const Audio =
        window.AudioContext ||
        (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      const ctx = context.current ?? new Audio();
      context.current = ctx;
      if (ctx.state === "suspended")
        void ctx.resume().catch(() => setError("Tap the keyboard to enable audio."));
      setError("");
      return ctx;
    } catch {
      setError("Audio is unavailable in this browser.");
    }
  }
  function release(midi: number, fast = false) {
    const voice = voices.current.get(midi);
    if (!voice) return;
    voices.current.delete(midi);
    const now = voice.gain.context.currentTime;
    voice.gain.gain.setTargetAtTime(0, now, fast ? 0.007 : 0.045);
    voice.oscillators.forEach((o) => o.stop(now + (fast ? 0.045 : 0.28)));
  }
  function attack(midi: number, tone: Tone, velocity = 96) {
    const ctx = start();
    if (!ctx) return;
    release(midi, true);
    const frequency = midiToFrequency(midi);
    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.value = 0.125 * Math.sqrt(velocity / 127);
    gain.connect(ctx.destination);
    const levels = tone === "sine" ? [1] : [1, 0.43, 0.23, 0.1, 0.06, 0.025];
    const oscillators: OscillatorNode[] = [];
    levels.forEach((level, i) => {
      const hz = frequency * (i + 1) * (1 + 0.00015 * i * i);
      if (hz > ctx.sampleRate * 0.48) return;
      const osc = ctx.createOscillator();
      const partial = ctx.createGain();
      osc.frequency.setValueAtTime(hz, now);
      partial.gain.setValueAtTime(0, now);
      partial.gain.linearRampToValueAtTime(level, now + 0.008);
      if (tone === "piano") {
        const decay = Math.max(0.22, 2.5 * Math.sqrt(220 / frequency)) / (1 + 0.8 * i);
        partial.gain.setTargetAtTime(0.00001, now + 0.009, decay);
      }
      osc.connect(partial);
      partial.connect(gain);
      osc.onended = () => {
        osc.disconnect();
        partial.disconnect();
      };
      osc.start(now);
      oscillators.push(osc);
    });
    voices.current.set(midi, { gain, oscillators });
  }
  function silence() {
    voices.current.forEach((_, midi) => release(midi, true));
  }
  return { start, attack, release, silence, error };
}
