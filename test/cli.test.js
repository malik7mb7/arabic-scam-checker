import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { parseArgs } from "../bin/arabic-scam-checker.js";

const BIN = fileURLToPath(new URL("../bin/arabic-scam-checker.js", import.meta.url));
const run = (args, input) => spawnSync(process.execPath, [BIN, ...args], { input, encoding: "utf8" });

test("a scam message exits with 1 and explains why", () => {
  const r = run(["--lang", "en", "Your card is blocked. Update your details at bit.ly/x-test"]);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /^Result: Strong warning signs/);
  assert.match(r.stdout, /bit\[\.\]ly/);
  assert.doesNotMatch(r.stdout, /bit\.ly/);
});

test("an ordinary message exits with 0 and never says safe", () => {
  const r = run(["--lang", "en", "See you at 10 tomorrow"]);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /No warning signs found/);
  assert.match(r.stdout, /does not mean the message is safe/);
});

test("Arabic output and both languages", () => {
  const ar = run(["--lang", "ar", "ابعتلي الكود اللي وصلك"]);
  assert.equal(ar.status, 1);
  assert.match(ar.stdout, /النتيجة: علامات احتيال قوية/);
  assert.doesNotMatch(ar.stdout, /Result:/);
  const both = run(["ابعتلي الكود اللي وصلك"]);
  assert.match(both.stdout, /Result:/);
  assert.match(both.stdout, /النتيجة:/);
});

test("stdin, --file and --json", () => {
  const s = run(["--json"], "مبروك ربحت جائزة نقدية");
  assert.equal(s.status, 1);
  const j = JSON.parse(s.stdout);
  assert.ok(["medium", "high"].includes(j.level));
  assert.ok(j.signals.some((x) => x.id === "prize"));

  const dir = mkdtempSync(join(tmpdir(), "asc-"));
  try {
    const f = join(dir, "msg.txt");
    writeFileSync(f, "Hello, the meeting is at 10.", "utf8");
    const r = run(["--file", f, "--json"]);
    assert.equal(r.status, 0);
    assert.equal(JSON.parse(r.stdout).level, "none");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("usage errors exit with 2", () => {
  assert.equal(run(["--lang", "fr", "x"]).status, 2);
  assert.equal(run(["--nope"]).status, 2);
  assert.equal(run(["--file", "does-not-exist-123.txt"]).status, 2);
  assert.equal(run([], "   ").status, 2);
});

test("--help and --version", () => {
  const h = run(["--help"]);
  assert.equal(h.status, 0);
  assert.match(h.stdout, /Exit codes: 0 no warning signs found, 1 warning signs found, 2 usage error/);
  assert.match(run(["--version"]).stdout, /^\d+\.\d+\.\d+\n$/);
});

test("parseArgs", () => {
  assert.deepEqual(parseArgs(["--lang=ar", "a", "b"]).message, ["a", "b"]);
  assert.equal(parseArgs(["--lang=ar"]).lang, "ar");
  assert.deepEqual(parseArgs(["--", "--json"]).message, ["--json"]);
  assert.throws(() => parseArgs(["--file"]), /needs a path/);
});
