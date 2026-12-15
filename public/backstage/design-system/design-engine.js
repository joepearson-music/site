/* JP graphic grammar v1.3.0 — shared by the laboratory and the public portfolio. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.JPDesign=api;})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
const version="1.3.0", clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), tau=2*Math.PI;
const bayer=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];
const palette = {
  id: 307,
  names: ["Carmine", "Grayish Lavender 1", "Aconite Violet", "Cotinga Purple"],
  colors: ["#cc1236", "#b5b1d8", "#a36aa5", "#501345"],
  source: "https://www.wada-sanzo-colors.com/combination/classic/307"
};
// Grayish Lavender is the stock. Only the other three #307 colors print.
const paper = palette.colors[1];
const inks = [palette.colors[0], palette.colors[2], palette.colors[3]];
const geometry = 0.30;
const occupancy = [0.40, 0.80];
const typeface = '"EB Garamond", serif';

// The angle is built into the field. Cropping a print never tilts its type.
const shapes = {
  ellipse:   {name: "Ellipse",          symmetry: 2, contours: 4, degrees: -36, inks: [0, 2, 1, 0]},
  triangle:  {name: "Rounded triangle", symmetry: 3, contours: 3, degrees:  17, inks: [2, 1, 0]},
  waist:     {name: "Hourglass",        symmetry: 2, contours: 3, degrees:  61, inks: [1, 0, 2]},
  trefoil:   {name: "Trefoil",          symmetry: 3, contours: 2, degrees: -20, inks: [0, 2]},
  rectangle: {name: "Rounded rectangle",symmetry: 2, contours: 4, degrees:  12, inks: [2, 1, 0, 2]}
};
const profiles = {
  music: "ellipse", composition: "trefoil", theory: "triangle", research: "rectangle",
  earth: "waist", education: "ellipse", performance: "triangle", archive: "rectangle"
};
const roles={
body:{density:.08,edge:0,span:12,space:3},header:{density:.13,edge:1,span:12,space:2},nav:{density:0,edge:1,span:12,space:2},
main:{density:0,edge:0,span:12,space:4},section:{density:.10,edge:2,span:12,space:3},article:{density:.06,edge:2,span:8,space:3},aside:{density:.15,edge:2,span:4,space:2},
h1:{density:.40,edge:0,span:12,space:3},h2:{density:.22,edge:1,span:8,space:2},h3:{density:.12,edge:1,span:6,space:1},h4:{density:.05,edge:0,span:6,space:1},h5:{density:0,edge:0,span:6,space:1},h6:{density:0,edge:0,span:6,space:1},
p:{density:0,edge:0,span:8,space:1},a:{density:0,edge:0,span:0,space:0},blockquote:{density:.10,edge:3,span:8,space:3},pre:{density:0,edge:1,span:12,space:2},code:{density:0,edge:0,span:0,space:0},
figure:{density:.75,edge:2,span:8,space:2},figcaption:{density:0,edge:0,span:8,space:1},img:{density:0,edge:0,span:8,space:0},svg:{density:.75,edge:0,span:8,space:0},canvas:{density:.75,edge:0,span:8,space:0},audio:{density:0,edge:1,span:12,space:2},video:{density:0,edge:0,span:12,space:2},
ul:{density:0,edge:0,span:8,space:1},ol:{density:0,edge:0,span:8,space:1},li:{density:0,edge:0,span:0,space:1},dl:{density:0,edge:0,span:8,space:1},dt:{density:0,edge:0,span:0,space:1},dd:{density:0,edge:0,span:0,space:1},
table:{density:0,edge:1,span:12,space:2},thead:{density:0,edge:1,span:12,space:1},tbody:{density:0,edge:0,span:12,space:0},tr:{density:0,edge:1,span:12,space:0},th:{density:0,edge:0,span:0,space:1},td:{density:0,edge:0,span:0,space:1},
form:{density:.05,edge:2,span:8,space:3},fieldset:{density:.08,edge:2,span:8,space:2},legend:{density:0,edge:0,span:0,space:1},label:{density:0,edge:0,span:0,space:1},input:{density:0,edge:1,span:0,space:2},textarea:{density:0,edge:1,span:0,space:2},select:{density:0,edge:1,span:0,space:2},button:{density:0,edge:1,span:0,space:2},
details:{density:.05,edge:2,span:8,space:2},summary:{density:0,edge:0,span:8,space:1},hr:{density:.55,edge:1,span:12,space:2},footer:{density:.10,edge:2,span:12,space:3},div:{density:0,edge:0,span:0,space:0},span:{density:0,edge:0,span:0,space:0}
};
const glyphs = Array.from({length: 17}, (_, index) => String.fromCharCode(33 + index)).join("");

// Frame measurements from the original 800 px square Self Titled visualizations.
// Sum linear-light luminance inside r < 400 in 48 clockwise sectors from noon.
// Divide by the brightest sector, multiply by 255 and round to the nearest integer.
const frames = {
  music: {
    track: "Protium", file: "protium.mp4", seconds: 134.5,
    sectors: [
      126,206,179,194,200,210,157,165,217,223,187,190,193,236,243,147,
      82,124,124,121,144,191,172,181,158,148,130,151,150,204,201,170,
      191,228,198,255,224,213,218,209,191,223,243,202,202,149,179,24
    ]
  },
  performance: {
    track: "Fractal", file: "fractal.mp4", seconds: 182,
    sectors: [
      254,255,179,233,239,171,237,183,144,125,148,150,122,134,153,170,
      156,116,151,131,182,133,107,109,125,154,162,190,143,130,121,145,
      118,130,163,180,126,124,161,139,155,110,149,195,183,132,30,8
    ]
  }
};
function hash(s){let h=2166136261;for(const c of String(s).normalize("NFC")){h=Math.imul(h^c.codePointAt(0),16777619);}return h>>>0;}
function topicFor(s){const t=String(s).toLowerCase();const patterns=[["earth",/earth|environment|ecolog|nature|mud|pond|climate/],["theory",/theory|fretboard|harmony|temperament|tuning|chord|circle/],["research",/research|paper|philosophy|math|science|prime/],["education",/lesson|education|teach|course/],["performance",/concert|conduct|performance|tour/],["composition",/composition|score|symphony|composer/],["music",/music|album|record|track|selftitled/]];return (patterns.find(x=>x[1].test(t))||["archive"])[0];}
function derive({topic = "", title = "", path = "/", shape, seedOffset = 0} = {}) {
  const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
  const id = has(profiles, topic) ? topic : topicFor(topic + " " + title + " " + path);
  const key = has(shapes, shape) ? shape : profiles[id];
  const spec = shapes[key];
  const seed = hash([version, path, id, title, seedOffset].join("|"));
  return {
    version, topic: id, title, path, seed, seedOffset, phase: tau * seed / 4294967296,
    shape: key, ...spec, geometry, occupancy, palette, paper, printColors: inks, glyphs,
    font: typeface, frame: frames[id] || null, baseUnit: 8, columns: {desktop: 12, tablet: 6, mobile: 4},
    typeRatio: 1.25, bodyPx: 18
  };
}

function role(tag, design) {
  const rule = roles[tag] || roles.div;
  return {...rule, padding: rule.space * design.baseUnit};
}

// Unit level sets. A half turn leaves the first three unchanged. The other
// two use only multiples of three in the polar angle, giving a third turn.
function level(x, y, angle, shape) {
  switch (shape) {
    case "ellipse":
      return Math.hypot(x / 0.96, y / 0.69);
    case "rectangle":
      return ((x / 0.89) ** 6 + (y / 0.65) ** 6) ** (1 / 6);
    case "waist":
      return Math.hypot(x, y) / (0.73 + 0.25 * Math.cos(2 * angle) - 0.075 * Math.cos(4 * angle));
    case "triangle": {
      // Fold onto the nearest face of an equilateral triangle and round the vertices.
      const a = angle - Math.round(angle * 3 / tau) * tau / 3;
      const r = Math.hypot(x, y);
      const dx = r * Math.cos(a) - 0.32;
      const dy = r * Math.abs(Math.sin(a)) - 0.32 * Math.sqrt(3);
      return ((dy > 0 ? Math.hypot(dx, dy) : dx) + 0.32) / 0.60;
    }
    case "trefoil":
      return Math.hypot(x, y) / (0.74 + 0.20 * Math.cos(3 * angle) - 0.045 * Math.cos(6 * angle));
  }
}

function nearestContour(x, y, design) {
  const turn = design.degrees * tau / 360;
  const angle = Math.atan2(y, x) - turn;
  const value = level(
    x * Math.cos(turn) + y * Math.sin(turn),
    y * Math.cos(turn) - x * Math.sin(turn),
    angle, design.shape
  );
  let distance = Infinity;
  let band = 0;
  let radius = 0.93;
  for (let k = 0; k < design.contours; k++) {
    const gap = Math.abs(value - radius);
    if (gap < distance) {
      band = k;
      distance = gap;
    }
    radius *= 1 - design.geometry;
  }
  return {angle, band, distance};
}

// Set the width by area, independently of the font, screen size or page crop.
// The ordered distances come from a regular sampling of the whole square.
const widths = new Map();
function contourWidth(design) {
  if (!widths.has(design.shape)) {
    const n = 160;
    const distances = new Float64Array(n * n);
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        distances[j * n + i] = nearestContour((2*i+1)/n - 1, (2*j+1)/n - 1, design).distance;
      }
    }
    distances.sort();
    widths.set(design.shape, distances[Math.floor(design.geometry * distances.length)]);
  }
  return widths.get(design.shape);
}
function edge(distance, width) {
  const t = clamp(distance / Math.max(width, Number.EPSILON));
  return 1 - t * t * (3 - 2 * t);
}
function linear(v){v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);}
function lum(hex){const a=hex.replace("#","").match(/../g).map(v=>linear(parseInt(v,16)));return .2126*a[0]+.7152*a[1]+.0722*a[2];}
function contrast(a,b){const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
function inkFor(bg){return contrast("#000000",bg)>=contrast("#ffffff",bg)?"#000000":"#ffffff";}

function frameValue(frame, turns) {
  if (!frame) return 0.5;
  const values = frame.sectors;
  const position = (turns - Math.floor(turns)) * values.length;
  const index = Math.floor(position);
  const amount = position - index;
  return ((1 - amount) * values[index] + amount * values[(index + 1) % values.length]) / 255;
}


// The same 48 samples repeat on every turn of the chosen symmetry. They
// change the weight of the ink without introducing any extra lobes.
function sample(x, y, design) {
  const {angle, band, distance} = nearestContour(x, y, design);
  const width = contourWidth(design);
  if (distance > width) return null;
  const a = design.symmetry * angle + design.phase + band * tau / 3;
  const [low, high] = design.occupancy;
  const probability = low + (high - low) * (1 + Math.cos(a)) / 2;
  const weight = 0.25 + 0.48 * edge(distance, width) + 0.27 * frameValue(design.frame, a / tau);
  return {band, probability, weight, ink: inks[design.inks[band]]};
}

function field(x, y, design) {
  const point = sample(x, y, design);
  return point ? point.probability * point.weight : 0;
}

// All coordinates are in units of the margin width, measured from the outside
// of the page. The origin stays at the masthead when the album opens.
const scrollDefaults = {distortion: 0.30, islands: 21};

function noise(x, y, seed) {
  function corner(i, j) {
    let h = seed ^ Math.imul(i, 374761393) ^ Math.imul(j, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1;
  }
  const i = Math.floor(x), j = Math.floor(y);
  const u = edge(1 - (x - i), 1), v = edge(1 - (y - j), 1);
  const top = corner(i, j) * (1-u) + corner(i+1, j) * u;
  const bottom = corner(i, j+1) * (1-u) + corner(i+1, j+1) * u;
  return top * (1-v) + bottom * v;
}

// A station spans one margin width along the page. Every station has a
// primary form and a branching chain of smaller copies of the five shapes.
function scrollField(design, side, settings = scrollDefaults) {
  const right = side === "right";
  const seed = hash(design.seed + "|" + side);
  const phase = design.phase + (right ? Math.PI : 0);
  const ids = Object.keys(shapes);
  const offset = ids.indexOf(design.shape) + (right ? 3 : 0);
  const stations = new Map();
  const distortion = settings.distortion;
  const axis = y => 0.32 + 0.255 * Math.sin(1.2*y + phase)
    + 0.155 * Math.cos(1.8*y - phase) + 0.07 * Math.sin(5*y + phase);

  function station(n) {
    if (stations.has(n)) return stations.get(n);
    const forms = [];
    let state = hash(seed + "|" + n);
    function random() {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      return state / 4294967296;
    }
    function add(index, x, y, radius, turn) {
      const id = ids[(index % ids.length + ids.length) % ids.length];
      const spec = shapes[id];
      const tilt = spec.degrees * tau / 360 + turn;
      forms.push({id, spec, x, y, radius, cos: Math.cos(tilt), sin: Math.sin(tilt)});
    }
    const y = n + 0.30 + 0.35 * random();
    const x = axis(y) + 0.26 * (random() - 0.5);
    add(n + offset, x, y, 0.47 + 0.31 * random(), 0.85 * (random() - 0.5));
    // Several sizes of island gather along each bend, with occasional
    // offshoots. The seed belongs to the station, never to a canvas strip.
    for (let k = 0; k < settings.islands; k++) {
      const t = y + 0.12 + 0.92 * random();
      const leader = k % 5 === 0;
      const direction = k % 2 === 0 ? 1 : -1;
      const branch = leader ? 0.14 * (random() - 0.5) : direction * (0.20 + 0.45 * random());
      const u = axis(t) + branch;
      const radius = leader ? 0.14 + 0.14 * random() : 0.048 + 0.113 * random();
      add(n + k + offset + 2, u, t, radius, tau * random());
    }
    stations.set(n, forms);
    return forms;
  }

  return function at(u, v) {
    // A shared displacement bends large contours and small islands together.
    const bend = (a, b, salt) => 0.36 * noise(2.1*a, 2.1*b, salt)
      + 0.127 * noise(5.4*a, 5.4*b, salt+1)
      + 0.048 * noise(14*a, 14*b, salt+2);
    const x = u + distortion * bend(u, v, seed);
    const y = v + distortion * bend(v, u, seed+3);
    const grain = noise(24*x, 24*y, seed+6);
    const eddy = noise(7*x, 7*y, seed+7);
    const near = Math.floor(y);
    let spec = shapes[design.shape], angle = y * 2.4;
    // The winding line between stations also acts as a narrow contour.
    let value = 0.47 + Math.abs(x - axis(y)) / 0.26 + 0.19 * eddy;
    for (let n = near - 2; n <= near + 1; n++) {
      for (const form of station(n)) {
        const dx = (x - form.x) / form.radius, dy = (y - form.y) / form.radius;
        if (Math.abs(dx) > 1.4 || Math.abs(dy) > 1.4) continue;
        const a = dx * form.cos + dy * form.sin, b = dy * form.cos - dx * form.sin;
        const theta = Math.atan2(b, a);
        const distance = level(a, b, theta, form.id);
        if (distance < value) {
          spec = form.spec;
          angle = theta;
        }
        // Smooth minimum joins the outlines where two fields approach.
        const h = Math.max(0, 0.32 - Math.abs(value - distance));
        value = Math.min(value, distance) - h*h / 1.28;
      }
    }
    const fine = noise(53*u, 53*v, seed+8);
    value += distortion * (0.16 * grain + 0.06 * fine);
    let band = 0, distance = Infinity;
    for (let k = 0; k < spec.contours; k++) {
      const gap = Math.abs(value - 0.93 * (1 - design.geometry) ** k);
      if (gap < distance) { band = k; distance = gap; }
    }
    const a = angle * spec.symmetry + phase + band * tau / 3;
    const frame = frameValue(design.frame, a / tau + y / 5);
    const width = 0.060 + 0.031 * eddy + 0.028 * grain + 0.031 * (frame - 0.5);
    const rim = edge(Math.max(0, u - 0.72 - 0.09 * eddy), 0.19);
    const strength = edge(Math.max(0, distance - width * 0.65), width + 0.013) * rim;
    if (strength <= 0) return null;
    const [low, high] = design.occupancy;
    const probability = low + (high - low) * clamp(0.31 + 0.24 * Math.cos(a) + 0.5 * strength + 0.27 * fine);
    const weight = clamp(strength * (0.80 + 0.32 * frame + 0.21 * grain + 0.16 * fine));
    return {ink: inks[spec.inks[band]], weight, probability};
  };
}

function cellMetrics(fontSize) {
  return {
    width: Math.ceil(fontSize * 0.62),
    height: Math.ceil(fontSize * 0.88),
    font: "700 " + fontSize + "px " + typeface
  };
}

function calibrate(fontSize = 12) {
  const cell = cellMetrics(fontSize);
  const canvas = document.createElement("canvas");
  canvas.width = cell.width;
  canvas.height = cell.height;
  const ctx = canvas.getContext("2d", {willReadFrequently: true});
  ctx.font = cell.font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const samples = [...glyphs].map(g => {
    ctx.clearRect(0, 0, cell.width, cell.height);
    ctx.fillText(g, cell.width / 2, cell.height / 2, cell.width);
    const pixels = ctx.getImageData(0, 0, cell.width, cell.height).data;
    let sum = 0;
    for (let k = 3; k < pixels.length; k += 4) sum += pixels[k] / 255;
    return {g, v: sum / (cell.width * cell.height)};
  }).sort((a, b) => a.v - b.v);
  const max = samples[samples.length - 1].v || 1;
  return samples.map(sample => ({g: sample.g, v: sample.v / max}));
}

function quantize(value, i, j, ramp) {
  const density = clamp(value);
  if (!density) return "";
  const hi = ramp.findIndex(sample => sample.v >= density);
  if (hi < 0) return ramp[ramp.length - 1].g;
  const low = hi === 0 ? {g: "", v: 0} : ramp[hi - 1];
  const high = ramp[hi];
  const fraction = (density - low.v) / Math.max(1e-9, high.v - low.v);
  return fraction > (bayer[j % 4][i % 4] + 0.5) / 16 ? high.g : low.g;
}

function sampleFrame(image, width, height, cols, rows) {
  const source = document.createElement("canvas");
  source.width = cols;
  source.height = rows;
  const ctx = source.getContext("2d", {willReadFrequently: true});
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, cols, rows);
  const iw = image.naturalWidth || image.width;
  const ih = image.naturalHeight || image.height;
  const fit = Math.min(width / iw, height / ih);
  const sw = iw * fit / width * cols;
  const sh = ih * fit / height * rows;
  ctx.drawImage(image, (cols - sw) / 2, (rows - sh) / 2, sw, sh);
  return ctx.getImageData(0, 0, cols, rows).data;
}

function render(canvas, design, {
  mode = "figure", fontSize = 14, image = null, transparent = false,
  side = "left", firstRow = 0, pixelRatio = 1, settings = scrollDefaults
} = {}) {
  const ctx = canvas.getContext("2d");
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  const width = canvas.width / pixelRatio, height = canvas.height / pixelRatio;
  const scroll = !image && mode === "scroll" ? scrollField(design, side, settings) : null;
  const cell = cellMetrics(fontSize);
  const ramp = calibrate(fontSize);
  const cols = scroll ? Math.ceil(width / cell.width) : Math.floor(width / cell.width);
  const rows = Math.floor(height / cell.height);
  ctx.clearRect(0, 0, width, height);
  if (!transparent) {
    ctx.fillStyle = design.paper;
    ctx.fillRect(0, 0, width, height);
  }
  if (!cols || !rows) return "";
  ctx.font = cell.font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const pixels = image && sampleFrame(image, width, height, cols, rows);
  const full = scroll || ["figure", "canvas", "svg"].includes(mode);
  const rule = role(mode, design);
  const scale = Math.min(width, height) / 2;
  const lines = [];
  // A glyph can extend beyond its cell. Include the neighboring rows in
  // the drawing at each strip edge, but only export the rows in the strip.
  const start = scroll && firstRow > 0 ? -1 : 0;
  const end = scroll ? rows + 1 : rows;
  for (let j = start; j < end; j++) {
    let line = "";
    for (let i = 0; i < cols; i++) {
      const dx = (i + 0.5 - cols / 2) * cell.width;
      const dy = (j + 0.5 - rows / 2) * cell.height;
      const x = dx / scale, y = dy / scale;
      const row = j + firstRow;
      const threshold = (bayer[row % 4][i % 4] + 0.5) / 16;
      let weight = 0;
      let ink = inks[0];
      if (pixels) {
        const k = (j * cols + i) * 4;
        weight = 1 - (0.2126 * linear(pixels[k]) + 0.7152 * linear(pixels[k+1]) + 0.0722 * linear(pixels[k+2]));
        ink = inks[Math.min(2, Math.floor(weight * 3))];
      } else {
        const point = scroll
          ? scroll(0.5 + (side === "right" ? -dx : dx) / width, (row + 0.5) * cell.height / width)
          : sample(x, y, design);
        if (point && threshold < point.probability) {
          ink = point.ink;
          weight = point.weight * (full ? 1 : rule.density);
        }
        if (!full && rule.edge) {
          const distance = Math.min(width / 2 - Math.abs(dx), height / 2 - Math.abs(dy));
          weight = Math.max(weight, 0.72 * edge(distance, rule.edge * design.baseUnit));
        }
      }
      // Offset the second Bayer lookup to separate cell placement from glyph weight.
      const glyph = quantize(weight, i + 1, row + 2, ramp);
      line += glyph || ".";
      if (glyph) {
        ctx.fillStyle = ink;
        ctx.fillText(glyph, dx + width / 2, dy + height / 2, cell.width);
      }
    }
    if (j >= 0 && j < rows) lines.push(line);
  }
  return lines.join("\n");
}

return {
  version, glyphs, bayer, palettes: [palette], profiles, roles, shapes, hash, topicFor, derive, role,
  field, sample, edge, contrast, inkFor, calibrate, quantize, render, cellMetrics, scrollField, scrollDefaults
};
});
