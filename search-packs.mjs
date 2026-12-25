// Search in other languages, on top of createIconSearch. Imports nothing: the app passes the English search and the packs.
// No I/O, no clock, no global state, and no function that depends on the locale of the system.

const HAN = /[\u3400-\u9fff]/;
const STOP = /[,.;!?。]/;
const WORD = /^[a-z0-9]+/;
const PHRASE = /^[a-z0-9]+(?: [a-z0-9]+)+/;
const ICONS = ["action", "light", "object", "choice", "missing"];
const LISTS = ["skip", "negate", "resume", "either"];

const LATER = 0.65; // The second and later icons of a term.
const REST = 0.35; // What all terms after the leading one can add. LATER + REST * 0.8 < 1, so they cannot change its first icon.
const VIA = { alias: 0.95, english: 0.95, abbreviation: 0.9 };

const fail = (code, message) => Object.assign(new Error(`${code}: ${message}`), { code });
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const isAct = (s) => s.kind === "action" || s.kind === "light" || s.kind === "choice";
const round = (n) => Math.round(Math.min(1, n) * 1e6) / 1e6;
const near = (rows) => rows.filter((r) => rows[0].score - r.score < 0.02);

const normalize = (text, fold) =>
  Array.from(text.normalize("NFKC").toLowerCase(), (c) => fold.get(c) ?? c)
    .join("")
    .replace(/([\u3400-\u9fff])\s+(?=[\u3400-\u9fff])/g, "$1");

function readFold(value, bad) {
  const chars = typeof value === "string" ? Array.from(value) : [""];
  if (chars.length % 2) throw bad('"fold" must be a string of character pairs: the character to replace, then its replacement');
  const fold = new Map();
  for (let i = 0; i < chars.length; i += 2) if (!fold.has(chars[i])) fold.set(chars[i], chars[i + 1]);
  return fold;
}

// Copies everything that a query needs, so a later change of a pack has no effect.
function compile(icons, packs) {
  const fold = new Map();
  const terms = new Map();
  const short = new Map();
  const read = packs.map((pack) => {
    if (!isObj(pack) || pack.schemaVersion !== 1) {
      throw fail("ICON_PACK_VERSION", "A pack must have schemaVersion 1; pass the default export of a pack from the same version of the package.");
    }
    const bad = (what) => fail("ICON_PACK_INVALID", `Pack "${String(pack.locale)}": ${what}.`);
    if (typeof pack.locale !== "string" || !pack.locale) throw bad('"locale" must be a language tag such as "zh-CN"');
    const own = readFold(pack.fold ?? "", bad);
    for (const [from, to] of own) if (!fold.has(from)) fold.set(from, to);
    return { pack, bad, own };
  });

  for (const { pack, bad, own } of read) {
    const seen = new Set();
    const add = (field, term, value) => {
      if (typeof term !== "string" || !term.trim()) throw bad(`"${field}" has an empty term; remove it or write the word`);
      if (normalize(term, own) !== term || term.trim() !== term) {
        throw bad(`no query can reach "${term}" in "${field}"; write it as "${normalize(term, own).trim()}", in lower case and after "fold"`);
      }
      if (seen.has(term)) throw bad(`"${term}" stands twice; keep it in one field`);
      seen.add(term);
      const key = normalize(term, fold); // The fold of another pack can change it.
      if (!terms.has(key)) terms.set(key, value);
    };
    const entries = (field) => {
      const map = pack[field] ?? {};
      if (!isObj(map)) throw bad(`"${field}" must be an object`);
      return Object.entries(map).map(([term, value]) => {
        if (typeof value !== "string") throw bad(`"${term}" in "${field}" must have a string`);
        return [term, value];
      });
    };
    for (const kind of ICONS) {
      for (const [term, value] of entries(kind)) {
        const ids = value.split(" ").filter(Boolean);
        if (!ids.length && kind !== "missing") throw bad(`"${term}" in "${kind}" names no icon; add an id, or move it to "missing"`);
        if (new Set(ids).size < ids.length) throw bad(`"${term}" names an icon twice; name each id once`);
        const unknown = ids.find((id) => !icons.has(id));
        if (unknown !== undefined) throw bad(`"${term}" names the unknown icon "${unknown}"; use an id from the catalog`);
        add(kind, term, { kind, term, ids });
      }
    }
    for (const kind of LISTS) {
      const list = pack[kind] ?? [];
      if (!Array.isArray(list)) throw bad(`"${kind}" must be an array of words`);
      for (const term of list) add(kind, term, { kind, term, ids: [] });
    }
    // An alias can name a term of a pack before this one. An alias of an alias is refused.
    const aliases = entries("alias").map(([from, to]) => {
      const hit = terms.get(normalize(to, fold));
      if (!hit || !ICONS.includes(hit.kind)) throw bad(`the alias "${from}" points at "${to}", which is not a term with icons; name an existing term`);
      return [from, { ...hit, from, via: "alias" }];
    });
    for (const [from, value] of aliases) add("alias", from, value);
    for (const [from, to] of entries("abbreviation")) {
      if (WORD.exec(from)?.[0] !== from || !to.trim()) throw bad(`the abbreviation "${from}" needs small Latin letters or digits, and an English word`);
      if (!short.has(from)) short.set(from, to);
    }
  }
  return { fold, terms, short };
}

export function createPackSearch(semantics, options) {
  const { search, packs = [] } = options ?? {};
  if (!isObj(semantics) || !isObj(semantics.icons) || typeof search !== "function" || !Array.isArray(packs)) {
    throw fail("ICON_PACK_INVALID", "Pass the search data and { search: createIconSearch(semantics), packs: [...] }.");
  }
  const icons = new Map(Object.entries(semantics.icons).map(([id, record]) => [
    id,
    { record, category: record.category, direction: record.direction === "mirror" ? "mirror" : "keep", second: record.sameAs ? 1 : 0 },
  ]));
  const loaded = packs.length > 0;
  const { fold, terms, short } = compile(icons, packs);
  const longest = Math.max(0, ...Array.from(terms.keys(), (term) => term.length));

  const starts = new Set(); // The first one to three letters of each English word in the data.
  const verbs = new Map(); // English action or label -> ids of the icons that have it
  if (loaded) {
    for (const [id, r] of Object.entries(semantics.icons)) {
      const text = [id, r.title, r.category, r.label, semantics.categories?.[r.category], r.actions, r.objects, r.states, r.intents, r.avoid?.map((a) => a.when)];
      for (const w of text.join(" ").toLowerCase().split(/[^a-z0-9]+/)) {
        for (let n = 1; n <= 3; n++) starts.add(w.slice(0, n));
      }
      for (const w of [...(r.actions ?? []), (r.label ?? "").toLowerCase()]) verbs.set(w, (verbs.get(w) ?? new Set()).add(id));
    }
  }
  // The first direct action of each icon: "undo" in Chinese text acts like the Chinese verb.
  const native = new Map();
  for (const t of terms.values()) if (isAct(t) && t.kind !== "choice" && !t.via && !native.has(t.ids[0])) native.set(t.ids[0], t);

  // A word of up to three letters that starts no known word can only have matched by a changed letter.
  const noise = (w) => /^[a-z0-9]{1,3}$/.test(w) && !starts.has(w);
  const result = (status, rows = [], ambiguous = [], missing = []) => ({ status, matches: rows, ambiguous, missing });
  const row = ({ id, score, matched, record }, reasons) => ({ id, score, matched, record, direction: icons.get(id)?.direction ?? "keep", reasons });
  const reason = ({ kind, term, from, via }) => ({ kind, term, ...(via && { from, via }) });
  const gap = ({ term, ids }) => ({ term, nearest: [...ids] });
  const english = (rows, expanded = new Map()) => rows.map((m) =>
    row(m, m.matched.map((term) => reason({ kind: "english", term, from: expanded.get(term), via: expanded.has(term) && "abbreviation" }))));

  // One Latin word, or a phrase that the English search knows well.
  function latin(text) {
    const phrase = PHRASE.exec(text)?.[0];
    const strong = phrase ? search(phrase, { limit: 5 }) : [];
    const from = strong[0]?.score >= 0.8 ? phrase : WORD.exec(text)[0];
    const term = short.get(from) ?? from;
    const rows = from === phrase ? strong : noise(term) ? [] : search(term, { limit: 5 });
    const ids = rows.filter((m) => m.score >= 0.5 && icons.has(m.id)).map((m) => m.id);
    const via = term === from ? "english" : "abbreviation";
    const act = native.get(ids.find((id) => verbs.get(term)?.has(id) && native.has(id)));
    if (act) return { ...act, from, via };
    return { kind: "english", term, ids, from, ...(via === "abbreviation" && { via }) };
  }

  // Splits the text into clauses at "or". A clause has the terms, the concepts without an icon and the weight of what is unknown.
  function read(text) {
    const clauses = [];
    const banned = new Set(); // The first icon of each negated term.
    const avoided = new Set(); // Its other icons. A term that is not negated can still lead to them.
    const missing = new Map();
    let clause;
    const open = () => clauses.push((clause = { spans: [], unknown: [], words: 0, blocked: false }));
    let not = false;
    let lookups = 0;
    open();
    for (let i = 0; i < text.length; ) {
      const left = text.slice(i);
      const word = WORD.exec(left)?.[0];
      let hit; // The longest known term. It does not end inside a Latin word.
      let size = Math.min(longest, left.length) + 1;
      while (!hit && --size >= (word?.length ?? 1)) hit = terms.get(left.slice(0, size));
      if (hit) i += size;
      else if (word) {
        // 16 words, as in the English search.
        hit = ++lookups > 16 ? { ids: [], from: word } : latin(left);
        i += hit.from.length;
        if (!hit.ids.length) {
          clause.words += 1; // An unknown Latin word, or one that the English search is not sure of.
          continue;
        }
      } else {
        if (HAN.test(text[i])) clause.unknown.push(clause.spans.length);
        else if (STOP.test(text[i])) not = false;
        i += 1;
        continue;
      }
      if (hit.kind === "negate") not = true;
      else if (hit.kind === "resume") not = false;
      else if (hit.kind === "skip") continue;
      else if (hit.kind === "either") {
        if (!not) open(); // "Not A or B" excludes both.
      } else if (not) {
        if (hit.kind !== "missing") hit.ids.forEach((id, k) => (k && hit.kind !== "choice" ? avoided : banned).add(id));
      } else if (hit.kind === "missing") {
        missing.set(hit.term, hit);
        // After a verb, the thing is what is missing. Before it, the request itself is.
        if (!clause.spans.some((s) => s.kind === "action" || s.kind === "choice")) clause.blocked = true;
      } else clause.spans.push(hit);
    }
    return { clauses, banned, avoided, missing: [...missing.values()].map(gap) };
  }

  // "Upload a picture or a video" has one verb, so the second thing belongs to the first clause.
  function join(clauses) {
    const heavy = (c) => c.blocked || c.spans.some(isAct);
    if (!clauses.some(heavy)) return clauses.filter((c) => c.spans.length);
    const out = [];
    for (const c of clauses) {
      const last = out.at(-1);
      if (!last || (heavy(last) && heavy(c))) out.push(c);
      else {
        out[out.length - 1] = {
          spans: [...last.spans, ...c.spans],
          unknown: [...last.unknown, ...c.unknown.map((at) => at + last.spans.length)],
          words: last.words + c.words,
          blocked: last.blocked || c.blocked,
        };
      }
    }
    return out;
  }

  function score({ spans, unknown, words, blocked }, banned, avoided, category) {
    if (blocked || !spans.length) return [];
    // The verb leads, and it stands first. Without one, or with a verb such as "add" or "open", the last thing leads: Chinese puts the main noun last.
    const lead = spans.find((s) => s.kind === "action" || s.kind === "choice") ?? spans.findLast((s) => !isAct(s)) ?? spans[0];
    const at = spans.indexOf(lead);
    const rest = spans.filter((s) => s !== lead);
    const thing = !isAct(lead);
    let total = 1 + words * 0.4 + (rest.length ? REST : 0);
    // "Open" and an unknown thing: weak. An unknown character after the main noun makes another thing of it: a phone case is no phone.
    if (lead.kind === "light" && unknown.length + words) total += 0.9;
    for (const place of unknown) total += !thing ? 0.2 : place > at ? 1.1 : 0.3;
    const rows = [];
    lead.ids.forEach((id, k) => {
      if (banned.has(id) || (k && avoided.has(id))) return;
      const icon = icons.get(id);
      if (category !== undefined && icon.category !== category) return;
      const own = (k && lead.kind !== "choice" ? LATER : 1) * (VIA[lead.via] ?? 1);
      const helpers = rest.filter((s) => s.ids.includes(id));
      const help = helpers.reduce((sum, s) => sum + REST * (s.ids[0] === id ? 1 : 0.8) * (VIA[s.via] ?? 1), 0);
      const value = round((own + Math.min(REST, help)) / total);
      if (value < (thing ? 0.5 : 0.4)) return;
      const reasons = [lead, ...helpers].map(reason);
      rows.push(row({ id, score: value, matched: [...new Set(reasons.map((r) => r.from ?? r.term))], record: icon.record }, reasons));
    });
    return rows.sort(order);
  }

  const order = (a, b) => b.score - a.score || icons.get(a.id).second - icons.get(b.id).second || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

  return function find(query, options) {
    if (!loaded || typeof query !== "string") {
      const rows = search(query, options);
      return result(!rows.length ? "no-match" : rows[0].score < 0.5 ? "weak" : "match", english(rows));
    }
    const category = options?.category;
    search("", { category }); // An unknown category throws here, with the message of the English search.
    let limit;
    try {
      limit = Math.min(50, Math.max(1, Math.trunc(Number(options?.limit))));
    } catch {} // Number() throws on a symbol.
    limit ||= 10;

    const text = normalize(query.slice(0, 200), fold);
    if (!HAN.test(text)) {
      const words = text.match(/[a-z0-9]+/g) ?? [];
      const expanded = new Map(words.filter((w) => short.has(w)).flatMap((w) => short.get(w).split(" ").map((to) => [to, w])));
      const request = expanded.size ? text.replace(/[a-z0-9]+/g, (w) => short.get(w) ?? w) : query;
      const rows = search(request, { category, limit: 50 }).filter((m) => !m.matched.every(noise)).slice(0, limit);
      const missing = [...new Set(words.map((w) => terms.get(w)).filter((t) => t?.kind === "missing"))].map(gap);
      return result(!rows.length ? "no-match" : missing.length || rows[0].score < 0.5 ? "weak" : "match", english(rows, expanded), [], missing);
    }

    const { clauses, banned, avoided, missing } = read(text);
    if (!missing.length && !banned.size && !clauses.some((c) => c.spans.length)) {
      // No pack knows a word of it, but the app can have added its own words to the data.
      const rows = search(query, { category, limit }).filter((m) => m.matched.some((w) => HAN.test(w)));
      return result(!rows.length ? "no-match" : rows[0].score < 0.5 ? "weak" : "match", english(rows));
    }
    const found = join(clauses).map((c) => score(c, banned, avoided, category)).filter((rows) => rows.length);
    if (!found.length) return result("no-match", [], [], missing);
    const best = new Map();
    for (const m of found.flat()) if (!(best.get(m.id)?.score >= m.score)) best.set(m.id, m);
    const rows = [...best.values()].sort(order);
    const open = new Set(found.flatMap(near).map((m) => m.id)); // Each alternative counts, also when a thing fits one of them better.
    const ambiguous = open.size > 1 ? rows.filter((m) => open.has(m.id)).map((m) => m.id) : [];
    const status = ambiguous.length ? "ambiguous" : missing.length || rows[0].score < 0.5 ? "weak" : "match";
    return result(status, rows.slice(0, limit), ambiguous, missing);
  };
}
