// Every message here is invented for the tests. No real people, numbers or accounts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { check } from "../src/index.js";

const ids = (r) => r.signals.map((s) => s.id);

// [message, minimum level, signal ids that must be present]
const SCAMS = [
  // Bank / card blocked (formal Arabic)
  ["عميلنا العزيز، تم إيقاف بطاقتك مؤقتاً. يرجى تحديث بياناتك خلال 24 ساعة عبر الرابط: https://bit.ly/3xYz-test", "high", ["account-blocked", "update-data", "urgency", "link-shortener", "link-with-request"]],
  ["البنك: حسابك البنكي معلق. لإعادة تفعيله أدخل رقم البطاقة وتاريخ الانتهاء على الرابط bank-update.xyz", "high", ["account-blocked", "card-details", "link-risky-tld"]],
  ["تنبيه أخير: سيتم إغلاق حسابك اليوم. أكد معلوماتك فوراً", "medium", ["account-blocked", "update-data", "urgency"]],
  // Code requests (WhatsApp theft), Levantine and Gulf
  ["مرحبا، وصلك كود من 6 ارقام بالغلط، ابعتلي ياه ضروري", "high", ["asks-for-code"]],
  ["هلا والله، عطني الكود اللي وصلك على جوالك الحين", "high", ["asks-for-code"]],
  ["طرشلي الرمز اللي جاك برسالة", "high", ["asks-for-code"]],
  ["دزلي رمز التحقق لو سمحت", "high", ["asks-for-code"]],
  ["ضفتك على مجموعة العيلة، ابعتلي الكود اللي اجاك", "high", ["asks-for-code", "group-code"]],
  ["Hi, I sent a code to your number by mistake, can you send it to me?", "high", ["asks-for-code"]],
  ["Please share the 6-digit verification code you received", "high", ["asks-for-code"]],
  // Arabizi
  ["ya 3ammi ib3atli el code elli wislak hala2", "high", ["asks-for-code"]],
  ["7sabak maw2oof, lazem ta7dees bayanatak 3al link", "medium", ["account-blocked", "update-data"]],
  ["mabrook rba7t ja2iza 1000 dinar", "medium", ["prize"]],
  ["mama hada ra2mi el jdeed, telefoni 5arban, 7awwelli masari daroori", "high", ["new-number", "money-request", "new-number-money"]],
  // Relative / new number
  ["ماما هاد رقمي الجديد، تلفوني خربان. ضروري حوليلي 150 دينار على كليك", "high", ["new-number", "money-request", "new-number-money"]],
  ["يمه هذا رقمي الجديد احفظيه، ابي مبلغ ضروري", "high", ["new-number", "money-request"]],
  ["hi mum this is my new number, can you send me 200 JOD via CliQ urgently", "high", ["new-number", "money-request", "new-number-money"]],
  // Sent by mistake
  ["حولتلك 50 دينار بالغلط على كليك، رجعلي المبلغ لو سمحت", "high", ["sent-by-mistake", "return-money"]],
  ["Sorry, I transferred 40 JOD to you by mistake. Please send it back", "high", ["sent-by-mistake"]],
  // Delivery
  ["أرامكس: شحنتك معلقة بسبب عنوان غير مكتمل. ادفع رسوم التوصيل 0.75 دينار: aramex-jo.top/track", "high", ["parcel", "link-brand-in-domain", "link-risky-tld", "organization-link"]],
  ["Aramex: your parcel is on hold due to incomplete address. Pay 0.5 JOD fee: aramex-delivery.top/jo", "high", ["parcel", "link-brand-in-domain"]],
  ["Your package could not be delivered. Reschedule here: hxxps://post-redelivery[.]icu/x", "high", ["parcel", "link-risky-tld", "link-with-request"]],
  // Traffic fines
  ["لديك مخالفة سير غير مدفوعة. ادفع الآن عبر gov-jo.top/pay وإلا ستتضاعف الغرامة", "high", ["fine", "threat", "link-fake-gov", "link-risky-tld"]],
  ["Unpaid traffic fine. Pay today at hukooma-moi.top to avoid legal action", "high", ["fine", "threat", "link-lookalike"]],
  // Prize
  ["مبروك! ربحت جائزة 5000 دينار من السحب الشهري. لاستلام جائزتك اضغط على الرابط www.absher.com", "high", ["prize", "link-brand-other-ending", "open-link"]],
  ["Congratulations, you have won an iPhone! Claim your prize: http://192.0.2.10/win", "high", ["prize", "link-ip-host", "link-plain-http"]],
  // Jobs, investment, grants
  ["فرصة عمل من البيت، دخل يومي يصل إلى 50 دينار، فقط لايك للفيديوهات واربح", "medium", ["easy-job"]],
  ["Work from home and earn $300 per day, no experience needed", "medium", ["easy-job"]],
  ["استثمر في البيتكوين مع أرباح مضمونة 30% أسبوعياً", "medium", ["investment"]],
  ["Guaranteed profit: double your money in 7 days with our crypto trading", "medium", ["investment"]],
  ["تمت الموافقة على طلبك للحصول على منحة مالية من الحكومة، سجل عبر الرابط support-gov.live", "high", ["grant", "link-fake-gov"]],
  // App download
  ["حمّل تطبيق سند الجديد من هنا: http://sanad-app.click/sanad.apk", "high", ["link-app-download", "link-brand-in-domain"]],
];

for (const [msg, level, expected] of SCAMS) {
  test(`scam: ${msg.slice(0, 60)}`, () => {
    const r = check(msg);
    const order = ["none", "low", "medium", "high"];
    assert.ok(order.indexOf(r.level) >= order.indexOf(level), `level ${r.level} < ${level}; signals: ${ids(r)}`);
    for (const id of expected) assert.ok(ids(r).includes(id), `missing ${id}; got ${ids(r)}`);
    assert.ok(r.advice.en.length > 0 && r.advice.ar.length > 0);
  });
}

// Ordinary messages that must not be flagged (level "none").
const ORDINARY = [
  "رمز التحقق الخاص بك هو 482913. لا تشاركه مع أي شخص.",
  "Your OTP is 1234. Do not share this code with anyone.",
  "Your verification code is 552901. Never share it, not even with bank staff.",
  "مرحبا، الاجتماع بكرة الساعة 10 بالمكتب",
  "تم إرسال رمز التحقق إلى هاتفك",
  "Visit https://www.cbj.gov.jo for the latest rates",
  "شكراً لك، وصلت الطلبية اليوم والحمد لله",
  "يا جماعة العشا عند خالتو الساعة ٨",
  "keef 7alak? sho akhbarak",
  "The report is in version 1.5.2 of the document, see page 3.",
  "بدك شي من السوق؟",
  "Happy birthday! Have a great day",
  "تم خصم 12.500 دينار من بطاقتك المنتهية بـ 1234 لدى سوبرماركت. الرصيد المتاح 230 دينار",
  "Your Aramex shipment will be delivered today. Track it at https://www.aramex.com",
  "تم إيداع راتبك في حسابك. الرصيد 850 دينار",
  "عزيزي العميل، تم تفعيل بطاقتك الجديدة بنجاح",
  "تم تحديث بياناتك بنجاح",
  "Your bank statement for November is ready in the app",
  "يا ريت تحوللي حق الأغراض اللي جبتهم امبارح، 12 دينار",
  "Dear customer, your bill of 15 JD is due on 20/12. Pay through eFAWATEERcom",
  "مبروك المولود الجديد! الله يخليلكم ياه",
  "Congratulations on your new job!",
  "ابعتلي الصور لما توصل",
  "Please send me the wifi password",
  "قلي كلمة السر تبع الواي فاي",
  "Your login code for the app is 7731",
  "ممكن ترجعلي الكتاب بكرة؟",
  "I will send the money back tomorrow, thanks for the loan",
  "Can you send me the link to the meeting?",
];

for (const msg of ORDINARY) {
  test(`ordinary: ${msg.slice(0, 60)}`, () => {
    const r = check(msg);
    assert.equal(r.level, "none", `signals: ${ids(r)}`);
    assert.equal(r.score, 0);
    assert.deepEqual(r.signals, []);
  });
}

test("the result never calls a message safe", () => {
  for (const msg of [...ORDINARY, ...SCAMS.map((s) => s[0])]) {
    const r = check(msg);
    assert.ok(["high", "medium", "low", "none"].includes(r.level));
    assert.ok(!/\bsafe\b/i.test(r.summary.en) || /does not mean the message is safe/.test(r.summary.en));
    assert.ok(!/آمنة|آمن/.test(r.summary.ar) || /لا يعني أن الرسالة آمنة/.test(r.summary.ar));
  }
  const none = check("مرحبا");
  assert.match(none.summary.en, /^No warning signs found\. This does not mean the message is safe/);
  assert.match(none.summary.ar, /^لم نجد علامات تحذير\. هذا لا يعني أن الرسالة آمنة/);
});

test("evidence is the user's own text, even after normalization", () => {
  const r = check("تَمَّ إيقافُ بطاقـــتك");
  const s = r.signals.find((x) => x.id === "account-blocked");
  assert.equal(s.evidence, "إيقافُ بطاقـــتك");
});

test("Arabic presentation forms are normalized (arabic-kit)", () => {
  const r = check("ﺍﻟﺒﻨﻚ: ﺑﻄﺎﻗﺘﻚ ﻣﻮﻗﻮﻓﺔ");
  assert.ok(ids(r).includes("account-blocked"));
});

test("negated requests are not flagged", () => {
  assert.equal(check("لا تشارك الرمز مع أحد").level, "none");
  assert.equal(check("Never share your OTP or PIN with anyone").level, "none");
  assert.equal(check("Do not send the code to anyone who calls you").level, "none");
});

test("hidden characters and look-alike letters are reported", () => {
  const r = check("Ва\u200Bnk alert: your account is suspended");
  assert.ok(ids(r).includes("mixed-script"));
  assert.ok(ids(r).includes("hidden-in-word"));
  assert.ok(ids(r).includes("account-blocked"));
  const styled = check("𝐘𝐨𝐮𝐫 𝐚𝐜𝐜𝐨𝐮𝐧𝐭 𝐢𝐬 𝐬𝐮𝐬𝐩𝐞𝐧𝐝𝐞𝐝");
  assert.ok(ids(styled).includes("styled"));
  assert.ok(ids(styled).includes("account-blocked"));
  const rlo = check("Invoice attached: payment\u202Efdp.exe");
  assert.ok(ids(rlo).includes("bidi-override"));
});

test("ZWNJ between Arabic letters is not reported", () => {
  assert.equal(check("مرحبا\u200Cبكم").level, "none");
});

test("defanged links in a message are shown once defanged", () => {
  const r = check("Your package could not be delivered. Reschedule here: hxxps://post-redelivery[.]icu/x");
  assert.equal(r.links[0].defanged, "hxxps://post-redelivery[.]icu/x");
  assert.equal(r.links[0].raw, "hxxps://post-redelivery[.]icu/x");
  assert.ok(r.signals.every((s) => !String(s.evidence).includes("[[")));
});

test("a new number alone is only a weak sign", () => {
  assert.equal(check("أهلين، رقمي الجديد هو هاد، احفظه عندك").level, "low");
});

test("the Wi-Fi exception does not hide real code requests", () => {
  assert.equal(check("ابعتلي الكود عشان النتيجة تطلع").level, "high");
});

test("weak context alone does not raise a warning", () => {
  assert.equal(check("زرت البنك اليوم").level, "none");
  assert.equal(check("اضغط على الرابط").level, "none");
  assert.equal(check("ضروري تتصل فيي").level, "low");
});

test("long input is cut and reported", () => {
  const r = check("أ".repeat(25000));
  assert.equal(r.truncated, true);
  assert.equal(r.maxLength, 20000);
});

test("non-string input does not throw", () => {
  assert.equal(check(undefined).level, "none");
  assert.equal(check(12345).level, "none");
});
