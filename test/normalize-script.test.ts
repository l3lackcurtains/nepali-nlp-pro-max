import { describe, expect, it } from "vitest";
import {
  containsDevanagari,
  containsLatin,
  detectScript,
  isDevanagari,
  mixedScriptRatio,
  normalize,
  stripZeroWidth,
  toNFC,
} from "../src/index.js";

describe("normalize", () => {
  it("strips ZWNJ / ZWJ", () => {
    expect(normalize("नेपा‌ल")).toBe("नेपाल");
    expect(normalize("नेपा‍ल")).toBe("नेपाल");
  });

  it("collapses whitespace + trims", () => {
    expect(normalize("  नेपाल   मित्र  ")).toBe("नेपाल मित्र");
  });

  it("applies NFC", () => {
    // Decomposed form of क़ → क + nukta. NFC composes back.
    const decomposed = "क़";
    expect(normalize(decomposed)).toBe(decomposed.normalize("NFC"));
  });

  it("respects opt-outs", () => {
    expect(normalize("नेपा‌ल", { stripZeroWidth: false })).toBe("नेपा‌ल");
    expect(normalize("  नेपाल  ", { collapseWhitespace: false })).toBe("  नेपाल  ");
  });
});

describe("stripZeroWidth / toNFC", () => {
  it("stripZeroWidth keeps whitespace", () => {
    expect(stripZeroWidth("  नेपा‌ल  ")).toBe("  नेपाल  ");
  });

  it("toNFC composes only", () => {
    expect(toNFC("क़")).toBe("क़".normalize("NFC"));
  });
});

describe("isDevanagari", () => {
  it("true for pure Devanagari", () => {
    expect(isDevanagari("नेपाल")).toBe(true);
    expect(isDevanagari("नमस्ते जगत्")).toBe(true);
  });

  it("false for any Latin", () => {
    expect(isDevanagari("Nepal")).toBe(false);
    expect(isDevanagari("नेपाल a")).toBe(false);
  });

  it("false for empty", () => {
    expect(isDevanagari("")).toBe(false);
  });
});

describe("containsDevanagari / containsLatin", () => {
  it("containsDevanagari", () => {
    expect(containsDevanagari("Hello नमस्ते")).toBe(true);
    expect(containsDevanagari("Hello")).toBe(false);
  });
  it("containsLatin", () => {
    expect(containsLatin("Hello नमस्ते")).toBe(true);
    expect(containsLatin("नमस्ते")).toBe(false);
  });
});

describe("detectScript", () => {
  it("classifies", () => {
    expect(detectScript("नेपाल")).toBe("devanagari");
    expect(detectScript("Nepal")).toBe("latin");
    expect(detectScript("Hi नमस्ते")).toBe("mixed");
    expect(detectScript("123 !!")).toBe("none");
    expect(detectScript("")).toBe("none");
  });
});

describe("mixedScriptRatio", () => {
  it("pure scripts", () => {
    expect(mixedScriptRatio("नेपाल")).toBe(1);
    expect(mixedScriptRatio("Nepal")).toBe(0);
  });

  it("mixed", () => {
    // "Hello" = 5 Latin chars; "नमस्ते" = 6 Devanagari codepoints
    // (न + म + स + ् + त + े) → 6 / 11 ≈ 0.545
    expect(mixedScriptRatio("Hello नमस्ते")).toBeCloseTo(6 / 11, 2);
  });

  it("no letters", () => {
    expect(mixedScriptRatio("123 !!")).toBe(0);
    expect(mixedScriptRatio("")).toBe(0);
  });
});
