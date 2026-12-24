export interface IconRecord {
  title: string
  category: string
  actions?: string[]
  objects?: string[]
  states?: string[]
  intents?: string[]
  label?: string
  direction?: "mirror"
  avoid?: { when: string; use: string }[]
  variants?: Record<string, string>
  sameAs?: string
}

export interface IconSemantics {
  schemaVersion: 1
  categories: Record<string, string>
  icons: Record<string, IconRecord>
}

export interface IconMatch {
  id: string
  score: number
  matched: string[]
  record: IconRecord
}

export type IconSearch = (
  query: string,
  options?: { limit?: number; category?: string }
) => IconMatch[]

export declare function createIconSearch(semantics: IconSemantics): IconSearch
