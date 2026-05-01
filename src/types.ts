/**
 * Shared types for `nepali-nlp-pro-max`.
 */

/** Detected script of a string. */
export type Script = "devanagari" | "latin" | "mixed" | "none";

/** Options for `removeStopwords` and friends. */
export interface StopwordOptions {
  /** Use this list instead of the bundled default. */
  readonly stopwords?: ReadonlySet<string> | readonly string[];
  /** Additional stopwords to merge with the default. */
  readonly extra?: readonly string[];
  /** Words to exclude from the active stopword set. */
  readonly exclude?: readonly string[];
}

/** Options for the stemmer. */
export interface StemOptions {
  /** Use this suffix list instead of the bundled `CASE_MARKERS`. */
  readonly suffixes?: readonly string[];
  /** Minimum residue length after stripping (default 2 — avoids over-stripping). */
  readonly minResidue?: number;
}

/** A number-word match found inside a longer text by `extractNumbers`. */
export interface NumberMatch {
  /** Parsed value as BigInt. */
  readonly value: bigint;
  /** Raw substring as it appeared in the source. */
  readonly raw: string;
  /** Start index in the source string. */
  readonly start: number;
  /** End index (exclusive) in the source string. */
  readonly end: number;
}
