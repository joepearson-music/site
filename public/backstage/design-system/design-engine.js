/* JP graphic grammar v1.1.0 — shared by the laboratory and Backstage previews. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.JPDesign=api;})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
const version="1.1.0", clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), tau=2*Math.PI;
const bayer=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];
const palettes=[
{id:1,names:["English Red","Cerulean Blue"],colors:["#a43d39","#3185a4"]},
{id:100,names:["Buffy Citrine","Dull Blue Violet"],colors:["#c3b36b","#665d88"]},
{id:200,names:["Carmine Red","Olive Buff","Chromium Green"],colors:["#a82740","#c9c49b","#50764c"]}
]; // provisional digital approximations, not authoritative Wada HEX values
const profiles={
music:{symmetry:5,rings:9,warp:.16,density:.62,palette:1},
composition:{symmetry:3,rings:11,warp:.15,density:.53,palette:100},
theory:{symmetry:12,rings:6,warp:.045,density:.40,palette:100},
research:{symmetry:2,rings:14,warp:.09,density:.37,palette:100},
earth:{symmetry:5,rings:12,warp:.22,density:.58,palette:200},
education:{symmetry:4,rings:7,warp:.10,density:.43,palette:1},
performance:{symmetry:7,rings:8,warp:.19,density:.58,palette:1},
archive:{symmetry:1,rings:10,warp:.06,density:.34,palette:100}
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
function derive({topic="",title="",path="/",paletteId,seedOffset=0}={}){
 const id=Object.prototype.hasOwnProperty.call(profiles,topic)?topic:topicFor(topic+" "+title+" "+path), p=profiles[id];
 const seed=hash(version+"|"+path+"|"+id+"|"+title+"|"+seedOffset), phase=tau*seed/4294967296;
 const palette=palettes.find(v=>v.id===Number(paletteId))||palettes.find(v=>v.id===p.palette);
 return {version,topic:id,title,path,seed,seedOffset,phase,symmetry:p.symmetry,rings:p.rings,warp:p.warp,density:p.density,palette,baseUnit:8,columns:{desktop:12,tablet:6,mobile:4},typeRatio:1.25,bodyPx:16,glyphs};
}
function role(tag,design){const r=roles[tag]||roles.div;return {...r,density:clamp(r.density*design.density/.5),padding:r.space*design.baseUnit};}
function field(x,y,d){const r=Math.hypot(x,y), t=Math.atan2(y,x);const w=d.warp*(Math.cos(d.symmetry*t+d.phase)+.35*Math.sin((d.symmetry+2)*t-d.phase));const q=r/(1+w);const envelope=clamp((1.04-r)*5)*clamp(r*8);return clamp((.5+.5*Math.cos(tau*d.rings*q))*envelope);}
function edge(distance, width) {
  const t = clamp(distance / Math.max(width, Number.EPSILON));
  return 1 - t * t * (3 - 2 * t);
}
function linear(v){v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);}
function lum(hex){const a=hex.replace("#","").match(/../g).map(v=>linear(parseInt(v,16)));return .2126*a[0]+.7152*a[1]+.0722*a[2];}
function contrast(a,b){const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
function inkFor(bg){return contrast("#111111",bg)>=contrast("#ffffff",bg)?"#111111":"#ffffff";}

// Chromatic variants of the studies for small, widely spaced ink marks on paper.
function printInk(hex) {
  const rgb = hex.slice(1).match(/../g).map(channel => parseInt(channel, 16));
  const gray = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  return "#" + rgb.map(channel => {
    const ink = clamp(gray + 1.65 * (channel - gray), 0, 255);
    return Math.round(ink).toString(16).padStart(2, "0");
  }).join("");
}

function waveRecipe(design) {
  const lead = design.palette;
  const leadIndex = palettes.findIndex(palette => palette.id === lead.id);
  const echo = palettes[(leadIndex + 1) % palettes.length];
  return {
    frame: frames[design.topic] || null,
    studies: [lead.id, echo.id],
    inks: [...lead.colors, ...echo.colors].map(printInk),
    frequencies: [2, 3],
    paper: "#faf8f0"
  };
}

function frameValue(frame, turns) {
  if (!frame) return 0.5;
  const values = frame.sectors;
  const position = (turns - Math.floor(turns)) * values.length;
  const index = Math.floor(position);
  const amount = position - index;
  return ((1 - amount) * values[index] + amount * values[(index + 1) % values.length]) / 255;
}

// Each integer level is the spine of a parallel band. The same coordinate
// selects the ink and controls coverage, so a contour never changes ink midway.
function contour(level, envelope, inks) {
  const band = Math.round(level);
  const distance = Math.abs(level - band);
  const density = envelope * edge(Math.max(0, distance - 0.12), 0.25);
  return {density, ink: inks[((band % inks.length) + inks.length) % inks.length]};
}

function orbit(x, y, design, wave) {
  const radius = Math.hypot(x, y);
  const angle = Math.atan2(y, x);
  const value = frameValue(wave.frame, angle / tau + 0.25);
  const warp = design.warp * (0.86 * Math.cos(design.symmetry * angle + design.phase)
    + 0.30 * Math.sin((design.symmetry + 2) * angle - design.phase) + 0.32 * (value - 0.5));
  const level = radius * design.rings / (1 + warp);
  const fade = edge(Math.max(0, radius - 0.72), 0.28) * (1 - edge(radius, 0.14));
  return contour(level, fade * (0.8 + 0.2 * value), wave.inks);
}

function ribbon(u, v, design, wave) {
  const [low, high] = wave.frequencies;
  const value = frameValue(wave.frame, u);
  const phase = design.phase;
  const center = 0.5 + 0.14 * Math.sin(low * tau * u + phase)
    + 0.08 * Math.sin(high * tau * u - phase);
  const spacing = 0.07 + 0.025 * Math.cos(tau * u + phase) + 0.01 * (value - 0.5);
  const level = (v - center) / spacing;
  return contour(level, edge(Math.max(0, Math.abs(level) - 2.4), 1.2), wave.inks);
}

function cellMetrics(fontSize, compact) {
  return {
    width: Math.ceil(fontSize * (compact ? 0.64 : 0.75)),
    height: Math.ceil(fontSize * (compact ? 1.04 : 1.3)),
    font: (compact ? "bold " : "") + fontSize + "px monospace"
  };
}

function calibrate(fontSize = 12, compact = false) {
  const cell = cellMetrics(fontSize, compact);
  const canvas = document.createElement("canvas");
  canvas.width = cell.width;
  canvas.height = cell.height;
  const ctx = canvas.getContext("2d", {willReadFrequently: true});
  ctx.font = cell.font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const samples = [...glyphs].map(g => {
    ctx.clearRect(0, 0, cell.width, cell.height);
    ctx.fillText(g, cell.width / 2, cell.height / 2);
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

function render(canvas, design, {mode = "figure", fontSize = 12, image = null, transparent = false} = {}) {
  const ctx = canvas.getContext("2d");
  const {width, height} = canvas;
  const wave = mode === "orbit" || mode === "ribbon" ? waveRecipe(design) : null;
  const cell = cellMetrics(fontSize, Boolean(wave));
  const ramp = calibrate(fontSize, Boolean(wave));
  const cols = Math.floor(width / cell.width);
  const rows = Math.floor(height / cell.height);
  const bg = wave ? wave.paper : design.palette.colors[0];
  const inks = wave ? wave.inks : design.palette.colors.slice(1);
  const rule = role(mode, design);
  const fullField = ["figure", "canvas", "svg"].includes(mode);
  const scale = Math.min(width, height) / 2;
  ctx.clearRect(0, 0, width, height);
  if (!transparent) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.font = cell.font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (!cols || !rows) return "";
  const pixels = image && sampleFrame(image, width, height, cols, rows);
  const lines = [];
  for (let j = 0; j < rows; j++) {
    let line = "";
    for (let i = 0; i < cols; i++) {
      const px = (i + 0.5) * cell.width;
      const py = (j + 0.5) * cell.height;
      const x = (px - width / 2) / scale;
      const y = (py - height / 2) / scale;
      let ink, density;
      if (wave && !pixels) {
        const sample = mode === "orbit"
          ? orbit(x, y, design, wave)
          : ribbon(px / width, py / height, design, wave);
        ink = sample.ink;
        density = sample.density;
      } else {
        const sector = (Math.atan2(y, x) + Math.PI) / tau;
        ink = inks[Math.floor(sector * inks.length) % inks.length];
        if (pixels) {
          const k = (j * cols + i) * 4;
          density = 1 - (0.2126 * linear(pixels[k]) + 0.7152 * linear(pixels[k+1]) + 0.0722 * linear(pixels[k+2]));
        } else {
          density = field(x, y, design) * (fullField ? 1 : rule.density);
          if (rule.edge && !fullField) {
            const distance = Math.min(px, width - px, py, height - py);
            density = Math.max(density, 0.72 * edge(distance, rule.edge * design.baseUnit));
          }
        }
      }
      const glyph = quantize(density, i, j, ramp);
      // A period holds an empty column in plain text. Leave the canvas unprinted.
      line += glyph || ".";
      if (glyph) {
        ctx.fillStyle = ink;
        ctx.fillText(glyph, px, py);
      }
    }
    lines.push(line);
  }
  return lines.join("\n");
}

return {version, glyphs, bayer, palettes, profiles, roles, hash, topicFor, derive, role, field, edge, contrast, inkFor, waveRecipe, calibrate, quantize, render};
});
