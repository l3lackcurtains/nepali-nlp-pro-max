import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  CASE_MARKERS,
  NUMBER_WORDS,
  STOPWORDS,
  containsDevanagari,
  containsLatin,
  detectScript,
  extractNumbers,
  isDevanagari,
  isStopword,
  mixedScriptRatio,
  normalize,
  parseNumberWord,
  removeStopwords,
  stem,
  stemAll,
  stripZeroWidth,
  toNFC,
  tokenizeCharacters,
  tokenizeSentences,
  tokenizeWords,
} from "../src/index.js";

const constantsSource = readFileSync(
  new URL("../src/constants.ts", import.meta.url),
  "utf8",
);

/** Pull the quoted string literals out of one curated list in constants.ts. */
function listLiterals(marker: string): string[] {
  const start = constantsSource.indexOf(marker);
  expect(start).toBeGreaterThan(-1);
  const assign = constantsSource.indexOf("=", start);
  const open = constantsSource.indexOf("[", assign);
  expect(open).toBeGreaterThan(-1);
  let depth = 0;
  let end = open;
  for (let i = open; i < constantsSource.length; i++) {
    const ch = constantsSource[i];
    if (ch === "[") depth++;
    else if (ch === "]") {
      depth--;
      if (depth === 0) {
        end = i;
        break;
      }
    }
  }
  const body = constantsSource
    .slice(open + 1, end)
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/[^\n]*/g, "");
  return [...body.matchAll(/"([^"]+)"/g)].map((m) => m[1]!);
}

describe("regression: invalid input is reported as a TypeError", () => {
  it("normalize", () => {
    expect(() => normalize(null as unknown as string)).toThrow(TypeError);
    expect(() => normalize(undefined as unknown as string)).toThrow(TypeError);
    expect(() => normalize(42 as unknown as string)).toThrow(TypeError);
    expect(() => normalize(null as unknown as string)).toThrow(
      /normalize\(\) expects a string/,
    );
  });

  it("stripZeroWidth / toNFC", () => {
    expect(() => stripZeroWidth(null as unknown as string)).toThrow(TypeError);
    expect(() => toNFC(undefined as unknown as string)).toThrow(TypeError);
  });

  it("tokenizers", () => {
    expect(() => tokenizeSentences(null as unknown as string)).toThrow(TypeError);
    expect(() => tokenizeWords(null as unknown as string)).toThrow(TypeError);
    expect(() => tokenizeCharacters(null as unknown as string)).toThrow(TypeError);
  });

  it("stemmer", () => {
    expect(() => stem(null as unknown as string)).toThrow(TypeError);
    expect(() => stem(7 as unknown as string)).toThrow(TypeError);
    expect(() => stemAll(null as unknown as string[])).toThrow(TypeError);
  });

  it("stopwords", () => {
    expect(() => isStopword(null as unknown as string)).toThrow(TypeError);
    expect(() => removeStopwords(null as unknown as string[])).toThrow(TypeError);
    expect(() =>
      removeStopwords([1, 2] as unknown as string[]),
    ).toThrow(TypeError);
  });

  it("script detection", () => {
    expect(() => isDevanagari(null as unknown as string)).toThrow(TypeError);
    expect(() => containsDevanagari(null as unknown as string)).toThrow(TypeError);
    expect(() => containsLatin(null as unknown as string)).toThrow(TypeError);
    expect(() => detectScript(null as unknown as string)).toThrow(TypeError);
    expect(() => mixedScriptRatio(null as unknown as string)).toThrow(TypeError);
  });

  it("number extraction", () => {
    expect(() => parseNumberWord(null as unknown as string)).toThrow(TypeError);
    expect(() => extractNumbers(null as unknown as string)).toThrow(TypeError);
  });
});

describe("regression: normalizer", () => {
  const corpus = [
    "नेपा‌ल",
    "नेपा‍ल",
    "क़",
    "क़",
    "ॐ नमः",
    "कृष्ण",
    "डा",
    "ढ़",
    "देखेँ",
    "छिँ",
    "०१२३४५६७८९",
    "  नेपाल   मित्र  ",
    "नबस",
    "a‌b",
  ];

  it("is idempotent", () => {
    for (const s of corpus) {
      const once = normalize(s);
      expect(normalize(once)).toBe(once);
    }
  });

  it("canonicalises both nukta spellings to the same string", () => {
    // U+0958 (pre-composed) and ka + nukta are in the Unicode composition
    // exclusion list, so NFC maps both to the decomposed form.
    const precomposed = "क़";
    const decomposed = "क़";
    expect(normalize(precomposed)).toBe(normalize(decomposed));
  });
});

describe("regression: tokenizers", () => {
  it("word tokenizer splits on an ASCII hyphen like it does on – and —", () => {
    expect(tokenizeWords("नयाँ-पुरानो")).toEqual(["नयाँ", "पुरानो"]);
    expect(tokenizeWords("a-b")).toEqual(["a", "b"]);
  });

  it("word tokenizer splits on the ellipsis character", () => {
    expect(tokenizeWords("राम्रो…")).toEqual(["राम्रो"]);
  });

  it("word tokenizer drops ZWNJ / ZWJ", () => {
    expect(tokenizeWords("नेपा‌ल")).toEqual(["नेपाल"]);
  });

  it("sentence tokenizer drops ZWNJ / ZWJ", () => {
    expect(tokenizeSentences("नेपा‌ल। राम्रो")).toEqual([
      "नेपाल।",
      "राम्रो",
    ]);
  });

  it("sentence tokenizer never splits on a Latin period", () => {
    expect(tokenizeSentences("Hello. World.")).toEqual(["Hello. World."]);
    expect(tokenizeSentences("म. डा. लेख")).toEqual(["म. डा. लेख"]);
  });
});

describe("regression: stemmer", () => {
  it("strips the longest matching suffix whatever the suffix order", () => {
    const suffixes = ["मा", "हरूमा"];
    expect(stem("किताबहरूमा", { suffixes })).toBe("किताब");
    expect(stem("किताबहरूमा", { suffixes: ["हरूमा", "मा"] })).toBe(
      "किताब",
    );
  });

  it("keeps the documented default behaviour", () => {
    expect(stem("नेपालमा")).toBe("नेपाल");
    expect(stem("किताबहरू")).toBe("किताब");
    expect(stem("मानिसहरूले")).toBe("मानिस");
    expect(stem("गर्नु")).toBe("गर्");
  });
});

describe("regression: shared collections are immutable", () => {
  it("STOPWORDS rejects mutation", () => {
    const before = STOPWORDS.size;
    expect(() => (STOPWORDS as Set<string>).add("ह्याक")).toThrow(TypeError);
    expect(() => (STOPWORDS as Set<string>).delete("म")).toThrow(TypeError);
    expect(() => (STOPWORDS as Set<string>).clear()).toThrow(TypeError);
    expect(STOPWORDS.size).toBe(before);
    expect(STOPWORDS.has("म")).toBe(true);
  });

  it("CASE_MARKERS is frozen", () => {
    expect(() => (CASE_MARKERS as string[]).push("ह्याक")).toThrow(TypeError);
    expect(CASE_MARKERS).not.toContain("ह्याक");
  });

  it("NUMBER_WORDS rejects mutation", () => {
    expect(() => (NUMBER_WORDS as Map<string, bigint>).set("ह्याक", 1n)).toThrow(
      TypeError,
    );
    expect(() => (NUMBER_WORDS as Map<string, bigint>).delete("एक")).toThrow(
      TypeError,
    );
    expect(NUMBER_WORDS.has("एक")).toBe(true);
  });
});

describe("regression: curated lists have no duplicate entries", () => {
  it("STOPWORDS", () => {
    const literals = listLiterals("export const STOPWORDS");
    expect(literals.length).toBeGreaterThan(200);
    expect(new Set(literals).size).toBe(literals.length);
    expect(STOPWORDS.size).toBe(literals.length);
  });

  it("CASE_MARKERS", () => {
    const literals = listLiterals("export const CASE_MARKERS");
    expect(literals.length).toBeGreaterThan(0);
    expect(new Set(literals).size).toBe(literals.length);
    expect(CASE_MARKERS.length).toBe(literals.length);
  });

  it("NUMBER_WORDS", () => {
    const literals = listLiterals("export const NUMBER_WORDS");
    expect(literals.length).toBeGreaterThan(0);
    expect(new Set(literals).size).toBe(literals.length);
    expect(NUMBER_WORDS.size).toBe(literals.length);
  });
});

describe("regression: stopwords keep content words", () => {
  it("content adjectives are not stopwords", () => {
    for (const word of ["राम्रो", "ठूलो", "सानो", "नयाँ", "पुरानो"]) {
      expect(isStopword(word)).toBe(false);
    }
  });

  it("function words are still stopwords", () => {
    for (const word of ["म", "र", "तर", "हो", "होइन", "को", "यसरी"]) {
      expect(isStopword(word)).toBe(true);
    }
  });

  it("matches a token polluted with ZWNJ", () => {
    const polluted = "म‌लाई";
    expect(polluted).not.toBe("मलाई");
    expect(isStopword(polluted)).toBe(true);
    expect(removeStopwords([polluted, "नेपाल"])).toEqual(["नेपाल"]);
  });
});

describe("regression: script detection", () => {
  it("ignores zero-width and control characters", () => {
    expect(isDevanagari("नेपा‌ल")).toBe(true);
    expect(isDevanagari("नेपा‍ल")).toBe(true);
    expect(isDevanagari("नेपाल")).toBe(true);
    expect(isDevanagari("नेपाल")).toBe(true);
  });

  it("math symbols are not Latin letters", () => {
    expect(containsLatin("×")).toBe(false);
    expect(containsLatin("÷")).toBe(false);
    expect(detectScript("×")).toBe("none");
    expect(detectScript("5 × 3")).toBe("none");
    expect(detectScript("Nepal")).toBe("latin");
  });

  it("mixedScriptRatio matches its documented value", () => {
    // "Hi" = 2 Latin code points, "नमस्ते" = 6 Devanagari code points.
    expect(mixedScriptRatio("Hi नमस्ते")).toBe(0.75);
  });
});

describe("regression: number extraction", () => {
  it("finds a number that is followed by punctuation", () => {
    expect(extractNumbers("पाँच।")[0]?.value).toBe(5n);
    expect(extractNumbers("जम्मा १५००।")[0]?.value).toBe(1500n);
    expect(extractNumbers("जम्मा 1500.")[0]?.value).toBe(1500n);
    expect(extractNumbers("जम्मा १५००,")[0]?.value).toBe(1500n);
    expect(extractNumbers("जम्मा 50% छ")[0]?.value).toBe(50n);
  });

  it("does not read the auxiliary verb 'छ' as the number 6", () => {
    expect(extractNumbers("ऊ छ")).toEqual([]);
    expect(extractNumbers("ऊ छ र म छ")).toEqual([]);
  });

  it("still reads 'छ' as 6 when a counter follows", () => {
    expect(extractNumbers("छ वटा किताब")[0]?.value).toBe(6n);
  });

  it("parses a number phrase that is surrounded by other words", () => {
    expect(parseNumberWord("मलाई २ लाख")).toBe(200000n);
    expect(parseNumberWord("रुपैयाँ १२३")).toBe(123n);
    expect(parseNumberWord("नेपाल")).toBeNull();
  });

  it("honours a leading minus sign", () => {
    expect(parseNumberWord("-५")).toBe(-5n);
    expect(parseNumberWord("−१०")).toBe(-10n);
    const match = extractNumbers("-५ रुपैयाँ")[0];
    expect(match?.value).toBe(-5n);
    expect(match?.raw).toBe("-५");
  });

  it("keeps a range positive", () => {
    const matches = extractNumbers("२०१०-२०२०");
    expect(matches.map((m) => m.value)).toEqual([2010n, 2020n]);
  });

  it("adds each hundreds group separately", () => {
    expect(parseNumberWord("एक सय दुई सय")).toBe(300n);
    expect(parseNumberWord("एक सय पच्चीस")).toBe(125n);
  });

  it("reports the offsets promised by the docs", () => {
    const text = "मलाई २ लाख ५ हजार रुपैयाँ चाहिन्छ।";
    const match = extractNumbers(text)[0]!;
    expect(match.value).toBe(205000n);
    expect(match.raw).toBe("२ लाख ५ हजार");
    expect(match.start).toBe(5);
    expect(match.end).toBe(17);
    expect(text.slice(match.start, match.end)).toBe("२ लाख ५ हजार");
  });

  it("scales to long runs of numbers", () => {
    // Re-parsing the accumulated prefix for every token made this quadratic:
    // 5000 number words took ~3.8 s before the fix, ~10 ms after it.
    const text = "एक ".repeat(5000);
    const started = Date.now();
    const matches = extractNumbers(text);
    expect(matches).toHaveLength(1);
    expect(matches[0]?.value).toBe(5000n);
    expect(Date.now() - started).toBeLessThan(2000);
  });
});

describe("regression: documented pipeline still behaves", () => {
  it("normalize → tokenize → stopwords → stem", () => {
    const text = "म नेपालमा बस्छु। तपाईंलाई कस्तो छ?";
    const cleaned = normalize(text);
    const sentences = tokenizeSentences(cleaned);
    expect(sentences).toEqual([
      "म नेपालमा बस्छु।",
      "तपाईंलाई कस्तो छ?",
    ]);
    const words = tokenizeWords(sentences[0]!);
    expect(words).toEqual(["म", "नेपालमा", "बस्छु"]);
    const content = removeStopwords(words).map((w) => stem(w));
    expect(content).toEqual(["नेपाल", "बस्"]);
    expect(stemAll(content)).toEqual(["नेपाल", "बस्"]);
  });
});
