import { circleRoot, mod, spell } from "../backstage/components/circleModel";
import { pitchClass } from "../backstage/components/fingerboardModel";

type Signature = readonly { pc: number; name: string }[];
type Family = "major" | "minor" | "diminished";
export type Reading = { symbol: string; names: Map<number, string> };

// The signature supplies spellings, never a filter on the notes or a presumed root.
function rootName(root: number, family: Family, scale: Signature) {
  const inKey = scale.find((tone) => tone.pc === root);
  if (inKey) return inKey.name;
  if (family === "diminished") return pitchClass(root);
  if (family === "minor") return pitchClass(root, root === 3 || root === 10);
  return circleRoot(root);
}

const simpleIntervals = ["P8", "m2", "M2", "m3", "M3", "P4", "A4", "P5", "m6", "M6", "m7", "M7"];

function dyad(pcs: number[], names: Map<number, string>, scale: Signature) {
  const [low, high] = pcs;
  const distance = mod(high - low);
  const base = names.get(low)!;
  let symbol = simpleIntervals[distance];
  // Preserve the difference between an augmented fourth and diminished fifth.
  if (distance === 6 && spell(base, 6, 5) === names.get(high)) symbol = "d5";
  const degree = Number(symbol[1]);
  const upper = spell(base, distance, degree);
  if (upper.length <= 2) names.set(high, upper);
  else {
    const lower = spell(names.get(high)!, -distance, 9 - degree);
    if (lower.length <= 2 && !scale.some((n) => n.pc === low)) names.set(low, lower);
    else names.set(high, upper);
  }
  return { symbol, names };
}

// Read all intervals from each possible root. Never discard a pitch just to
// match a simpler subset. A third and seventh are stronger evidence than an
// extra tension. The bass breaks ties such as C6 / Am7 and Csus2 / Gsus4.
function candidate(root: number, pcs: number[], scale: Signature) {
  const offsets = pcs.map((p) => mod(p - root));
  const has = (d: number) => offsets.includes(d);
  const major = has(4),
    minor = has(3) && !major,
    fifth = has(7);
  const dominant = major && has(10);
  const seventh = has(10) || has(11);
  const bothSevenths = has(10) && has(11);
  if (bothSevenths && (!fifth || (!major && !minor))) return;
  // A minor triad plus its flat sixth is a major seventh on that sixth.
  if (minor && has(8)) return;
  const diminished = minor && has(6) && !fifth;
  const dim7 = diminished && has(9) && !seventh;
  const family = diminished ? "diminished" : minor ? "minor" : "major";
  const tonic = rootName(root, family, scale);
  const altered = dominant && !bothSevenths && [1, 3, 6, 8].filter(has).length >= 2;
  // A complete run of major extensions (6, 7, 9, #11) implies a Lydian
  // colour, even in a six-note voicing that leaves the fifth out.
  const lydian = major && !bothSevenths && has(11) && has(6) && (fifth || (has(9) && has(2)));
  const flatFive = major && !fifth && has(6) && !lydian;
  const sharpFive = major && !fifth && has(8);
  if (flatFive && sharpFive && !altered) return;
  const suspended = !major && !minor;
  const sus = !suspended
    ? ""
    : has(5)
      ? "sus4"
      : has(2)
        ? "sus2"
        : fifth && has(6)
          ? "sus♯4"
          : fifth && has(1)
            ? "sus♭2"
            : "";
  if (suspended && !fifth && (!sus || !seventh || has(8))) return;
  const omit5 = !fifth && !diminished && !flatFive && !sharpFive && !lydian;
  const omit3 = suspended && !sus;

  // Degree numbers also drive staff spelling. For example the black key
  // above G is G sharp in C+ and A flat in C7(flat 13).
  const degrees = [
    1,
    2,
    2,
    major ? 9 : 3,
    3,
    4,
    diminished || flatFive ? 5 : 4,
    5,
    sharpFive ? 5 : 6,
    dim7 ? 7 : 6,
    7,
    7,
  ];
  const names = new Map(
    pcs.map((p, i) => {
      const name = spell(tonic, offsets[i], degrees[offsets[i]]);
      return [p, name.length > 3 ? pitchClass(p, tonic.includes("♭")) : name];
    }),
  );
  const result = (suffix: string, cost: number) => ({ symbol: tonic + suffix, names, cost, root, suffix });
  if (altered) return result("7ALT", 1);

  const nine = has(2) && sus !== "sus2";
  const eleven = has(5) && sus !== "sus4";
  const six = has(9) && !dim7;
  const changes: string[] = [];
  if (bothSevenths) changes.push("♭7");
  if (flatFive) changes.push("♭5");
  if (sharpFive && seventh) changes.push("♯5");
  if (has(1) && sus !== "sus♭2") changes.push("♭9");
  if (major && has(3)) changes.push("♯9");
  if (has(6) && !diminished && !flatFive && sus !== "sus♯4") changes.push("♯11");
  if (has(8) && !sharpFive) changes.push("♭13");

  let suffix = diminished ? "°" : minor ? "m" : "";
  // Relative complexity. A conventional added colour costs one step.
  // Multiple edits and weak shells lose to complete simpler structures.
  let cost = 0;
  if (seventh) {
    if (diminished && has(10)) suffix = "ø";
    if (has(11)) suffix += minor && !diminished ? "Maj" : "maj";
    // Name just the highest unaltered extension. Keep 7 before the
    // parenthesized alterations when that conveys the whole colour.
    const extension = lydian ? 7 : six ? 13 : eleven ? 11 : nine ? 9 : 7;
    suffix += extension;
    if (extension > 7 && !changes.length) cost++;
    if (extension > 7 && (sharpFive || suspended) && changes.length) cost++;
    if (diminished && !nine && six) cost++;
    if (minor && has(11) && omit5 && (nine || eleven || six)) cost++;
    if (eleven && lydian) changes.push("11");
    if (diminished && has(11)) cost += 3;
  } else {
    if (sharpFive) suffix = "+";
    if (dim7) suffix = "°7";
    if (six) suffix += nine ? "6/9" : "6";
    if (nine && !six) suffix += "add9";
    if (eleven) suffix += "add11";
    if (nine) cost += 1;
    if (eleven) cost += six ? 4 : 1;
    if (six && changes.length) cost++;
    if (sharpFive && offsets.length > 3) cost += 3;
    if (suspended && nine) cost += 2;
    if (six && suspended) cost += 3;
    if (diminished && (nine || eleven)) cost += 2;
  }
  suffix += sus;
  if (sus === "sus♯4" || sus === "sus♭2") cost += 4;
  else if (sus && seventh && !nine && !six && !changes.length) cost++;
  if (changes.length) {
    cost += changes.length;
    if (suspended && !seventh) cost += 2;
    if ((nine && (has(1) || (major && has(3)))) || (eleven && has(6) && fifth) || (six && has(8) && fifth))
      cost += 3;
  }
  if (omit5) {
    // The third and flat seventh can define a dominant without its fifth.
    changes.push("omit5");
    if (dominant) cost += six || nine || eleven ? 0 : 1;
    else cost += seventh ? 2 : 3;
    if (minor && has(11)) cost += 2;
    if (suspended) cost += 3;
  }
  if (omit3) {
    changes.push("omit3");
    cost += 3;
  }
  if (changes.length) suffix += "(" + changes.join(",") + ")";
  return result(suffix, cost);
}

// Input is concert MIDI, independent of the grand staff's engraving limits.
// Octave doubles affect neither the recognition limit nor the chosen root.
export function analyze(midis: readonly number[], scale: Signature, flats: boolean): Reading {
  const ordered = Array.from(new Set(midis)).sort((a, b) => a - b);
  const pcs = Array.from(new Set(ordered.map(mod)));
  const names = new Map(pcs.map((p) => [p, scale.find((n) => n.pc === p)?.name ?? pitchClass(p, flats)]));
  const silent = { symbol: "", names };
  if (!pcs.length || pcs.length > 6) return silent;
  if (pcs.length === 1) return { symbol: ordered.length > 1 ? "P8" : names.get(pcs[0])!, names };
  if (pcs.length === 2) return dyad(pcs, names, scale);
  // Suppress actual stacks of seconds, not open voicings with a ninth.
  if (ordered.every((m, i) => !i || m - ordered[i - 1] <= 2)) return silent;
  let best: ReturnType<typeof candidate>;
  for (const root of pcs) {
    const reading = candidate(root, pcs, scale);
    if (!reading) continue;
    if (
      !best ||
      reading.cost < best.cost ||
      (reading.cost === best.cost && best.root !== pcs[0] && reading.suffix.length < best.suffix.length)
    )
      best = reading;
  }
  return best ?? silent;
}
