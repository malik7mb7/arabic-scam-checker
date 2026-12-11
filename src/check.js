// Check a message: run the rules, analyse the links, add up the weights and explain the result.

import { prepare, originalSlice, MAX_LENGTH } from "./prepare.js";
import { arabiziTokens, findSequence } from "./arabizi.js";
import { RULES, isExcluded, requiresMet } from "./rules.js";
import { extractLinks, checkLink, defang } from "./links.js";

export const LEVELS = {
  high: {
    ar: "علامات احتيال قوية. لا تضغط على أي رابط، ولا ترسل أي رمز أو مال.",
    en: "Strong warning signs of a scam. Do not open any link, and do not send any code or money.",
  },
  medium: {
    ar: "علامات تحذير. تحقق من المرسل عبر رقمه أو تطبيقه الرسمي قبل أن تفعل أي شيء.",
    en: "Warning signs. Check with the sender through their official number or app before you do anything.",
  },
  low: {
    ar: "علامة ضعيفة واحدة على الأقل. كن حذراً وتحقق إن كانت الرسالة تطلب منك شيئاً.",
    en: "At least one weak warning sign. Be careful, and check if the message asks you to do anything.",
  },
  none: {
    ar: "لم نجد علامات تحذير. هذا لا يعني أن الرسالة آمنة: أساليب الاحتيال تتغير، وهذه الأداة تفحص الأنماط المعروفة فقط.",
    en: "No warning signs found. This does not mean the message is safe: scams change, and this tool only checks known patterns.",
  },
};

export const ADVICE = {
  ar: [
    "لا تشارك رمز التحقق أو الرقم السري أو كلمة المرور مع أي شخص، حتى لو قال إنه من البنك أو من جهة رسمية.",
    "لا تضغط على الروابط في الرسائل غير المتوقعة. افتح تطبيق الجهة أو موقعها بنفسك.",
    "تحقق عبر رقم الجهة الرسمي المكتوب على بطاقتك أو في موقعها، أو اتصل بقريبك على رقمه القديم.",
    "إن شاركت بيانات أو رموزاً، فاتصل ببنكك فوراً وأبلغ وحدة الجرائم الإلكترونية في بلدك.",
  ],
  en: [
    "Never share a verification code, PIN or password with anyone, even if they say they are from your bank or a government body.",
    "Do not open links in unexpected messages. Open the organization's app or website yourself.",
    "Check through the organization's official number printed on your card or on its website, or call your relative on their old number.",
    "If you already shared details or codes, call your bank at once and report it to the cybercrime unit in your country.",
  ],
};

const TRICKS = {
  "hidden-in-word": {
    weight: 15,
    ar: "في الرسالة حروف مخفية داخل الكلمات. تُستعمل لتجاوز فلاتر الرسائل المزعجة.",
    en: "The message has invisible characters inside words. They are used to get past spam filters.",
  },
  "bidi-override": {
    weight: 25,
    ar: "في الرسالة رموز تقلب اتجاه النص، فقد يختلف ما تراه عن النص الحقيقي (مثل اسم ملف أو رابط).",
    en: "The message has characters that reverse the text direction, so what you see may differ from the real text (such as a file name or a link).",
  },
  control: {
    weight: 15,
    ar: "في الرسالة رموز تحكم خفية (مثل رموز الطرفية) تستطيع إخفاء جزء من النص أو تغيير طريقة عرضه.",
    en: "The message has hidden control characters (such as terminal codes) that can hide part of the text or change how it is shown.",
  },
  styled: {
    weight: 10,
    ar: "في الرسالة حروف مزخرفة أو عريضة من رموز خاصة. تُستعمل لتجاوز فلاتر الرسائل المزعجة.",
    en: "The message uses styled letters made of special symbols. They are used to get past spam filters.",
  },
  "mixed-script": {
    weight: 20,
    ar: "في الرسالة كلمات تخلط حروفاً لاتينية بحروف تشبهها من لغات أخرى، لتقليد اسم معروف أو تجاوز الفلاتر.",
    en: "Some words mix Latin letters with look-alike letters from other alphabets, to imitate a known name or get past filters.",
  },
};

const COMBOS = {
  "link-with-request": {
    weight: 15,
    ar: "تجمع الرسالة بين طلب (بيانات أو دفع أو رمز) ورابط. هذا هو الشكل الأكثر شيوعاً لرسائل التصيد.",
    en: "The message combines a request (details, payment or a code) with a link. This is the most common shape of a phishing message.",
  },
  "new-number-money": {
    weight: 20,
    ar: "«رقم جديد» مع طلب مال هو النمط المعروف لاحتيال انتحال صفة قريب أو صديق.",
    en: "A \"new number\" together with a request for money is the known pattern of the relative-or-friend impersonation scam.",
  },
  "organization-link": {
    weight: 10,
    ar: "رسالة تذكر جهة معروفة وفيها رابط لا يعود إلى عنوانها الرسمي المعروف.",
    en: "The message names a known organization and contains a link that is not to its known official address.",
  },
};

const LURES = new Set(["credentials", "account-threat", "data-request", "prize", "delivery", "government", "money", "job", "investment"]);

/**
 * Check a message for warning signs. Works offline; nothing is sent anywhere.
 * @param {string} message
 */
export function check(message) {
  const p = prepare(message);
  let signals = [];

  // Links are found first and blanked out of the text the rules read, so that
  // "send me https://x.top/y the code" still reads as "send me the code".
  const found = extractLinks(p.plain);
  const view = withoutLinks(p, found);
  const unofficialLinkCount = found.filter((l) => !checkLink(l.raw).official).length;

  for (const rule of RULES) {
    // Some messages explain themselves ("at your request", "cash on delivery"); that only counts
    // when the message has no link to somewhere unknown.
    if (rule.benign && !unofficialLinkCount && rule.benign.test(view.norm)) continue;
    const hit = matchRule(rule, view);
    if (hit) {
      signals.push({
        id: rule.id,
        category: rule.category,
        weight: rule.weight,
        ar: rule.ar,
        en: rule.en,
        evidence: defangText(hit),
      });
    }
  }

  const seenTricks = new Set();
  for (const t of p.tricks) {
    if (seenTricks.has(t.type)) continue;
    seenTricks.add(t.type);
    const info = TRICKS[t.type];
    signals.push({ id: t.type, category: "text-trick", weight: info.weight, ar: info.ar, en: info.en, evidence: describeChar(t.char) });
  }

  const links = found.map((l) => checkLink(l.raw));
  for (const link of links) {
    for (const f of link.findings) {
      const id = `link-${f.id}`;
      if (signals.some((s) => s.id === id && s.brand === f.brand)) continue;
      signals.push({ id, category: f.weak ? "link-prompt" : "link", weight: f.weight, ar: f.ar, en: f.en, evidence: link.defanged, ...(f.brand ? { brand: f.brand } : {}) });
    }
  }

  const has = (id) => signals.some((s) => s.id === id);
  const lure = signals.some((s) => LURES.has(s.category));
  const unofficialLinks = links.filter((l) => !l.official);
  const combo = (id, evidence) => signals.push({ id, category: "combination", weight: COMBOS[id].weight, ar: COMBOS[id].ar, en: COMBOS[id].en, evidence });
  if (lure && unofficialLinks.length) combo("link-with-request", unofficialLinks[0].defanged);
  if (has("new-number") && (has("money-request") || has("asks-for-code"))) combo("new-number-money", "");
  if (has("names-organization") && unofficialLinks.length) combo("organization-link", unofficialLinks[0].defanged);

  // Organization names and "open the link" count only next to a stronger sign.
  // Pressure words (urgency, threats) alone still give a weak ("low") result.
  const weak = ["context", "pressure", "link-prompt"];
  const strong = signals.some((s) => !weak.includes(s.category));
  if (!strong) signals = signals.filter((s) => s.category === "pressure");
  const score = Math.min(100, signals.reduce((sum, s) => sum + s.weight, 0));
  const level = score >= 50 ? "high" : score >= 25 ? "medium" : score > 0 ? "low" : "none";

  signals.sort((a, b) => b.weight - a.weight);
  return {
    level,
    score,
    summary: { ar: LEVELS[level].ar, en: LEVELS[level].en },
    signals,
    links: links.map(({ raw, defanged, host, official, findings }) => ({ raw: defang(raw), defanged, host, official, findings })),
    advice: level === "none" ? { ar: [], en: [] } : ADVICE,
    truncated: p.truncated,
    maxLength: MAX_LENGTH,
  };
}

// The first match that is not excluded. After an excluded match the search goes on after it, so
// an excluded "send me the Wi-Fi code" cannot hide a second request later in the message.
function firstMatch(rule, re, text) {
  let from = 0;
  while (from <= text.length) {
    re.lastIndex = from;
    const m = re.exec(text);
    if (!m) return null;
    const end = m.index + m[0].length;
    if (!isExcluded(rule, text, m.index, end)) return [m.index, end];
    from = Math.max(end, m.index + 1);
  }
  return null;
}

function matchRule(rule, p) {
  for (const re of rule.patterns) {
    const hit = firstMatch(rule, re, p.norm);
    if (hit) return originalSlice(p, "norm", hit[0], hit[1]);
  }
  if (rule.pronounPatterns.length && requiresMet(rule, p.norm)) {
    for (const re of rule.pronounPatterns) {
      const hit = firstMatch(rule, re, p.norm);
      if (hit) return originalSlice(p, "norm", hit[0], hit[1]);
    }
  }
  if (rule.arabizi) {
    const tokens = arabiziTokens(p.plain);
    for (const groups of rule.arabizi) {
      const hit = findSequence(tokens, groups, 4);
      if (hit) {
        if (isExcluded(rule, p.plain.toLowerCase(), hit.start, hit.end)) continue;
        return originalSlice(p, "plain", hit.start, hit.end);
      }
    }
  }
  return null;
}

/** A copy of the prepared text with every link replaced by one space in the normalized stream. */
function withoutLinks(p, found) {
  if (!found.length) return p;
  const ranges = found.map((l) => [p.plainMap[l.start], p.plainMap[l.end - 1]]);
  const inLink = (i) => ranges.some(([a, b]) => i >= a && i <= b);
  let norm = "";
  const normMap = [];
  for (let k = 0; k < p.norm.length; k++) {
    const i = p.normMap[k];
    const c = inLink(i) ? " " : p.norm[k];
    if (c === " " && (!norm || norm.endsWith(" "))) continue;
    norm += c;
    normMap.push(i);
  }
  return { ...p, norm, normMap };
}

/** Defang every link inside a piece of evidence, so nothing printed can be clicked. */
function defangText(text) {
  let out = text;
  for (const l of extractLinks(text).reverse()) out = out.slice(0, l.start) + defang(l.raw) + out.slice(l.end);
  return out;
}

function describeChar(c) {
  return `U+${c.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")}`;
}
