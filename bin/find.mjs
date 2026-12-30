import fs from "node:fs/promises";
import { createIconSearch } from "../search.mjs";

const readData = async (file) => JSON.parse(await fs.readFile(new URL(`../${file}`, import.meta.url), "utf8"));

const USAGE = [
  "Usage: open-icons find <words...> [--limit 5] [--category id] [--lang id] [--json]",
  "",
  "Find icons from plain English words, offline.",
  "",
  "Options:",
  "  --limit <n>       Maximum matches to return (1-50, default 5)",
  "  --category <id>   Restrict results to one category id",
  "  --lang <id>       Also read words of this language: zh-CN",
  "  --json            Print JSON array including React name, module, svg, and sprite addresses",
  "                    With --lang: an object with status, matches, ambiguous and missing",
  "  -h, --help        Show this help message",
].join("\n");

// Loaded only with --lang.
const PACKS = {
  "zh-CN": () => import("../packs/zh-CN.mjs"),
};

let cachedSearch = null;

async function getSearch() {
  if (!cachedSearch) {
    cachedSearch = createIconSearch(await readData("semantics.json"));
  }
  return cachedSearch;
}

async function getPackSearch(lang) {
  const semantics = await readData("semantics.json");
  const [{ createPackSearch }, { default: pack }] = await Promise.all([import("../search-packs.mjs"), PACKS[lang]()]);
  return createPackSearch(semantics, { search: createIconSearch(semantics), packs: [pack] });
}

function parseArgs(argv) {
  let limit = 5;
  let category;
  let lang;
  let json = false;
  let help = false;
  const words = [];
  let positionalOnly = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (positionalOnly) {
      words.push(arg);
      continue;
    }
    if (arg === "--") {
      positionalOnly = true;
      continue;
    }
    if (arg === "-h" || arg === "--help") {
      help = true;
      continue;
    }
    if (arg === "--json") {
      json = true;
      continue;
    }
    if (arg === "--limit" || arg.startsWith("--limit=")) {
      const val = arg === "--limit" ? argv[++i] : arg.slice("--limit=".length);
      if (val === undefined || val === "" || !/^\d+$/.test(val)) {
        return { error: `Invalid --limit value "${val ?? ""}". Pass an integer from 1 to 50.` };
      }
      const n = Number(val);
      if (n < 1 || n > 50) {
        return { error: `Invalid --limit value "${val}". Pass an integer from 1 to 50.` };
      }
      limit = n;
      continue;
    }
    if (arg === "--category" || arg.startsWith("--category=")) {
      const val = arg === "--category" ? argv[++i] : arg.slice("--category=".length);
      if (val === undefined || val === "" || val.startsWith("-")) {
        return { error: "Missing value for --category. Pass a category id such as navigation or status." };
      }
      category = val;
      continue;
    }
    if (arg === "--lang" || arg.startsWith("--lang=")) {
      const val = arg === "--lang" ? argv[++i] : arg.slice("--lang=".length);
      if (val === undefined || !Object.hasOwn(PACKS, val)) {
        return { error: `Unknown --lang value "${val ?? ""}". Use one of: ${Object.keys(PACKS).join(", ")}.` };
      }
      lang = val;
      continue;
    }
    if (arg.startsWith("-")) {
      return { error: `Unknown option "${arg}". Run with --help to see valid options.` };
    }
    words.push(arg);
  }

  return { help, limit, category, lang, json, query: words.join(" ").trim() };
}

export async function run(argv = [], io = {}) {
  const stdout = io.stdout ?? process.stdout;
  const stderr = io.stderr ?? process.stderr;

  const parsed = parseArgs(Array.isArray(argv) ? argv : []);
  if (parsed.error) {
    stderr.write(`Error: ${parsed.error}\n${USAGE}\n`);
    return 2;
  }
  if (parsed.help) {
    stdout.write(`${USAGE}\n`);
    return 0;
  }
  if (!parsed.query) {
    stderr.write(`Error: Missing search query words.\n${USAGE}\n`);
    return 2;
  }

  let matches;
  let found; // The whole answer, only with --lang.
  let deprecated;
  let reactNames;
  try {
    const search = parsed.lang ? await getPackSearch(parsed.lang) : await getSearch();
    const opts = { limit: parsed.limit };
    if (parsed.category !== undefined) opts.category = parsed.category;
    const answer = search(parsed.query, opts);
    if (parsed.lang) found = answer;
    matches = found ? found.matches : answer;
    deprecated = Object.assign({}, ...(await readData("history.json")).releases.map((release) => release.deprecated));
    reactNames = new Map((await readData("inventory.json")).icons.map((icon) => [icon.name, icon.reactExports[0]]));
  } catch (err) {
    stderr.write(`${err?.message || String(err)}\n`);
    return 1;
  }

  for (const { term, nearest } of found?.missing ?? []) {
    stderr.write(`No icon shows "${term}".${nearest.length ? ` Related, but not the same: ${nearest.join(", ")}.` : ""}\n`);
  }
  if (matches.length === 0) {
    if (parsed.json) stdout.write(found ? `${JSON.stringify(found, null, 2)}\n` : "[]\n");
    stderr.write(
      `No icons matched "${parsed.query}". Try a plain object (bell, folder, lock) or action (delete, edit, send).\n`
    );
    return 1;
  }

  if (parsed.json) {
    const out = matches.map((m) => ({
      id: m.id,
      score: Number(m.score.toFixed(4)),
      title: m.record.title,
      category: m.record.category,
      matched: m.matched,
      ...(m.record.label ? { label: m.record.label } : {}),
      ...(found ? { direction: m.direction, reasons: m.reasons } : m.record.direction ? { direction: m.record.direction } : {}),
      ...(m.record.sameAs ? { sameAs: m.record.sameAs } : {}),
      ...(m.record.variants ? { variants: m.record.variants } : {}),
      ...(m.record.avoid ? { avoid: m.record.avoid } : {}),
      ...(Object.hasOwn(deprecated, m.id) ? { deprecated: deprecated[m.id] } : {}),
      react: reactNames.get(m.id),
      module: `icons/${m.id}`,
      svg: `svg/${m.id}.svg`,
      sprite: `#icon-${m.id}`,
    }));
    stdout.write(`${JSON.stringify(found ? { ...found, matches: out } : out, null, 2)}\n`);
    return 0;
  }

  if (found?.status === "ambiguous") stderr.write(`"${parsed.query}" fits more than one icon equally: ${found.ambiguous.join(", ")}.\n`);
  if (found?.status === "weak") stderr.write(`No icon fits all of "${parsed.query}". Look at these before you use one.\n`);

  const idWidth = Math.max(...matches.map((m) => m.id.length));
  const titleWidth = Math.max(...matches.map((m) => m.record.title.length));
  for (const m of matches) {
    const idCol = m.id.padEnd(idWidth);
    const scoreCol = m.score.toFixed(2).padStart(4);
    const titleCol = m.record.title.padEnd(titleWidth);
    const matchedCol = m.matched.join(", ");
    stdout.write(`${idCol}  ${scoreCol}  ${titleCol}  ${matchedCol}${Object.hasOwn(deprecated, m.id) ? `  (deprecated: use ${deprecated[m.id].use})` : ""}\n`);
  }
  stdout.write(`import { ${reactNames.get(matches[0].id)} } from "@phil8-li/open-icon-library/react"\n`);
  return 0;
}
