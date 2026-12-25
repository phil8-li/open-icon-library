import type { IconMatch, IconSearch, IconSemantics } from "./search.mjs"

/** The words of one language. Ids stand in one string, best first. docs/SEARCH.md explains each field. */
export interface LanguagePack {
  schemaVersion: 1
  locale: string
  fold?: string
  action?: Record<string, string>
  light?: Record<string, string>
  object?: Record<string, string>
  choice?: Record<string, string>
  missing?: Record<string, string>
  /** Single-character morpheme or direction roots, used only when full terms do not match. */
  root?: Record<string, string>
  alias?: Record<string, string>
  abbreviation?: Record<string, string>
  skip?: string[]
  negate?: string[]
  resume?: string[]
  either?: string[]
}

export type MatchStatus = "match" | "ambiguous" | "weak" | "no-match"

export interface MatchReason {
  kind: "action" | "light" | "object" | "choice" | "root" | "related" | "english"
  term: string
  /** What the user typed, if it is not `term`. */
  from?: string
  via?: "alias" | "abbreviation" | "english"
}

export interface PackMatch extends IconMatch {
  /** "keep": never flip it, also from right to left. */
  direction: "mirror" | "keep"
  reasons: MatchReason[]
}

export interface PackResult {
  status: MatchStatus
  matches: PackMatch[]
  ambiguous: string[]
  /** `nearest` is a hint for a person, not an answer. */
  missing: { term: string; nearest: string[] }[]
}

export type PackSearch = (query: string, options?: { limit?: number; category?: string }) => PackResult

export declare function createPackSearch(
  semantics: IconSemantics,
  options: { search: IconSearch; packs?: readonly LanguagePack[] }
): PackSearch
