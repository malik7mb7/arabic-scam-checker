// arabic-scam-checker: explain why an Arabic, Arabizi or English message looks like a scam.
// Offline: nothing is sent anywhere, and links are never opened.

export { check, LEVELS, ADVICE } from "./check.js";
export { checkLink, extractLinks, defang, refang, foldLookalike, editDistance, registrableDomain } from "./links.js";
export { arabiziKey } from "./arabizi.js";
export { RULES } from "./rules.js";
export { BRANDS } from "./brands.js";
export { MAX_LENGTH } from "./prepare.js";
