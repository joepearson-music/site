import { useCallback, useEffect, useRef, useState } from "react";
import { midiToFrequency } from "./fingerboardModel";

type Voice = { oscillator: OscillatorNode; gain: GainNode; id: string; startedAt: number };
const NOTE_DURATION = 0.78;

/** Start audio only in response to a gesture. Each fingerboard owns its voices. */
export function useFingerboardAudio() {
  const contextRef = useRef<AudioContext | null>(null);
  const voicesRef = useRef(new Map<number, Voice>());
  const [sounding, setSounding] = useState<ReadonlySet<string>>(() => new Set());
  const [audioError, setAudioError] = useState("");

  useEffect(() => {
    const voices = voicesRef.current;
    return () => {
      voices.forEach(({ oscillator, gain }) => {
        oscillator.onended = null;
        oscillator.stop();
        oscillator.disconnect();
        gain.disconnect();
      });
      voices.clear();
      const context = contextRef.current;
      contextRef.current = null;
      if (context && context.state !== "closed") void context.close().catch(() => {});
    };
  }, []);

  const stopNotes = useCallback(() => {
    const now = contextRef.current?.currentTime ?? 0;
    voicesRef.current.forEach(({ oscillator, gain }) => {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0, now, 0.008);
      oscillator.stop(now + 0.04);
    });
  }, []);
  const releaseNote = useCallback((midi: number) => {
    const voice = voicesRef.current.get(midi);
    const context = contextRef.current;
    if (!voice || !context) return;
    // Even an assistive click that presses and releases in the same frame
    // should reach the end of the attack and be audible.
    const release = Math.max(context.currentTime, voice.startedAt + 0.04);
    voice.gain.gain.cancelScheduledValues(release);
    voice.gain.gain.setValueAtTime(0.12, release);
    voice.gain.gain.linearRampToValueAtTime(0, release + 0.045);
    voice.oscillator.stop(release + 0.045);
  }, []);

  // A null duration belongs to a physical key and ends on note-off.
  const playNote = useCallback((midi: number, id: string, duration: number | null = NOTE_DURATION) => {
    const AudioContextType =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextType) {
      setAudioError("This browser does not support Web Audio.");
      return;
    }

    try {
      const context = contextRef.current ?? new AudioContextType();
      contextRef.current = context;
      if (context.state !== "running") {
        void context.resume().catch(() => {
          if (contextRef.current === context) setAudioError("Audio was blocked. Tap a note to try again.");
        });
      }

      const voices = voicesRef.current;
      const now = context.currentTime;
      const previous = voices.get(midi);
      // Fade a unison before retriggering. Overlapping equal-frequency sines
      // can cancel out, including A5 on the A and E strings.
      if (previous) {
        const level = previous.gain.gain;
        const current = level.value;
        level.cancelScheduledValues(now);
        level.setValueAtTime(current, now);
        level.linearRampToValueAtTime(0, now + 0.01);
        previous.oscillator.stop(now + 0.01);
      }

      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(midiToFrequency(midi), now);
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.012);
      if (duration !== null) {
        gain.gain.setValueAtTime(0.12, now + duration - 0.12);
        gain.gain.linearRampToValueAtTime(0, now + duration);
      }
      oscillator.connect(gain);
      gain.connect(context.destination);

      const updateSounding = () => setSounding(new Set(Array.from(voices.values(), (voice) => voice.id)));
      oscillator.onended = () => {
        oscillator.disconnect();
        gain.disconnect();
        if (voices.get(midi)?.oscillator === oscillator) {
          voices.delete(midi);
          updateSounding();
        }
      };
      oscillator.start(now);
      if (duration !== null) oscillator.stop(now + duration);
      voices.set(midi, { oscillator, gain, id, startedAt: now });
      updateSounding();
      setAudioError("");
    } catch {
      setAudioError("Audio could not start. Tap a note to try again.");
    }
  }, []);

  return { sounding, audioError, playNote, releaseNote, stopNotes };
}
