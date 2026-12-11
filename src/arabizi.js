// Arabizi: Arabic written with Latin letters and digits ("ib3atli el code", "7sabak maw2oof").
// Spelling varies a lot, so both the message and the word lists are folded into a rough key:
// digits that stand for Arabic letters become letters, letter pairs are simplified, vowels merge,
// and doubled letters collapse. "ib3tli", "eb3atli" and "ib3atly" all become "abatla".

const DIGITS = { 2: "a", 3: "a", 5: "k", 6: "t", 7: "h", 8: "k", 9: "s" };

/** Fold one Latin-script token into an Arabizi key. Tokens without letters stay as they are. */
export function arabiziKey(token) {
  let s = String(token).toLowerCase().replace(/['’`]/g, "");
  if (!/[a-z]/.test(s)) return s;
  s = s.replace(/3(?=gh)|3'/g, "g");
  s = s.replace(/[235-9]/g, (d) => DIGITS[d]);
  s = s
    .replace(/kh|gh|q|g|c(?!h)/g, "k")
    .replace(/sh|ch/g, "x")
    .replace(/th/g, "t")
    .replace(/dh|z(?=h)/g, "d")
    .replace(/ph/g, "f")
    .replace(/p/g, "b")
    .replace(/v/g, "f")
    .replace(/[eiou]/g, "a")
    .replace(/y$/, "a")
    .replace(/(.)\1+/g, "$1");
  return s;
}

/** Split text into Latin-script tokens with their [start, end) positions. */
export function arabiziTokens(text) {
  const out = [];
  for (const m of String(text).matchAll(/[a-z0-9'’]+/gi)) {
    if (!/[a-z]/i.test(m[0])) continue;
    out.push({ key: arabiziKey(m[0]), start: m.index, end: m.index + m[0].length });
  }
  return out;
}

/** Does a token key match a word-list key? Long keys also match with a suffix ("hasab" -> "hasabak"). */
export function keyMatches(tokenKey, wordKey) {
  if (tokenKey === wordKey) return true;
  return wordKey.length >= 4 && tokenKey.startsWith(wordKey) && tokenKey.length - wordKey.length <= 4;
}

/**
 * Find a sequence of word groups in order, each within `window` tokens of the previous one.
 * A group entry may be a phrase ("el code"); its words must follow each other.
 * @returns {{start: number, end: number} | null}
 */
export function findSequence(tokens, groups, window = 4) {
  const compiled = groups.map((g) => g.map((phrase) => phrase.split(/\s+/).map(arabiziKey)));
  for (let i = 0; i < tokens.length; i++) {
    const first = matchGroupAt(tokens, i, compiled[0]);
    if (!first) continue;
    let pos = i + first;
    let ok = true;
    for (let g = 1; g < compiled.length; g++) {
      let found = 0;
      for (let j = pos; j < Math.min(tokens.length, pos + window + 1); j++) {
        const len = matchGroupAt(tokens, j, compiled[g]);
        if (len) {
          found = j + len;
          break;
        }
      }
      if (!found) {
        ok = false;
        break;
      }
      pos = found;
    }
    if (ok) return { start: tokens[i].start, end: tokens[pos - 1].end };
  }
  return null;
}

function matchGroupAt(tokens, i, group) {
  for (const phrase of group) {
    if (i + phrase.length > tokens.length) continue;
    if (phrase.every((w, k) => keyMatches(tokens[i + k].key, w))) return phrase.length;
  }
  return 0;
}
