// Organizations that scam messages pretend to be, with the domains they really use.
// Maintained by hand and incomplete. An official domain only stops look-alike warnings for
// links to that domain; it never makes a message "safe".
//
// tokens: names to look for inside other domains. Short tokens (3-4 letters) are only matched
// as a whole label or a hyphen-separated part. Longer tokens also match inside a label when they
// touch a hyphen or digit or are joined to a word such as "secure"; only tokens of 6 letters or
// more are matched by spelling distance.

export const BRANDS = [
  // Jordan
  { name: "Central Bank of Jordan", nameAr: "البنك المركزي الأردني", domains: ["cbj.gov.jo"], tokens: ["cbj"] },
  { name: "JoPACC / CliQ", nameAr: "جوباك / كليك", domains: ["jopacc.com"], tokens: ["jopacc", "cliq"] },
  { name: "Jordan Post", nameAr: "البريد الأردني", domains: ["jordanpost.com.jo"], tokens: ["jordanpost", "jopost"] },
  { name: "Sanad", nameAr: "تطبيق سند", domains: ["sanad.gov.jo"], tokens: ["sanad"] },
  { name: "Public Security Directorate", nameAr: "مديرية الأمن العام", domains: ["psd.gov.jo"], tokens: ["psd"] },
  { name: "eFAWATEERcom", nameAr: "إي فواتيركم", domains: ["efawateercom.jo"], tokens: ["efawateercom", "efawateer"] },
  { name: "Arab Bank", nameAr: "البنك العربي", domains: ["arabbank.com", "arabbank.jo", "arabbank.ae", "arabbank.bh", "arabbank.com.eg", "arabbank.com.lb", "arabbank.com.qa", "arabbank.ps", "arabbank.dz", "arabbank.ma", "arabbank.ch", "arabbank.com.au"], tokens: ["arabbank"] },
  { name: "Bank of Jordan", nameAr: "بنك الأردن", domains: ["bankofjordan.com", "bankofjordan.com.jo", "bankofjordan.com.ps", "bankofjordan.com.bh", "bankofjordan.com.iq"], tokens: ["bankofjordan"] },
  { name: "Housing Bank", nameAr: "بنك الإسكان", domains: ["hbtf.com"], tokens: ["hbtf", "housingbank"] },
  { name: "Cairo Amman Bank", nameAr: "بنك القاهرة عمان", domains: ["cab.jo"], tokens: ["cairoamman"] },
  { name: "Bank al Etihad", nameAr: "بنك الاتحاد", domains: ["bankaletihad.com"], tokens: ["bankaletihad"] },
  { name: "Zain", nameAr: "زين", domains: ["zain.com", "jo.zain.com"], tokens: ["zain"] },
  // ZainCash is the Iraqi wallet; Zain Cash in Jordan is part of zain.com.
  { name: "ZainCash (Iraq)", nameAr: "زين كاش (العراق)", domains: ["zaincash.iq"], tokens: ["zaincash"] },
  { name: "Umniah", nameAr: "أمنية", domains: ["umniah.com"], tokens: ["umniah"] },
  { name: "Orange Jordan", nameAr: "أورنج الأردن", domains: ["orange.jo"], tokens: [] },
  // Saudi Arabia
  { name: "Absher", nameAr: "أبشر", domains: ["absher.sa"], tokens: ["absher"] },
  { name: "Saudi Central Bank", nameAr: "البنك المركزي السعودي", domains: ["sama.gov.sa"], tokens: [] },
  { name: "Saudi Ministry of Interior", nameAr: "وزارة الداخلية السعودية", domains: ["moi.gov.sa"], tokens: [] },
  { name: "Al Rajhi Bank", nameAr: "مصرف الراجحي", domains: ["alrajhibank.com.sa", "alrajhibank.com"], tokens: ["alrajhi", "alrajhibank"] },
  { name: "Saudi National Bank", nameAr: "البنك الأهلي السعودي", domains: ["alahli.com", "snb.com"], tokens: ["alahli", "snb"] },
  { name: "Riyad Bank", nameAr: "بنك الرياض", domains: ["riyadbank.com"], tokens: ["riyadbank"] },
  { name: "stc pay", nameAr: "إس تي سي باي", domains: ["stcpay.com.sa", "stc.com.sa"], tokens: ["stcpay"] },
  { name: "Saudi Post (SPL)", nameAr: "سبل", domains: ["splonline.com.sa", "spl.com.sa"], tokens: ["splonline"] },
  // UAE
  { name: "UAE Pass", nameAr: "الهوية الرقمية UAE Pass", domains: ["uaepass.ae"], tokens: ["uaepass"] },
  { name: "Emirates Post", nameAr: "بريد الإمارات", domains: ["emiratespost.ae"], tokens: ["emiratespost"] },
  { name: "Dubai Police", nameAr: "شرطة دبي", domains: ["dubaipolice.gov.ae"], tokens: ["dubaipolice"] },
  { name: "Emirates NBD", nameAr: "بنك الإمارات دبي الوطني", domains: ["emiratesnbd.com"], tokens: ["emiratesnbd"] },
  { name: "First Abu Dhabi Bank", nameAr: "بنك أبوظبي الأول", domains: ["bankfab.com"], tokens: ["bankfab"] },
  { name: "ADCB", nameAr: "بنك أبوظبي التجاري", domains: ["adcb.com"], tokens: ["adcb"] },
  { name: "Etisalat (e&)", nameAr: "اتصالات", domains: ["etisalat.ae", "eand.com"], tokens: ["etisalat"] },
  // Kuwait, Qatar
  { name: "Kuwait Finance House", nameAr: "بيت التمويل الكويتي", domains: ["kfh.com"], tokens: ["kfh"] },
  { name: "National Bank of Kuwait", nameAr: "بنك الكويت الوطني", domains: ["nbk.com"], tokens: ["nbk"] },
  { name: "Hukoomi (Qatar)", nameAr: "حكومي (قطر)", domains: ["hukoomi.gov.qa"], tokens: ["hukoomi"] },
  { name: "Qatar Post", nameAr: "بريد قطر", domains: ["qatarpost.qa"], tokens: ["qatarpost", "qpost"] },
  { name: "QNB", nameAr: "بنك قطر الوطني", domains: ["qnb.com"], tokens: ["qnb"] },
  // International services used in the region
  { name: "Aramex", nameAr: "أرامكس", domains: ["aramex.com"], tokens: ["aramex"] },
  { name: "DHL", nameAr: "دي إتش إل", domains: ["dhl.com", "dhl.de"], tokens: ["dhl"] },
  { name: "FedEx", nameAr: "فيدكس", domains: ["fedex.com"], tokens: ["fedex"] },
  { name: "WhatsApp", nameAr: "واتساب", domains: ["whatsapp.com", "whatsapp.net"], tokens: ["whatsapp"] },
  { name: "PayPal", nameAr: "باي بال", domains: ["paypal.com", "paypalobjects.com"], tokens: ["paypal"] },
  { name: "Amazon", nameAr: "أمازون", domains: ["amazon.com", "amazon.sa", "amazon.ae", "amazon.eg", "amazon.co.uk", "amazon.de", "amazon.fr", "amazon.in"], tokens: ["amazon"] },
  { name: "Apple", nameAr: "آبل", domains: ["apple.com", "icloud.com"], tokens: ["icloud", "apple", "appleid"] },
  { name: "Netflix", nameAr: "نتفليكس", domains: ["netflix.com"], tokens: ["netflix"] },
  { name: "Telegram", nameAr: "تيليجرام", domains: ["telegram.org"], tokens: ["telegram"] },
];

// Second-level public suffixes, so that "cbj.gov.jo" has the registrable domain "cbj.gov.jo"
// and "example.com.sa" has "example.com.sa". A short list for the region plus common ones.
const SLD = ["com", "net", "org", "edu", "gov", "mil", "sch", "name", "co", "ac", "med", "pub", "plo", "pro", "biz", "info"];
const CC = ["jo", "sa", "ae", "kw", "qa", "bh", "om", "lb", "ps", "sy", "iq", "eg", "ye", "ly", "tn", "dz", "ma", "sd", "tr", "uk", "au", "in", "pk", "br", "my", "sg", "za", "nz", "il", "cn", "jp", "kr", "ru", "ua"];
export const MULTI_SUFFIXES = new Set(CC.flatMap((cc) => SLD.map((s) => `${s}.${cc}`)));

export const GOV_COUNTRIES = ["jo", "sa", "ae", "kw", "qa", "bh", "om", "lb", "ps", "sy", "iq", "eg"];

// Services where anyone can publish a page, a file, a payment link or a chat link. A link there
// belongs to whoever made it, not to the company that runs the service, so it is never "official".
export const PLATFORMS = new Set([
  "wa.me", "wa.link", "t.me", "telegram.me", "paypal.me", "amazonaws.com", "cloudfront.net", "icloud-content.com",
  "web.app", "firebaseapp.com", "firebasestorage.googleapis.com", "storage.googleapis.com", "appspot.com",
  "github.io", "gitlab.io", "netlify.app", "vercel.app", "pages.dev", "workers.dev", "herokuapp.com", "onrender.com",
  "glitch.me", "replit.app", "repl.co", "ngrok.io", "ngrok-free.app", "trycloudflare.com", "azurewebsites.net",
  "web.core.windows.net", "blob.core.windows.net", "blogspot.com", "wixsite.com", "weebly.com", "000webhostapp.com",
  "sites.google.com", "docs.google.com", "forms.gle", "wordpress.com", "square.site", "mystrikingly.com",
]);

// URL shorteners: the real destination is hidden.
export const SHORTENERS = new Set([
  "bit.ly", "bitly.com", "tinyurl.com", "t.co", "goo.gl", "cutt.ly", "is.gd", "v.gd", "ow.ly", "rb.gy", "shorturl.at",
  "s.id", "t.ly", "tiny.cc", "rebrand.ly", "buff.ly", "short.gy", "u.to", "clck.ru", "lnkd.in", "shorturl.asia",
  "tiny.one", "cli.re", "rebrandly.com", "bl.ink", "qr.ae", "surl.li", "shorte.st", "adf.ly", "linktr.ee", "urlz.fr",
  "x.co", "1url.com", "trib.al", "soo.gd", "bitly.ws", "tny.sh", "shrtco.de", "gg.gg", "n9.cl", "l.ead.me",
]);

// Cheap TLDs that appear often in phishing reports (Spamhaus, Interisle). Not a proof of anything.
export const RISKY_TLDS = new Set([
  "top", "xyz", "icu", "click", "link", "live", "shop", "buzz", "cyou", "monster", "rest", "sbs", "cfd", "bond",
  "vip", "win", "loan", "work", "online", "site", "store", "fun", "tk", "ml", "ga", "cf", "gq", "pw", "cc", "su",
  "info", "lol", "quest", "mom", "beauty", "hair", "skin", "makeup", "autos", "boats", "yachts", "homes", "motorcycles",
]);

// Generic TLDs accepted for bare domains written without http:// or www. All two-letter
// country codes are accepted too (see links.js).
export const GENERIC_TLDS = new Set([
  "com", "net", "org", "info", "biz", "gov", "edu", "int", "mil", "app", "dev", "io", "ai", "co", "me", "tv",
  "online", "site", "store", "shop", "top", "xyz", "icu", "click", "link", "live", "buzz", "cyou", "monster", "rest",
  "sbs", "cfd", "bond", "vip", "win", "loan", "work", "fun", "lol", "quest", "mom", "beauty", "hair", "skin", "makeup",
  "autos", "boats", "yachts", "homes", "motorcycles", "pro", "cloud", "website", "space", "tech", "page", "today",
  "services", "support", "help", "center", "digital", "network", "world", "life", "email", "systems", "solutions",
  "news", "media", "group", "global", "company", "agency", "bank", "insurance", "finance", "money", "pay", "post",
  "delivery", "express", "best", "plus", "one", "run", "asia", "mobi", "name", "tel", "travel", "jobs",
]);

// Arabic-script TLDs (IDN ccTLDs) as they appear in text.
export const ARABIC_TLDS = new Set(["الاردن", "السعودية", "امارات", "قطر", "مصر", "فلسطين", "البحرين", "عمان", "سورية", "الجزائر", "المغرب", "تونس", "عراق", "موقع", "شبكة", "كوم"]);
