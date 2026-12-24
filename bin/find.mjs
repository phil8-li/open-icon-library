import fs from "node:fs/promises";
import { createIconSearch } from "../search.mjs";

const readData = async (file) => JSON.parse(await fs.readFile(new URL(`../${file}`, import.meta.url), "utf8"));

const USAGE = [
  "Usage: open-icons find <words...> [--limit 5] [--category id] [--json]",
  "",
  "Find icons from plain English words, offline.",
  "",
  "Options:",
  "  --limit <n>       Maximum matches to return (1-50, default 5)",
  "  --category <id>   Restrict results to one category id",
  "  --json            Print JSON array including React name, module, svg, and sprite addresses",
  "  -h, --help        Show this help message",
].join("\n");

let cachedSearch = null;

async function getSearch() {
  if (!cachedSearch) {
    cachedSearch = createIconSearch(await readData("semantics.json"));
  }
  return cachedSearch;
}

function parseArgs(argv) {
  let limit = 5;
  let category;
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
    if (arg.startsWith("-")) {
      return { error: `Unknown option "${arg}". Run with --help to see valid options.` };
    }
    words.push(arg);
  }

  return { help, limit, category, json, query: words.join(" ").trim() };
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
  let deprecated;
  let reactNames;
  try {
    const search = await getSearch();
    const opts = { limit: parsed.limit };
    if (parsed.category !== undefined) opts.category = parsed.category;
    matches = search(parsed.query, opts);
    deprecated = Object.assign({}, ...(await readData("history.json")).releases.map((release) => release.deprecated));
    if (parsed.json) reactNames = new Map((await readData("inventory.json")).icons.map((icon) => [icon.name, icon.reactExports[0]]));
  } catch (err) {
    stderr.write(`${err?.message || String(err)}\n`);
    return 1;
  }

  if (matches.length === 0) {
    if (parsed.json) stdout.write("[]\n");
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
      ...(m.record.direction ? { direction: m.record.direction } : {}),
      ...(m.record.sameAs ? { sameAs: m.record.sameAs } : {}),
      ...(m.record.variants ? { variants: m.record.variants } : {}),
      ...(m.record.avoid ? { avoid: m.record.avoid } : {}),
      ...(Object.hasOwn(deprecated, m.id) ? { deprecated: deprecated[m.id] } : {}),
      react: reactNames.get(m.id),
      module: `icons/${m.id}`,
      svg: `svg/${m.id}.svg`,
      sprite: `#icon-${m.id}`,
    }));
    stdout.write(`${JSON.stringify(out, null, 2)}\n`);
    return 0;
  }

  const idWidth = Math.max(...matches.map((m) => m.id.length));
  const titleWidth = Math.max(...matches.map((m) => m.record.title.length));
  for (const m of matches) {
    const idCol = m.id.padEnd(idWidth);
    const scoreCol = m.score.toFixed(2).padStart(4);
    const titleCol = m.record.title.padEnd(titleWidth);
    const matchedCol = m.matched.join(", ");
    stdout.write(`${idCol}  ${scoreCol}  ${titleCol}  ${matchedCol}${Object.hasOwn(deprecated, m.id) ? `  (deprecated: use ${deprecated[m.id].use})` : ""}\n`);
  }
  return 0;
}
