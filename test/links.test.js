// Link analysis is string-only. Example domains are invented or reserved (example.com, 192.0.2.x).
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkLink, extractLinks, defang, refang, foldLookalike, editDistance, registrableDomain } from "../src/index.js";

const fids = (l) => l.findings.map((f) => f.id);

test("extracts links with and without a scheme, and defanged links", () => {
  const text = "زوروا https://example.com/a?b=1، أو www.example.org، أو example.net/path. وhxxps://bad-site[.]top/x";
  const raws = extractLinks(text).map((l) => l.raw);
  assert.deepEqual(raws, ["https://example.com/a?b=1", "www.example.org", "example.net/path", "hxxps://bad-site[.]top/x"]);
});

test("does not take numbers, versions or abbreviations for links", () => {
  assert.deepEqual(extractLinks("version 1.5.2, e.g. 3.50 JD, i.e. U.S. a.m."), []);
});

test("Arabic-script domains are found", () => {
  const raws = extractLinks("الموقع: موقع.الاردن").map((l) => l.raw);
  assert.deepEqual(raws, ["موقع.الاردن"]);
});

test("official domains produce no findings but are reported as official", () => {
  for (const url of ["https://www.cbj.gov.jo", "absher.sa", "https://www.aramex.com/track", "https://www.whatsapp.com/"]) {
    const r = checkLink(url);
    assert.deepEqual(fids(r), [], url);
    assert.ok(r.official, url);
  }
});

test("look-alike and typo domains", () => {
  assert.deepEqual(fids(checkLink("absher.com")), ["brand-other-ending"]);
  assert.ok(fids(checkLink("abshir.sa")).includes("lookalike"));
  assert.ok(fids(checkLink("ararnex.com")).includes("lookalike"));
  assert.ok(fids(checkLink("paypa1.com")).includes("lookalike"));
  assert.ok(fids(checkLink("hukooma-moi.top")).includes("lookalike"));
  assert.ok(fids(checkLink("emiratesnbd-secure.com")).includes("brand-in-domain"));
  assert.ok(fids(checkLink("alrajhi-bank.co")).includes("brand-in-domain"));
  assert.ok(fids(checkLink("a1rajhibank.com")).some((id) => id === "lookalike" || id === "brand-in-domain"));
  // One finding per brand.
  assert.equal(checkLink("aramex.com.jo").findings.filter((f) => f.brand === "Aramex").length, 1);
});

test("brand inside another domain (combosquat) and as a subdomain", () => {
  assert.ok(fids(checkLink("a-absher-sd.com")).includes("brand-in-domain"));
  assert.ok(fids(checkLink("https://absher.sa.verify-now.top/login")).includes("brand-in-domain"));
  assert.ok(fids(checkLink("aramex.delivery-update.top")).includes("brand-in-domain"));
  assert.ok(fids(checkLink("dhl-parcel.info")).includes("brand-in-domain"));
});

test("short brand names are not matched fuzzily", () => {
  // "kfg" is one letter from "kfh", but short names are only matched exactly.
  assert.deepEqual(fids(checkLink("https://kfg.example.com")), []);
  assert.deepEqual(fids(checkLink("https://adcbe.com")), []);
});

test("fake government addresses", () => {
  assert.ok(fids(checkLink("gov-jo.top/pay")).includes("fake-gov"));
  assert.ok(fids(checkLink("govjo.xyz")).includes("fake-gov"));
  assert.ok(fids(checkLink("moi-gov.sa.example.com")).includes("fake-gov"));
  assert.ok(fids(checkLink("https://jo-gov.online")).includes("fake-gov"));
  assert.deepEqual(fids(checkLink("https://portal.jordan.gov.jo")), []);
  assert.deepEqual(fids(checkLink("https://www.gov.uk")), []);
  assert.deepEqual(fids(checkLink("https://governor-example.com")), []);
});

test("homographs: mixed scripts and punycode", () => {
  const cyr = checkLink("https://аbsher.sa/login"); // Cyrillic а
  assert.ok(fids(cyr).includes("mixed-script"));
  assert.ok(fids(cyr).includes("lookalike"));
  assert.equal(cyr.host, "аbsher.sa");
  const all = checkLink("https://аррӏе.com"); // all Cyrillic
  assert.ok(fids(all).includes("punycode") || fids(all).includes("mixed-script"));
  assert.ok(fids(checkLink("http://xn--80ak6aa92e.com")).length > 0);
});

test("other link tricks", () => {
  assert.ok(fids(checkLink("http://192.0.2.10/win")).includes("ip-host"));
  assert.ok(fids(checkLink("https://www.cbj.gov.jo@example.top/x")).includes("userinfo"));
  assert.ok(fids(checkLink("https://bit.ly/abc")).includes("shortener"));
  assert.ok(fids(checkLink("http://example.com")).includes("plain-http"));
  assert.ok(!fids(checkLink("example.com")).includes("plain-http"));
  assert.ok(fids(checkLink("https://example.com/app.apk")).includes("app-download"));
  assert.ok(fids(checkLink("https://a.b.c.d.example.com")).includes("many-subdomains"));
  assert.ok(fids(checkLink("https://example.xyz")).includes("risky-tld"));
  assert.ok(fids(checkLink("http://[::1]/")).includes("ip-host"));
});

test("an unparseable link is reported, not thrown", () => {
  const r = checkLink("http://exa mple.com");
  assert.equal(r.host, null);
  assert.deepEqual(fids(r), ["invalid"]);
});

test("ordinary words are not fuzzy-matched to short brand names", () => {
  assert.deepEqual(fids(checkLink("https://www.example-post.com")), []);
  assert.ok(!fids(checkLink("post-redelivery.icu")).includes("lookalike"));
});

test("an already defanged link is not defanged twice", () => {
  assert.equal(defang("hxxps://example[.]top/x"), "hxxps://example[.]top/x");
  assert.equal(checkLink("hxxps://aramex-jo[.]top").defanged, "hxxps://aramex-jo[.]top");
});

test("defang and refang", () => {
  assert.equal(defang("https://example.com/a.b"), "hxxps://example[.]com/a[.]b");
  assert.equal(refang("hxxps://example[.]com"), "https://example.com");
  assert.equal(refang("hxxp[:]//example(.)com"), "http://example.com");
});

test("helpers", () => {
  assert.equal(foldLookalike("PAYPA1"), "paypal");
  assert.equal(foldLookalike("ararnex"), "aramex");
  assert.equal(editDistance("absher", "abshre"), 1);
  assert.equal(editDistance("absher", "absher"), 0);
  assert.equal(editDistance("a", "abcdefg", 2), 3);
  assert.equal(registrableDomain("login.example.com.jo"), "example.com.jo");
  assert.equal(registrableDomain("www.cbj.gov.jo"), "cbj.gov.jo");
  assert.equal(registrableDomain("a.b.example.top"), "example.top");
});

test("every official brand domain passes its own check", async () => {
  const { BRANDS } = await import("../src/index.js");
  for (const b of BRANDS) {
    for (const d of b.domains) {
      const r = checkLink(`https://${d}/`);
      assert.deepEqual(fids(r), [], d);
      assert.equal(r.official, b.name, d);
    }
  }
});

test("ordinary domains are not taken for a brand", () => {
  for (const d of ["cloud.com", "pcloud.com", "apply-now.com", "pineapple.com", "applebees.com", "sanadak.com", "cab-booking.com"]) {
    assert.deepEqual(fids(checkLink(`https://${d}`)), [], d);
  }
});

test("a brand name joined to a scam word or a digit is still found", () => {
  for (const d of ["applesupport.com", "paypalsecure.net", "secure-alrajhi.com", "myabsher.co", "aramex2.top", "verifyabsher.com"]) {
    assert.ok(fids(checkLink(`https://${d}`)).includes("brand-in-domain"), d);
  }
  assert.ok(fids(checkLink("https://cairoamman-jo.top")).includes("brand-in-domain"));
});

test("a typo of a brand of 6 or more letters is still a look-alike", () => {
  for (const d of ["absehr.com", "abshir.sa", "aramax.com", "paypall.com"]) assert.ok(fids(checkLink(`https://${d}`)).includes("lookalike"), d);
});

test("official country sites are not reported, and an exact brand name under another ending is worded softly", () => {
  for (const d of ["amazon.eg", "amazon.co.uk", "amazon.de", "amazon.fr", "amazon.in", "www.arabbank.com.eg", "gis.bankofjordan.com.jo"]) {
    const r = checkLink(`https://${d}`);
    assert.deepEqual(fids(r), [], d);
    assert.ok(r.official, d);
  }
  const other = checkLink("https://dhl.com.sa");
  assert.deepEqual(fids(other), ["brand-other-ending"]);
  assert.match(other.findings[0].en, /uses the name "DHL" under an ending that is not on this tool's list/);
  assert.match(other.findings[0].ar, /«دي إتش إل»/);
  assert.equal(other.findings[0].weight, 35);
});
