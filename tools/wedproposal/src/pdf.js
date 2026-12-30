import { PDFDocument, rgb } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { quote, dateLabel, names, money } from "./model.js";

export async function download(s, r, hero, data) {
  const q = quote(s, r);
  const doc = await PDFDocument.create();
  doc.setTitle("Wedding music for " + s.couple);
  doc.setAuthor(r.brand);
  doc.registerFontkit(fontkit);
  const [sans, bold, display] = await Promise.all(
    [data.sans, data.bold, data.display].map((d) =>
      doc.embedFont(d, { subset: true }),
    ),
  );
  const pic = await doc.embedJpg(hero);
  const ink = rgb(0.13, 0.18, 0.16),
    green = rgb(0.11, 0.31, 0.25),
    dim = rgb(0.34, 0.39, 0.36),
    white = rgb(1, 1, 1),
    rule = rgb(0.84, 0.87, 0.84);
  const H = 792;
  let page = doc.addPage([612, H]);
  function box(x, y, w, h, color, opacity = 1) {
    page.drawRectangle({
      x,
      y: H - y - h,
      width: w,
      height: h,
      color,
      opacity,
    });
  }
  function line(y) {
    box(44, y, 524, 0.8, rule);
  }
  function text(value, x, y, size, font = sans, color = ink, right = false) {
    const str = String(value).normalize().replace(/\s/g, " ");
    const set = new Set(font.getCharacterSet());
    if ([...str].some((c) => !set.has(c.codePointAt(0))))
      throw new Error("Use Latin characters without emoji in the proposal.");
    page.drawText(str, {
      x: x - (right ? font.widthOfTextAtSize(str, size) : 0),
      y: H - y,
      size,
      font,
      color,
    });
  }
  function fit(
    value,
    x,
    y,
    max,
    size,
    font = sans,
    color = ink,
    right = false,
  ) {
    text(
      value,
      x,
      y,
      Math.min(
        size,
        (size * max) / Math.max(1, font.widthOfTextAtSize(value, size)),
      ),
      font,
      color,
      right,
    );
  }
  function wrap(value, max, size, font = sans) {
    let out = [];
    for (const para of value.trim().split("\n")) {
      let ln = "";
      for (const word of para.split(/\s+/)) {
        if (ln && font.widthOfTextAtSize(ln + " " + word, size) > max) {
          out.push(ln);
          ln = "";
        }
        if (ln) ln += " ";
        for (const c of word) {
          if (font.widthOfTextAtSize(ln + c, size) > max) {
            out.push(ln);
            ln = "";
          }
          ln += c;
        }
      }
      out.push(ln);
    }
    return out;
  }
  const footer = () => {
    line(735);
    fit(r.brand, 44, 761, 230, 14, display, green);
    fit(r.contact, 568, 761, 274, 11, sans, dim, true);
  };
  page.drawImage(pic, { x: 0, y: 495, width: 612, height: 408 });
  box(0, 0, 612, 204, rgb(0.04, 0.06, 0.05), 0.46);
  box(0, 204, 612, 588, white);
  text("W E D D I N G   M U S I C   P R O P O S A L", 44, 47, 10, bold, white);
  const couple = wrap(s.couple, 524, 31, display);
  if (couple.length > 1) {
    const parts = wrap(s.couple, 524, 23, display);
    fit(parts[0], 44, 94, 524, 23, display, white);
    fit(parts.slice(1).join(" "), 44, 123, 524, 23, display, white);
  } else fit(s.couple, 44, 111, 524, 40, display, white);
  text(dateLabel(s.date), 44, 152, 13, bold, white);
  fit(s.venue.trim() || "Venue to be confirmed", 44, 173, 524, 12, sans, white);
  box(44, 230, 524, 79, rgb(0.92, 0.95, 0.93));
  text(
    names[s.kind] + "  ·  " + s.hours + " hours",
    62,
    262,
    17,
    display,
    green,
  );
  text(q.range, 62, 285, 11, sans, dim);
  text("TOTAL", 548, 256, 9, bold, green, true);
  fit(money(q.total), 548, 287, 200, 26, display, green, true);
  text("Your music timeline", 44, 356, 20, display);
  let y = 378;
  for (const item of q.schedule) {
    line(y - 8);
    text(
      item.at ? item.at + " – " + item.end : "Time to be confirmed",
      44,
      y + 14,
      11,
      sans,
      dim,
    );
    text(item.label, 260, y + 14, 12, bold);
    text(item.service, 568, y + 14, 12, sans, green, true);
    y += 37;
  }
  y += 24;
  const { included } = q;
  if (included.length) {
    text("Included in your quote", 44, y, 16, display);
    y += 23;
    for (const item of included) {
      fit("•   " + item, 44, y, 524, 11, sans, dim);
      y += 18;
    }
    y += 8;
  }
  footer();
  const newPage = () => {
    page = doc.addPage([612, H]);
    footer();
    fit(
      s.couple + "  /  " + dateLabel(s.date),
      44,
      54,
      524,
      16,
      display,
      green,
    );
    line(73);
    y = 113;
  };
  for (const [label, msg] of [
    ...q.notes,
    ...(q.deposit || r.next
      ? [
          [
            "Next step",
            [
              q.deposit
                ? "A " +
                  r.deposit +
                  "% deposit of " +
                  money(q.deposit) +
                  " reserves your date."
                : "",
              r.next,
            ]
              .filter(Boolean)
              .join(" "),
          ],
        ]
      : []),
  ]) {
    const lines = wrap(msg, 524, 11.5);
    if (y + 12 + Math.min(lines.length, 30) * 17 > 721) newPage();
    text(label, 44, y, 15, display, green);
    y += 22;
    for (const line of lines) {
      if (y > 715) newPage();
      text(line, 44, y, 11.5, sans, dim);
      y += 17;
    }
    y += 12;
  }
  const bytes = await doc.save();
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
  a.download =
    (s.couple.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/-$/, "") || "Wedding") +
    "-Music-Proposal.pdf";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
