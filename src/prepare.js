// Prepare a message for matching: find hidden characters and tricks, fold styled and look-alike
// letters, and normalize Arabic with arabic-kit. Every output character keeps the index of the
// original character it came from, so a match can always be shown as the user's own text.

import { searchKey } from "@malik7mb7/arabic-kit";

export const MAX_LENGTH = 20000;

// Zero-width and invisible formatting characters, variation selectors and tag characters.
const HIDDEN_SET = "\\u00AD\\u034F\\u115F\\u1160\\u17B4\\u17B5\\u180B-\\u180E\\u200B-\\u200D\\u2060-\\u2064\\u3164\\uFE00-\\uFE0F\\uFEFF\\uFFA0\\u{E0000}-\\u{E007F}\\u{E0100}-\\u{E01EF}";
// Direction controls.
const BIDI_SET = "\\u061C\\u200E\\u200F\\u202A-\\u202E\\u2066-\\u2069";
// Control characters (C0 except tab, line feed and carriage return; DEL; C1). Terminal escape
// sequences start with these, so they are never passed through.
const CONTROL_SET = "\\u0000-\\u0008\\u000B\\u000C\\u000E-\\u001F\\u007F-\\u009F";
const HIDDEN = new RegExp(`[${HIDDEN_SET}]`, "u");
const BIDI = new RegExp(`[${BIDI_SET}]`, "u");
const CONTROL = new RegExp(`[${CONTROL_SET}]`, "u");
// Embeddings, overrides and isolates can reorder what the reader sees.
const BIDI_REORDER = /[\u202A-\u202E\u2066-\u2069]/u;
const ARABIC_BLOCK = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-\uFEFF]/u;
const STYLED = /[\u{1D400}-\u{1D7FF}！-～\u{1F130}-\u{1F189}Ⓐ-ⓩ]/u;
const SPACE = /\s/u;
// Ideographic and fullwidth full stops, used to hide the dots of a link.
const DOTS = { "。": ".", "．": ".", "｡": "." };

// Cyrillic, Greek and Armenian letters that look like Latin letters (Unicode TR39 style, a short list).
export const CONFUSABLES = {
  "а": "a", "е": "e", "о": "o", "р": "p", "с": "c", "у": "y", "х": "x",
  "і": "i", "ј": "j", "ѕ": "s", "ԁ": "d", "һ": "h", "к": "k", "м": "m",
  "т": "t", "в": "b", "н": "h", "д": "d", "ո": "n", "ս": "u", "ӏ": "l",
  "А": "A", "В": "B", "Е": "E", "К": "K", "М": "M", "Н": "H", "О": "O",
  "Р": "P", "С": "C", "Т": "T", "Х": "X", "У": "Y", "І": "I", "Ј": "J",
  "Ѕ": "S",
  "α": "a", "ο": "o", "ν": "v", "ρ": "p", "ι": "i", "κ": "k", "τ": "t",
  "υ": "u", "Α": "A", "Β": "B", "Ε": "E", "Ζ": "Z", "Η": "H", "Ι": "I",
  "Κ": "K", "Μ": "M", "Ν": "N", "Ο": "O", "Ρ": "P", "Τ": "T", "Υ": "Y",
  "Χ": "X",
};

const LATIN = /\p{Script=Latin}/u;
const CYRILLIC_GREEK = /[\p{Script=Cyrillic}\p{Script=Greek}\p{Script=Armenian}]/u;
const WORD = new RegExp(`[\\p{L}\\p{M}\\p{N}${HIDDEN_SET}]+`, "gu");
// Digits used as letters inside Latin words ("c0de", "pa$$word").
const LEET = { 0: "o", 1: "l", 3: "e", 4: "a", 5: "s", 7: "t", "@": "a", $: "s" };

/**
 * @param {string} input
 * @returns {{
 *   original: string, truncated: boolean,
 *   norm: string, normMap: number[],
 *   plain: string, plainMap: number[],
 *   tricks: {type: string, index: number, char: string}[]
 * }}
 */
export function prepare(input) {
  let original = String(input ?? "");
  let truncated = false;
  if (original.length > MAX_LENGTH) {
    // Do not cut a surrogate pair in half.
    let end = MAX_LENGTH;
    const code = original.charCodeAt(end - 1);
    if (code >= 0xd800 && code <= 0xdbff) end--;
    original = original.slice(0, end);
    truncated = true;
  }

  const folded = lookalikeWords(original);
  const tricks = [];
  let norm = "";
  const normMap = [];
  let plain = "";
  const plainMap = [];
  const space = (i) => {
    if (norm && !norm.endsWith(" ")) {
      norm += " ";
      normMap.push(i);
    }
    if (plain && !plain.endsWith(" ")) {
      plain += " ";
      plainMap.push(i);
    }
  };

  const chars = [...original];
  let index = 0;
  for (let k = 0; k < chars.length; k++) {
    const c = chars[k];
    const i = index;
    index += c.length;

    if (CONTROL.test(c)) {
      tricks.push({ type: "control", index: i, char: c });
      space(i);
      continue;
    }
    if (HIDDEN.test(c) || BIDI.test(c)) {
      const prev = chars[k - 1];
      const next = chars[k + 1];
      const inside = prev !== undefined && next !== undefined && /[\p{L}\p{N}]/u.test(prev) && /[\p{L}\p{N}]/u.test(next);
      if (BIDI_REORDER.test(c)) tricks.push({ type: "bidi-override", index: i, char: c });
      else if (inside && !isJoinerBetweenArabic(c, prev, next)) tricks.push({ type: "hidden-in-word", index: i, char: c });
      continue;
    }
    if (SPACE.test(c)) {
      space(i);
      continue;
    }

    let x = DOTS[c] ?? c;
    if (!ARABIC_BLOCK.test(c)) {
      if (STYLED.test(c)) tricks.push({ type: "styled", index: i, char: c });
      x = x.normalize("NFKC");
    }
    // The plain stream keeps look-alike letters and accents as they are, so that links are checked as written.
    for (const p of x) {
      plain += p;
      plainMap.push(i);
    }
    if (folded.has(i) && CONFUSABLES[x]) {
      tricks.push({ type: "mixed-script", index: i, char: c });
      x = CONFUSABLES[x];
    }
    if (!ARABIC_BLOCK.test(c)) {
      // Accents and other combining marks on Latin letters are dropped for matching.
      x = x.normalize("NFD").replace(/\p{M}/gu, "");
      if (!x) continue;
    }
    // arabic-kit: diacritics, tatweel, alef/yaa/taa marbuta/hamza forms, presentation forms, digits, lower case.
    const n = searchKey(x) || "";
    for (const p of n) {
      if (p === " " && (!norm || norm.endsWith(" "))) continue;
      norm += p;
      normMap.push(i);
    }
  }

  const leet = foldLeet(norm);
  const joined = joinSpacedLetters(leet, normMap, original);
  return { original, truncated, norm: joined.text, normMap: joined.map, plain, plainMap, tricks };
}

// ZWNJ and ZWJ have real uses in some Arabic-script text; do not report them between Arabic letters.
function isJoinerBetweenArabic(c, prev, next) {
  return (c === "\u200C" || c === "\u200D") && ARABIC_BLOCK.test(prev) && ARABIC_BLOCK.test(next);
}

/**
 * Indexes of Cyrillic, Greek or Armenian letters to read as Latin: letters in a word that also has
 * Latin letters ("Ваnk"), and whole words made only of look-alike letters in a text that is
 * otherwise written in Latin letters ("send me the соdе").
 */
function lookalikeWords(text) {
  const out = new Set();
  const hasLatin = LATIN.test(text);
  for (const m of text.matchAll(WORD)) {
    const w = m[0];
    if (!CYRILLIC_GREEK.test(w)) continue;
    const mixed = LATIN.test(w);
    const allLookalike = hasLatin && [...w].every((c) => !/\p{L}/u.test(c) || CONFUSABLES[c] || LATIN.test(c));
    if (!mixed && !allLookalike) continue;
    let i = m.index;
    for (const c of w) {
      if (CYRILLIC_GREEK.test(c)) out.add(i);
      i += c.length;
    }
  }
  return out;
}

// "c0de" -> "code", one character for one character so the index map stays valid.
function foldLeet(text) {
  return text.replace(/[a-z0-9@$]+/g, (t) => {
    const letters = (t.match(/[a-z]/g) || []).length;
    const digits = (t.match(/[0134457@$]/g) || []).length;
    if (letters < 2 || digits === 0 || digits > letters || !/[a-z][0-9@$]|[0-9@$][a-z]/.test(t)) return t;
    return t.replace(/[0134457@$]/g, (d) => LEET[d]);
  });
}

// "c o d e", "c.o.d.e", "O.T.P" and "ا ب ع ت ل ي" become one word. Two or more spaces in the
// original text still separate words.
function joinSpacedLetters(text, map, original) {
  const chars = [...text];
  if (chars.length !== text.length) return { text, map };
  const isLetter = (ch) => ch !== undefined && /\p{L}/u.test(ch);
  const isSep = (k) => {
    const ch = text[k];
    if (ch === " ") return !/\s/u.test(original[map[k] + 1] ?? "");
    return ch === "." || ch === "-" || ch === "_" || ch === "·" || ch === "•" || ch === "*";
  };
  const drop = new Set();
  let k = 0;
  while (k < text.length) {
    const single = isLetter(text[k]) && !isLetter(text[k - 1]) && !/[\p{N}]/u.test(text[k - 1] ?? "");
    if (!single) {
      k++;
      continue;
    }
    // Collect letter, separator, letter, separator, ... where each letter stands alone.
    const seps = [];
    let j = k;
    let count = 1;
    while (isSep(j + 1) && isLetter(text[j + 2]) && !isLetter(text[j + 3]) && !/\p{N}/u.test(text[j + 3] ?? "")) {
      seps.push(j + 1);
      j += 2;
      count++;
    }
    if (count >= 3) for (const s of seps) drop.add(s);
    k = j + 1;
  }
  if (!drop.size) return { text, map };
  let out = "";
  const outMap = [];
  for (let n = 0; n < text.length; n++) {
    if (drop.has(n)) continue;
    out += text[n];
    outMap.push(map[n]);
  }
  return { text: out, map: outMap };
}

const DISPLAY_STRIP = new RegExp(`[${HIDDEN_SET}${BIDI_SET}]`, "gu");
const DISPLAY_CONTROL = new RegExp(`[${CONTROL_SET}]`, "gu");

/** Remove zero-width, direction and control characters, so text is safe to print in a terminal. */
export function stripInvisible(text) {
  return String(text).replace(DISPLAY_STRIP, "").replace(DISPLAY_CONTROL, " ");
}

/** Map a [start, end) range of a prepared stream back to the original text. */
export function originalSlice(prepared, stream, start, end) {
  const map = stream === "plain" ? prepared.plainMap : prepared.normMap;
  if (start >= map.length || end <= start) return "";
  const from = map[start];
  const lastIndex = map[Math.min(end, map.length) - 1];
  const cp = prepared.original.codePointAt(lastIndex);
  const to = lastIndex + (cp > 0xffff ? 2 : 1);
  return stripInvisible(prepared.original.slice(from, to)).replace(/\s+/gu, " ").trim();
}
