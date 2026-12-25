import type { IconMatch, IconSearch, IconSemantics } from "./search.mjs"

/** The words of one language. Every key is a word as `fold` leaves it, and every list of ids is one string, best first. */
export interface LanguagePack {
  schemaVersion: 1
  locale: string
  /** Pairs of characters: one to replace, then its replacement. For example traditional and simplified. */
  fold?: string
  /** A verb. The first one in a request leads. */
  action?: Record<string, string>
  /** A verb such as "add" or "open". The thing in the request leads, if there is one. */
  light?: Record<string, string>
  object?: Record<string, string>
  /** A word with several equal meanings. The answer is "ambiguous". */
  choice?: Record<string, string>
  /** A concept without an icon, with related ids or an empty string. */
  missing?: Record<string, string>
  /** A synonym, a regional word or a known typing mistake, and the term that it stands for. */
  alias?: Record<string, string>
  /** A short Latin form and its English word. */
  abbreviation?: Record<string, string>
  /** Words without a meaning for the search. */
  skip?: string[]
  /** "Not": excludes the terms after it, up to a `resume` word or the end of the part of the sentence. */
  negate?: string[]
  resume?: string[]
  /** "Or": both sides stay open. */
  either?: string[]
}

export type MatchStatus = "match" | "ambiguous" | "weak" | "no-match"

export interface MatchReason {
  kind: "action" | "light" | "object" | "choice" | "english"
  term: string
  /** What the user typed, when it is not `term`. */
  from?: string
  via?: "alias" | "abbreviation" | "english"
}

export interface PackMatch extends IconMatch {
  /** "mirror": flip it in a layout from right to left. "keep": never flip it. */
  direction: "mirror" | "keep"
  reasons: MatchReason[]
}

export interface PackResult {
  status: MatchStatus
  matches: PackMatch[]
  /** The ids that fit equally well. Empty unless `status` is "ambiguous". */
  ambiguous: string[]
  /** Concepts of the request that no icon shows. `nearest` is for a person, not an answer. */
  missing: { term: string; nearest: string[] }[]
}

export type PackSearch = (query: string, options?: { limit?: number; category?: string }) => PackResult

export declare function createPackSearch(
  semantics: IconSemantics,
  options: { search: IconSearch; packs?: readonly LanguagePack[] }
): PackSearch
