export const names = {
  dj: "Reception DJ",
  piano: "Live piano",
  both: "Piano + DJ",
};
export const defaults = {
  dj: 2000,
  piano: 2500,
  both: 4000,
  djExtra: 300,
  pianoExtra: 300,
  bothExtra: 500,
  song: 100,
  deposit: 40,
  policy: "new",
  brand: "Joe Pearson",
  address: "",
  email: "joepearson@pitt.edu",
  phone: "(267) 333-3816",
};
export const blank = {
  couple: "",
  date: "",
  venue: "",
  start: "16:00",
  kind: "both",
  hours: 5,
  ceremony: 30,
  cocktail: 60,
  requests: false,
  count: 1,
  songs: "",
  djList: "",
  guestRequests: false,
  karaoke: false,
  notes: "",
  fee: false,
  feeLabel: "Travel",
  amount: 0,
};
export const demo = {
  ...blank,
  couple: "Olivia & James",
  date: "2027-09-18",
  venue: "Rosewood Estate",
};
export const money = (n) =>
  n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: n % 1 ? 2 : 0,
    maximumFractionDigits: 2,
  });
export function time(mins) {
  const hour = Math.floor(mins / 60) % 24;
  return (
    (hour % 12 || 12) +
    ":" +
    String(mins % 60).padStart(2, "0") +
    " " +
    (hour < 12 ? "AM" : "PM")
  );
}
export function dateLabel(value) {
  return value
    ? new Date(value + "T12:00:00").toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : "Date to be confirmed";
}
export function quote(s, r) {
  const kind = s.kind,
    isDJ = kind === "dj",
    isPiano = kind === "piano";
  const rows = [],
    schedule = [];
  const totalMinutes = s.hours * 60;
  const start = s.start
    ? s.start
        .split(":")
        .map(Number)
        .reduce((h, m) => h * 60 + m)
    : null;
  let offset = 0;
  function slot(label, service, duration) {
    if (!duration) return;
    const at = start === null ? "" : time(start + offset);
    schedule.push({
      label,
      service,
      duration,
      at,
      end: start === null ? "" : time(start + offset + duration),
    });
    offset += duration;
  }
  if (!isDJ) {
    slot("Ceremony", "Live piano", s.ceremony);
    slot("Cocktail hour", "Live piano", s.cocktail);
  }
  slot("Reception", isPiano ? "Live piano" : "DJ", totalMinutes - offset);
  rows.push([names[kind] + " · 4 hours", r[kind]]);
  if (s.hours > 4)
    rows.push([
      "Additional time · " + (s.hours - 4) + " hr",
      r[kind + "Extra"] * (s.hours - 4),
    ]);
  const paidSongs = !isDJ && s.requests ? s.count : 0;
  if (paidSongs)
    rows.push([
      (r.policy === "new" ? "New piano song" : "Piano request") +
        (paidSongs > 1 ? "s" : "") +
        " × " +
        paidSongs,
      paidSongs * r.song,
    ]);
  const djExtras = [];
  if (!isPiano) {
    rows.push(["Couple’s advance DJ requests", 0]);
    if (s.guestRequests) djExtras.push(["Live guest requests", 100]);
    if (s.karaoke) djExtras.push(["Karaoke", 100]);
    rows.push(...djExtras);
  }
  if (s.fee) rows.push([s.feeLabel.trim() || "Additional service", s.amount]);
  const notes = [];
  if (paidSongs && s.songs.trim()) notes.push(["Piano", s.songs.trim()]);
  if (!isPiano && s.djList.trim()) notes.push(["DJ", s.djList.trim()]);
  if (s.notes.trim()) notes.push(["Notes", s.notes.trim()]);
  const subtotal = rows.reduce((sum, row) => sum + row[1], 0);
  const total = Math.min(subtotal, 5000);
  if (subtotal > total) rows.push(["Package cap", total - subtotal]);
  const deposit = Math.round(total * defaults.deposit) / 100;
  const included = [];

  if (!isDJ && r.policy === "new")
    included.push("Piano selections from my repertoire");
  if (paidSongs)
    included.push(
      paidSongs +
        (r.policy === "new" ? " new piano arrangement" : " piano request") +
        (paidSongs > 1 ? "s" : ""),
    );
  if (s.fee) included.push(s.feeLabel.trim() || "Additional service");
  return {
    rows,
    schedule,
    notes,
    total,
    deposit,
    included,
    djExtras,
    range:
      start === null
        ? "Time to be confirmed"
        : time(start) + " – " + time(start + totalMinutes),
  };
}
