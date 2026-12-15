/* JP graphic grammar v1.0.0 — dependency-free, shared by reference page and future graphics. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.JPDesign=api;})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
const version="1.0.0", clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), tau=2*Math.PI;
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
const glyphs=" .,:;irsXA253hMHGS#9B&@";
function hash(s){let h=2166136261;for(const c of String(s).normalize("NFC")){h=Math.imul(h^c.codePointAt(0),16777619);}return h>>>0;}
function topicFor(s){const t=String(s).toLowerCase();const patterns=[["earth",/earth|environment|ecolog|nature|mud|pond|climate/],["theory",/theory|fretboard|harmony|temperament|tuning|chord|circle/],["research",/research|paper|philosophy|math|science|prime/],["education",/lesson|education|teach|course/],["performance",/concert|conduct|performance|tour/],["composition",/composition|score|symphony|composer/],["music",/music|album|record|track|selftitled/]];return (patterns.find(x=>x[1].test(t))||["archive"])[0];}
function derive({topic="",title="",path="/",paletteId,seedOffset=0}={}){
 const id=Object.prototype.hasOwnProperty.call(profiles,topic)?topic:topicFor(topic+" "+title+" "+path), p=profiles[id];
 const seed=hash(version+"|"+path+"|"+id+"|"+title+"|"+seedOffset), phase=tau*seed/4294967296;
 const palette=palettes.find(v=>v.id===Number(paletteId))||palettes.find(v=>v.id===p.palette);
 return {version,topic:id,title,path,seed,seedOffset,phase,symmetry:p.symmetry,rings:p.rings,warp:p.warp,density:p.density,palette,baseUnit:8,columns:{desktop:12,tablet:6,mobile:4},typeRatio:1.25,bodyPx:16};
}
function role(tag,design){const r=roles[tag]||roles.div;return {...r,density:clamp(r.density*design.density/.5),padding:r.space*design.baseUnit};}
function field(x,y,d){const r=Math.hypot(x,y), t=Math.atan2(y,x);const w=d.warp*(Math.cos(d.symmetry*t+d.phase)+.35*Math.sin((d.symmetry+2)*t-d.phase));const q=r/(1+w);const envelope=clamp((1.04-r)*5)*clamp(r*8);return clamp((.5+.5*Math.cos(tau*d.rings*q))*envelope);}
function edge(distance,width){const t=clamp(distance/Math.max(width,1));return 1-t*t*(3-2*t);}
function linear(v){v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);}
function lum(hex){const a=hex.replace("#","").match(/../g).map(v=>linear(parseInt(v,16)));return .2126*a[0]+.7152*a[1]+.0722*a[2];}
function contrast(a,b){const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
function inkFor(bg){return contrast("#111111",bg)>=contrast("#ffffff",bg)?"#111111":"#ffffff";}
function calibrate(fontSize=12){const c=document.createElement("canvas");c.width=Math.ceil(fontSize*.75);c.height=Math.ceil(fontSize*1.3);const ctx=c.getContext("2d",{willReadFrequently:true});ctx.font=fontSize+"px monospace";ctx.textAlign="center";ctx.textBaseline="middle";const samples=[...glyphs].map(g=>{ctx.clearRect(0,0,c.width,c.height);ctx.fillStyle="#000";ctx.fillText(g,c.width/2,c.height/2);const a=ctx.getImageData(0,0,c.width,c.height).data;let sum=0;for(let k=3;k<a.length;k+=4)sum+=a[k]/255;return {g,v:sum/(c.width*c.height)};}).sort((a,b)=>a.v-b.v);const max=samples[samples.length-1].v||1;return samples.map(s=>({g:s.g,v:s.v/max}));}
function quantize(v,i,j,ramp){v=clamp(v);let hi=ramp.findIndex(s=>s.v>=v);if(hi<=0)return hi===0?ramp[0].g:ramp[ramp.length-1].g;const a=ramp[hi-1],b=ramp[hi];const f=(v-a.v)/Math.max(1e-9,b.v-a.v);return f>(bayer[j%4][i%4]+.5)/16?b.g:a.g;}
function render(canvas,d,{mode="figure",fontSize=12,image=null}={}){
 const ctx=canvas.getContext("2d");const W=canvas.width,H=canvas.height;const ramp=calibrate(fontSize);
 const cw=Math.ceil(fontSize*.75),ch=Math.ceil(fontSize*1.3), cols=Math.floor(W/cw),rows=Math.floor(H/ch);
 const bg=d.palette.colors[0], inks=d.palette.colors.slice(1), r=role(mode,d), scale=Math.min(W,H)/2;
 ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);ctx.font=fontSize+"px monospace";ctx.textAlign="center";ctx.textBaseline="middle";
 let pixels=null;if(image){const src=document.createElement("canvas");src.width=cols;src.height=rows;const sc=src.getContext("2d",{willReadFrequently:true});sc.fillStyle="#fff";sc.fillRect(0,0,cols,rows);const iw=image.naturalWidth||image.width,ih=image.naturalHeight||image.height,fit=Math.min(W/iw,H/ih);const sw=iw*fit/W*cols,sh=ih*fit/H*rows;sc.drawImage(image,(cols-sw)/2,(rows-sh)/2,sw,sh);pixels=sc.getImageData(0,0,cols,rows).data;}
 let lines=[];for(let j=0;j<rows;j++){let line="";for(let i=0;i<cols;i++){const px=(i+.5)*cw,py=(j+.5)*ch,x=(px-W/2)/scale,y=(py-H/2)/scale;const F=field(x,y,d);const dist=Math.min(px,W-px,py,H-py);let v=F*r.density;
 if(mode==="figure"||mode==="canvas"||mode==="svg")v=F;
 if(r.edge&&mode!=="figure"&&mode!=="canvas"&&mode!=="svg")v=Math.max(v,.72*edge(dist,r.edge*d.baseUnit));
 if(pixels){let k=(j*cols+i)*4;v=1-(.2126*linear(pixels[k])+.7152*linear(pixels[k+1])+.0722*linear(pixels[k+2]));}
 const g=quantize(v,i,j,ramp);line+=g;const idx=Math.floor((Math.atan2(y,x)+Math.PI)/tau*inks.length)%inks.length;ctx.fillStyle=inks[idx]||inkFor(bg);ctx.fillText(g,px,py);
 }lines.push(line);}return lines.join("\n");
}
return {version,bayer,palettes,profiles,roles,hash,topicFor,derive,role,field,edge,contrast,inkFor,calibrate,quantize,render};
});