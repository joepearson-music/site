import {
  FolderOpen,
  Settings2,
  Plus,
  Save,
  Download,
  CalendarDays,
  Music2,
  ListMusic,
  Minus,
  Maximize2,
  X,
  Eye,
  Check,
  Trash2,
  MapPin,
  Calendar,
} from "lucide";
import { art } from "./art.js";
import {
  quote,
  defaults,
  demo,
  blank,
  names,
  dateLabel,
  money,
} from "./model.js";
import { agreement, contacts, missingContacts, terms } from "./agreement.js";
import { download } from "./pdf.js";
const icons = {
  FolderOpen,
  Settings2,
  Plus,
  Save,
  Download,
  CalendarDays,
  Music2,
  ListMusic,
  Minus,
  Maximize2,
  X,
  Eye,
  Check,
  Trash2,
  MapPin,
  Calendar,
};
const icon = (k, size = 18) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${k === "Check" ? 3 : 1.8}" stroke-linecap="round" stroke-linejoin="round">${icons[
    k
  ]
    .map(
      ([el, attrs]) =>
        "<" +
        el +
        " " +
        Object.entries(attrs)
          .map(([k, v]) => k + '="' + v + '"')
          .join(" ") +
        "/>",
    )
    .join("")}</svg>`;
const $ = (id) => document.getElementById(id);
const esc = (v) =>
  String(v)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const form = $("builder"),
  modal = $("modal"),
  content = $("content");
modal.setAttribute("aria-labelledby", "mtitle");
$("saved").setAttribute("aria-label", "Saved agreements");
document
  .querySelectorAll("[data-i]")
  .forEach((el) => (el.outerHTML = icon(el.dataset.i)));
function load(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem("cadence1-" + key)) ?? fallback;
  } catch {
    return fallback;
  }
}
function store(key, v) {
  try {
    localStorage.setItem("cadence1-" + key, JSON.stringify(v));
    return true;
  } catch {
    return false;
  }
}
let rates = load("rates", defaults),
  state = { ...demo },
  id = null,
  dirty = false,
  timer;
function toast(text) {
  clearTimeout(timer);
  $("toast").textContent = text;
  $("toast").hidden = false;
  timer = setTimeout(() => ($("toast").hidden = true), 3600);
}
function start(data, settings, newId = null) {
  state = { ...blank, ...terms, ...data };
  if (!("cancelDays" in data) && data.notes) {
    state.legacyNote = data.notes;
    state.notes = "";
  }
  $("legacyNote").hidden = !state.legacyNote;
  $("legacyNote").querySelector("p").textContent = state.legacyNote || "";
  rates = { ...defaults, ...settings, deposit: defaults.deposit };
  if (!settings.email && settings.contact?.includes("@"))
    rates.email = settings.contact;
  delete rates.next;
  delete rates.contact;
  id = newId;
  dirty = false;
  $("packages").innerHTML = Object.keys(names)
    .map(
      (k) => `<label class="tile">
 <input type="radio" name="kind" value="${k}"><span class="check">${icon("Check", 13)}</span>
 ${art(k)}<b>${names[k]}</b><small>From ${money(rates[k])}</small></label>`,
    )
    .join("");
  for (let [k, v] of Object.entries(state)) {
    const e = form.elements.namedItem(k);
    if (!e) continue;
    if (e.type === "checkbox") e.checked = v;
    else e.value = v;
  }
  update();
}
function minutes(n) {
  return (
    (n >= 60 ? Math.floor(n / 60) + " hr " : "") +
    (n % 60 ? (n % 60) + " min" : "")
  );
}
function updatePianoSlider(key, other) {
  const slider = $(key);
  // A combination booking always includes at least one piano segment.
  const min = state.kind === "both" && !state[other] ? 15 : 0;
  slider.min = min;
  slider.value = state[key];
  const display = state[key] ? state[key] + " min" : "Off";
  $(key + "Min").textContent = min ? "15 min" : "Off";
  $(key + "Time").textContent = display;
  slider.setAttribute("aria-valuetext", display);
  slider.style.setProperty(
    "--pos",
    ((state[key] - min) / (slider.max - min)) * 100 + "%",
  );
}
function summary(q) {
  return `<div class="cover"><img src="${HERO}" alt="">
 <div class="kicker">Wedding music agreement</div><h3>${esc(state.couple.trim() || "Your wedding")}</h3>
 <div class="meta"><span>${icon("Calendar", 14)}${esc(dateLabel(state.date))}</span><span>${icon("MapPin", 14)}${esc(state.venue.trim() || "Venue to be confirmed")}</span></div></div>
 <div class="details"><h3>Music timeline</h3>
 <div class="timeline">${q.schedule.map((o) => `<div class="slot"><time>${o.at || "TBD"}</time><i></i><b>${o.label}</b><span>${o.service}</span></div>`).join("")}
 <div class="slot"><time>${q.schedule.at(-1).end || "TBD"}</time><i></i><b>Music ends</b><span>${state.hours} hours</span></div></div>
 <div class="prices"><h3>Fees</h3>${q.rows.map(([k, v]) => `<div class="price"><span>${esc(k)}</span><b class="${v ? "" : "free"}">${v ? money(v) : "Included"}</b></div>`).join("")}</div></div>
 <div class="total" aria-live="polite">Total fee<b>${money(q.total)}</b></div>
 <div class="paymentLine"><div>40% on signing<b>${money(q.deposit)}</b></div><div>60% · ${esc(q.due)}<b>${money(q.balance)}</b></div></div>`;
}
function review() {
  const q = agreement(state, rates);
  const open = missingContacts(state, rates);
  const item = (k, v) =>
    `<p><b>${esc(k)}</b> · ${esc(v || "Complete in PDF")}</p>`;
  const party = ([label, key, who]) =>
    item(label, who ? rates[key] : state[key]);
  const markup = `<div class="document">
 ${open.length ? `<p class="reminder">Complete the blank contact fields before signing. The PDF includes fillable lines for ${open.map(esc).join(", ").toLowerCase()}.</p>` : ""}
 <h3>Parties</h3>${contacts.slice(0, 8).map(party).join("")}
 <h3>1. Event</h3><p>${esc(state.couple)} · ${esc(dateLabel(state.date))} · ${esc(state.venue)}</p>${contacts.slice(8).map(party).join("")}
 <h3>2. Performance</h3><p>${esc(q.service)}</p>
 ${q.schedule.map((o) => item(o.label + " · " + o.service, o.at ? o.at + " – " + o.end : "Choose a start time")).join("")}
 <p>${esc(q.included)}</p>${q.extras.map((pair) => item(...pair)).join("")}
 <h3>3. Fee and payment</h3>${item("Total fee (USD)", money(q.total))}${item("40% on signing", money(q.deposit))}${item("60% by " + q.due, money(q.balance))}
 <p>${esc(q.dueText)} ${esc(q.tax)} ${esc(q.payment)}</p>
 ${q.clauses.map(([title, paras]) => `<h3>${esc(title)}</h3>` + paras.map((v) => `<p>${esc(v)}</p>`).join("")).join("")}
 <h3>Signatures</h3><p>${esc(q.acceptance)}</p><p>Signature and date lines for the Performer and Client appear on the last page.</p>
 <button class="primary" id="exportReview">Download PDF</button></div>`;
  show("Performance agreement", markup, true);
  $("exportReview").onclick = () => {
    modal.close();
    $("download").click();
  };
}
function update() {
  const dj = state.kind === "dj",
    piano = state.kind === "piano";
  $("duration").textContent = state.hours + " hours";
  $("hours").style.setProperty("--pos", ((state.hours - 4) / 2) * 100 + "%");
  $("hours").setAttribute("aria-valuetext", state.hours + " hours");
  $("segments").hidden = $("pianoBlock").hidden = dj;
  $("djBlock").hidden = piano;
  $("extra").hidden = !state.fee;
  form.elements.amount.disabled = !state.fee;
  $("songInfo").hidden = !state.requests;
  $("count").textContent = state.count;
  $("minus").disabled = state.count === 1;
  $("plus").disabled = state.count >= 99;
  $("policy").textContent =
    rates.policy === "new" ? "New piano arrangements" : "Piano song requests";
  $("songRate").textContent =
    money(rates.song) +
    (rates.policy === "new"
      ? " per new song  ·  Repertoire included"
      : " per requested song");
  $("remaining").textContent = minutes(
    state.hours * 60 - state.ceremony - state.cocktail,
  );
  $("reception").textContent = piano ? "Reception piano" : "Reception DJ";
  updatePianoSlider("ceremony", "cocktail");
  updatePianoSlider("cocktail", "ceremony");
  $("wifi").classList.toggle("required", state.guestRequests || state.karaoke);
  const q = agreement(state, rates),
    total = q.total;
  $("setBlock").hidden = dj;
  $("summary").innerHTML = summary(q);
  const open = missingContacts(state, rates).length;
  $("openFields").textContent = open ? open + " blank fields" : "Complete";
  $("access").textContent = state.start
    ? "Load-in by " + q.access + "."
    : "Enter the start time to calculate load-in.";
  $("mobTotal").textContent = money(total);
  $("save").lastElementChild.textContent =
    id && !dirty ? "Saved" : "Save draft";
}
function change() {
  if (state.kind === "both" && !state.ceremony && !state.cocktail) {
    state.ceremony = 30;
    $("ceremony").value = 30;
  }
  dirty = true;
  update();
}
form.oninput = ({ target: e }) => {
  state[e.name] =
    e.type === "checkbox"
      ? e.checked
      : typeof state[e.name] === "number"
        ? Math.max(0, Number(e.value))
        : e.value;
  change();
};
form.onsubmit = (e) => e.preventDefault();
$("minus").onclick = () => {
  state.count--;
  change();
};
$("plus").onclick = () => {
  state.count++;
  change();
};
function show(title, html, expanded = false) {
  $("mtitle").textContent = title;
  content.className = expanded ? "expanded" : "";
  content.innerHTML = html;
  modal.showModal();
  modal.scrollTop = 0;
}
$("close").onclick = () => modal.close();
$("expand").onclick = $("mobView").onclick = review;
document.querySelectorAll(".review").forEach((b) => (b.onclick = review));
form.addEventListener(
  "invalid",
  (e) => {
    const section = e.target.closest("details");
    if (section) section.open = true;
  },
  true,
);
function valid() {
  form.elements.couple.setCustomValidity(
    state.couple.trim() ? "" : "Enter the couple’s names.",
  );
  return form.reportValidity();
}
form.elements.couple.addEventListener("input", (e) =>
  e.target.setCustomValidity(""),
);
$("download").onclick = async () => {
  if (!valid()) return;
  for (const key of [
    "date",
    "venue",
    "start",
    "siteNeeds",
    "payment",
    "catering",
  ]) {
    if (!state[key].trim()) {
      const el = form.elements.namedItem(key);
      el.closest("details")?.setAttribute("open", "");
      el.focus();
      toast("Complete this field before creating the agreement.");
      return;
    }
  }
  $("download").disabled = true;
  try {
    await download({ ...state }, { ...rates }, FONTDATA);
  } catch (e) {
    console.error(e);
    toast("The PDF could not be created. " + e.message);
  } finally {
    $("download").disabled = false;
  }
};
$("save").onclick = () => {
  if (!valid()) return;
  const records = load("saved", []),
    nextId = id || Date.now();
  if (
    store("saved", [
      { id: nextId, state, rates },
      ...records.filter((d) => d.id !== id),
    ])
  ) {
    id = nextId;
    dirty = false;
    update();
    toast("Draft saved in this browser.");
  } else toast("Browser storage unavailable. Download a PDF to keep a copy.");
};
function replace(s, r, key) {
  if (dirty && !confirm("Discard your unsaved changes?")) return;
  modal.close();
  form.elements.couple.setCustomValidity("");
  start(s, r, key);
  window.scrollTo(0, 0);
}
$("new").onclick = () => replace(blank, load("rates", rates), null);
$("saved").onclick = () => {
  const items = load("saved", []);
  show(
    "Saved agreements",
    "<p>Drafts are stored only in this browser.</p>" +
      (!items.length
        ? "<small>Use Save draft to keep your first agreement here.</small>"
        : items
            .map(
              ({ state: s, rates: r }, i) =>
                `<div class="entry"><button data-open="${i}">${esc(s.couple)}<small>${dateLabel(s.date)} · ${money(quote(s, r).total)}</small></button><button data-delete="${i}" aria-label="Delete ${esc(s.couple)}">${icon("Trash2")}</button></div>`,
            )
            .join("")),
  );
  content.querySelectorAll("[data-open]").forEach(
    (b) =>
      (b.onclick = () => {
        const item = items[b.dataset.open];
        replace(item.state, item.rates, item.id);
      }),
  );
  content.querySelectorAll("[data-delete]").forEach(
    (b) =>
      (b.onclick = () => {
        const d = items[b.dataset.delete];
        if (
          confirm("Delete the draft for " + d.state.couple + "?") &&
          store(
            "saved",
            items.filter((t) => t.id !== d.id),
          )
        ) {
          if (id === d.id) {
            id = null;
            change();
          }
          $("saved").click();
        }
      }),
  );
};
$("settings").onclick = () => {
  const input = (k, label, type = "text", len = 64) =>
    `<label>${label}<input type="${type}" name="${k}" value="${esc(rates[k])}" ${type === "number" ? 'min="0" max="99999" required' : 'maxlength="' + len + '"'}></label>`;
  show(
    "Agreement settings",
    `<form id="prefs"><div class="fields">${input("brand", "Performer or business")}${input("phone", "Phone", "tel", 28)}${input("email", "Email", "email", 90)}${input("address", "Mailing address", "text", 130)}</div>
 <small>Performer details are stored in this browser and included in downloaded agreements.</small>
 <h3>Package rates ($)</h3>
 ${Object.entries(names)
   .map(
     ([k, n]) =>
       '<div class="fields">' +
       input(k, n + " · 4 hours", "number") +
       input(k + "Extra", "Each extra hour", "number") +
       "</div>",
   )
   .join("")}
 <div class="fields">${input("song", "Piano fee per song ($)", "number")}<label>Charge for<select name="policy"><option value="new">New songs only</option><option value="all">All piano requests</option></select></label></div>
 <small>A 40% deposit is due on signing. The remaining 60% is due seven days before the event.</small><br>
 <small>Applies to this agreement and new agreements. Saved drafts keep their original rates and contact details.</small>
 <button class="primary">Apply settings</button></form>`,
  );
  const prefs = $("prefs");
  prefs.elements.policy.value = rates.policy;
  prefs.onsubmit = (e) => {
    e.preventDefault();
    const next = { ...rates };
    for (let [key, v] of new FormData(prefs))
      next[key] = typeof defaults[key] === "number" ? Number(v) : v.trim();
    next.deposit = defaults.deposit;
    const ok = store("rates", next);
    modal.close();
    start(state, next, id);
    change();
    toast(ok ? "Settings applied." : "Settings applied for this session only.");
  };
};
$("performer").onclick = () => $("settings").click();
start(demo, rates);
