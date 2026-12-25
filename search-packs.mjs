// Search in other languages, on top of createIconSearch. Imports nothing.

const HAN = /[\u3400-\u9fff]/;
const STOP = /[,.;:!?。]/;
const WORD = /^[a-z0-9]+/;
const PHRASE = /^[a-z0-9]+(?: [a-z0-9]+)+/;
const ABBR_VAL = /^[a-z0-9]+(?: [a-z0-9]+)*$/;
const ICONS = ["action", "light", "object", "choice", "missing"];
const LISTS = ["skip", "negate", "resume", "either"];

const LATER = 0.65; // The second and later icons of a term.
const REST = 0.3; // The most that all other terms add. LATER + REST < 1, so they never change the first icon.
const VIA = { alias: 0.95, english: 0.95, abbreviation: 0.9 };

const fail = (code, message) => Object.assign(new Error(`${code}: ${message}`), { code });
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const isAct = (s) => s.kind === "action" || s.kind === "light" || s.kind === "choice";
const leadOf = (spans) => spans.find((s) => s.kind === "action" || s.kind === "choice") ?? spans.findLast((s) => !isAct(s)) ?? spans[0];
const round = (n) => Math.round(Math.min(1, n) * 1e6) / 1e6;
const near = (rows) => rows.filter((r) => rows[0].score - r.score < 0.02);

const normalize = (text, fold) =>
  Array.from(text.normalize("NFKC").toLowerCase(), (c) => fold.get(c) ?? c)
    .join("")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/([\u3400-\u9fff]) (?=[\u3400-\u9fff])/g, "$1");

function readFold(value, bad) {
  const chars = typeof value === "string" ? Array.from(value) : [""];
  if (chars.length % 2) throw bad('"fold" must be a string of character pairs');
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
      throw fail("ICON_PACK_VERSION", "Pass the default export of a pack with schemaVersion 1.");
    }
    const name = typeof pack.locale === "string" ? pack.locale : typeof pack.locale;
    const bad = (what) => fail("ICON_PACK_INVALID", `Pack "${name}": ${what}.`);
    if (typeof pack.locale !== "string" || !pack.locale.trim()) throw bad('"locale" must be a tag such as "zh-CN"');
    const own = readFold(pack.fold === undefined ? "" : pack.fold, bad);
    for (const [from, to] of own) if (!fold.has(from)) fold.set(from, to);
    return { pack, bad, own };
  });

  for (const { pack, bad, own } of read) {
    const seen = new Set();
    const add = (field, term, value) => {
      if (typeof term !== "string" || !term.trim()) throw bad(`"${field}" has an empty term; remove it`);
      const plain = normalize(term, own);
      if (plain !== term) throw bad(`no query can reach "${term}"; write "${plain}"`);
      if (seen.has(term)) throw bad(`"${term}" stands twice; keep it in one field`);
      seen.add(term);
      const key = normalize(term, fold); // The fold of another pack can change it.
      if (!terms.has(key)) terms.set(key, value);
    };
    const entries = (field) => {
      const map = pack[field] === undefined ? {} : pack[field];
      if (!isObj(map)) throw bad(`"${field}" must be an object`);
      const list = Object.entries(map);
      for (const [term, value] of list) if (typeof value !== "string") throw bad(`"${term}" must have a string`);
      return list;
    };
    for (const kind of ICONS) {
      for (const [term, value] of entries(kind)) {
        const ids = value.split(" ").filter(Boolean);
        if (!ids.length && kind !== "missing") throw bad(`"${term}" in "${kind}" names no icon; use "missing"`);
        if (new Set(ids).size < ids.length) throw bad(`"${term}" names an icon twice; keep one`);
        const unknown = ids.find((id) => !icons.has(id));
        if (unknown !== undefined) throw bad(`"${term}" names the unknown icon "${unknown}"; use an id from the catalog`);
        add(kind, term, { kind, term, ids });
      }
    }
    for (const kind of LISTS) {
      const list = pack[kind] === undefined ? [] : pack[kind];
      if (!Array.isArray(list)) throw bad(`"${kind}" must be an array of words`);
      for (const term of list) add(kind, term, { kind, term, ids: [] });
    }
    const aliases = entries("alias").map(([from, to]) => {
      const hit = terms.get(normalize(to, fold));
      if (!hit || !ICONS.includes(hit.kind)) throw bad(`the alias "${from}" points at "${to}", which is not a term; name one that exists`);
      return [from, { ...hit, from, via: "alias" }];
    });
    for (const [from, value] of aliases) add("alias", from, value);
    for (const [from, to] of entries("abbreviation")) {
      if (WORD.exec(from)?.[0] !== from || !ABBR_VAL.test(to)) throw bad(`"${from}" needs a-z or 0-9, and an ASCII English word`);
      const plain = normalize(from, own);
      if (plain !== from) throw bad(`no query can reach "${from}"; write "${plain}"`);
      const key = normalize(from, fold);
      if (!short.has(key)) short.set(key, to);
    }
  }
  return { fold, terms, short };
}

export function createPackSearch(semantics, options) {
  if (!isObj(options)) {
    throw fail("ICON_PACK_INVALID", "Pass the data and { search: createIconSearch(data), packs: [] }.");
  }
  const { search, packs = [] } = options;
  if (!isObj(semantics) || !isObj(semantics.icons) || typeof search !== "function" || !Array.isArray(packs)) {
    throw fail("ICON_PACK_INVALID", "Pass the data and { search: createIconSearch(data), packs: [] }.");
  }
  const icons = new Map(Object.entries(semantics.icons).map(([id, record]) => [
    id,
    { record, category: record.category, direction: record.direction === "mirror" ? "mirror" : "keep", second: record.sameAs ? 1 : 0 },
  ]));
  const loaded = packs.length > 0;
  const { fold, terms, short } = compile(icons, packs);
  const longest = Math.max(0, ...Array.from(terms.keys(), (term) => term.length));

  const starts = new Set(); // The first letters of each English word in the data.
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
  // The first direct action of each icon:
  const native = new Map();
  for (const t of terms.values()) if (isAct(t) && t.kind !== "choice" && !t.via && !native.has(t.ids[0])) native.set(t.ids[0], t);

  // A word of up to three letters that starts no known word can only have matched by a changed letter.
  const noise = (w) => /^[a-z0-9]{1,3}$/.test(w) && !starts.has(w);
  const grade = (rows) => (!rows.length ? "no-match" : rows[0].score < 0.5 ? "weak" : "match");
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

  // Splits the text into clauses at "or".
  function read(text) {
    const clauses = [];
    const banned = new Set(); // The first icon of each negated target.
    const avoided = new Set(); // Its other icons. Another term can still lead to them.
    const missing = new Map();
    let clause;
    const open = () => clauses.push((clause = { spans: [], unknown: [], words: 0, blocked: false }));
    let not = false;
    let sawNeg = false;
    let neg = [];
    const ban = () => {
      if (!neg.length) return;
      // When a negated clause has a verb, only the verb is excluded so a later clause can still affirm the object.
      const acts = neg.filter((s) => s.kind === "action" || s.kind === "choice");
      for (const hit of acts.length ? acts : [leadOf(neg)]) {
        hit.ids.forEach((id, k) => (k && hit.kind !== "choice" ? avoided : banned).add(id));
      }
      neg = [];
    };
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
        hit = ++lookups > 16 ? { ids: [], from: word } : latin(left);
        i += hit.from.length;
        if (!hit.ids.length) {
          if (!not) clause.words += 1;
          continue;
        }
      } else {
        if (HAN.test(text[i])) {
          if (!not) clause.unknown.push(clause.spans.length);
        } else if (STOP.test(text[i])) {
          ban();
          not = false;
        }
        i += 1;
        continue;
      }
      if (hit.kind === "negate") {
        ban();
        not = sawNeg = true;
      } else if (hit.kind === "resume") {
        ban();
        not = false;
      } else if (hit.kind === "skip") continue;
      else if (hit.kind === "either") {
        if (not) ban(); // "Not A or B" excludes both.
        else open();
      } else if (not) {
        if (hit.kind !== "missing") neg.push(hit);
      } else if (hit.kind === "missing") {
        missing.set(hit.term, hit);
        // "Stop printing" has a stop icon. "Pause the video" has no icon at all.
        if (!clause.spans.some((s) => s.kind === "action" || s.kind === "choice")) clause.blocked = true;
      } else clause.spans.push(hit);
    }
    ban();
    return { clauses, banned, avoided, sawNeg, missing: [...missing.values()].map(gap) };
  }

  // "Upload a picture or a video" has one verb for two things, so the two clauses are one request.
  function join(clauses) {
    const nonEmpty = clauses.filter((c) => c.blocked || c.spans.length);
    const pureObj = (c) => !c.blocked && c.spans.every((s) => !isAct(s));
    const verbWithObj = (c) => !c.blocked && c.spans.some((s) => s.kind === "action") && c.spans.some((s) => !isAct(s));
    const objThenVerb = (c) => !c.blocked && !isAct(c.spans[0]) && c.spans.some((s) => s.kind === "action");
    const out = [];
    for (const c of nonEmpty) {
      const last = out.at(-1);
      if (last && ((verbWithObj(last) && pureObj(c)) || (pureObj(last) && objThenVerb(c)))) {
        out[out.length - 1] = {
          spans: [...last.spans, ...c.spans],
          unknown: [...last.unknown, ...c.unknown.map((at) => at + last.spans.length)],
          words: last.words + c.words,
          blocked: false,
        };
      } else out.push(c);
    }
    return out;
  }

  function score({ spans, unknown, words, blocked }, banned, avoided, category) {
    if (blocked || !spans.length) return [];
    // The first verb leads. Without one, or with a light one, the last thing leads: Chinese puts the main noun last.
    const lead = leadOf(spans);
    const at = spans.indexOf(lead);
    const rest = spans.filter((s) => s !== lead);
    const thing = !isAct(lead);
    // An unknown Chinese prefix before a non-action English noun is noise, not a match.
    if (lead.kind === "english" && unknown.length >= 2 && spans.every((s) => s.kind === "english")) return [];
    let total = 1 + words * 0.4 + (rest.length ? REST : 0);
    if (lead.kind === "light") {
      if (unknown.length + words) total += 0.9 + unknown.length * 0.2;
    } else if (!thing) {
      total += Math.min(0.6, unknown.length * 0.12);
    } else {
      // An unknown character after the main noun makes another thing of it: a phone case is no phone.
      const hasLight = rest.some((s) => s.kind === "light");
      let pre = 0;
      for (const place of unknown) {
        if (place > at) total += 1.1;
        else pre += 1;
      }
      total += hasLight ? Math.min(0.6, pre * 0.2) : pre * 0.3;
    }
    const mult = VIA[lead.via] ?? 1;
    const rows = [];
    lead.ids.forEach((id, k) => {
      if (banned.has(id) || (k && lead.kind !== "choice" && avoided.has(id))) return;
      const icon = icons.get(id);
      if (category !== undefined && icon.category !== category) return;
      const primary = k === 0 || lead.kind === "choice";
      const own = (primary ? 1 : LATER) * mult;
      const helpers = rest.filter((s) => s.ids.includes(id));
      const help = helpers.reduce((sum, s) => sum + REST * (s.ids[0] === id ? 1 : 0.8) * (VIA[s.via] ?? 1), 0);
      const value = round((own + Math.min(REST, help) * mult) / total);
      if (value < (thing ? 0.5 : 0.4)) return;
      const reasons = [lead, ...helpers].map(reason);
      rows.push({
        primary,
        match: row({ id, score: value, matched: [...new Set(reasons.map((r) => r.from ?? r.term))], record: icon.record }, reasons),
      });
    });
    return rows.sort((a, b) => order(a.match, b.match));
  }

  const order = (a, b) => b.score - a.score || icons.get(a.id).second - icons.get(b.id).second || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

  return function find(query, options) {
    if (!loaded || typeof query !== "string") {
      const rows = search(query, options);
      return result(grade(rows), english(rows));
    }
    const category = options?.category;
    search("", { category }); // An unknown category throws here.
    let limit;
    try {
      limit = Math.min(50, Math.max(1, Math.trunc(Number(options?.limit))));
    } catch {}
    limit ||= 10;

    const text = normalize(query.slice(0, 200), fold);
    if (!HAN.test(text)) {
      const words = text.match(/[a-z0-9]+/g) ?? [];
      const expanded = new Map(words.filter((w) => short.has(w)).flatMap((w) => short.get(w).split(" ").map((to) => [to, w])));
      const request = expanded.size ? text.replace(/[a-z0-9]+/g, (w) => short.get(w) ?? w) : query;
      const allRows = search(request, { category, limit: 50 }).filter((m) => !m.matched.every(noise));
      const rows = allRows.slice(0, limit);
      const missing = [...new Set(words.map((w) => terms.get(w)).filter((t) => t?.kind === "missing"))].map(gap);
      const tied = words.some((w) => terms.get(w)?.kind === "choice") && allRows.length > 1 ? near(allRows).map((m) => m.id) : [];
      const ambiguous = tied.length > 1 ? tied : [];
      const status = !rows.length ? "no-match" : missing.length ? "weak" : ambiguous.length ? "ambiguous" : grade(rows);
      return result(status, english(rows, expanded), ambiguous, missing);
    }

    const { clauses, banned, avoided, sawNeg, missing } = read(text);
    if (!missing.length && !banned.size && !sawNeg && !clauses.some((c) => c.spans.length)) {
      // The app can have added its own words to the data.
      const rows = search(query, { category, limit }).filter((m) => m.matched.some((w) => HAN.test(w)));
      return result(grade(rows), english(rows));
    }
    const found = join(clauses).map((c) => score(c, banned, avoided, category)).filter((list) => list.length);
    if (!found.length) return result("no-match", [], [], missing);
    const best = new Map();
    for (const { match } of found.flat()) if (!(best.get(match.id)?.score >= match.score)) best.set(match.id, match);
    const rows = [...best.values()].sort(order);
    const top = rows[0].score;
    const open = new Set(
      found.flatMap((list) =>
        list.filter((e) => list[0].match.score - e.match.score < 0.02 && (e.primary || top - e.match.score < 0.02)).map((e) => e.match.id)
      )
    );
    const ambiguous = open.size > 1 ? rows.filter((m) => open.has(m.id)).map((m) => m.id) : [];
    const status = ambiguous.length ? "ambiguous" : missing.length ? "weak" : grade(rows);
    return result(status, rows.slice(0, limit), ambiguous, missing);
  };
}
