// Find links in a message and look for tricks in them. This is string analysis only:
// no link is ever opened, resolved, expanded or looked up.

import { domainToUnicode } from "node:url";
import { BRANDS, PLATFORMS, MULTI_SUFFIXES, GOV_COUNTRIES, SHORTENERS, RISKY_TLDS, GENERIC_TLDS, ARABIC_TLDS } from "./brands.js";
import { CONFUSABLES, stripInvisible } from "./prepare.js";

// Also the ideographic and fullwidth full stops, which some phones show as a normal dot.
const DOT = "(?:\\.|[\\u3002\\uFF0E\\uFF61]|\\[\\.\\]|\\(\\.\\)|\\{\\.\\}|\\[dot\\]|\\(dot\\))";
const LABEL = "[\\p{L}\\p{N}](?:[\\p{L}\\p{N}-]{0,61}[\\p{L}\\p{N}])?";
// A link ends at a space, a quote, a bracket or a control character (terminal escape codes).
const TAIL = "(?:[/?#:][^\\s\\p{Cc}<>\"'«»]*)?";
const SCHEME_RE = new RegExp(`(?:h(?:tt|xx)ps?|ftp)(?::|\\[:\\])//[^\\s\\p{Cc}<>"'«»]+`, "giu");
const WWW_RE = new RegExp(`(?<![\\p{L}\\p{N}@.-])www${DOT}(?:${LABEL}${DOT})*${LABEL}${TAIL}`, "giu");
const BARE_RE = new RegExp(`(?<![\\p{L}\\p{N}@./:-])(?:${LABEL}${DOT})+(${LABEL})(?![\\p{L}\\p{N}-])${TAIL}`, "giu");
const TRAILING = /[.,;:!?)\]}»"'،؛؟…]+$/u;

/** Turn "hxxps://example[.]com" back into a parseable URL string. */
export function refang(text) {
  return stripInvisible(text)
    .trim()
    .replace(/[\u3002\uFF0E\uFF61]/g, ".")
    .replace(/^hxxp/i, "http")
    .replace(/^(https?|ftp)\[:\]\/\//i, "$1://")
    .replace(/\[\.\]|\(\.\)|\{\.\}|\[dot\]|\(dot\)/gi, ".");
}

/** Make a link safe to print: it cannot be clicked in most terminals and chat apps. */
export function defang(url) {
  return refang(url)
    .replace(/^http/i, "hxxp")
    .replace(/\./g, "[.]");
}

function acceptedTld(tld) {
  const t = tld.toLowerCase();
  return /^[a-z]{2}$/.test(t) || GENERIC_TLDS.has(t) || ARABIC_TLDS.has(t) || /^xn--[a-z0-9-]+$/.test(t);
}

/**
 * Find links in text. Returns raw strings with their [start, end) positions.
 * @returns {{raw: string, start: number, end: number}[]}
 */
export function extractLinks(text) {
  const s = String(text);
  const found = [];
  const taken = [];
  const add = (start, raw) => {
    raw = raw.replace(TRAILING, "");
    // Keep a closing bracket that belongs to the URL, e.g. ".../page_(1)".
    if (!raw) return;
    const end = start + raw.length;
    if (taken.some(([a, b]) => start < b && end > a)) return;
    taken.push([start, end]);
    found.push({ raw, start, end });
  };
  for (const m of s.matchAll(SCHEME_RE)) add(m.index, m[0]);
  for (const m of s.matchAll(WWW_RE)) add(m.index, m[0]);
  for (const m of s.matchAll(BARE_RE)) {
    if (!acceptedTld(m[1])) continue;
    // Skip numbers such as "1.5" and version strings: a host needs a letter.
    if (!/\p{L}/u.test(m[0].split(/[/?#:]/)[0])) continue;
    add(m.index, m[0]);
  }
  return found.sort((a, b) => a.start - b.start);
}

/** The services in PLATFORMS that a host is on ("evil.s3.amazonaws.com" -> "amazonaws.com"). */
function platformOf(host) {
  for (const p of PLATFORMS) if (host === p || host.endsWith(`.${p}`)) return p;
  return null;
}

/** The registrable domain ("login.example.com.jo" -> "example.com.jo", "bank.github.io" -> "bank.github.io"). */
export function registrableDomain(host) {
  const labels = host.split(".").filter(Boolean);
  const platform = platformOf(labels.join("."));
  if (platform) {
    const size = platform.split(".").length;
    return labels.slice(-Math.min(labels.length, size + 1)).join(".");
  }
  if (labels.length <= 2) return labels.join(".");
  const last2 = labels.slice(-2).join(".");
  if (MULTI_SUFFIXES.has(last2)) return labels.slice(-3).join(".");
  return last2;
}

/** Fold look-alike characters so that "paypa1", "ararnex" and "аbsher" (Cyrillic а) compare equal to the real names. */
export function foldLookalike(label) {
  let s = "";
  for (const c of label.normalize("NFKC")) s += CONFUSABLES[c] ?? c;
  return s
    .toLowerCase()
    .replace(/rn/g, "m")
    .replace(/vv/g, "w")
    .replace(/[0]/g, "o")
    .replace(/[1|!]/g, "l")
    .replace(/i/g, "l")
    .replace(/5/g, "s")
    .replace(/\$/g, "s");
}

/** Optimal string alignment (Damerau-Levenshtein) distance, stopping early above max. */
export function editDistance(a, b, max = 3) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    let rowMin = Infinity;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      rowMin = Math.min(rowMin, d[i][j]);
    }
    if (rowMin > max) return max + 1;
  }
  return d[a.length][b.length];
}

const SCRIPTS = [
  ["latin", /\p{Script=Latin}/u],
  ["cyrillic", /\p{Script=Cyrillic}/u],
  ["greek", /\p{Script=Greek}/u],
  ["arabic", /\p{Script=Arabic}/u],
  ["armenian", /\p{Script=Armenian}/u],
];

function scriptsOf(label) {
  const out = new Set();
  for (const c of label) for (const [name, re] of SCRIPTS) if (re.test(c)) out.add(name);
  return out;
}

const F = {
  invalid: { weight: 10, ar: "الرابط مكتوب بشكل غير سليم.", en: "The link is malformed." },
  "ip-host": { weight: 30, ar: "الرابط يستعمل عنوان IP بدلاً من اسم موقع. المواقع الرسمية لا تفعل ذلك.", en: "The link uses an IP address instead of a website name. Official websites do not do this." },
  platform: { weight: 5, weak: true, ar: "الرابط على خدمة يستطيع أي شخص أن ينشئ فيها صفحة أو رابط دفع أو محادثة، فاسم الخدمة لا يدل على صاحب الرابط.", en: "The link is on a service where anyone can make a page, a payment link or a chat, so the service's name does not tell you who made the link." },
  "fake-suffix": { weight: 25, ar: "الرابط يضع لاحقة مثل .jo أو .com.sa في وسط العنوان ليبدو موقعاً محلياً رسمياً، لكن الموقع الحقيقي هو ما في آخر العنوان.", en: "The link puts an ending such as .jo or .com.sa in the middle of the address so it looks like an official local website, but the real website is the part at the end." },
  userinfo: { weight: 30, ar: "في الرابط علامة @ تخفي العنوان الحقيقي: المتصفح يذهب إلى ما بعد @ لا إلى ما قبلها.", en: "The link contains an @ that hides the real address: the browser goes to what comes after the @, not before it." },
  shortener: { weight: 15, ar: "الرابط مختصر، فلا يظهر الموقع الحقيقي الذي سيفتحه.", en: "The link is shortened, so the real website it opens is hidden." },
  "mixed-script": { weight: 40, ar: "اسم الموقع يخلط حروفاً من لغات مختلفة تبدو متشابهة، وهذه حيلة لتقليد اسم موقع معروف.", en: "The website name mixes letters from different alphabets that look alike, a trick to imitate a known website." },
  punycode: { weight: 15, ar: "اسم الموقع مكتوب بحروف غير لاتينية (عنوان دولي). تأكد أنه ليس تقليداً لموقع تعرفه.", en: "The website name uses non-Latin letters (an internationalized address). Make sure it is not an imitation of a website you know." },
  "plain-http": { weight: 5, ar: "الرابط غير مشفّر (http بدلاً من https).", en: "The link is not encrypted (http instead of https)." },
  "app-download": { weight: 35, ar: "الرابط ينزّل ملف تطبيق أو برنامج مباشرة. لا تثبّت تطبيقات إلا من المتجر الرسمي.", en: "The link downloads an app or program file directly. Install apps only from the official store." },
  "risky-tld": { weight: 10, ar: "الرابط ينتهي بنطاق رخيص يكثر استعماله في الاحتيال (مثل .top و.xyz).", en: "The link ends in a cheap domain ending often used in scams (such as .top or .xyz)." },
  "many-subdomains": { weight: 10, ar: "اسم الموقع طويل وفيه أجزاء كثيرة، وقد يكون الهدف إخفاء الاسم الحقيقي.", en: "The website name is long with many parts, which can hide the real name." },
  "fake-gov": { weight: 35, ar: "الرابط يوحي بأنه موقع حكومي لكنه لا ينتهي باللاحقة الحكومية الرسمية (مثل gov.jo أو gov.sa).", en: "The link looks like a government website but does not end in the official government suffix (such as gov.jo or gov.sa)." },
  lookalike: { weight: 35, ar: "اسم الموقع يشبه اسم «{brand}» لكنه ليس عنوانه الرسمي.", en: "The website name looks like \"{brand}\" but is not its official address." },
  "brand-other-ending": { weight: 35, ar: "الرابط يستعمل اسم «{brand}» مع لاحقة ليست في قائمة هذه الأداة لعناوينه الرسمية.", en: "The link uses the name \"{brand}\" under an ending that is not on this tool's list of its official addresses." },
  "brand-in-domain": { weight: 30, ar: "الرابط يستعمل اسم «{brand}» داخل عنوان موقع آخر.", en: "The link uses the name \"{brand}\" inside another website's address." },
};

function finding(id, extra = {}) {
  const f = F[id];
  const brand = extra.brand;
  return {
    id,
    weight: f.weight,
    ...(f.weak ? { weak: true } : {}),
    ar: brand ? f.ar.replace("{brand}", brand.nameAr) : f.ar,
    en: brand ? f.en.replace("{brand}", brand.name) : f.en,
    ...(brand ? { brand: brand.name } : {}),
  };
}

function isOfficial(host, brand) {
  return brand.domains.some((d) => host === d || host.endsWith(`.${d}`));
}

/**
 * Analyse one link without opening it.
 * @param {string} raw
 */
export function checkLink(raw) {
  raw = stripInvisible(raw).trim().replace(/[\u3002\uFF0E\uFF61]/g, ".");
  const text = refang(raw);
  const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(text);
  let url;
  try {
    url = new URL(hasScheme ? text : `http://${text}`);
  } catch {
    return { raw: String(raw), defanged: defang(raw), host: null, official: null, findings: [finding("invalid")] };
  }
  const host = url.hostname.replace(/\.$/, "").toLowerCase();
  const unicodeHost = domainToUnicode(host) || host;
  const findings = [];
  const add = (id, extra) => {
    // One finding per brand: "aramex.com.jo" is a look-alike of Aramex, not also a second Aramex finding.
    const brand = extra?.brand?.name;
    if (findings.some((f) => (f.id === id && f.brand === brand) || (brand && f.brand === brand))) return;
    findings.push(finding(id, extra));
  };

  const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.startsWith("[");
  if (isIp) add("ip-host");
  // "user@host", and the tricks "evil.top\@bank.com" and "evil.top#@bank.com" that show a
  // trusted name after the @ while the browser opens the first host.
  const authority = text.replace(/^[a-z][a-z0-9+.-]*:\/\//i, "").split(/[/?]/)[0];
  if (url.username || url.password || authority.includes("@")) add("userinfo");
  if (url.protocol === "http:" && hasScheme) add("plain-http");
  if (/\.(apk|xapk|apks|exe|msi|scr|bat|dmg|ipa)$/i.test(url.pathname)) add("app-download");

  const platform = platformOf(host);
  const official = platform ? null : BRANDS.find((b) => isOfficial(host, b));
  if (isIp) return { raw: String(raw), defanged: defang(raw), host, official: null, findings };

  const registrable = registrableDomain(host);
  const tld = host.split(".").pop();
  const unicodeLabels = unicodeHost.split(".");

  if (SHORTENERS.has(registrable) || SHORTENERS.has(host)) add("shortener");
  if (platform) add("platform");
  const hasPunycode = host.split(".").some((l) => l.startsWith("xn--"));
  // A name written fully in Arabic letters ("مثال.امارات") is a normal Arabic address, not a trick.
  const allArabic = unicodeLabels.every((l) => [...scriptsOf(l)].every((s) => s === "arabic") && scriptsOf(l).size === 1);
  if (unicodeLabels.some((l) => scriptsOf(l).size > 1)) add("mixed-script");
  else if (hasPunycode && !official && !allArabic) add("punycode");
  if (RISKY_TLDS.has(tld)) add("risky-tld");
  if (host.split(".").length - registrable.split(".").length >= 3 || host.length > 50) add("many-subdomains");

  // Government look-alikes: "gov-jo.top", "govjo.xyz", "moi-gov.sa.example.com".
  const realGov = tld === "gov" || /(?:^|\.)gov\.[a-z]{2}$/.test(host);
  const countries = GOV_COUNTRIES.join("|");
  const govLike = new RegExp(`(?:^|[.-])gov(?:[.-]|$|(?:${countries})(?:[.-]|$))|(?:^|[.-])(?:${countries})-?gov(?:[.-]|$)|gov(?!ern)`);
  if (!realGov && govLike.test(host.slice(0, -(tld.length + 1)))) add("fake-gov");

  // "bank.jo.evil.top", "arabbank.com.evil.top", "arabbank.com-secure.top": a country or "com"
  // ending placed in the middle of the address.
  const sub = host.split(".").slice(0, -registrable.split(".").length);
  const ending = new RegExp(`^(?:${countries}|com|net|org|gov|edu|bank)$`);
  if (!official && ((sub.length >= 2 && ending.test(sub[sub.length - 1])) || (sub.length >= 1 && /^(?:com|gov|net|org)-/.test(registrable)))) add("fake-suffix");

  // "paypal.me/name" itself says nothing about PayPal: the service is real, the page is anyone's.
  if (!official && host !== platform) checkBrands(host, registrable, unicodeHost, add, Boolean(platform));
  return { raw: String(raw), defanged: defang(raw), host: unicodeHost, official: official ? official.name : null, findings };
}

// Words that scam domains join to a brand name: "applesupport", "paypalsecure", "myabsher".
// A brand name inside a longer word counts only at the start or end of the label with one of
// these words as the rest, or next to a hyphen or digit, so "pineapple" and "applebees" do not.
const JOIN_WORDS = "secure|security|login|signin|verify|verification|update|support|help|account|accounts|service|services|online|pay|payment|payments|bank|card|id|auth|web|app|portal|center|centre|care|alert|alerts|info|my|www|mobile|official|track|tracking|delivery|parcel|refund|bonus|gift|reward|rewards|jo|sa|ae|kw|qa|bh|om|eg";
// Compared with folded labels, so the words are folded too ("verify" becomes "verlfy").
const JOIN_RE = new RegExp(`^(?:${JOIN_WORDS.split("|").map((w) => foldLookalike(w)).join("|")})+$`);

/** True when token appears in label at a position that marks it as a name, not part of a word. */
function nameInLabel(label, token) {
  for (let i = label.indexOf(token); i !== -1; i = label.indexOf(token, i + 1)) {
    const before = label.slice(0, i);
    const after = label.slice(i + token.length);
    const edge = (c) => c === undefined || c === "-" || /[0-9]/.test(c);
    if (edge(before.at(-1)) && edge(after[0])) return true;
    if (/[-0-9]$/.test(before) || /^[-0-9]/.test(after)) return true;
    if ((!before && JOIN_RE.test(after)) || (!after && JOIN_RE.test(before))) return true;
  }
  return false;
}

function checkBrands(host, registrable, unicodeHost, add, onPlatform) {
  const regUnicode = (domainToUnicode(registrable) || registrable).split(".")[0];
  const plain = regUnicode.normalize("NFKC").toLowerCase();
  const plainParts = plain.split("-").filter(Boolean);
  const folded = foldLookalike(regUnicode);
  const foldedJoined = folded.replace(/-/g, "");
  const parts = folded.split("-").filter(Boolean);
  const subLabels = unicodeHost.split(".").slice(0, -registrable.split(".").length).map(foldLookalike);

  for (const brand of BRANDS) {
    for (const rawToken of brand.tokens) {
      const token = foldLookalike(rawToken);
      const short = token.length <= 4;
      // One finding per brand is enough.
      if (plain === rawToken) {
        // The exact name under an ending this tool does not list: it may be a real site of the brand.
        // On a service where anyone can make a page ("arabbank.github.io") it is someone's page.
        add(onPlatform ? "brand-in-domain" : "brand-other-ending", { brand });
        break;
      }
      if (folded === token || foldedJoined === token) {
        add("lookalike", { brand });
        break;
      }
      const inParts = parts.includes(token) || subLabels.some((l) => l === token || l.split("-").includes(token));
      const inside = !short && [folded, ...subLabels].some((l) => nameInLabel(l, token));
      if (inParts || inside) {
        add("brand-in-domain", { brand });
        break;
      }
      // Spelling distance on the letters as written (not folded, so "icloud" is not "lcloud" and close
      // to "cloud"), only for names of 6 letters or more, and only with the same first letter.
      if (rawToken.length >= 6) {
        const max = rawToken.length >= 9 ? 2 : 1;
        // Compare only parts that are long enough themselves: "post" must not look like "qpost".
        if ([plain.replace(/-/g, ""), ...plainParts].some((p) => p.length >= 5 && p[0] === rawToken[0] && editDistance(p, rawToken, max) <= max)) {
          add("lookalike", { brand });
          break;
        }
      }
    }
    // An official domain used as the start of another host: "absher.sa.verify-now.top".
    if (brand.domains.some((d) => host.startsWith(`${d}.`) || host.includes(`.${d}.`))) add("brand-in-domain", { brand });
  }
}
