// Regression tests from the independent review: evasions, negation abuse, false alarms,
// link tricks, terminal escapes and slow inputs. All messages are made up.

import { test } from "node:test";
import assert from "node:assert/strict";
import { check, checkLink, extractLinks, defang } from "../src/index.js";
import { format } from "../bin/arabic-scam-checker.js";

const ids = (r) => r.signals.map((s) => s.id);
const fids = (r) => r.findings.map((f) => f.id);
const CONTROL = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F]/;

test("evasions of the code request are still caught", () => {
  const cases = [
    "ابع️تلي الك️ود", // variation selectors
    "ابع\u{E0020}تلي الك\u{E0020}ود", // tag characters
    "ا ب ع ت ل ي  ا ل ك و د", // spaced Arabic letters
    "send me the c o d e",
    "send me the c.o.d.e you got",
    "send me the c0de",
    "send me the códe", // combining accent
    "send me the соде", // all-Cyrillic "code"
    "send me the O.T.P",
  ];
  for (const m of cases) assert.ok(ids(check(m)).includes("asks-for-code"), m);
  assert.ok(ids(check("ابع️تلي الك️ود")).includes("hidden-in-word"));
});

test("a negation of another verb does not hide the request", () => {
  const cases = [
    "Don't worry, send me the code you received",
    "dont worry, send me the code now",
    "Never mind. Send me the code",
    "Don't forget to send me the code",
    "لا تقلق، ابعتلي الرمز اللي وصلك",
    "لا تخاف ابعتلي الكود بسرعة",
    "لا تتأخر، ابعتلي الكود بسرعة",
    "ما عليك، ابعتلي الرمز",
    "مش مشكلة ابعتلي الكود",
    "send me the code, no one else will see it",
  ];
  for (const m of cases) assert.ok(ids(check(m)).includes("asks-for-code"), m);
  assert.ok(ids(check("Don't delay: enter your CVV here")).includes("card-details"));
  assert.ok(ids(check("لا تتأخر وأرسل رقم البطاقة وتاريخ الانتهاء عبر الرابط")).includes("card-details"));
});

test("a Wi-Fi word elsewhere in the message does not hide the request", () => {
  for (const m of [
    "ابعتلي الكود اللي وصلك. النت عندي ضعيف",
    "Send me the code you got, my wifi is slow",
    "ابعتلي الكود تبع الواي فاي... لا بس ابعتلي الكود اللي وصلك على جوالك",
    "send me the code for wifi, i mean the whatsapp code you got",
  ]) {
    assert.ok(ids(check(m)).includes("asks-for-code"), m);
  }
});

test("a link between the verb and the code does not break the rule", () => {
  for (const m of ["ابعتلي على https://evil.top/x الكود", "ابعتلي evil.top/x الكود", "send me via evil.top the code"]) {
    const r = check(m);
    assert.ok(ids(r).includes("asks-for-code"), m);
    assert.equal(r.level, "high", m);
  }
});

test("ordinary messages are not flagged", () => {
  const none = [
    "Your OTP is 482913. Do not share this code with anyone. Arab Bank will never ask for it.",
    "482913 is your verification code. Never share it. If you did not request this, call us.",
    "رمز التفعيل 5521. ما تعطيه لحدا. زين",
    "عميلنا العزيز، البنك لن يطلب منك أبداً عبر الرسائل أو الهاتف رقمك السري أو رمز التحقق",
    "Arab Bank never asks for your PIN, password or OTP by SMS or call. Stay safe.",
    "Beware of fraud: we will never ask you to send us the code you received",
    "تنبيه: لا تستجب لأي رسالة تطلب منك تحديث بياناتك أو رمز التحقق. البنك المركزي الأردني",
    "Warning: CBJ will never ask you to update your details or share your OTP via link.",
    "Never share your CVV with anyone.",
    "Aramex: Your shipment 123 is pending delivery. Our courier will call you. Track: aramex.com/track/123",
    "شحنتك بانتظار الاستلام في فرع أرامكس - الصويفية",
    "Your Amazon order will be delivered today. Cash on delivery: pay 12 JOD to the courier.",
    "طلبك رقم 5521 قيد التوصيل، رسوم التوصيل 2 دينار",
    "طلبك من طلبات في الطريق، المندوب بانتظارك",
    "Your package is waiting at the post office. Bring your ID to collect it.",
    "تم إيقاف بطاقتك المنتهية بـ 1234 بناءً على طلبك. للاستفسار اتصل على الرقم المطبوع على البطاقة",
    "ابعتلي باسورد الواي فاي لو سمحت",
    "ابعتلي الرمز تبع البناية عشان افتح الباب",
    "what's the wifi password? send it to me",
    "Can you send me the code for the meeting room?",
    "Please share the code you wrote with the team.",
    "ماما حولتلك 20 دينار على كليك، اشتري خبز",
    "sorry I sent you that message by mistake",
    "مبروك نجاح ابنك، حصل على جائزة التفوق",
    "Congrats! You've won the office football pool",
    "We are hiring: remote work from home position, apply on our careers page.",
    "Reminder: your traffic fine is due. Pay via the Sanad app.",
  ];
  for (const m of none) assert.equal(check(m).level, "none", m);
});

test("benign context does not excuse a message with an unknown link", () => {
  const r = check("تم إيقاف بطاقتك بناءً على طلبك، لإعادة التفعيل حدّث بياناتك عبر https://cards-jo.top/x");
  assert.ok(ids(r).includes("account-blocked"));
  assert.equal(r.level, "high");
});

test("platform links are never official and still count as links with a request", () => {
  for (const url of ["https://wa.me/123", "https://t.me/xyz", "paypal.me/someone", "https://evil.s3.amazonaws.com/login.html", "https://x.icloud-content.com/a", "https://evil.web.app"]) {
    const r = checkLink(url);
    assert.equal(r.official, null, url);
    assert.ok(fids(r).includes("platform"), url);
  }
  assert.deepEqual(fids(checkLink("paypal.me/someone")), ["platform"]);
  const r = check("عزيزي العميل حسابك موقوف، حدّث بياناتك عبر wa.me/962700000000");
  assert.ok(ids(r).includes("link-with-request"));
  assert.ok(ids(check("pay the delivery fee: paypal.me/scammer123")).includes("link-with-request"));
  assert.ok(ids(check("Your parcel is held, pay fee here https://evil-bucket.s3.amazonaws.com/aramex.html")).includes("link-with-request"));
  // A platform link alone is only a weak sign.
  assert.equal(check("wa.me/962700000000").level, "none");
  assert.ok(fids(checkLink("https://arabbank.github.io")).some((id) => id === "lookalike" || id === "brand-in-domain"));
});

test("link tricks from the review", () => {
  assert.ok(fids(checkLink("https://bank.jo.evil.top/login")).includes("fake-suffix"));
  assert.ok(fids(checkLink("https://arabbank.com.evil.top")).includes("fake-suffix"));
  assert.ok(fids(checkLink("https://arabbank.com-secure.top")).includes("fake-suffix"));
  assert.ok(!fids(checkLink("https://jo.zain.com/x")).length);
  assert.ok(fids(checkLink("https://moigov.sa")).includes("fake-gov"));
  assert.ok(fids(checkLink("https://evil.top\\@paypal.com")).includes("userinfo"));
  assert.ok(fids(checkLink("https://evil.top#@paypal.com")).includes("userinfo"));
  assert.ok(!fids(checkLink("https://www.example.com/?mail=a@b.com")).includes("userinfo"));
  assert.ok(fids(checkLink("https://snb-sa.top")).includes("brand-in-domain"));
  assert.ok(fids(checkLink("https://apple-id.com")).some((id) => id === "lookalike" || id === "brand-in-domain"));
  assert.ok(fids(checkLink("https://cairoamman-jo.top")).includes("brand-in-domain"));
  assert.ok(!fids(checkLink("https://cab-jo.top")).includes("brand-in-domain"));
  assert.ok(fids(checkLink("https://xn--80ak6aa92e.com")).includes("lookalike"));
  // A name fully in Arabic letters is a normal address; an Arabic name on .com still gets a note.
  assert.ok(!fids(checkLink("https://عربي.امارات")).includes("punycode"));
  assert.ok(fids(checkLink("https://ارامكس.com")).includes("punycode"));
  // Invisible characters and look-alike dots are removed from what is shown.
  assert.equal(checkLink("https://go\u200Bv-jo.top").defanged, "hxxps://gov-jo[.]top");
  assert.equal(defang("evil。top/x"), "evil[.]top/x");
  assert.deepEqual(extractLinks("pay at evil。top/p now").map((l) => l.raw), ["evil。top/p"]);
  assert.equal(checkLink("evil．top/pay").host, "evil.top");
});

test("brand list corrections", () => {
  assert.equal(checkLink("https://qpost.com.qa").official, null);
  assert.equal(checkLink("https://myjobox.jo").official, null);
  assert.equal(checkLink("https://qatarpost.qa").official, "Qatar Post");
  assert.equal(checkLink("https://zaincash.iq").official, "ZainCash (Iraq)");
  assert.equal(checkLink("https://jo.zain.com").official, "Zain");
});

test("terminal escapes never reach the output", () => {
  const messages = [
    "send me \u001B]8;;https://evil.top/x\u0007HERE\u001B]8;;\u0007 the code",
    "send me \u001B[2J\u001B[H the code",
    "Your parcel is held, pay the fee: https://evil.top/\u001B]8;;https://evil.top\u0007click\u001B]8;;\u0007",
    "send me the code \u009B2J",
  ];
  for (const m of messages) {
    const r = check(m);
    assert.ok(ids(r).includes("control"), m);
    for (const s of r.signals) assert.ok(!CONTROL.test(s.evidence), s.evidence);
    for (const l of r.links) assert.ok(!CONTROL.test(l.raw) && !CONTROL.test(l.defanged), l.raw);
    for (const lang of ["ar", "en", "both"]) assert.ok(!CONTROL.test(format(r, lang)), m);
  }
  // The link stops at the control character.
  assert.deepEqual(check(messages[0]).links.map((l) => l.defanged), ["hxxps://evil[.]top/x"]);
});

test("links inside evidence are defanged", () => {
  const r = check("ابعتلي على https://evil.top/x الكود");
  const e = r.signals.find((s) => s.id === "asks-for-code").evidence;
  assert.ok(e.includes("hxxps://evil[.]top/x"), e);
  assert.ok(!/https?:\/\//.test(JSON.stringify(r.signals)));
});

test("right-to-left and left-to-right embeddings count as direction tricks", () => {
  assert.ok(ids(check("download \u202Bkpa.exe\u202C now")).includes("bidi-override"));
  assert.ok(ids(check("download \u202Aexe.apk\u202C now")).includes("bidi-override"));
});

test("long inputs of the maximum length are checked quickly", () => {
  const inputs = [
    "http://" + "a.".repeat(9990),
    "http://" + "a,".repeat(9990),
    "a. ".repeat(6600),
    "ابعتلي ".repeat(2800),
    "send me the ".repeat(1600),
    "c o d e ".repeat(2400),
    "\u001B[2J".repeat(4900),
    "www.".repeat(4900),
  ];
  for (const m of inputs) {
    const t = performance.now();
    check(m);
    assert.ok(performance.now() - t < 3000, `${m.slice(0, 20)}: ${Math.round(performance.now() - t)} ms`);
  }
});
