import { build } from "esbuild";
import {
  readFileSync as read,
  writeFileSync as write,
  mkdirSync,
} from "node:fs";
import woff from "wawoff2";
let fonts = {},
  css = "";
for (const [name, family, weight] of [
  ["sans", "dm-sans", 400],
  ["bold", "dm-sans", 600],
  ["display", "libre-caslon-text", 400],
]) {
  const raw = read(
    "node_modules/@fontsource/" +
      family +
      "/files/" +
      family +
      "-latin-" +
      weight +
      "-normal.woff2",
  );
  fonts[name] = Buffer.from(await woff.decompress(raw)).toString("base64");
  css +=
    "@font-face{font-family:" +
    (name == "display" ? "Caslon" : "DM") +
    ";font-weight:" +
    weight +
    ";src:url(data:font/woff2;base64," +
    raw.toString("base64") +
    ') format("woff2")}';
}
const hero =
  "data:image/jpeg;base64," +
  read("tools/wedproposal/src/wedding.jpg").toString("base64");
const script = (
  await build({
    entryPoints: ["tools/wedproposal/src/app.js"],
    bundle: true,
    minify: true,
    write: false,
    define: { FONTDATA: JSON.stringify(fonts), HERO: JSON.stringify(hero) },
  })
).outputFiles[0].text;
let html = read("tools/wedproposal/src/index.html", "utf8")
  .replace(
    "/* STYLE */",
    () => css + read("tools/wedproposal/src/style.css", "utf8"),
  )
  .replace("/* APP */", () => script.replace(/<\/script/gi, "<\\/script"));
const folder = (process.argv[2] || "build") + "/backstage/wedproposal";
mkdirSync(folder, { recursive: true });
write(folder + "/index.html", html);
