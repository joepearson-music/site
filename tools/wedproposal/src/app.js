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
$("saved").setAttribute("aria-label", "Saved proposals");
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
  state = { ...data };
  rates = { ...settings };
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
for (let key of ["ceremony", "cocktail"]) {
  $(key).innerHTML = Array.from(
    { length: key === "ceremony" ? 7 : 9 },
    (_, i) =>
      '<option value="' +
      i * 15 +
      '">' +
      (i ? minutes(i * 15) : "Off") +
      "</option>",
  ).join("");
}
function summary(full = false) {
  const q = quote(state, rates);
  return `<div class="cover"><img src="${HERO}" alt="">
 <div class="kicker">Wedding music proposal</div><h3>${esc(state.couple.trim() || "Your wedding")}</h3>
 <div class="meta"><span>${icon("Calendar", 14)}${esc(dateLabel(state.date))}</span><span>${icon("MapPin", 14)}${esc(state.venue.trim() || "Venue to be confirmed")}</span></div></div>
 <div class="details"><h3>Music timeline</h3>
 <div class="timeline">${q.schedule.map((o) => `<div class="slot"><time>${o.at || "TBD"}</time><i></i><b>${o.label}</b><span>${o.service}</span></div>`).join("")}
 <div class="slot"><time>${q.schedule.at(-1).end || "TBD"}</time><i></i><b>Music ends</b><span>${state.hours} hours</span></div></div>
 <div class="prices"><h3>${full ? "Included in your quote" : "Investment"}</h3>${full ? q.included.map((item) => '<div class="price">• ' + esc(item) + "</div>").join("") : q.rows.map(([k, v]) => `<div class="price"><span>${esc(k)}</span><b class="${v ? "" : "free"}">${v ? money(v) : "Included"}</b></div>`).join("")}</div>
 ${full && q.notes.length ? '<div class="notesList">' + q.notes.map(([k, v]) => "<p><b>" + k + "</b> · " + esc(v) + "</p>").join("") + "</div>" : ""}</div>
 <div class="total" aria-live="polite">Proposal total<b>${money(q.total)}</b></div>
 ${full ? `<div id="how">${q.deposit ? "A " + rates.deposit + "% deposit of " + money(q.deposit) + " reserves your date. " : ""}${esc(rates.next)}<small>${[rates.brand, rates.contact].filter(Boolean).map(esc).join(" · ")}</small></div>` : ""}`;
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
  // Keep at least one piano segment in a combined package.
  for (const k of ["ceremony", "cocktail"]) {
    const other = k === "ceremony" ? "cocktail" : "ceremony";
    $(k).options[0].disabled = !piano && !state[other];
  }
  $("summary").innerHTML = summary();
  const total = quote(state, rates).total;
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
      : typeof blank[e.name] === "number"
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
$("expand").onclick = $("mobView").onclick = () =>
  show("Proposal preview", summary(true), true);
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
  $("download").disabled = true;
  try {
    await download({ ...state }, { ...rates }, HERO, FONTDATA);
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
    "Saved proposals",
    "<p>Drafts are stored only in this browser.</p>" +
      (!items.length
        ? "<small>Use Save draft to keep your first proposal here.</small>"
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
    "Proposal settings",
    `<form id="prefs"><div class="fields">${input("brand", "Performer or business")}${input("contact", "Contact details")}</div>
 ${input("next", "How to book", "text", 180)}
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
 <label class="row">Show the 20% deposit on the PDF<input type="checkbox" name="deposit" role="switch" ${rates.deposit ? "checked" : ""}></label><br>
 <small>Applies to this proposal and new proposals. Saved drafts keep their original rates and contact details.</small>
 <button class="primary">Apply settings</button></form>`,
  );
  const prefs = $("prefs");
  prefs.elements.policy.value = rates.policy;
  prefs.onsubmit = (e) => {
    e.preventDefault();
    const next = { ...rates };
    for (let [key, v] of new FormData(prefs))
      next[key] = typeof defaults[key] === "number" ? Number(v) : v.trim();
    next.deposit = prefs.elements.deposit.checked ? 20 : 0;
    const ok = store("rates", next);
    modal.close();
    start(state, next, id);
    change();
    toast(ok ? "Settings applied." : "Settings applied for this session only.");
  };
};
start(demo, rates);
