#!/usr/bin/env node
// Command line: check a message given as an argument, in a file, or on standard input.

import { readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { check } from "../src/index.js";

const HELP = `Usage: arabic-scam-checker [options] [message]

Checks an SMS or WhatsApp message for scam warning signs. Works offline:
the message is not sent anywhere and links are never opened.

Options:
  --file <path>     Read the message from a file (UTF-8).
  --json            Print the full result as JSON.
  --lang <ar|en|both>  Language of the explanations (default: both).
  -h, --help        Show this help.
  -v, --version     Show the version.

With no message and no --file, the message is read from standard input.

Exit codes: 0 no warning signs found, 1 warning signs found, 2 usage error.`;

const LABELS = {
  high: { en: "Strong warning signs", ar: "علامات احتيال قوية" },
  medium: { en: "Warning signs", ar: "علامات تحذير" },
  low: { en: "A weak warning sign", ar: "علامة تحذير ضعيفة" },
  none: { en: "No warning signs found", ar: "لم نجد علامات تحذير" },
};

export function parseArgs(argv) {
  const opts = { json: false, lang: "both", file: null, help: false, version: false, message: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--json") opts.json = true;
    else if (a === "-h" || a === "--help") opts.help = true;
    else if (a === "-v" || a === "--version") opts.version = true;
    else if (a === "--lang" || a.startsWith("--lang=")) {
      const v = a.includes("=") ? a.slice(7) : argv[++i];
      if (!["ar", "en", "both"].includes(v)) throw new Error("--lang must be ar, en or both");
      opts.lang = v;
    } else if (a === "--file" || a.startsWith("--file=")) {
      const v = a.includes("=") ? a.slice(7) : argv[++i];
      if (!v) throw new Error("--file needs a path");
      opts.file = v;
    } else if (a === "--") opts.message.push(...argv.slice(i + 1)), (i = argv.length);
    else if (a.startsWith("-") && a.length > 1) throw new Error(`Unknown option: ${a}`);
    else opts.message.push(a);
  }
  return opts;
}

export function format(result, lang = "both") {
  const show = (en, ar) => (lang === "en" ? [en] : lang === "ar" ? [ar] : [en, ar]);
  const lines = [];
  const label = LABELS[result.level];
  lines.push(...show(`Result: ${label.en} (score ${result.score}/100)`, `النتيجة: ${label.ar} (الدرجة ${result.score} من 100)`));
  lines.push(...show(result.summary.en, result.summary.ar));
  if (result.truncated) lines.push(...show(`Only the first ${result.maxLength} characters were checked.`, `فُحص أول ${result.maxLength} حرفٍ فقط.`));
  result.signals.forEach((s, n) => {
    lines.push("");
    const [first, ...rest] = show(s.en, s.ar);
    lines.push(`${n + 1}. ${first}`);
    for (const r of rest) lines.push(`   ${r}`);
    if (s.evidence) lines.push(`   > ${s.evidence}`);
  });
  if (result.advice.en.length) {
    lines.push("");
    lines.push(...show("What to do:", "ماذا تفعل:"));
    const items = lang === "ar" ? result.advice.ar : result.advice.en;
    for (const a of items) lines.push(`- ${a}`);
    if (lang === "both") for (const a of result.advice.ar) lines.push(`- ${a}`);
  }
  // Nothing from the message may reach the terminal as a control code (escape sequences, OSC 8 links).
  return lines.join("\n").replace(/[\u0000-\u0008\u000B-\u001F\u007F-\u009F]/g, " ");
}

async function readStdin() {
  const chunks = [];
  for await (const c of process.stdin) chunks.push(c);
  return Buffer.concat(chunks).toString("utf8");
}

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (e) {
    process.stderr.write(`${e.message}\n\n${HELP}\n`);
    return 2;
  }
  if (opts.help) {
    process.stdout.write(`${HELP}\n`);
    return 0;
  }
  if (opts.version) {
    const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
    process.stdout.write(`${pkg.version}\n`);
    return 0;
  }
  let text;
  if (opts.file) {
    if (opts.message.length) {
      process.stderr.write("Give a message or --file, not both.\n");
      return 2;
    }
    try {
      text = readFileSync(opts.file, "utf8");
    } catch (e) {
      process.stderr.write(`Cannot read ${opts.file}: ${e.code ?? e.message}\n`);
      return 2;
    }
  } else if (opts.message.length) text = opts.message.join(" ");
  else if (!process.stdin.isTTY) text = await readStdin();
  else {
    process.stderr.write(`No message given.\n\n${HELP}\n`);
    return 2;
  }
  if (!text.trim()) {
    process.stderr.write("The message is empty.\n");
    return 2;
  }
  const result = check(text);
  process.stdout.write(opts.json ? `${JSON.stringify(result, null, 2)}\n` : `${format(result, opts.lang)}\n`);
  return result.level === "none" ? 0 : 1;
}

function isMain() {
  try {
    return Boolean(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isMain()) {
  main().then((code) => {
    process.exitCode = code;
  });
}
