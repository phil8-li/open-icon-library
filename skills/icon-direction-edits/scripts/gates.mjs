#!/usr/bin/env node
// Measured review gates for the Edits icon direction. Needs node and google-chrome, nothing else.
//
//   node skills/icon-direction-edits/scripts/gates.mjs [dir=site/directions/edits] [--json]
//
// Each glyph is rasterised in headless Chrome at 10 px per grid unit (240 px tile, black on white).
// Then, per glyph:
//   bbox      ink bounds in grid units (ink >= 50%)
//   cover     mean ink coverage of the tile (optical-weight proxy)
//   parts     4-connected ink components, checked against EXPECTED_PARTS below
//   holes     enclosed background regions (counters / knockouts) of at least 0.5 square units
//   gap       smallest empty distance between two parts, in grid units (must be >= 1.5)
//   bloom     parts/holes after dilating ink by 0.25u per edge (dark-mode bloom stress test);
//             both counts must survive unchanged
// Paired states: name vs name-filled must share outer ink bounds within 0.25u per edge.
// Weight: each glyph's coverage is compared with its comparison group's median (±30%).
// Exits 1 if any gate fails. Use this as the local, tool-independent reviewer fallback.
import { execFileSync } from "node:child_process"
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { basename, join, resolve } from "node:path"

const args = process.argv.slice(2)
const asJson = args.includes("--json")
const dir = resolve(args.find((a) => !a.startsWith("--")) || "site/directions/edits")

// Parts a reader perceives as separate objects. Deliberate structural unions (shaft+head, rails+handles)
// count as ONE part, so a gap gate can never pass merged geometry silently.
const EXPECTED_PARTS = {
  audio: 5, bell: 2, "bell-filled": 2, bookmark: 1, "bookmark-filled": 1, camera: 2, "camera-filled": 2,
  close: 1, effects: 2, export: 3, heart: 1, "heart-filled": 1, home: 2, "home-filled": 1, image: 2,
  "image-filled": 1, layers: 3, message: 2, "message-filled": 1, more: 3, pencil: 1, play: 1, "play-filled": 1,
  plus: 1, search: 1, send: 1, settings: 2, split: 7, trim: 1, user: 2, "user-filled": 2,
}
// Minimum enclosed counters/knockouts on critical aperture glyphs (checked before bloom stress).
const EXPECTED_MIN_HOLES = {
  trim: 3, "camera-filled": 1, "home-filled": 1, "message-filled": 1, "image-filled": 1,
}
// Optical comparison groups (coverage compared to the group median).
const GROUPS = {
  linear: ["plus", "close", "search", "pencil", "send", "play"],
  silhouette: ["heart", "bell", "bookmark", "user"],
  framed: ["home", "message", "image", "camera"],
  "line-tool": ["settings", "effects", "audio", "export"],
  "solid-tool": ["split", "trim", "layers"],
  dots: ["more"],
  "filled-mass": ["home-filled", "message-filled", "image-filled", "camera-filled", "bookmark-filled", "heart-filled"],
  "filled-figure": ["play-filled", "user-filled", "bell-filled"],
}
const GROUP_TOL = 0.3

const files = readdirSync(dir).filter((f) => f.endsWith(".svg")).sort()
const glyphs = files.map((f) => ({ name: basename(f, ".svg"), svg: readFileSync(join(dir, f), "utf8") }))

const page = `<!doctype html><meta charset="utf-8"><body><pre id="out">pending</pre><script>
const G = ${JSON.stringify(glyphs)};
const S = 240, U = 10, MIN_AREA = 50; // regions under 0.5 square units (acute-wedge slivers) are ignored
function load(svg){return new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;
  i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.replace(/width="24" height="24"/,'width="'+S+'" height="'+S+'"'));});}
function label(m){const L=new Int32Array(S*S);let k=0;const st=[];
  for(let p=0;p<S*S;p++){if(!m[p]||L[p])continue;k++;L[p]=k;st.push(p);
    while(st.length){const q=st.pop(),x=q%S,y=(q-x)/S;
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=S||ny>=S)continue;
        const r=ny*S+nx;if(m[r]&&!L[r]){L[r]=k;st.push(r);}}}}
  return {L,k};}
function holes(m){const inv=new Uint8Array(S*S);for(let p=0;p<S*S;p++)inv[p]=m[p]?0:1;const {L,k}=label(inv);
  const border=new Set();for(let i=0;i<S;i++){border.add(L[i]);border.add(L[(S-1)*S+i]);border.add(L[i*S]);border.add(L[i*S+S-1]);}
  const area=new Int32Array(k+1);for(let p=0;p<S*S;p++)area[L[p]]++;
  let h=0;for(let c=1;c<=k;c++)if(!border.has(c)&&area[c]>=MIN_AREA)h++;return h;}
function bigParts(L,k){const area=new Int32Array(k+1);for(let p=0;p<S*S;p++)area[L[p]]++;let n=0;for(let c=1;c<=k;c++)if(area[c]>=MIN_AREA)n++;return n;}
function minGap(L,k){if(k<2)return null;const E={};
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const l=L[y*S+x];if(!l)continue;
    if(x==0||y==0||x==S-1||y==S-1||L[y*S+x-1]!=l||L[y*S+x+1]!=l||L[(y-1)*S+x]!=l||L[(y+1)*S+x]!=l)(E[l]=E[l]||[]).push([x,y]);}
  let best=1e9;const ks=Object.keys(E);
  for(let a=0;a<ks.length;a++)for(let b=a+1;b<ks.length;b++)for(const p of E[ks[a]])for(const q of E[ks[b]]){
    const d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(d<best)best=d;}
  return (best-1)/U;}
function dilate(m,r){const o=new Uint8Array(S*S);const off=[];for(let dy=-Math.ceil(r);dy<=Math.ceil(r);dy++)for(let dx=-Math.ceil(r);dx<=Math.ceil(r);dx++)if(dx*dx+dy*dy<=r*r)off.push([dx,dy]);
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){if(!m[y*S+x])continue;for(const [dx,dy] of off){const nx=x+dx,ny=y+dy;if(nx>=0&&ny>=0&&nx<S&&ny<S)o[ny*S+nx]=1;}}return o;}
(async()=>{const c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d',{willReadFrequently:true});const R=[];
  for(const {name,svg} of G){const img=await load(svg);g.fillStyle='#fff';g.fillRect(0,0,S,S);g.drawImage(img,0,0,S,S);
    const d=g.getImageData(0,0,S,S).data;const m=new Uint8Array(S*S);let cov=0,x0=S,y0=S,x1=-1,y1=-1;
    for(let p=0;p<S*S;p++){const ink=1-d[p*4]/255;cov+=ink;if(ink>=.5){m[p]=1;const x=p%S,y=(p-x)/S;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}}
    const {L,k}=label(m);const h=holes(m);const b=dilate(m,2.5);const bl=label(b);
    R.push({name,bbox:[x0/U,y0/U,(x1+1)/U,(y1+1)/U],cover:+(cov/(S*S)).toFixed(3),parts:bigParts(L,k),holes:h,gap:k>1?+minGap(L,k).toFixed(2):null,bloomParts:bigParts(bl.L,bl.k),bloomHoles:holes(b)});}
  document.getElementById('out').textContent=JSON.stringify(R);})().catch(e=>{document.getElementById('out').textContent='ERR '+e;});
</script>`

const tmp = mkdtempSync(join(tmpdir(), "edits-gates-"))
const html = join(tmp, "gates.html")
writeFileSync(html, page)
const dom = execFileSync("google-chrome", ["--headless=new", "--no-sandbox", "--disable-gpu", "--virtual-time-budget=60000", "--dump-dom", `file://${html}`], { encoding: "utf8", maxBuffer: 64 << 20, stdio: ["ignore", "pipe", "ignore"] })
const raw = (dom.match(/<pre id="out">([\s\S]*?)<\/pre>/) || [])[1] || ""
if (!raw.startsWith("[")) { console.error("render failed:", raw.slice(0, 200)); process.exit(2) }
const R = JSON.parse(raw.replace(/&quot;/g, '"').replace(/&amp;/g, "&"))
const by = Object.fromEntries(R.map((r) => [r.name, r]))
const fails = []
const median = (a) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : 0 }
const groupOf = (n) => Object.keys(GROUPS).find((g) => GROUPS[g].includes(n))
const med = Object.fromEntries(Object.entries(GROUPS).map(([g, ns]) => [g, median(ns.filter((n) => by[n]).map((n) => by[n].cover))]))
for (const r of R) {
  const why = []
  const exp = EXPECTED_PARTS[r.name]
  if (exp === undefined) why.push("no expected part count")
  else if (r.parts !== exp) why.push(`parts ${r.parts}≠${exp}`)
  const minHoles = EXPECTED_MIN_HOLES[r.name]
  if (minHoles !== undefined && r.holes < minHoles) why.push(`holes ${r.holes}<${minHoles}`)
  if (r.gap !== null && r.gap < 1.5) why.push(`gap ${r.gap}u<1.5`)
  if (r.bloomParts !== r.parts) why.push(`bloom merges parts ${r.parts}→${r.bloomParts}`)
  if (r.bloomHoles !== r.holes) why.push(`bloom closes holes ${r.holes}→${r.bloomHoles}`)
  const [x0, y0, x1, y1] = r.bbox
  if (x0 < 1.9 || y0 < 1.9 || x1 > 22.1 || y1 > 22.1) why.push("ink outside 2..22")
  const g = groupOf(r.name)
  r.group = g || "-"
  r.ratio = g && med[g] ? +(r.cover / med[g]).toFixed(2) : null
  if (r.ratio !== null && GROUPS[g].length > 1 && Math.abs(r.ratio - 1) > GROUP_TOL) why.push(`weight ${r.ratio}× ${g} median`)
  if (r.name.endsWith("-filled")) {
    const o = by[r.name.replace(/-filled$/, "")]
    if (o) {
      const dmax = Math.max(...r.bbox.map((v, i) => Math.abs(v - o.bbox[i])))
      r.pairDelta = +dmax.toFixed(2)
      if (dmax > 0.25) why.push(`paired bounds differ ${dmax.toFixed(2)}u`)
    }
  }
  r.fail = why
  if (why.length) fails.push(`${r.name}: ${why.join("; ")}`)
}
if (asJson) console.log(JSON.stringify(R, null, 1))
else {
  console.log("glyph            group         cover ratio parts holes gap   bloom  bbox")
  for (const r of R) console.log(`${r.name.padEnd(16)} ${r.group.padEnd(13)} ${r.cover.toFixed(3)} ${String(r.ratio ?? "-").padEnd(5)} ${String(r.parts).padEnd(5)} ${String(r.holes).padEnd(5)} ${String(r.gap ?? "-").padEnd(5)} ${r.bloomParts}/${r.bloomHoles}    ${r.bbox.join(",")}${r.fail.length ? "  ✗ " + r.fail.join("; ") : ""}`)
  console.log(fails.length ? `\n${fails.length} gate failure(s)` : "\nall gates pass")
}
process.exit(fails.length ? 1 : 0)
