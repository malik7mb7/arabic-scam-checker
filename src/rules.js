// Message rules. Each rule has a weight, a reason in formal Arabic and English, regular expressions
// that run on the normalized text (Arabic is normalized with arabic-kit, Latin is lower case), and
// optional Arabizi word groups. Arabic in the patterns is written normally; it is normalized when
// the rules are loaded, so "رسالة" in a pattern matches "رساله", "رسالۃ" and "رِسالَة".

import { searchKey } from "@malik7mb7/arabic-kit";

// Start of an Arabic word, with optional attached و/ف, ب/ل/ك and ال.
const AR = "(?<![\\p{L}\\p{N}])(?:و|ف)?(?:ب|ل|ك)?(?:ال)?";
// Start of a word with no prefixes.
const B = "(?<![\\p{L}\\p{N}])";
// End of a word.
const E = "(?![\\p{L}\\p{N}])";
// Up to n characters inside the same sentence.
const gap = (n) => `[^.!?؟\\n]{0,${n}}`;

// Shared word lists (Arabic: formal, Levantine and Gulf).
const SEND_TO_ME =
  "ابعتلي|ابعثلي|ابعتيلي|ابعثيلي|ابعتلنا|ابعثلنا|ارسلي|ارسللي|ارسل لي|ارسلي لي|ارسل لنا|ارسلولي|طرشلي|طرش لي|دزلي|دز لي|" +
  "عطني|عطيني|اعطني|اعطيني|اعطنا|زودني|زودنا|قلي|قللي|قولي|قوليلي|خبرني|اكتبلي|شاركني|شاركنا|بعتلي|بعثلي|ابعت لي|ابعث لي";
const SEND = "ابعث|ابعت|ارسل|شارك|طرش|دز|ابعثي|ابعتي|ارسلي|شاركي";
const CODE =
  "رمز التحقق|رمز التفعيل|رمز الدخول|رمز التاكيد|الرمز السري|الرقم السري|رقمك السري|كلمه السر|كلمه المرور|كلمه سر|" +
  "رمز|كود|الرمز|الكود|باسورد|الباسورد|الباسوورد|otp|pin|cvv|cvc";
const RECEIVED = "وصلك|وصلتك|وصلكم|وصل لك|اجاك|اجاكي|جاك|جاكي|بيوصلك|راح يوصلك|رح يوصلك|سيصلك|يصلك|وصلك على|استلمته|وصلت لك";
const TO_DEVICE = "(?:الي|علي|ل)\\s?(?:هاتفك|رقمك|جوالك|موبايلك|بريدك|جهازك|تلفونك)";

// Cash on delivery: paying the courier at the door.
const COD = "cash on delivery|\\bcod\\b|to the courier|to the driver|at the door|on delivery|عند الاستلام|عند التسليم|للمندوب|للسائق|الدفع نقدا|كاش عند";
// "Pay via the Sanad app": the message sends you to an app you already have.
const OWN_APP = "(?:via|through|in|using|on)\\s+(?:the\\s+)?(?:official\\s+)?(?:\\w+\\s+){0,2}app\\b|(?:عبر|من خلال|من|في|على)\\s*(?:ال)?تطبيق";

const DONE_BEFORE ="(?:تم|قد تم|لقد تم|was|were|has been|have been|successfully|بنجاح)\\s*$";
// "I will send the money back": the writer offers, nobody asks.
const SELF_BEFORE = "(?:\\bi|\\bwe|\\bi'll|\\bwe'll)(?:\\s+(?:will|am going to|are going to|can|could|would|already|just|have|had|did))?\\s*$";
// Codes that are not account codes: "send me the Wi-Fi password", "the code for the meeting room",
// "الرمز تبع البناية", "share the code you wrote". These count only when they are the object of the
// request itself (inside the match, or joined right after the code word), never anywhere in the message.
const NOT_SECRET =
  "wifi|wi-fi|wi fi|واي فاي|الواي فاي|الوايفاي|وايفاي|الراوتر|راوتر|router|الشبكه|meeting room|meeting|room|door|gate|" +
  "building|apartment|flat|locker|garage|alarm|classroom|class|zoom|البنايه|العماره|الباب|البوابه|الشقه|القاعه|" +
  "الغرفه|الاجتماع|الزوم|الكراج|الخزانه|الصف|المكتب";
const CODE_WORD = `(?:${CODE}|password|passcode|code|الرمز|الكود)`;
const NOT_SECRET_INSIDE = new RegExp(normalizePattern(`${B}(?:${NOT_SECRET})${E}`), "iu");
const NOT_SECRET_AFTER = new RegExp(
  normalizePattern(
    `^\\s*(?:(?:تبع|حق|حقت|مال|بتاع|for|of|to)\\s+(?:the\\s+|our\\s+|your\\s+|this\\s+|that\\s+)?)?(?:${NOT_SECRET})${E}` +
      `|^\\s*(?:(?:that|which)\\s+)?(?:you|i|we)\\s+(?:wrote|have\\s+written|made|built)\\b|^\\s*(?:اللي|الي)\\s*(?:كتبته|كتبتها|كتبناه)${E}`,
  ),
  "iu",
);
// "the Wi-Fi password", "كلمة سر الواي فاي": removed before a "send it to me" request is linked to a code.
const NOT_SECRET_PHRASE = new RegExp(
  normalizePattern(`${B}(?:${NOT_SECRET})\\s*${CODE_WORD}${E}|${B}${CODE_WORD}\\s*(?:(?:تبع|حق|مال|for|of)\\s+)?(?:the\\s+)?(?:${NOT_SECRET})${E}`),
  "giu",
);

/** @typedef {{ id: string, category: string, weight: number, ar: string, en: string,
 *   patterns: RegExp[], pronounPatterns: RegExp[], requires: RegExp[], arabizi?: string[][][], negatable?: boolean }} Rule
 * pronounPatterns match only when every regex in `requires` also matches somewhere in the message. */

const RAW_RULES = [
  {
    id: "asks-for-code",
    category: "credentials",
    weight: 50,
    negatable: true,
    notSecret: true,
    ar: "تطلب الرسالة إرسال رمز تحقق أو رقم سري أو كلمة مرور. البنوك والجهات الرسمية وتطبيق واتساب لا تطلب هذه الرموز عبر الرسائل أبداً.",
    en: "The message asks you to send a verification code, PIN or password. Banks, government bodies and WhatsApp never ask for these codes by message.",
    patterns: [
      `${B}(?:${SEND_TO_ME})${E}${gap(40)}(?:${CODE})`,
      `${AR}(?:${CODE})${gap(25)}${B}(?:اللي|الذي|التي|الي|يلي|اللى)\\s*(?:${RECEIVED})`,
      `${B}(?:${SEND})\\s*(?:لي|لنا)?\\s*(?:ال)?(?:رمز|كود|رقم سري|كلمه السر|كلمه المرور|otp|pin|باسورد)(?![^.!?؟\\n]{0,25}${TO_DEVICE})`,
      `\\b(?:send|share|give|tell|forward|text|reply with|provide)\\s+(?:it\\s+)?(?:to\\s+)?(?:me|us)\\b${gap(40)}\\b(?:code|otp|pin|password|passcode|cvv)\\b`,
      `\\b(?:send|share|forward|provide|give|tell)\\s+(?:me\\s+|us\\s+)?(?:the|your|that|this)?\\s*(?:\\d[- ]?digits?\\s+)?(?:verification\\s+|activation\\s+|whatsapp\\s+|security\\s+|sms\\s+|login\\s+|one[- ]time\\s+)?(?:code|otp|pin|password|passcode|cvv)\\b`,
      `\\b(?:code|otp)\\s+(?:that\\s+|which\\s+)?(?:you\\s+(?:just\\s+)?(?:received|got)|(?:was|has been|i)\\s+(?:just\\s+)?sent\\s+(?:to\\s+)?you)\\b`,
      // "A code reached you by mistake" (the WhatsApp account theft script).
      `${B}(?:${RECEIVED}|اجتك|وصلتك|وصلك)${gap(25)}(?:رمز|كود|otp)${gap(30)}(?:بالغلط|بالخطا|غلط|خطا|عن طريق الخطا)`,
      `\\b(?:code|otp)\\b${gap(40)}\\b(?:by\\s+mistake|by\\s+accident|accidentally|wrong\\s+number)\\b`,
    ],
    // "Send it to me" when the message also talks about a code.
    pronounPatterns: [
      `${B}(?:${SEND_TO_ME})\\s*(?:ياه|اياه|ياها|اياها|هياه|هو|هي)${E}`,
      `${B}(?:ابعته|ابعثه|ارسله|ارسليه|ابعتيه|ابعثيه|طرشه|دزه|ابعتو|ابعتها|ارسلها|ابعثها|اعطني اياه|عطني اياه)\\s*(?:لي|الي|لنا|هون|هنا)?${E}`,
      `\\b(?:send|forward|give|share|text)\\s+(?:it|that|them)\\s+(?:to\\s+)?(?:me|us)\\b`,
    ],
    requires: [`${AR}(?:${CODE})${E}|\\b(?:code|otp|pin|password)\\b`],
    arabizi: [
      [["ib3atli", "eb3atli", "ib3tli", "b3atli", "ib3athli", "irsilli", "irsli", "ersli", "3tini", "a3tini", "3teeni", "a3teeni", "tarrishli", "dezli", "dizli", "send me", "shareni", "2olli", "kolli", "khabberni", "zawwedni"],
        ["code", "kod", "el code", "il code", "otp", "ramz", "rmz", "pin", "password", "basswerd", "pass", "ra2m sirri", "rakam sirri", "raqam sirri", "elrmz", "elcode"]],
      [["code", "kod", "ramz", "rmz", "otp"], ["elli", "illi", "ely", "ili", "yalli"], ["wislak", "wasalak", "wslk", "wsalak", "ejak", "ijak", "jak", "jaak", "biwsalak", "bywslk", "ra7 ywslk"]],
    ],
  },
  {
    id: "group-code",
    category: "credentials",
    weight: 20,
    ar: "تذكر الرسالة مجموعة ورمزاً معاً. هذه طريقة معروفة لسرقة حسابات واتساب: يطلب المحتال الرمز بحجة إضافتك إلى مجموعة.",
    en: "The message mentions a group together with a code. This is a known way to steal WhatsApp accounts: the scammer asks for the code to \"add you to a group\".",
    patterns: [
      `${AR}(?:مجموعه|قروب|جروب|غروب|كروب)${gap(60)}(?:رمز|كود|otp)`,
      `\\bgroup\\b${gap(60)}\\b(?:code|otp)\\b`,
    ],
    arabizi: [[["group", "grob", "groub", "majmo3a", "mjmo3a"], ["code", "kod", "ramz", "rmz", "otp"]]],
  },
  {
    id: "card-details",
    category: "credentials",
    weight: 35,
    negatable: true,
    ar: "تطلب الرسالة بيانات بطاقة الدفع (رقم البطاقة أو رمز CVV أو تاريخ الانتهاء). لا يطلب أي بنك هذه البيانات عبر رسالة أو رابط.",
    en: "The message asks for payment card details (card number, CVV or expiry date). No bank asks for these by message or link.",
    patterns: [
      `${B}(?:(?:enter|send|share|provide|type|give|confirm|tell|ادخل|ارسل|شارك|اكتب|اعطني|زودنا)\\s+(?:me\\s+|us\\s+)?(?:your\\s+|the\\s+|card\\s+|كود\\s+|رمز\\s+)*)?(?:cvv2?|cvc2?)${E}`,
      `${AR}(?:الارقام الثلاثه|الثلاث ارقام|ثلاث ارقام)${gap(20)}(?:خلف|علي ظهر|في ظهر|ظهر)\\s*(?:ال)?بطاقه`,
      `${AR}(?:رقم البطاقه|رقم بطاقتك|بيانات البطاقه|بيانات بطاقتك|معلومات البطاقه|تاريخ انتهاء البطاقه|تاريخ الانتهاء)${gap(40)}(?:ادخل|ارسل|زود|اكتب|حدث|تاكيد|اكد|عبر الرابط|الرابط)`,
      `${AR}(?:ادخل|ادخال|ارسل|زودنا|اكتب|تاكيد|اكد|تحديث|حدث)${gap(30)}(?:رقم البطاقه|رقم بطاقتك|بيانات البطاقه|بيانات بطاقتك|معلومات البطاقه|تاريخ انتهاء)`,
      `\\b(?:enter|send|provide|confirm|update|verify|share)\\b${gap(30)}\\b(?:card number|card details|expiry date|expiration date|security code)\\b`,
    ],
  },
  {
    id: "account-blocked",
    category: "account-threat",
    weight: 25,
    // "تم إيقاف بطاقتك بناءً على طلبك": the customer asked for it.
    benign: "بناء علي طلبك|بناء على طلبك|حسب طلبك|بطلب منك|كما طلبت|at your request|as you requested|as requested|per your request",
    ar: "تقول الرسالة إن حسابك أو بطاقتك أو خطك موقوف أو سيُغلق. هذا التهديد يُستعمل لدفعك إلى التصرف بسرعة دون تفكير.",
    en: "The message says your account, card or line is blocked or will be closed. This threat is used to push you to act quickly without thinking.",
    patterns: [
      `${AR}(?:ايقاف|تجميد|حظر|تعليق|اغلاق|توقيف|قفل|تعطيل|حجز|الغاء)\\s*(?:مؤقت\\s*)?(?:حسابك|بطاقتك|حسابكم|بطاقتكم|خطك|رقمك|محفظتك|اشتراكك|حساب|بطاقه|الحساب|البطاقه)`,
      `${AR}(?:حسابك|بطاقتك|محفظتك|خطك|حسابكم|بطاقتكم)\\s*(?:البنكي|البنكيه|المصرفي|الائتمانيه)?\\s*(?:قد\\s*|تم\\s*|سيتم\\s*)?(?:موقوف|موقف|مجمد|محظور|معلق|مغلق|مقفل|متوقف|معطل|محجوز|مسكر|مقيد|ايقافه|تجميده|حظره|تعليقه|اغلاقه|ايقافها|تجميدها|حظرها|تعليقها|اغلاقها|قفله|تعطيله)`,
      `\\b(?:account|card|wallet|sim|line|number|profile)\\b${gap(25)}\\b(?:suspended|blocked|locked|frozen|deactivated|disabled|restricted|closed|on hold|terminated)\\b`,
      `\\b(?:suspend|block|lock|freeze|deactivate|disable|restrict|close|terminate)(?:d|ed)?\\s+your\\s+(?:bank\\s+)?(?:account|card|wallet|sim|line)\\b`,
    ],
    arabizi: [
      [["7sab", "hsab", "7esab", "hesab", "7sabak", "beta2a", "bita2a", "betaqa", "bitaqa", "bata2a", "batakt", "account", "card", "khat", "5at"],
        ["maw2oof", "mawqoof", "mawgoof", "mwgf", "mw2of", "msakkar", "msakar", "m3attal", "m3tal", "ma7zoor", "m7zoor", "mjammad", "mjamad", "m2fool", "mqfool", "ma2fool", "mo3allaq", "m3alla2"]],
    ],
  },
  {
    id: "update-data",
    category: "data-request",
    weight: 20,
    negatable: true,
    notAfter: DONE_BEFORE,
    ar: "تطلب الرسالة تحديث بياناتك أو تأكيدها. الجهات الرسمية لا تطلب تحديث البيانات عبر رابط في رسالة.",
    en: "The message asks you to update or confirm your details. Official bodies do not ask you to update your details through a link in a message.",
    patterns: [
      `${AR}(?:تحديث|حدث|تاكيد|اكد|اعاده تفعيل|استكمال|اكمال|كمل|تعبئه|عبي|ادخال|تعديل|تحقق من)\\s*(?:بياناتك|معلوماتك|بيانات حسابك|بيانات الحساب|بيانات البطاقه|بياناتكم|معلوماتكم|البيانات|المعلومات|بيانات|معلومات|حسابك|بطاقتك|عنوانك|العنوان|ملفك|هويتك)`,
      `\\b(?:update|verify|confirm|validate|re-?activate|reactivate|complete|re-?enter)\\b\\s+(?:your\\s+|the\\s+)?(?:personal\\s+|bank\\s+|account\\s+|billing\\s+|delivery\\s+)?(?:details|information|info|data|account|card|kyc|address|payment|identity|id)\\b`,
    ],
    arabizi: [
      [["ta7dees", "ta7deeth", "ta7dith", "7adeth", "had2th", "7adith", "ta2keed", "ta2kid", "akked", "fa33el", "tf3eel", "update"],
        ["bayanat", "bayanatak", "byanat", "ma3lomat", "m3lomat", "ma3lumat", "3enwan", "3nwan", "3onwan"]],
    ],
  },
  {
    id: "urgency",
    category: "pressure",
    weight: 10,
    ar: "تضغط الرسالة عليك بمهلة قصيرة أو بكلمات مثل «فوراً» و«آخر فرصة». الجهات الحقيقية تعطيك وقتاً للتحقق.",
    en: "The message puts you under time pressure (\"within 24 hours\", \"final notice\", \"immediately\"). Real organizations give you time to check.",
    patterns: [
      `${B}(?:خلال|قبل|بعد)\\s*(?:\\d{1,2}|ساعه|ساعتين|ساعات|يوم|يومين|اربع وعشرين|24|48)\\s*(?:ساعه|ساعات|دقيقه|دقائق|دقايق|يوم|ايام)?\\s*(?:فقط|بس)?${gap(30)}(?:سيتم|والا|او سيتم|و الا|لتجنب|تجنبا|منعا|قبل)`,
      `${B}خلال\\s*(?:24|48|12|2|1)\\s*(?:ساعه|ساعات)`,
      `${AR}(?:فورا|فوري|حالا|ضروري|ضروريه|بشكل عاجل|بشكل فوري|عاجل|مستعجل|مستعجله|بسرعه|اخر فرصه|اخر موعد|اخر يوم|انذار نهائي|انذار اخير|تنبيه اخير|تنبيه نهائي|اشعار نهائي|اشعار اخير|قبل فوات الاوان|اليوم فقط|لفتره محدوده)${E}`,
      `\\b(?:within\\s+\\d{1,2}\\s*(?:hours?|hrs?|minutes?|mins?)|urgent(?:ly)?|immediately|final\\s+(?:notice|warning|reminder)|last\\s+(?:chance|warning|reminder|notice)|act\\s+now|today\\s+only|expires?\\s+today|asap|right\\s+away)\\b`,
    ],
    arabizi: [[["daroori", "darori", "dharoori", "mista3jil", "mesta3jel", "mst3jl", "bsor3a", "b sor3a", "fawran", "7alan"]]],
  },
  {
    id: "threat",
    category: "pressure",
    weight: 15,
    ar: "تهدد الرسالة بغرامة مضاعفة أو بإجراءات قانونية. هذا التهديد يُستعمل لإخافتك حتى تدفع بسرعة.",
    en: "The message threatens a doubled fine or legal action. This threat is used to scare you into paying quickly.",
    patterns: [
      `${AR}(?:ستتضاعف|تتضاعف|سيتضاعف|يتضاعف|مضاعفه|تضاعف|غرامه اضافيه|غرامات اضافيه|رسوم اضافيه|اجراءات قانونيه|ملاحقه قانونيه|المسائله القانونيه|مسائله قانونيه|التحويل الي القضاء|تحويلك الي|حجز المركبه|منع السفر|منعك من السفر|توقيف الخدمه|قطع الخدمه|مذكره توقيف|امر قبض)`,
      `\\b(?:will\\s+(?:be\\s+)?doubled?|doubled|additional\\s+(?:fines?|penalt(?:y|ies)|fees?|charges?)|legal\\s+action|late\\s+(?:fee|penalty)|court\\s+(?:case|action)|arrest\\s+warrant|travel\\s+ban|suspension\\s+of\\s+(?:your\\s+)?(?:licen[cs]e|service))\\b`,
    ],
  },
  {
    id: "prize",
    category: "prize",
    weight: 30,
    // School and work congratulations ("حصل على جائزة التفوق").
    benign: "نجاح|نجاحك|نجاحه|تخرج|تخرجك|التفوق|تفوق|ابنك|ابنتك|بنتك|ولدك|المدرسه|الجامعه|الامتحان|graduation|graduated|school|exam|football pool|office pool",
    ar: "تقول الرسالة إنك ربحت جائزة أو هدية. الجوائز الحقيقية لا تطلب منك دفع رسوم أو إرسال بيانات أو رموز لاستلامها.",
    en: "The message says you have won a prize or gift. Real prizes never ask you to pay a fee or send details or codes to receive them.",
    patterns: [
      `${AR}(?:مبروك|مبارك|تهانينا|الف مبروك|نهنئك)${gap(40)}(?:ربحت|فزت|كسبت|ربحك|فوزك|جائزه|هديه|سحب|فائز|الفائز|الرابح)`,
      `${AR}(?:ربحت|فزت|كسبت|حصلت علي|تم اختيارك|تم اختيار رقمك|رقمك ربح|رقمك فاز|ربح رقمك|فاز رقمك|انت الفائز|انت الرابح)${gap(30)}(?:جائزه|هديه|مبلغ|سياره|ايفون|iphone|دينار|ريال|درهم|دولار|سحب|مسابقه|بطاقه هدايا|قسيمه)`,
      `${AR}(?:جائزه نقديه|جائزه ماليه|الجائزه الكبري|السحب الشهري|السحب الاسبوعي|استلام الجائزه|لاستلام جائزتك|استلام جائزتك|استلام هديتك|لاستلام هديتك)`,
      `\\byou(?:'ve|\\s+have)?\\s+(?:won|been\\s+selected|been\\s+chosen)\\b${gap(40)}\\b(?:prize|gift|reward|cash|iphone|car|voucher|gift\\s*card|draw|lottery|giveaway|jod|sar|aed|usd|dollars?|dinars?|riyals?|dirhams?)\\b`,
      `\\b(?:claim|collect|redeem|receive)\\s+(?:your\\s+)?(?:cash\\s+)?(?:prize|reward|gift|winnings)\\b`,
      `\\b(?:lucky\\s+draw|cash\\s+prize|grand\\s+prize|lottery|jackpot)\\b`,
    ],
    arabizi: [
      [["mabrook", "mabrouk", "mabruk", "mbrok", "mbrook", "rba7t", "ruba7t", "rbe7t", "fezt", "fizt", "kasabt", "ksbt"],
        ["ja2iza", "jaiza", "jayze", "jaeza", "ja2ize", "hdiyye", "hadiyya", "hdye", "hadiye", "sa7b", "sahb", "iphone"]],
    ],
  },
  {
    id: "parcel",
    category: "delivery",
    weight: 25,
    // Cash on delivery paid to the courier at the door is normal.
    benign: COD,
    ar: "تقول الرسالة إن شحنة أو طرداً لك محجوز أو يحتاج رسوماً أو عنواناً. شركات البريد والشحن لا تطلب دفع رسوم أو بيانات بطاقة عبر رابط في رسالة، والجمارك لا ترسل رسائل عن الطرود الشخصية.",
    en: "The message says a parcel of yours is held or needs a fee or an address. Post and courier companies do not ask for fees or card details through a link in a message, and customs do not text about personal parcels.",
    patterns: [
      `${AR}(?:شحنتك|طردك|طلبيتك|شحنه|طرد|طلبيه|الشحنه|الطرد|طرود|الطرود|الطلبيه|طلبك|بعيثتك)${gap(60)}(?:معلق|معلقه|متوقف|متوقفه|محتجز|محتجزه|محجوز|محجوزه|لم يتم تسليم|لم نتمكن من|تعذر|فشل|فشلت|جمارك|جمركيه|الجمارك|اعاده جدوله|اعاده التوصيل|اعاده الارسال|عنوانك غير|العنوان غير|غير مكتمل|ناقص|ناقصه|غير صحيح|ادفع|سدد)${E}`,
      // A fee alone ("رسوم التوصيل 2 دينار") is normal; asking you to pay it to release the parcel is not.
      `${AR}(?:ادفع|دفع|سدد|تسديد|لدفع|لتسديد|بدفع)\\s*(?:ال)?(?:رسوم|اجور)\\s*(?:التوصيل|الشحن|الجمارك|الجمرك|التخليص|جمركيه|توصيل|شحن|اعاده التوصيل)`,
      `${AR}(?:رسوم|اجور)\\s*(?:التوصيل|الشحن|الجمارك|الجمرك|التخليص|جمركيه|توصيل|شحن|اعاده التوصيل)${gap(30)}(?:لاستلام|لتحرير|للافراج|لاعاده|والا|عبر الرابط|الرابط)`,
      `\\b(?:parcel|package|shipment|delivery|courier|consignment)\\b${gap(60)}\\b(?:held|on\\s+hold|failed|unable\\s+to\\s+deliver|could\\s+not\\s+be\\s+delivered|undelivered|customs|redeliver(?:y)?|re-?schedule|incomplete|address\\s+(?:is\\s+)?(?:incomplete|incorrect|missing|invalid))\\b`,
      `\\bpay\\s+(?:a\\s+|the\\s+|your\\s+)?(?:small\\s+)?(?:delivery|shipping|customs|redelivery|release)\\s+(?:fee|charge|payment|cost)\\b`,
      `\\b(?:delivery|shipping|customs|redelivery|release)\\s+(?:fee|charge|payment|cost)\\b${gap(30)}\\b(?:to\\s+release|to\\s+receive|or\\s+(?:it|your)|link|click|tap)\\b`,
    ],
    arabizi: [
      [["sho7na", "sh7ntak", "shu7na", "sho7nitak", "tard", "tardak", "tarid", "talabiye", "talabeyye"],
        ["m3allaq", "m3alla2", "ma3la2", "mo3alla2", "m7jooz", "ma7jooz", "rsoom", "rusoom", "rosoom", "jamarek", "jamarik", "gamarek", "3enwan", "3nwan"]],
    ],
  },
  {
    id: "fine",
    category: "government",
    weight: 25,
    // A reminder that sends you to the official app you already use, with no link.
    benign: OWN_APP,
    ar: "تقول الرسالة إن عليك مخالفة أو غرامة غير مدفوعة. الجهات الرسمية لا تطلب دفع المخالفات عبر روابط عشوائية؛ ادفع فقط من التطبيق أو الموقع الرسمي الذي تعرفه.",
    en: "The message says you have an unpaid fine or violation. Official bodies do not ask you to pay fines through random links; pay only through the official app or website you already know.",
    patterns: [
      `${AR}(?:مخالفه|مخالفات|غرامه|غرامات)\\s*(?:سير|مروريه|مرور|سرعه|السرعه|وقوف|اصطفاف|غير مدفوعه|مستحقه|متاخره|بحقك|عليك|مسجله|لم تدفع|لم يتم دفعها|غير مسدده)`,
      `${AR}(?:لديك|عليك|يوجد|بحقك|مسجل عليك|مسجله عليك|في عليك|فيه عليك|ترتبت عليك)\\s*(?:مخالفه|مخالفات|غرامه|غرامات)`,
      `\\b(?:traffic|speeding|parking|unpaid|outstanding|overdue|road)\\s+(?:fines?|violations?|tickets?|penalt(?:y|ies))\\b`,
      `\\bfines?\\b${gap(20)}\\b(?:unpaid|outstanding|overdue|due)\\b`,
    ],
    arabizi: [[["mukhalafa", "mo5alafa", "m5alfe", "mkhalfe", "mkhalafa", "mu5alafa", "m5alafa", "ghrame", "gharame", "gharama", "8rame", "8arame", "8arama"]]],
  },
  {
    id: "new-number",
    category: "impersonation",
    weight: 20,
    ar: "يقول المرسل إن هذا رقمه الجديد أو إن هاتفه تعطل. المحتالون ينتحلون صفة قريب أو صديق بهذه الطريقة ثم يطلبون المال. اتصل بالشخص على رقمه القديم للتأكد.",
    en: "The sender says this is a new number or that their phone is broken. Scammers pose as a relative or friend this way and then ask for money. Call the person on their old number to check.",
    patterns: [
      `${B}(?:هذا|هاد|هاذا|هذ|هيدا|هذي|هاي|هادا|هذا هو)\\s*(?:رقمي|رقم)\\s*(?:ال)?جديد`,
      `${B}(?:رقمي)\\s*(?:ال)?جديد`,
      `${B}(?:غيرت|بدلت|تغير|تبدل|غيرنا)\\s*(?:رقمي|الرقم|رقم تلفوني|رقم جوالي|رقم موبايلي|خطي)`,
      `${AR}(?:تلفوني|جوالي|موبايلي|تليفوني|هاتفي|تلفون|جوال)\\s*(?:خربان|خرب|انكسر|ضاع|انسرق|سرق|تعطل|مكسور|طفي|عطلان|خربت|تكسر|وقع)`,
      `${B}(?:احفظ|احفظي|سجل|سجلي|خزن|خزني)\\s*(?:هذا\\s*|هاد\\s*)?(?:الرقم|رقمي)`,
      `\\b(?:this\\s+is\\s+my\\s+new\\s+number|my\\s+new\\s+number|new\\s+phone\\s+number|i\\s+(?:lost|broke|dropped)\\s+my\\s+phone|my\\s+phone\\s+(?:is\\s+)?(?:broken|lost|dead|stolen|damaged)|save\\s+(?:this|my\\s+new)\\s+number)\\b`,
      `\\b(?:hi|hello|hey)\\s+(?:mum|mom|dad|mama|baba|mommy|daddy)\\b`,
    ],
    arabizi: [
      [["hada", "hatha", "hayda", "hay", "hadi", "hadha", "hatha"], ["ra2mi", "raqmi", "rakmi", "r2mi", "rqmi"], ["jdeed", "jdid", "jadeed", "jadid", "ljdeed", "el jdeed"]],
      [["telefoni", "talafoni", "tlfoni", "mobaili", "mobayli", "jawali", "jwali"], ["5arban", "kharban", "5irib", "khirib", "daa3", "da3", "inkasar", "nkasar", "insara2", "msakker"]],
    ],
  },
  {
    id: "money-request",
    category: "money",
    weight: 15,
    notAfter: SELF_BEFORE,
    benign: COD,
    ar: "تطلب الرسالة تحويل مبلغ أو دفع رسوم. تأكد من هوية الطالب بطريقة أخرى قبل أي تحويل.",
    en: "The message asks you to transfer money or pay a fee. Check who is asking through another channel before you transfer anything.",
    patterns: [
      `${AR}(?:حول|حولي|حوللي|حوليلي|حولولي|حولوا|حولو|حولني|حول لي|حولي لي|ابعتلي|ابعثلي|ارسل لي|ارسلي|طرشلي|دزلي|سلفني|سلفيني|ادفع|ادفعي|سدد|سددي|دفع|تسديد)${E}\\s*${gap(30)}(?:مبلغ|مصاري|فلوس|دنانير|دينار|ريال|درهم|دولار|بيزات|حواله|رسوم|كليك|cliq|محفظه|زين كاش|اورنج موني|stc pay|ويسترن|western union|\\d+\\s*(?:jd|jod|sar|aed|kwd|qar|bhd|omr|usd|\\$))`,
      `${AR}(?:حواله|تحويل)\\s*(?:مستعجل|مستعجله|ضروري|ضروريه|سريع|سريعه|فوري|فوريه)`,
      `${AR}(?:محتاج|محتاجه|بحاجه|بدي|ابغي|ابي|اريد)\\s*(?:مبلغ|مصاري|فلوس|حواله|تحويل)`,
      `\\b(?:send|transfer|wire|pay|lend)\\s+(?:me\\s+|us\\s+)?${gap(25)}\\b(?:money|cash|\\$?\\d+\\s*(?:jod|jd|sar|aed|kwd|qar|bhd|omr|usd|dollars?|dinars?|riyals?|dirhams?)|via\\s+cliq|gift\\s+cards?|western\\s+union|bitcoin|usdt)\\b`,
      `\\bpay\\s+(?:a\\s+|the\\s+)?(?:small\\s+)?(?:delivery\\s+|customs\\s+|processing\\s+|release\\s+|admin\\s+|handling\\s+)?fee\\b`,
      `\\b(?:i\\s+)?need\\s+(?:some\\s+)?(?:money|cash|a\\s+transfer)\\b`,
    ],
    arabizi: [
      [["7awwelli", "7awelli", "7wli", "7awlli", "7awwel", "hawelli", "ib3atli", "eb3atli", "tarrishli", "dezli", "sallefni", "salefni"],
        ["masari", "msari", "mosari", "fulus", "flos", "floos", "mablagh", "mabla8", "dinar", "danani", "riyal", "dirham", "cliq", "click", "7awale", "7awala"]],
      [["mi7taj", "m7taj", "me7taj", "bidi", "baddi", "abi", "abghi", "ab8a"], ["masari", "msari", "fulus", "flos", "floos", "mablagh", "mabla8", "7awale"]],
    ],
  },
  {
    id: "sent-by-mistake",
    category: "money",
    weight: 30,
    ar: "يقول المرسل إنه حوّل لك مبلغاً بالخطأ ويطلب إعادته. تحقق من رصيدك في تطبيق البنك نفسه، ولا تحوّل شيئاً بناءً على رسالة؛ فإن وصل تحويل خاطئ فعلاً فالبنك هو من يعيده.",
    en: "The sender says they sent you money by mistake and asks you to send it back. Check your balance in your bank's own app and transfer nothing because of a message; if a wrong transfer really arrived, your bank handles the return.",
    patterns: [
      `${B}(?:حولت|حولتلك|حولتلكم|ارسلت|بعتت|بعتتلك|بعثت|نزلت|انرسل|انبعت|وصلك|وصلتك|حولنا|ارسلنا)(?:(?!رمز|كود|otp|رساله|الرساله|رسالتي|مسج|المسج|صوره|الصوره|ملف|الملف|فويس|رابط|الرابط)[^.!?؟\\n]){0,40}(?:بالغلط|بالخطا|عن طريق الخطا|عن طريق الغلط|خطا|غلط)${E}`,
      `\\b(?:sent|transferred|paid|deposited)\\b(?:(?!code|otp|message|msg|text|photo|picture|pic|email|file|link|voice|video)[^.!?؟\\n]){0,30}\\b(?:by\\s+mistake|by\\s+accident|accidentally|wrongly|in\\s+error|to\\s+the\\s+wrong)\\b`,
    ],
    arabizi: [
      [["7awwalt", "7awalt", "7wlt", "ba3att", "b3att", "ba3atet", "arsalt"], ["bil8alat", "bel8alat", "bilghalat", "belghalat", "8alat", "ghalat", "8lt"]],
    ],
  },
  {
    id: "return-money",
    category: "money",
    weight: 20,
    notAfter: SELF_BEFORE,
    ar: "تطلب الرسالة إعادة مبلغ أو حوالة إلى المرسل. لا تعِد أي مبلغ بناءً على رسالة؛ اطلب من البنك نفسه معالجة أي تحويل خاطئ.",
    en: "The message asks you to send an amount or transfer back to the sender. Do not return money because of a message; ask your bank to handle any wrong transfer.",
    patterns: [
      `${B}(?:رجع|رجعلي|ارجع|ارجعلي|ارجاع|اعاده|اعد|رد|ردلي|رجعيلي|رجعهم|رجعها|ارجعها)\\s*(?:لي\\s*)?(?:ال)?(?:مبلغ|مصاري|فلوس|حواله|تحويل|المبلغ)`,
      `\\b(?:send|return|refund|pay|give)\\s+(?:it|them|the\\s+money|the\\s+amount|the\\s+transfer)\\s+back\\b`,
    ],
    arabizi: [
      [["rajje3", "raje3", "rj3", "rajji3", "rja3", "rajja3"], ["el masari", "masari", "elmablagh", "mablagh", "mabla8", "fulus", "flos", "il 7awale", "7awale"]],
    ],
  },
  {
    id: "easy-job",
    category: "job",
    weight: 25,
    ar: "تعرض الرسالة عملاً سهلاً من المنزل أو دخلاً يومياً كبيراً. عروض العمل الوهمية تنتهي عادةً بطلب رسوم أو تحويلات.",
    en: "The message offers easy work from home or a large daily income. Fake job offers usually end with a request for fees or transfers.",
    patterns: [
      `${AR}(?:وظيفه|فرصه عمل|عمل|شغل|دوام)\\s*(?:من المنزل|من البيت|عن بعد|اونلاين|online|بدوام جزئي|جزئي|اضافي)${gap(80)}(?:راتب|دخل|ربح|دينار|ريال|درهم|دولار|يوميا|يومي|اسبوعيا|\\$)`,
      `${AR}(?:دخل|ربح|راتب|ارباح|اربح|تربح|ربحك)\\s*(?:يومي|يوميا|اسبوعي|اسبوعيا|بالساعه|في اليوم|كل يوم)`,
      `${AR}(?:لايك|لايكات|اعجاب|اعجابات|مشاهده|مشاهدات|تقييم|تقييمات)${gap(30)}(?:مقابل|واربح|تربح|اربح|ربح|بتربح)`,
      // Working from home alone is a normal job; a promised income with it is the lure.
      `\\b(?:work|job|earn|income)\\s+(?:from|at)\\s+home\\b${gap(80)}(?:\\$|\\b(?:\\d+|salary|income|earn|per\\s+(?:day|hour|week)|daily|weekly)\\b)`,
      `\\b(?:earn|make)\\s+(?:up\\s+to\\s+)?\\$?\\d+${gap(15)}\\b(?:per|a|each|every)\\s+(?:day|hour|week)\\b`,
      `\\b(?:daily|weekly)\\s+(?:income|salary|pay|profit|earnings)\\b`,
      `\\b(?:like|rate|review)\\s+(?:videos|posts|products|hotels)\\b${gap(30)}\\b(?:earn|paid|income|commission)\\b`,
    ],
  },
  {
    id: "investment",
    category: "investment",
    weight: 25,
    ar: "تعد الرسالة بأرباح مضمونة أو سريعة من استثمار أو تداول أو عملات رقمية. لا يوجد ربح مضمون، وهذه من أكثر عمليات الاحتيال انتشاراً.",
    en: "The message promises guaranteed or fast profit from investing, trading or crypto. No profit is guaranteed, and this is one of the most common scams.",
    patterns: [
      `${AR}(?:ارباح|ربح|عائد|عوائد|دخل)\\s*(?:مضمون|مضمونه|ثابت|ثابته|يومي|يوميه|اسبوعي|اسبوعيه|مضاعف|مضاعفه|سريع|سريعه)`,
      `${AR}(?:استثمر|استثمار|تداول|منصه تداول|محفظه استثماريه|بيتكوين|بتكوين|عملات رقميه|عمله رقميه|كريبتو|usdt|فوركس)${gap(60)}(?:مضمون|مضمونه|ارباح|ربح|عائد|\\d+\\s*(?:%|٪|بالمئه|بالمائه))`,
      `${AR}(?:ضاعف|ضاعفي|نضاعف)\\s*(?:فلوسك|اموالك|مصاريك|راس مالك|استثمارك|مبلغك)`,
      `\\bguaranteed\\s+(?:profits?|returns?|income|earnings)\\b`,
      `\\b(?:double|triple)\\s+your\\s+(?:money|investment|capital|bitcoin)\\b`,
      `\\b(?:invest|investment|trading|crypto|bitcoin|forex|usdt)\\b${gap(50)}\\b(?:\\d+\\s*%|guaranteed|daily\\s+profit|risk[- ]free)`,
    ],
  },
  {
    id: "grant",
    category: "government",
    weight: 20,
    ar: "تعرض الرسالة منحة أو دعماً مالياً أو قرضاً موافقاً عليه وتطلب التسجيل. الجهات الرسمية تعلن برامج الدعم في مواقعها الرسمية، لا عبر روابط في رسائل.",
    en: "The message offers a grant, financial support or an approved loan and asks you to register. Official bodies announce support programs on their official websites, not through links in messages.",
    patterns: [
      `${AR}(?:منحه|دعم|مساعده|معونه|اعانه|تعويض|قرض|تمويل)\\s*(?:ماليه|نقديه|حكوميه|الحكومه|من الحكومه|من البنك المركزي|مقطوعه|الطوارئ|حكومي|مالي|نقدي|بدون فوائد|بلا فوائد)${gap(50)}(?:سجل|التسجيل|قدم|التقديم|استلم|استلام|للحصول|احصل|اضغط|الرابط|رابط)`,
      `${B}(?:تم قبول|تمت الموافقه علي|تم اعتماد|تمت الموافقه على)\\s*(?:طلبك|طلب)?\\s*(?:للحصول|بالحصول)?\\s*(?:علي|على)?\\s*(?:منحه|دعم|قرض|تمويل|مساعده)`,
      `\\b(?:government|state|cash|financial|emergency)\\s+(?:grant|support|aid|subsidy|assistance|relief)\\b${gap(50)}\\b(?:apply|register|claim|click|link|receive)\\b`,
      `\\b(?:loan|grant|financing)\\b${gap(20)}\\b(?:approved|pre-?approved)\\b`,
    ],
  },
  {
    id: "open-link",
    category: "link-prompt",
    weight: 5,
    ar: "تطلب الرسالة فتح رابط. افتح موقع الجهة أو تطبيقها بنفسك بدلاً من الضغط على الرابط.",
    en: "The message asks you to open a link. Open the organization's website or app yourself instead of tapping the link.",
    patterns: [
      `${AR}(?:اضغط|اضغطي|انقر|انقري|افتح|افتحي|ادخل|ادخلي|زور|تفضل)\\s*(?:علي|على|عبر)?\\s*(?:ال)?(?:رابط|لينك|الرابط التالي|الرابط ادناه|هنا)`,
      `${AR}(?:عبر|من خلال|من|على|علي)\\s*(?:ال)?(?:رابط|لينك)\\s*(?:التالي|ادناه|المرفق|اسفله|تحت)?`,
      `\\b(?:click|tap|open|visit|follow|use)\\s+(?:on\\s+)?(?:the\\s+|this\\s+)?(?:link|here|below|url)\\b`,
    ],
    arabizi: [[["edghat", "id8at", "ed8at", "i8at", "edghat", "eftah", "iftah", "efta7", "ifta7"], ["rabet", "rabt", "lenk", "link", "hon", "hoon"]]],
  },
  {
    id: "names-organization",
    category: "context",
    weight: 5,
    ar: "تذكر الرسالة اسم بنك أو جهة حكومية أو شركة شحن أو اتصالات. المحتالون ينتحلون هذه الأسماء؛ تواصل مع الجهة عبر رقمها أو تطبيقها الرسمي.",
    en: "The message names a bank, government body, courier or telecom company. Scammers use these names; contact the organization through its official number or app.",
    patterns: [
      `${AR}(?:البنك المركزي|بنك|مصرف|ارامكس|البريد الاردني|البريد|ابشر|سند|وزاره الداخليه|الامن العام|مديريه الامن العام|الجمارك|جمارك|اداره السير|الشرطه|شرطه|المرور|كليك|زين كاش|اورنج موني|اي فواتيركم|نفاذ|الهويه الرقميه|هيئه تنظيم|حكومي|الحكومه|وزاره)${E}`,
      `\\b(?:central\\s+bank|bank|aramex|dhl|fedex|ups|absher|sanad|cliq|efawateercom|emirates\\s+post|q-?post|jordan\\s+post|saudi\\s+post|uae\\s+pass|customs|police|ministry|moi|government|nafath|zain\\s*cash|umniah|stc\\s*pay)\\b`,
    ],
  },
];

/** Normalize the Arabic letters in a pattern with arabic-kit, leaving regex syntax alone. */
function normalizePattern(source) {
  return source.replace(/[؀-ۿ]+(?: [؀-ۿ]+)*/g, (run) => searchKey(run));
}

/** @type {Rule[]} */
export const RULES = RAW_RULES.map((r) => ({
  ...r,
  patterns: r.patterns.map((p) => new RegExp(normalizePattern(p), "giu")),
  pronounPatterns: (r.pronounPatterns ?? []).map((p) => new RegExp(normalizePattern(p), "giu")),
  requires: (r.requires ?? []).map((p) => new RegExp(normalizePattern(p), "iu")),
  notAfter: r.notAfter ? new RegExp(normalizePattern(r.notAfter), "iu") : null,
  benign: r.benign ? new RegExp(normalizePattern(r.benign), "iu") : null,
}));

/**
 * Context checks around a match in the normalized text: a negation of the same verb, a warning
 * about such requests, "already done", "I will", and codes that are not account codes.
 */
export function isExcluded(rule, text, start, end) {
  if (rule.negatable && (isNegated(text, start) || isWarning(text, start))) return true;
  if (rule.notAfter && rule.notAfter.test(text.slice(Math.max(0, start - 30), start))) return true;
  if (rule.notSecret && (NOT_SECRET_INSIDE.test(text.slice(start, end)) || NOT_SECRET_AFTER.test(text.slice(end, end + 50)))) return true;
  return false;
}

/** Whether every "requires" regex matches, after removing phrases like "the Wi-Fi password". */
export function requiresMet(rule, text) {
  const cleaned = rule.notSecret ? text.replace(NOT_SECRET_PHRASE, " ") : text;
  return rule.requires.every((r) => r.test(cleaned));
}

// A negation right before the matched verb, with nothing but "ever" or "you" between:
// "do not share the code", "never send", "لا تشارك الرمز". "Don't worry, send me the code" and
// "Don't forget to send me the code" are not negated: the negation belongs to another verb.
const NEGATION = new RegExp(
  normalizePattern(
    `(?:\\bnot|n't|\\bnever|\\b(?:dont|doesnt|didnt|wont|cant|shouldnt|mustnt)|${B}(?:لا|عدم|اياك|اياكي|اياكم|مش|ما|لن|ممنوع|بلاش))\\s+(?:(?:ever|you|to|ابدا)\\s+)?$`,
  ),
  "iu",
);

// The message warns about such requests instead of making one, in the same clause (no comma):
// "we will never ask you to send us the code", "لا تستجب لأي رسالة تطلب منك تحديث بياناتك".
const WARNING = new RegExp(
  normalizePattern(
    `(?:(?:\\bnever|\\bnot|n't|\\b(?:dont|doesnt|wont)|${B}(?:لن|لا|ما|مش|ولا))\\s+(?:\\S+\\s+)?(?:ask|asks|request|requests|يطلب|نطلب|تطلب|يطلبوا|بيطلب|بنطلب|بطلب)${E}` +
      `|${B}(?:لا تستجب|لا ترد|لا تتجاوب|تجاهل|احذر|انتبه من)${E}|\\b(?:ignore|beware\\s+of)\\b)[^.!?؟\\n,،]{0,80}$`,
  ),
  "iu",
);

export function isNegated(text, start) {
  return NEGATION.test(text.slice(Math.max(0, start - 30), start));
}

export function isWarning(text, start) {
  return WARNING.test(text.slice(Math.max(0, start - 140), start));
}
