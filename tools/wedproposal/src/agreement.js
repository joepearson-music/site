import { quote, dateLabel, money, names, time } from "./model.js";

export const terms = {
  client: "",
  clientAddress: "",
  clientEmail: "",
  clientPhone: "",
  venueAddress: "",
  dayContact: "",
  dayPhone: "",
  scope: "",
  sets: "",
  setup: 90,
  parking: 1,
  siteNeeds:
    "The Client will provide a dry, level performance area, overhead weather protection outdoors and safe, grounded electrical power within reach of the setup.",
  catering:
    "The Client will provide a hot meal and drinking water for the Performer.",
  cancelDays: 60,
  cancelPercent: 100,
  moveMonths: 3,
  tax: "included",
  payment:
    "Pay the Performer using the payment instructions provided with the invoice.",
};
export const contacts = [
  ["Performer name", "brand", "performer"],
  ["Performer address", "address", "performer"],
  ["Performer email", "email", "performer"],
  ["Performer phone", "phone", "performer"],
  ["Client name", "client"],
  ["Client address", "clientAddress"],
  ["Client email", "clientEmail"],
  ["Client phone", "clientPhone"],
  ["Venue address", "venueAddress"],
  ["Event contact", "dayContact"],
  ["Event phone", "dayPhone"],
];
export const missingContacts = (s, r) =>
  contacts
    .filter(([, k, who]) => !(who ? r[k] : s[k])?.trim())
    .map(([label]) => label);

function before(date, days) {
  if (!date) return "7 days before the event";
  const d = new Date(date + "T12:00:00");
  d.setDate(d.getDate() - days);
  return dateLabel(
    d.getFullYear() +
      "-" +
      String(d.getMonth() + 1).padStart(2, "0") +
      "-" +
      String(d.getDate()).padStart(2, "0"),
  );
}

export function agreement(s, r) {
  const q = quote(s, r);
  const balance = Math.round((q.total - q.deposit) * 100) / 100;
  const due = before(s.date, 7);
  const start = s.start
    ? s.start.split(":").reduce((h, m) => Number(h) * 60 + Number(m))
    : null;
  const access =
    start === null
      ? "before the performance"
      : time((start - s.setup + 1440) % 1440) +
        (start < s.setup ? " on the preceding day" : "");
  const lineup = {
    both: "One performer provides live piano and a DJ set",
    dj: "One DJ provides reception music",
    piano: "One pianist provides live music",
  }[s.kind];
  const included = q.included.map((i) =>
    i.replace("my repertoire", "the Performer's repertoire"),
  );
  const requestTerms =
    s.kind === "piano"
      ? ""
      : "The couple’s DJ requests are free and must be submitted before the event. Spotify is preferred, but playlists from any streaming service are accepted.";
  const booked = q.djExtras
    .map(([name, amount]) => name.toLowerCase() + " (" + money(amount) + ")")
    .join(" and ");
  const djTerms =
    requestTerms &&
    requestTerms +
      (booked
        ? " The total fee includes " + booked + "."
        : " Live guest requests and karaoke are excluded.");
  const service =
    lineup +
    ". Coverage is " +
    s.hours +
    " hours. All times are local to the venue." +
    (start !== null && start + s.hours * 60 >= 1440
      ? " Times after midnight fall on the next day."
      : "");
  const tax = {
    included: "The fee includes any applicable taxes.",
    none: "No tax is charged.",
  }[s.tax];
  const dueText =
    "Both signatures and receipt of the deposit by the Performer reserve the date. The balance is due seven days before the event or upon signing if that date has passed.";
  const ot =
    "Neither party is obligated to extend the performance. Any extension requires a separate written agreement signed by both parties stating the added time and price before overtime begins.";
  const venue =
    s.siteNeeds.trim() +
    " The Client must arrange access by " +
    access +
    " (" +
    s.setup +
    " minutes for setup)" +
    (s.parking
      ? " and parking for " +
        s.parking +
        (s.parking === 1 ? " vehicle" : " vehicles")
      : "") +
    ". The Client must disclose sound limits, curfews and access restrictions in advance." +
    (q.djExtras.length
      ? " The Client must ensure the venue provides Wi-Fi for " +
        q.djExtras.map(([name]) => name.toLowerCase()).join(" and ") +
        "."
      : "");
  const charge = money(
    Math.max(q.deposit, Math.round(q.total * s.cancelPercent) / 100),
  );
  const cancel =
    "The Client may cancel by written notice. The deposit is nonrefundable if the Client cancels. For cancellations " +
    s.cancelDays +
    " or fewer calendar days before the event, the Client owes " +
    s.cancelPercent +
    "% of the fee (" +
    charge +
    "), including the deposit. Otherwise only the deposit is owed. All payments are credited and any excess refunded.";
  const reschedule =
    "The Client may request one change of date in writing at least " +
    s.moveMonths +
    " " +
    (s.moveMonths === 1 ? "month" : "months") +
    " before the event. The new date is subject to availability. Payments transfer once both parties agree in writing. Otherwise the original date remains in effect.";
  const clauses = [
    ["4. Overtime", [ot]],
    ["5. Venue and access", [venue]],
    ["6. Catering", [s.catering.trim()]],
    [
      "7. Substitution and performer cancellation",
      [
        "If the Performer cannot appear, the Performer will notify the Client promptly. An equally qualified substitute may perform only with the Client’s written approval. If the Client declines or no substitute is available, the Performer will refund all payments.",
      ],
    ],
    ["8. Client cancellation and rescheduling", [cancel, reschedule]],
    [
      "9. Equipment damage",
      [
        "The Client is responsible for reasonable, documented repair or replacement costs for damage to the Performer’s equipment caused by the Client or guests. This excludes normal wear and damage caused by the Performer.",
      ],
    ],
  ];
  const extras = [
    ...(s.kind !== "dj" && s.sets.trim()
      ? [["Piano sets and breaks", s.sets.trim()]]
      : []),
    ...(s.scope.trim() ? [["Equipment and services", s.scope.trim()]] : []),
    ...q.notes.map(([name, value]) => [
      name === "Notes" ? "Additional terms" : name + " selections",
      value,
    ]),
  ];
  const acceptance =
    "By signing, both parties accept this agreement and any attached schedule. Notices and changes must be in writing. Email is acceptable. Changes require both parties’ agreement.";
  return {
    ...q,
    packageName: names[s.kind],
    balance,
    due,
    access,
    service,
    tax,
    dueText,
    clauses,
    extras,
    acceptance,
    included: [
      included.length
        ? "Included in the fee: " + included.join(" / ") + "."
        : "",
      djTerms,
    ]
      .filter(Boolean)
      .join(" "),
    payment: s.payment.trim(),
  };
}
