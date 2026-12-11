# arabic-scam-checker

Offline checker that explains why an SMS or WhatsApp message in Arabic, dialect, Arabizi or English looks like a scam. Built for Jordan, the Levant and the Gulf.

```bash
arabic-scam-checker --lang en "Aramex: your parcel is on hold due to incomplete address. Pay 0.5 JOD fee: aramex-jo.top/track"
```

```text
Result: Strong warning signs (score 95/100)
Strong warning signs of a scam. Do not open any link, and do not send any code or money.

1. The link uses the name "Aramex" inside another website's address.
   > aramex-jo[.]top/track

2. The message says a parcel of yours is held or needs a fee or an address. Post and courier companies do not ask for fees or card details through a link in a message, and customs do not text about personal parcels.
   > parcel is on hold due to incomplete

3. The message combines a request (details, payment or a code) with a link. This is the most common shape of a phishing message.
   > aramex-jo[.]top/track

4. The link ends in a cheap domain ending often used in scams (such as .top or .xyz).
   > aramex-jo[.]top/track

5. The message names a known organization and contains a link that is not to its known official address.
   > aramex-jo[.]top/track

6. The message names a bank, government body, courier or telecom company. Scammers use these names; contact the organization through its official number or app.
   > Aramex

What to do:
- Never share a verification code, PIN or password with anyone, even if they say they are from your bank or a government body.
- Do not open links in unexpected messages. Open the organization's app or website yourself.
- Check through the organization's official number printed on your card or on its website, or call your relative on their old number.
- If you already shared details or codes, call your bank at once and report it to the cybercrime unit in your country.
```

## Why arabic-scam-checker

Scam messages in the region repeat the same few stories: "your card is blocked, update your details", "send me the code you received", "your parcel is held, pay a small fee", "you have an unpaid traffic fine", "this is my new number, send me money". They arrive in formal Arabic, in Levantine or Gulf dialect, in Arabizi (Arabic written with Latin letters and digits) or in English, and the links often point to look-alike domains.

arabic-scam-checker reads the message on your own device and lists each warning sign in plain words, in formal Arabic and in English, together with the part of the message that triggered it.

- **Explains, does not just score.** Every signal has a reason and the matched text.
- **Reads the way people write.** Formal Arabic, Levantine and Gulf dialect, Arabizi spellings such as `ib3atli` and `7sabak maw2oof`, and English.
- **Checks links without opening them.** Look-alike and typo domains of regional banks, government portals, couriers and apps, fake `gov` addresses, shorteners, IP addresses and more.
- **Never calls a message safe.** The best result is "no warning signs found".
- **Fully offline.** No network code at all. One dependency, [arabic-kit](https://github.com/malik7mb7/arabic-kit), for Arabic normalization.

## Requirements

Node.js 22 or newer. ES modules. TypeScript types are included.

> **Status:** version 0.1.1. The package is not on npm yet, so the commands below install it from GitHub. Its dependency, arabic-kit v0.1.2, is also installed from GitHub, and `package-lock.json` pins its commit. The tests pass in CI on Ubuntu, Windows and macOS with Node.js 22 and 24.

## Quick start

### Install from GitHub

```bash
npm install github:malik7mb7/arabic-scam-checker#v0.1.1
```

Or install the command line tool globally:

```bash
npm install -g github:malik7mb7/arabic-scam-checker#v0.1.1
arabic-scam-checker "message text"
```

### Run from a clone

```bash
git clone https://github.com/malik7mb7/arabic-scam-checker.git
cd arabic-scam-checker
npm ci
node bin/arabic-scam-checker.js "message text"
```

## Usage

### Command line

```text
arabic-scam-checker [options] [message]
```

| Option | What it does |
|---|---|
| `--lang ar\|en\|both` | Language of the explanations. Default: `both`. |
| `--json` | Prints the full result as JSON. |
| `--file <path>` | Reads the message from a UTF-8 file. |
| `-h`, `--help` | Shows the help. |
| `-v`, `--version` | Shows the version. |

With no message and no `--file`, the message is read from standard input:

```bash
cat message.txt | arabic-scam-checker --lang en
```

| Exit code | Meaning |
|---|---|
| `0` | No warning signs found. |
| `1` | Warning signs found (level `low`, `medium` or `high`). |
| `2` | Usage error: unknown option, empty message, unreadable file. |

### Example: Arabic

A fake traffic fine with a fake government link:

```bash
arabic-scam-checker --lang ar "لديك مخالفة سير غير مدفوعة. ادفع الآن عبر gov-jo.top/pay وإلا ستتضاعف الغرامة"
```

```text
النتيجة: علامات احتيال قوية (الدرجة 100 من 100)
علامات احتيال قوية. لا تضغط على أي رابط، ولا ترسل أي رمز أو مال.

1. الرابط يوحي بأنه موقع حكومي لكنه لا ينتهي باللاحقة الحكومية الرسمية (مثل gov.jo أو gov.sa).
   > gov-jo[.]top/pay

2. تقول الرسالة إن عليك مخالفة أو غرامة غير مدفوعة. الجهات الرسمية لا تطلب دفع المخالفات عبر روابط عشوائية؛ ادفع فقط من التطبيق أو الموقع الرسمي الذي تعرفه.
   > مخالفة سير

3. تهدد الرسالة بغرامة مضاعفة أو بإجراءات قانونية. هذا التهديد يُستعمل لإخافتك حتى تدفع بسرعة.
   > ستتضاعف

4. تجمع الرسالة بين طلب (بيانات أو دفع أو رمز) ورابط. هذا هو الشكل الأكثر شيوعاً لرسائل التصيد.
   > gov-jo[.]top/pay

5. الرابط ينتهي بنطاق رخيص يكثر استعماله في الاحتيال (مثل .top و.xyz).
   > gov-jo[.]top/pay

ماذا تفعل:
- لا تشارك رمز التحقق أو الرقم السري أو كلمة المرور مع أي شخص، حتى لو قال إنه من البنك أو من جهة رسمية.
- لا تضغط على الروابط في الرسائل غير المتوقعة. افتح تطبيق الجهة أو موقعها بنفسك.
- تحقق عبر رقم الجهة الرسمي المكتوب على بطاقتك أو في موقعها، أو اتصل بقريبك على رقمه القديم.
- إن شاركت بيانات أو رموزاً، فاتصل ببنكك فوراً وأبلغ وحدة الجرائم الإلكترونية في بلدك.
```

### Example: Arabizi

The WhatsApp account theft script, where the sender asks for the code that just arrived:

```bash
arabic-scam-checker --lang en "ya 3ammi ib3atli el code elli wislak hala2"
```

```text
Result: Strong warning signs (score 50/100)
Strong warning signs of a scam. Do not open any link, and do not send any code or money.

1. The message asks you to send a verification code, PIN or password. Banks, government bodies and WhatsApp never ask for these codes by message.
   > ib3atli el code

What to do:
- Never share a verification code, PIN or password with anyone, even if they say they are from your bank or a government body.
- Do not open links in unexpected messages. Open the organization's app or website yourself.
- Check through the organization's official number printed on your card or on its website, or call your relative on their old number.
- If you already shared details or codes, call your bank at once and report it to the cybercrime unit in your country.
```

### Example: no warning signs

A real one-time code message that tells you not to share it:

```bash
arabic-scam-checker --lang en "Your OTP is 1234. Do not share this code with anyone."
```

```text
Result: No warning signs found (score 0/100)
No warning signs found. This does not mean the message is safe: scams change, and this tool only checks known patterns.
```

### Library

```js
import { check } from "@malik7mb7/arabic-scam-checker";

const r = check("Your Zain line will be suspended within 24 hours. Update your details: https://zain-jo.top/login");
console.log(r.level, r.score);
for (const s of r.signals) console.log(s.weight, s.id, "|", s.evidence);
```

```text
high 100
30 link-brand-in-domain | hxxps://zain-jo[.]top/login
25 account-blocked | line will be suspended
20 update-data | Update your details
15 link-with-request | hxxps://zain-jo[.]top/login
10 urgency | within 24 hours
10 link-risky-tld | hxxps://zain-jo[.]top/login
```

## What it checks

### Message signals

| Signal | Weight | What it looks for |
|---|---|---|
| `asks-for-code` | 50 | A request to send a verification code, OTP, PIN or password, including "the code reached you by mistake". |
| `card-details` | 35 | A request for a card number, CVV or expiry date. |
| `prize` | 30 | "You have won" a prize, gift or draw. |
| `sent-by-mistake` | 30 | "I sent you money by mistake". |
| `account-blocked` | 25 | An account, card or line that is blocked or will be closed. |
| `parcel` | 25 | A parcel that is held, or needs a fee or an address. |
| `fine` | 25 | An unpaid traffic fine or violation. |
| `easy-job` | 25 | Easy work from home or a large daily income. |
| `investment` | 25 | Guaranteed or fast profit from trading or crypto. |
| `group-code` | 20 | A group invitation together with a code. |
| `update-data` | 20 | A request to update or confirm your details. |
| `new-number` | 20 | "This is my new number" or "my phone is broken". |
| `return-money` | 20 | A request to send money back. |
| `grant` | 20 | A grant, support payment or approved loan with a sign-up step. |
| `money-request` | 15 | A request to transfer money or pay a fee (CliQ, wallets, remittances). |
| `threat` | 15 | A doubled fine, legal action or a travel ban. |
| `urgency` | 10 | A short deadline or words such as "immediately" and "final notice". |
| `open-link` | 5 | A request to open a link. |
| `names-organization` | 5 | The name of a bank, government body, courier or telecom company. |

A negation counts only when it comes right before the verb it belongs to. "Do not share this code" does not trigger `asks-for-code`, but "Don't worry, send me the code" does. A warning such as "We will never ask you to send us the code" is not a request. A code for something that is not an account is not a code request: "send me the Wi-Fi password" and "the code for the meeting room" do not count, but a Wi-Fi word elsewhere in the message changes nothing.

Spaced letters, digits used as letters and look-alike letters are joined before matching, so "c o d e", "c.o.d.e", "c0de" and "ا ب ع ت ل ي" are read as words. A link placed inside a request ("send me via example.top the code") does not hide the request.

### Link checks

Links are found with or without `http://`, including defanged forms such as `hxxps://example[.]top`. Each link is checked as a string only.

| Finding | Weight | What it means |
|---|---|---|
| `mixed-script` | 40 | Letters from different alphabets in one domain name. |
| `lookalike` | 35 | The domain looks like a known brand after folding look-alike letters (`paypa1`, Cyrillic `а`) or has a small typo (`absehr.com`). Typos are checked only for names of 6 letters or more, with the same first letter. |
| `brand-other-ending` | 35 | The exact name of a known brand under an ending that is not on the tool's list of its official addresses, such as `absher.com`. It may be a real site of the brand that the list does not have, so check the address with the organization. |
| `fake-gov` | 35 | A `gov` address outside the official suffix, such as `gov-jo.top`. |
| `app-download` | 35 | A direct download of an `.apk`, `.exe`, `.ipa` or similar file. |
| `brand-in-domain` | 30 | A brand name inside another domain, such as `aramex-jo.top`, `paypalsecure.net` or `absher.sa.example.top`. Inside a longer word, a name counts only next to a hyphen or digit, or joined to a word such as `secure`, `login` or `my`, so `pineapple.com` and `applebees.com` do not count. |
| `ip-host` | 30 | An IP address instead of a name. |
| `userinfo` | 30 | An `@` that hides the real address, including `example.top\@bank.com` and `example.top#@bank.com`. |
| `fake-suffix` | 25 | A country or `com` ending in the middle of the address, such as `bank.jo.example.top` or `bank.com-secure.top`. |
| `shortener` | 15 | A URL shortener such as `bit.ly`. |
| `punycode` | 15 | An internationalized (`xn--`) domain name. A name written fully in Arabic letters, such as `مثال.امارات`, does not get this finding. |
| `risky-tld` | 10 | A cheap domain ending often seen in scams, such as `.top`, `.xyz` or `.icu`. |
| `many-subdomains` | 10 | A very long host name with many parts. |
| `invalid` | 10 | A malformed link. |
| `plain-http` | 5 | An unencrypted `http://` link. |
| `platform` | 5 | A service where anyone can make a page, a payment link or a chat, such as `wa.me`, `t.me`, `paypal.me`, `amazonaws.com` or `github.io`. Alone it is not a warning. |

In a message result, link findings appear as signals with the prefix `link-`, for example `link-fake-gov`.

The built-in list of official domains only stops the look-alike checks for that domain, and the link's `official` field then names the organization. It does not make a link or a message safe: the rest of the message is still checked, and other link findings such as `app-download` still apply. A link on a `platform` service is never official, and it still counts as a link for `link-with-request`.

### Text tricks and combinations

- **Text tricks:** invisible characters inside words (`hidden-in-word`, 15), direction-override characters (`bidi-override`, 25), styled letters made of special symbols (`styled`, 10), words that mix Latin letters with look-alike letters from other alphabets (`mixed-script`, 20), and control characters such as terminal escape codes (`control`, 15). The evidence is the character code, such as `U+200B`. Control characters are never printed: the command line and the evidence show them as spaces.
- **Combinations:** a request together with an unofficial link (`link-with-request`, 15), a new number together with a request for money or a code (`new-number-money`, 20), and an organization name together with an unofficial link (`organization-link`, 10).

## Output

### Levels and score

The score is the sum of the signal weights, capped at 100.

| Level | Score | Meaning |
|---|---|---|
| `high` | 50 to 100 | Strong warning signs of a scam. |
| `medium` | 25 to 49 | Warning signs. Check with the sender through an official channel first. |
| `low` | 1 to 24 | At least one weak warning sign. |
| `none` | 0 | No warning signs found. This does not mean the message is safe. |

Naming an organization or asking to open a link counts only when a stronger signal is also present. The word "safe" is never a result.

### JSON shape

`check()` returns the same object that `--json` prints:

```ts
{
  level: "high" | "medium" | "low" | "none";
  score: number;                       // 0 to 100
  summary: { ar: string; en: string };
  signals: {
    id: string;                        // "asks-for-code", "link-lookalike", ...
    category: string;                  // "credentials", "delivery", "link", "text-trick", "combination", ...
    weight: number;
    ar: string;                        // reason in formal Arabic
    en: string;                        // reason in formal English
    evidence: string;                  // matched text, defanged link, or a code such as "U+200B"
    brand?: string;                    // for link findings about a brand
  }[];                                 // sorted by weight, highest first
  links: {
    raw: string;                       // the link as written, defanged
    defanged: string;
    host: string | null;
    official: string | null;           // organization name if the domain is on the official list
    findings: { id: string; weight: number; ar: string; en: string; brand?: string }[];
  }[];
  advice: { ar: string[]; en: string[] };   // empty when the level is "none"
  truncated: boolean;                  // true if the message was longer than maxLength
  maxLength: number;                   // 20000
}
```

The `links` array from the library example above:

```json
[
  {
    "raw": "hxxps://zain-jo[.]top/login",
    "defanged": "hxxps://zain-jo[.]top/login",
    "host": "zain-jo.top",
    "official": null,
    "findings": [
      {
        "id": "risky-tld",
        "weight": 10,
        "ar": "الرابط ينتهي بنطاق رخيص يكثر استعماله في الاحتيال (مثل .top و.xyz).",
        "en": "The link ends in a cheap domain ending often used in scams (such as .top or .xyz)."
      },
      {
        "id": "brand-in-domain",
        "weight": 30,
        "ar": "الرابط يستعمل اسم «زين» داخل عنوان موقع آخر.",
        "en": "The link uses the name \"Zain\" inside another website's address.",
        "brand": "Zain"
      }
    ]
  }
]
```

## API reference

```js
import {
  check, checkLink, extractLinks, defang, refang,
  foldLookalike, editDistance, registrableDomain, arabiziKey,
  LEVELS, ADVICE, RULES, BRANDS, MAX_LENGTH,
} from "@malik7mb7/arabic-scam-checker";
```

| Export | What it does |
|---|---|
| `check(message)` | Checks a message and returns the result described in [Output](#output). |
| `checkLink(link)` | Checks one link as a string and returns `{ raw, defanged, host, official, findings }`. |
| `extractLinks(text)` | Finds links in a text and returns `{ raw, start, end }[]`. |
| `defang(url)` | Makes a link unclickable: `https://aramex-jo.top/track` becomes `hxxps://aramex-jo[.]top/track`. |
| `refang(text)` | Reverses `defang`: `hxxps://aramex-jo[.]top/track` becomes `https://aramex-jo.top/track`. |
| `foldLookalike(label)` | Folds look-alike characters: `paypa1` becomes `paypal`. |
| `editDistance(a, b, max = 3)` | Damerau-Levenshtein distance, stopping above `max`. `editDistance("absher", "absehr")` is `1`. |
| `registrableDomain(host)` | `login.example.com.jo` becomes `example.com.jo`. |
| `arabiziKey(token)` | Folds an Arabizi spelling into a rough key: `ib3atli` and `eb3tly` both become `abatla`. |
| `LEVELS` | The summary text for each level, in Arabic and English. |
| `ADVICE` | The advice lines, in Arabic and English. |
| `RULES` | The 19 message rules with their ids, categories, weights and reasons. |
| `BRANDS` | The 44 organizations and their official domains. |
| `MAX_LENGTH` | `20000`. Longer messages are cut, and the result has `truncated: true`. |

`checkLink` examples:

```js
import { checkLink } from "@malik7mb7/arabic-scam-checker";

for (const l of ["https://www.absher.sa", "absher-sa.verify-now.top", "http://192.0.2.10/win.apk", "https://bit.ly/x-test", "https://user@example.com"]) {
  const r = checkLink(l);
  console.log(r.defanged, "|", r.host, "|", r.official, "|", r.findings.map((f) => f.id).join(", "));
}
```

```text
hxxps://www[.]absher[.]sa | www.absher.sa | Absher | 
absher-sa[.]verify-now[.]top | absher-sa.verify-now.top | null | risky-tld, brand-in-domain
hxxp://192[.]0[.]2[.]10/win[.]apk | 192.0.2.10 | null | ip-host, plain-http, app-download
hxxps://bit[.]ly/x-test | bit.ly | null | shortener
hxxps://user@example[.]com | example.com | null | userinfo
```

## Privacy

- **Offline only.** The code makes no network calls and imports no network modules such as `http`, `https`, `net` or `dns`. A test enforces this. No message text is sent anywhere.
- **Links are never opened.** They are not visited, resolved, expanded or looked up. Shortened links stay hidden; the tool can only say that they are shortened.
- **Nothing is stored.** No telemetry, no logs, no files written.
- **Links in the output are defanged** (`hxxps://example[.]top`), so they cannot be tapped by mistake when you copy a result into a chat.

## Limitations

- **Rule-based.** It finds known patterns only. New wording, new scam stories and messages that hide their intent can pass with no warning signs.
- **False positives and false negatives are possible.** An ordinary message can match a rule, and a real scam can match none.
- **The brand list is maintained by hand and is incomplete.** Look-alikes of organizations that are not on the list are not detected as look-alikes. Other link checks still apply.
- **Short brand names are not fuzzy-matched.** Names of 4 letters or fewer, such as `dhl` or `cbj`, are matched only as a whole label or a hyphen-separated part of a domain. Only names of 6 letters or more are matched by spelling distance. This avoids false alarms, but a brand name joined to a word that is not on the tool's list (`applehelpdesk`) is not found.
- **Arabizi spelling varies a lot.** The word lists cover common Levantine and Gulf spellings, not every spelling.
- **Text only.** Images, voice notes and QR codes are not checked.
- **Not a substitute for calling your bank.** If a message worries you, contact the organization through the number on your card or its official app. If you already shared a code or card details, call your bank at once.

## Why these signals

The signals follow warnings that official bodies in the region published. Most say the same thing: banks and government bodies never ask for a code, password, PIN or card number by message or link.

- Jordan, Public Security Directorate: [fake links to pay traffic fines](https://petra.gov.jo/index.php/en/news/cybercrime-unit-warns-against-fake-links-to-pay-traffic-fines), and [fines sent from `gov-jo.top`](https://petra.gov.jo/ar/index.php/en/news/experts-continuous-awareness-remains-key-defense-against-electronic-fraud) while real sites end in `gov.jo`.
- Jordan Customs: [no messages about personal parcels](https://petra.gov.jo/Eventum/htdocs/index.php/en/news/jordan-customs-warns-of-phishing-scams-targeting-postal-shipments).
- Central Bank of Jordan: [never share your passwords](https://www.jordannews.jo/Section-113/All/Central-Bank-of-Jordan-Warns-Never-Share-Your-Passwords-with-Anyone-49146).
- Saudi Central Bank (SAMA): [fake requests to update account information](https://www.sama.gov.sa/en-US/MediaCenter/News/Pages/News-582.aspx).
- UAE, TDRA: [fake courier messages asking for delivery fees](https://thenationalnews.com/uae/2023/01/05/uae-authority-warns-public-over-phishing-links-posing-as-major-courier-companies).
- Kuwait, Ministry of Interior: [fake traffic-fine messages](https://www.arabtimesonline.com/news/kuwait-moi-warns-of-fake-traffic-fine-messages-urges-use-of-official-apps/).
- Qatar: [fake fines on a `.top` look-alike of the government portal](https://thepeninsulaqatar.com/article/15/04/2025/sms-scam-alert-fake-traffic-fine-messages-target-qatar-residents).
- Lebanon, Internal Security Forces: [WhatsApp accounts stolen through a fake group invitation and an SMS code](https://isf.gov.lb/news/the-internal-security-forces-warn-against-whatsapp-account-hacking-through-fraudulent-links-and-scam-operations/).

Some link checks (punycode, IP addresses, plain `http`) rest on general practice, not on a regional warning.

## Contributing

Bug reports, missed scam messages, false alarms and new official domains are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) before you start, and see [CHANGELOG.md](CHANGELOG.md) for what changed.

A new or changed rule needs test messages in `test/`: at least one scam message it must catch and one ordinary message it must not flag. Use invented messages only: no real names, phone numbers, accounts or live scam links. Use reserved domains such as `example.com` or obviously fake look-alikes.

```bash
npm test
npm run readme:check
```

For security problems, follow [SECURITY.md](SECURITY.md).

## License

MIT. See [LICENSE](LICENSE).

Made by [malik7mb7](https://malik7mb7.com/en/).
