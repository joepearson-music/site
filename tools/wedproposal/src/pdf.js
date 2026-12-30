import { PDFDocument, grayscale, PDFName, StandardFonts } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { agreement } from "./agreement.js";
import { dateLabel, money } from "./model.js";

export async function makePdf(s, r, data) {
  const q = agreement(s, r);
  const doc = await PDFDocument.create();
  doc.setTitle("Performance Agreement | " + s.couple);
  doc.setAuthor(r.brand);
  doc.registerFontkit(fontkit);
  const [sans, bold, serif] = await Promise.all(
    [data.sans, data.bold, data.display].map((d) =>
      doc.embedFont(d, { subset: true }),
    ),
  );
  const form = doc.getForm();
  const formFont = await doc.embedFont(StandardFonts.Helvetica);
  form.acroForm.dict.set(
    PDFName.of("DR"),
    doc.context.obj({ Font: { Helvetica: formFont.ref } }),
  );
  const H = 792,
    L = 44,
    R = 568,
    W = R - L,
    ink = grayscale(0);
  let page = doc.addPage([612, H]),
    y;
  const charsets = new Map(
    [sans, bold, serif].map((f) => [f, new Set(f.getCharacterSet())]),
  );
  const clean = (value) =>
    String(value).normalize().replace(/\s+/g, " ").trim();
  function text(value, x, top, size = 10.5, font = sans, right = false) {
    const str = clean(value);
    if (!str) return;
    if ([...str].some((c) => !charsets.get(font).has(c.codePointAt(0))))
      throw new Error(
        "Use Latin characters without emoji for “" + str.slice(0, 25) + "”.",
      );
    page.drawText(str, {
      x: x - (right ? font.widthOfTextAtSize(str, size) : 0),
      y: H - top,
      size,
      font,
      color: ink,
    });
  }
  function line(top, x = L, end = R, thickness = 0.55) {
    page.drawLine({
      start: { x, y: H - top },
      end: { x: end, y: H - top },
      thickness,
      color: ink,
    });
  }
  function wrap(value, max = W, size = 10.5, font = sans) {
    const out = [];
    let ln = "";
    for (const word of clean(value).split(" ")) {
      const candidate = ln ? ln + " " + word : word;
      if (font.widthOfTextAtSize(candidate, size) <= max) {
        ln = candidate;
        continue;
      }
      if (ln) out.push(ln);
      ln = "";
      for (const ch of word) {
        if (font.widthOfTextAtSize(ln + ch, size) > max) {
          out.push(ln);
          ln = "";
        }
        ln += ch;
      }
    }
    if (ln) out.push(ln);
    return out;
  }
  function fit(value, x, top, width, size, font = sans, right = false) {
    text(
      value,
      x,
      top,
      Math.min(
        size,
        (width * size) /
          Math.max(1, font.widthOfTextAtSize(clean(value), size)),
      ),
      font,
      right,
    );
  }
  function field(name, x, top, width, height = 17, required = true) {
    const f = form.createTextField(name);
    if (required) f.enableRequired();
    f.setMaxLength(Math.floor(width / 2));
    f.addToPage(page, {
      x,
      y: H - top - 3,
      width,
      height,
      borderWidth: 0,
      backgroundColor: undefined,
      borderColor: undefined,
      textColor: ink,
    });
    f.setFontSize(10);
    f.disableScrolling();
    line(top + 3, x, x + width, 0.45);
  }
  function value(label, name, data, x, top, width, labelWidth = 47) {
    text(label, x, top, 9, bold);
    const left = x + labelWidth,
      space = width - labelWidth;
    if (clean(data)) {
      let size = 10;
      let lines = wrap(data, space, size);
      while (lines.length > 2 && size > 7.5) {
        size -= 0.5;
        lines = wrap(data, space, size);
      }
      if (lines.length > 2) lines = [lines[0], lines.slice(1).join(" ")];
      lines.forEach((ln, i) => fit(ln, left, top + i * 11, space, size));
    } else field(name, left, top, space);
  }
  function section(label, top) {
    text(label, L, top, 14, serif);
    line(top + 7);
  }
  function more(title) {
    page = doc.addPage([612, H]);
    text(title, L, 59, 20, serif);
    line(72, L, R, 1.15);
    y = 99;
  }
  function ensure(height, title = "Performance agreement  /  continued") {
    if (y + height > 727) more(title);
  }
  function paragraph(v, size = 10.5, lead = 14.3, width = W) {
    const lines = wrap(v, width, size);
    for (const ln of lines) {
      ensure(0);
      text(ln, L, y, size);
      y += lead;
    }
  }
  function block(title, paras) {
    const lines = paras.map((p) => wrap(p, W, 10.5).length);
    const height = lines.reduce((n, count) => n + 14.3 * count + 5, 0) + 12;
    ensure(height);
    text(title, L, y, 13.6, serif);
    y += 18;
    paras.forEach((p) => {
      paragraph(p);
      y += 5;
    });
    y += 6;
  }
  text("Performance Agreement", L, 58, 24, serif);
  text("WEDDING DATE", R, 42, 9, bold, true);
  text(dateLabel(s.date), R, 59, 11, sans, true);
  line(73, L, R, 1.2);
  text("PERFORMER", L, 95, 10, bold);
  text("CLIENT", 316, 95, 10, bold);
  for (const [role, x, values] of [
    ["Performer", L, [r.brand, r.address, r.email, r.phone]],
    ["Client", 316, [s.client, s.clientAddress, s.clientEmail, s.clientPhone]],
  ]) {
    ["Name", "Address", "Email", "Phone"].forEach((label, i) =>
      value(
        label,
        role + " " + label.toLowerCase(),
        values[i],
        x,
        118 + i * 26,
        252,
      ),
    );
  }
  section("1. Event", 230);
  value("Wedding", "Wedding", s.couple, L, 258, W, 84);
  value("Venue", "Venue", s.venue, L, 282, W, 84);
  value("Address", "Venue address", s.venueAddress, L, 306, W, 84);
  value("Day-of contact", "Event contact", s.dayContact, L, 332, 300, 84);
  value("Phone", "Event phone", s.dayPhone, 361, 332, 207, 42);
  section("2. Performance", 367);
  y = 392;
  paragraph(q.service);
  y += 9;
  text("TIME", L, y, 9, bold);
  text("EVENT", 266, y, 9, bold);
  text("SERVICE", R, y, 9, bold, true);
  line(y + 6);
  for (const a of q.schedule) {
    y += 24;
    text(a.at + " – " + a.end, L, y);
    text(a.label, 266, y);
    text(a.service, R, y, 10.5, sans, true);
    line(y + 7, L, R, 0.4);
  }
  y += 25;
  if (q.included) paragraph(q.included, 10, 13);
  const details = q.extras.map(([label, v]) => label + ": " + v);
  const annex =
    details.reduce((n, v) => n + wrap(v, W, 10).length, 0) >
    Math.floor((570 - y) / 13);
  if (annex && details.length)
    paragraph(
      "Additional performance details in Schedule A form part of this agreement.",
      10,
      13,
    );
  else details.forEach((v) => paragraph(v, 10, 13));
  y = Math.max(y + 18, 553);
  section("3. Fee and payment", y);
  y += 33;
  text("TOTAL FEE  /  USD", L, y, 9, bold);
  text("DEPOSIT  /  40%", 217, y, 9, bold);
  text("BALANCE  /  60%", 392, y, 9, bold);
  y += 23;
  [q.total, q.deposit, q.balance].forEach((v, i) =>
    text(money(v), [L, 217, 392][i], y, 17, serif),
  );
  y += 17;
  text("For the services above", L, y, 9.5);
  text("Due on signing", 217, y, 9.5);
  text("Due " + q.due, 392, y, 9.5);
  y += 22;
  paragraph(q.dueText + " " + q.tax, 10, 13.5);
  if (y + wrap(q.payment, W, 10).length * 13.5 > 737) {
    more("Payment instructions");
  }
  paragraph(q.payment, 10, 13.5);
  more("Terms and conditions");
  for (const [label, paras] of q.clauses) block(label, paras);
  if (annex && details.length) {
    more("Schedule A  /  Performance details");
    for (const [label, value] of q.extras) block(label, [value]);
  }
  const signHeight = 146;
  ensure(signHeight, "Agreement and signatures");
  y = Math.max(y, 725 - signHeight);
  section("Signatures", y);
  y += 25;
  paragraph(q.acceptance, 10, 13.5);
  y += 38;
  for (const [role, x] of [
    ["Performer", L],
    ["Client", 316],
  ]) {
    line(y, x, x + 252);
    text(role + " signature", x, y + 13, 9, bold);
    field(role + " printed name", x, y + 41, 149);
    field(role + " signing date", x + 160, y + 41, 92);
    text("Printed name", x, y + 56, 9, bold);
    text("Date", x + 160, y + 56, 9, bold);
  }
  const pages = doc.getPages();
  pages.forEach((p, i) => {
    page = p;
    line(748);
    fit(s.couple + "   /   " + dateLabel(s.date), L, 765, 360, 9);
    text("Page " + (i + 1) + " of " + pages.length, R, 765, 9, bold, true);
  });
  // A zero-size default appearance lets viewers fit typed text to the available line.
  form.updateFieldAppearances(formFont);
  for (const f of form.getFields())
    f.acroField.setDefaultAppearance("/Helvetica 0 Tf 0 g");
  return doc.save({ updateFieldAppearances: false });
}
export async function download(s, r, data) {
  const bytes = await makePdf(s, r, data);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
  a.download =
    (s.couple.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/-$/, "") || "Wedding") +
    "-Performance-Agreement.pdf";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
