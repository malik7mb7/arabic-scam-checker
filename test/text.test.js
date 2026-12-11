import { test } from "node:test";
import assert from "node:assert/strict";
import { prepare, originalSlice, stripInvisible } from "../src/prepare.js";
import { arabiziKey, arabiziTokens, findSequence, keyMatches } from "../src/arabizi.js";
import { RULES } from "../src/rules.js";

test("Arabizi spellings fold to the same key", () => {
  for (const w of ["ib3atli", "eb3atli", "ib3tli", "eb3atly"]) assert.equal(arabiziKey(w), "abatla", w);
  assert.equal(arabiziKey("7sab"), "hsab");
  assert.equal(arabiziKey("mawgoof"), arabiziKey("mawqoof"));
  assert.equal(arabiziKey("500"), "500");
});

test("Arabizi key matching allows short suffixes on long words only", () => {
  assert.ok(keyMatches(arabiziKey("7sabak"), arabiziKey("7sab")));
  assert.ok(!keyMatches(arabiziKey("kodak"), arabiziKey("kod")));
});

test("Arabizi word groups are found in order and within a window", () => {
  const t = arabiziTokens("ya zalameh ib3atli bsor3a el code elli wislak");
  assert.ok(findSequence(t, [["ib3atli"], ["code"]], 4));
  assert.equal(findSequence(t, [["code"], ["ib3atli"]], 4), null);
  assert.equal(findSequence(arabiziTokens("ib3atli a b c d e f code"), [["ib3atli"], ["code"]], 4), null);
});

test("prepare keeps a map back to the original text", () => {
  const p = prepare("بِطَاقَتُك  مـوقـوفة");
  assert.equal(p.norm, "بطاقتك موقوفه");
  const i = p.norm.indexOf("موقوفه");
  assert.equal(originalSlice(p, "norm", i, i + 6), "مـوقـوفة");
});

test("prepare removes hidden characters and reports them", () => {
  const p = prepare("ac\u200Bcount");
  assert.equal(p.norm, "account");
  assert.deepEqual(p.tricks.map((t) => t.type), ["hidden-in-word"]);
  assert.equal(stripInvisible("a\u200Bb\u202Ec"), "abc");
});

test("prepare folds look-alike letters only inside mixed-script words", () => {
  assert.equal(prepare("Ваnk").norm, "bank");
  assert.equal(prepare("Привет").norm, "привет");
  assert.equal(prepare("Ваnk").plain, "Ваnk");
});

test("prepare turns Arabic-Indic digits into Latin digits", () => {
  assert.equal(prepare("خلال ٢٤ ساعة").norm, "خلال 24 ساعه");
});

test("every rule has a formal reason in both languages and compiles", () => {
  const ids = new Set();
  for (const r of RULES) {
    assert.ok(!ids.has(r.id), `duplicate ${r.id}`);
    ids.add(r.id);
    assert.ok(r.ar.length > 20 && r.en.length > 20, r.id);
    assert.ok(r.weight > 0 && r.weight <= 50, r.id);
    assert.ok(r.patterns.length > 0, r.id);
    // Product text is formal: no dialect words in the explanations.
    assert.ok(!/هلق|هلأ|هسه|هسا|شو |بدك|مش /.test(r.ar), r.id);
  }
});
