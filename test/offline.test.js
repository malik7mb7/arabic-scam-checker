// The tool must never send a message anywhere: no network modules, no fetch.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

function sources() {
  const out = [];
  for (const dir of ["src", "bin"]) {
    for (const f of readdirSync(join(ROOT, dir))) if (f.endsWith(".js")) out.push(join(ROOT, dir, f));
  }
  return out;
}

test("no network code in the package", () => {
  const banned = /\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon)\s*\(|from\s+["'](?:node:)?(?:http|https|http2|net|tls|dgram|dns|child_process|worker_threads)["']|require\(\s*["'](?:node:)?(?:http|https|net|dns)["']\)|import\(\s*["']/;
  for (const f of sources()) {
    const text = readFileSync(f, "utf8");
    assert.doesNotMatch(text, banned, f);
  }
});

test("the only imports are node:fs, node:url and arabic-kit", () => {
  for (const f of sources()) {
    const text = readFileSync(f, "utf8");
    for (const m of text.matchAll(/from\s+["']([^"']+)["']/g)) {
      assert.ok(m[1].startsWith(".") || ["node:fs", "node:url", "@malik7mb7/arabic-kit"].includes(m[1]), `${f}: ${m[1]}`);
    }
  }
});

test("checking works with the network modules blocked", async () => {
  const http = (await import("node:http")).default;
  const https = (await import("node:https")).default;
  const original = [http.request, https.request, globalThis.fetch];
  const fail = () => {
    throw new Error("network used");
  };
  http.request = fail;
  https.request = fail;
  globalThis.fetch = fail;
  try {
    const { check } = await import("../src/index.js");
    const r = check("Your parcel is held, pay the fee at https://aramex-pay.top/x");
    assert.equal(r.level, "high");
  } finally {
    [http.request, https.request, globalThis.fetch] = original;
  }
});
