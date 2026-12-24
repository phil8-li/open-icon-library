// Zero-dependency offline semantic icon search engine.
// Exports only createIconSearch(semantics). No I/O, no clock, no global state.

const STOP = new Set(
  "a an the to of for my this that please icon icons is are be it i me we our your with and or from want need something".split(" ")
);

const W_ID = 3.4;
const W_ACTION = 3.0;
const W_OBJ = 2.5;
const W_STATE = 2.5;
const W_LABEL = 2.0;
const W_INTENT = 1.5;
const W_AVOID = 2.0;
const W_CAT = 0.5;
const W_MAX = 3.4;

const fail = (code, msg) => Object.assign(new Error(`${code}: ${msg}`), { code });
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

function rawTokens(s) {
  const str = /[^\x00-\x7f]/.test(s) ? s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "") : s;
  return str.toLowerCase().split(/[^\p{L}\p{N}\p{M}]+/u).filter(Boolean);
}

function filterTokens(toks, cap) {
  const out = [];
  for (let i = 0; i < toks.length; i++) {
    if (!STOP.has(toks[i])) {
      out.push(toks[i]);
      if (cap && out.length >= cap) break;
    }
  }
  return out;
}

function undouble(s) {
  const n = s.length;
  const c = s[n - 1];
  return n >= 4 && c === s[n - 2] && c !== "l" && c !== "s" && c >= "a" && c <= "z" ? s.slice(0, -1) : s;
}

function stem(w) {
  const n = w.length;
  if (n <= 3) return w;
  if (n > 4 && (w.endsWith("ies") || w.endsWith("ied"))) return w.slice(0, -3) + "y";
  let s = w;
  if (n > 4 && /(?:ss|sh|ch|x|z)es$/.test(s)) s = s.slice(0, -2);
  else if (s.endsWith("s") && !/(?:ss|us|is)$/.test(s)) s = s.slice(0, -1);
  else if (n > 5 && s.endsWith("ing")) s = undouble(s.slice(0, -3));
  else if (n > 4 && s.endsWith("ed")) s = undouble(s.slice(0, -2));
  return s.length >= 5 && s.endsWith("e") && s[s.length - 2] !== "e" ? s.slice(0, -1) : s;
}

function withinEdits(a, b, max, p1, p2, cur) {
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > max) return false;
  if (a === b) return true;
  if (lb >= p1.length) {
    p1 = new Uint8Array(lb + 1);
    p2 = new Uint8Array(lb + 1);
    cur = new Uint8Array(lb + 1);
  }
  for (let j = 0; j <= lb; j++) p1[j] = j;
  for (let i = 1; i <= la; i++) {
    cur[0] = i;
    let low = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= lb; j++) {
      const cb = b.charCodeAt(j - 1);
      let v = Math.min(p1[j] + 1, cur[j - 1] + 1, p1[j - 1] + (ca === cb ? 0 : 1));
      if (i > 1 && j > 1 && ca === b.charCodeAt(j - 2) && a.charCodeAt(i - 2) === cb && p2[j - 2] + 1 < v) {
        v = p2[j - 2] + 1;
      }
      cur[j] = v;
      if (v < low) low = v;
    }
    if (low > max) return false;
    const tmp = p2;
    p2 = p1;
    p1 = cur;
    cur = tmp;
  }
  return p1[lb] <= max;
}

function validate(sem) {
  if (!isObj(sem) || sem.schemaVersion !== 1) {
    throw fail("ICON_SEMANTICS_VERSION", `Invalid schemaVersion (${isObj(sem) ? sem.schemaVersion : typeof sem}); set schemaVersion to 1.`);
  }
  const bad = (what, fix) => fail("ICON_SEMANTICS_INVALID", `Invalid ${what}; ${fix}.`);
  const { categories: cats, icons } = sem;
  if (!isObj(cats)) throw bad("categories", "provide a category map");
  for (const [k, v] of Object.entries(cats)) {
    if (typeof v !== "string" || !v.trim()) throw bad(`categories.${k}`, "provide a non-empty string title");
  }
  if (!isObj(icons)) throw bad("icons", "provide an icons map");

  for (const [id, r] of Object.entries(icons)) {
    if (!isObj(r)) throw bad(`icons.${id}`, "provide an IconRecord object");
    if (typeof r.title !== "string" || !r.title.trim()) throw bad(`${id}.title`, "provide a non-empty string");
    if (typeof r.category !== "string" || !own(cats, r.category)) throw bad(`${id}.category "${r.category}"`, "use a key from categories");
    for (const f of ["actions", "objects", "states", "intents"]) {
      if (r[f] !== undefined && (!Array.isArray(r[f]) || r[f].some((x) => typeof x !== "string"))) {
        throw bad(`${id}.${f}`, "provide an array of strings");
      }
    }
    if (r.label !== undefined && typeof r.label !== "string") throw bad(`${id}.label`, "provide a string");
    if (r.direction !== undefined && r.direction !== "mirror") throw bad(`${id}.direction`, 'use "mirror" or omit');
    if (r.avoid !== undefined) {
      if (!Array.isArray(r.avoid)) throw bad(`${id}.avoid`, "provide an array of { when, use }");
      for (const a of r.avoid) {
        if (!isObj(a) || typeof a.when !== "string" || !a.when.trim() || typeof a.use !== "string" || !own(icons, a.use)) {
          throw bad(`${id}.avoid`, "provide non-empty when and existing icon id in use");
        }
      }
    }
    if (r.variants !== undefined) {
      if (!isObj(r.variants)) throw bad(`${id}.variants`, "provide a state-to-id map");
      for (const [vk, vt] of Object.entries(r.variants)) {
        if (typeof vt !== "string" || !own(icons, vt)) throw bad(`${id}.variants.${vk} "${vt}"`, "use an existing icon id");
      }
    }
    // The target is the preferred id, so it has no sameAs of its own. This also refuses a loop, and the id itself.
    if (r.sameAs !== undefined && (typeof r.sameAs !== "string" || !own(icons, r.sameAs) || icons[r.sameAs]?.sameAs)) {
      throw bad(`${id}.sameAs "${r.sameAs}"`, "use an existing icon id without sameAs");
    }
  }
}

export function createIconSearch(semantics) {
  validate(semantics);

  const cats = semantics.categories;
  const catNames = Object.keys(cats).sort().join(", ");
  const ids = Object.keys(semantics.icons).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const N = ids.length;
  const records = ids.map((id) => semantics.icons[id]);
  const idToIdx = new Map(ids.map((id, i) => [id, i]));
  const categories = records.map((r) => r.category);
  const hasSameAs = Uint8Array.from(records, (r) => (r.sameAs ? 1 : 0));
  const exactTitles = ids.map((id, i) => new Set([rawTokens(id).join(" "), rawTokens(records[i].title).join(" ")]));
  const phrases = Array.from({ length: N }, () => []);
  const incomingAvoid = Array.from({ length: N }, () => []);
  for (let i = 0; i < N; i++) {
    const av = records[i].avoid;
    if (av) for (const a of av) incomingAvoid[idToIdx.get(a.use)].push(a.when);
  }

  const exactMap = new Map();
  const stemMap = new Map();
  const push = (map, k, a, b) => {
    let list = map.get(k);
    if (!list) map.set(k, (list = []));
    list.push(a);
    if (b !== undefined) list.push(b);
  };

  const docExact = new Map();
  const docStem = new Map();
  const addTok = (tok, w) => {
    if ((docExact.get(tok) ?? 0) < w) docExact.set(tok, w);
    const st = stem(tok);
    if ((docStem.get(st) ?? 0) < w) docStem.set(st, w);
  };

  const addField = (d, text, w, bonus, discount) => {
    const toks = filterTokens(rawTokens(text), 0);
    const tw = discount && toks.length > 1 ? w * 0.8 : w;
    for (let i = 0; i < toks.length; i++) addTok(toks[i], tw);
    if (bonus > 0 && toks.length >= 2) {
      phrases[d].push([` ${toks.join(" ")} `, ` ${toks.map(stem).join(" ")} `, bonus]);
    }
  };

  for (let i = 0; i < N; i++) {
    docExact.clear();
    docStem.clear();
    const r = records[i];
    addField(i, ids[i], W_ID, 0.2, false);
    addField(i, r.title, W_ID, 0.2, false);
    if (r.actions) for (const s of r.actions) addField(i, s, W_ACTION, 0.18, true);
    if (r.objects) for (const s of r.objects) addField(i, s, W_OBJ, 0.16, true);
    if (r.states) for (const s of r.states) addField(i, s, W_STATE, 0.16, true);
    if (r.label) addField(i, r.label, W_LABEL, 0.15, false);
    if (r.intents) for (const s of r.intents) addField(i, s, W_INTENT, 0.16, false);
    for (const s of incomingAvoid[i]) addField(i, s, W_AVOID, 0.2, false);
    addField(i, r.category, W_CAT, 0, false);
    addField(i, cats[r.category], W_CAT, 0, false);
    for (const [t, w] of docExact) push(exactMap, t, i, w);
    for (const [s, w] of docStem) push(stemMap, s, i, w);
  }

  const prefix3 = new Map();
  const firstChar = new Map();
  for (const tok of exactMap.keys()) {
    if (tok.length >= 3) push(prefix3, tok.slice(0, 3), tok);
    push(firstChar, tok[0], tok);
  }

  const docSum = new Float64Array(N);
  const docStamp = new Uint32Array(N);
  const wordBest = new Float64Array(N);
  const wordStamp = new Uint32Array(N);
  const docMatched = Array.from({ length: N }, () => []);
  const eP1 = new Uint8Array(64);
  const eP2 = new Uint8Array(64);
  const eCur = new Uint8Array(64);
  let qStamp = 0;
  let wStamp = 0;

  return function search(query, options) {
    const catFilter = options?.category;
    if (catFilter !== undefined && (typeof catFilter !== "string" || !own(cats, catFilter))) {
      throw fail("ICON_CATEGORY_UNKNOWN", `Unknown category "${String(catFilter)}"; use one of: ${catNames}.`);
    }
    let limit;
    try {
      limit = Math.min(50, Math.max(1, Math.trunc(Number(options?.limit))));
    } catch {} // Number() throws on a symbol.
    if (typeof query !== "string" || N === 0) return [];

    const raw = rawTokens(query.slice(0, 200));
    const filtered = filterTokens(raw, 16);
    if (!filtered.length) return [];

    const words = [...new Set(filtered)];
    if (qStamp >= 0xfffffffe) docStamp.fill((qStamp = 0));
    const curQ = ++qStamp;
    const touched = [];
    let maxSum = 0;

    for (let wi = 0; wi < words.length; wi++) {
      const q = words[wi];
      const qStem = stem(q);
      if (wStamp >= 0xfffffffe) wordStamp.fill((wStamp = 0));
      const curW = ++wStamp;
      const hitDocs = [];

      const apply = (list, mult) => {
        if (!list) return;
        for (let k = 0; k < list.length; k += 2) {
          const d = list[k];
          const val = (list[k + 1] / W_MAX) * mult;
          if (wordStamp[d] !== curW) {
            wordStamp[d] = curW;
            wordBest[d] = val;
            hitDocs.push(d);
          } else if (val > wordBest[d]) {
            wordBest[d] = val;
          }
        }
      };

      const ex = exactMap.get(q);
      const st = stemMap.get(qStem);
      apply(ex, 1.0);
      apply(st, 0.9);

      const scanPrefix = (p) => {
        if (p.length < 3) return;
        const b = prefix3.get(p.slice(0, 3));
        if (b) for (let i = 0; i < b.length; i++) if (b[i] !== q && b[i].startsWith(p)) apply(exactMap.get(b[i]), 0.6);
      };
      scanPrefix(q);
      if (qStem !== q) scanPrefix(qStem);

      if (!hitDocs.length && q.length >= 3) {
        const maxE = q.length >= 8 ? 2 : 1;
        const fc = firstChar.get(q[0]);
        if (fc) {
          for (let i = 0; i < fc.length; i++) {
            if (Math.abs(fc[i].length - q.length) <= 2 && withinEdits(q, fc[i], maxE, eP1, eP2, eCur)) {
              apply(exactMap.get(fc[i]), 0.4);
            }
          }
        }
      }

      const df = st ? st.length / 2 : ex ? ex.length / 2 : hitDocs.length;
      const idf = Math.log(1 + (df > 0 ? N / df : N));
      maxSum += idf;

      for (let j = 0; j < hitDocs.length; j++) {
        const d = hitDocs[j];
        if (docStamp[d] !== curQ) {
          docStamp[d] = curQ;
          docSum[d] = wordBest[d] * idf;
          docMatched[d] = [q];
          touched.push(d);
        } else {
          docSum[d] += wordBest[d] * idf;
          docMatched[d].push(q);
        }
      }
    }

    if (!touched.length || maxSum <= 0) return [];

    const normRaw = raw.join(" ");
    const normQ = ` ${filtered.join(" ")} `;
    const stemQ = ` ${filtered.map(stem).join(" ")} `;
    const scored = [];

    for (let i = 0; i < touched.length; i++) {
      const d = touched[i];
      if (catFilter !== undefined && categories[d] !== catFilter) continue;
      let bonus = exactTitles[d].has(normRaw) ? 0.2 : 0;
      if (!bonus) {
        for (const [np, sp, pb] of phrases[d]) {
          if (normQ.includes(np) && pb > bonus) bonus = pb;
          else if (stemQ.includes(sp) && pb * 0.9 > bonus) bonus = pb * 0.9;
        }
      }
      const score = Math.round(Math.min(1, (docSum[d] / maxSum) * 0.85 + bonus) * 1e6) / 1e6;
      scored.push({ d, id: ids[d], score, matched: docMatched[d], record: records[d] });
    }

    scored.sort((a, b) =>
      b.score - a.score || hasSameAs[a.d] - hasSameAs[b.d] || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
    );
    return scored.slice(0, limit || 10).map(({ id, score, matched, record }) => ({ id, score, matched, record }));
  };
}
