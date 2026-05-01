import { describe, expect, it } from "vitest";
import {
  tokenizeCharacters,
  tokenizeSentences,
  tokenizeWords,
} from "../src/index.js";

describe("tokenizeSentences", () => {
  it("splits on poorna virama", () => {
    expect(tokenizeSentences("नमस्ते। तपाईंलाई कस्तो छ?")).toEqual([
      "नमस्ते।",
      "तपाईंलाई कस्तो छ?",
    ]);
  });

  it("handles double danda (verse end)", () => {
    expect(tokenizeSentences("राम राम॥ कृष्ण कृष्ण।")).toEqual([
      "राम राम॥",
      "कृष्ण कृष्ण।",
    ]);
  });

  it("handles question + exclamation", () => {
    expect(tokenizeSentences("के हो? वाह! साह्रै राम्रो।")).toEqual([
      "के हो?",
      "वाह!",
      "साह्रै राम्रो।",
    ]);
  });

  it("trailing sentence without punctuation still kept", () => {
    expect(tokenizeSentences("नमस्ते। राम्रो दिन")).toEqual([
      "नमस्ते।",
      "राम्रो दिन",
    ]);
  });

  it("empty / whitespace", () => {
    expect(tokenizeSentences("")).toEqual([]);
    expect(tokenizeSentences("   ")).toEqual([]);
  });
});

describe("tokenizeWords", () => {
  it("Devanagari", () => {
    expect(tokenizeWords("म नेपालमा बस्छु।")).toEqual(["म", "नेपालमा", "बस्छु"]);
  });

  it("mixed punctuation", () => {
    expect(tokenizeWords("नमस्ते, संसार! स्वागत छ।")).toEqual([
      "नमस्ते",
      "संसार",
      "स्वागत",
      "छ",
    ]);
  });

  it("English mixed in", () => {
    expect(tokenizeWords("Nepal is great. नेपाल राम्रो छ।")).toEqual([
      "Nepal",
      "is",
      "great",
      "नेपाल",
      "राम्रो",
      "छ",
    ]);
  });

  it("empty", () => {
    expect(tokenizeWords("")).toEqual([]);
    expect(tokenizeWords("   ")).toEqual([]);
  });
});

describe("tokenizeCharacters", () => {
  it("each Devanagari scalar is one entry", () => {
    expect(tokenizeCharacters("नेपाल")).toEqual(["न", "े", "प", "ा", "ल"]);
  });

  it("ASCII", () => {
    expect(tokenizeCharacters("abc")).toEqual(["a", "b", "c"]);
  });
});
