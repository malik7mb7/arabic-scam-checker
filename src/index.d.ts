export type Level = "high" | "medium" | "low" | "none";

export interface Signal {
  /** Rule or finding id, e.g. "asks-for-code", "link-lookalike". */
  id: string;
  /** e.g. "credentials", "delivery", "link", "text-trick", "combination". */
  category: string;
  weight: number;
  /** Reason in formal Arabic. */
  ar: string;
  /** Reason in formal English. */
  en: string;
  /** The matched text from the message (links are defanged), or a character code such as "U+200B". */
  evidence: string;
  /** For link findings about a brand: the brand name. */
  brand?: string;
}

export interface LinkFinding {
  id: string;
  weight: number;
  ar: string;
  en: string;
  brand?: string;
  /** A weak finding (such as "platform") counts only next to a stronger sign. */
  weak?: boolean;
}

export interface LinkResult {
  /** The link as written, defanged so it cannot be clicked. */
  raw: string;
  defanged: string;
  /** Host name in Unicode, or null if the link could not be parsed. */
  host: string | null;
  /** Name of the organization if the host is one of its known official domains. Never means "safe". */
  official: string | null;
  findings: LinkFinding[];
}

export interface CheckResult {
  level: Level;
  /** 0 to 100. */
  score: number;
  summary: { ar: string; en: string };
  signals: Signal[];
  links: LinkResult[];
  advice: { ar: string[]; en: string[] };
  /** True if the message was longer than maxLength and only the start was checked. */
  truncated: boolean;
  maxLength: number;
}

/** Check a message offline. Nothing is sent anywhere and links are never opened. */
export function check(message: string): CheckResult;

/** Analyse one link as a string, without opening it. */
export function checkLink(link: string): LinkResult;

/** Find links (with or without http://, including defanged ones) in a text. */
export function extractLinks(text: string): { raw: string; start: number; end: number }[];

export function defang(url: string): string;
export function refang(text: string): string;
export function foldLookalike(label: string): string;
export function editDistance(a: string, b: string, max?: number): number;
export function registrableDomain(host: string): string;
export function arabiziKey(token: string): string;

export const LEVELS: Record<Level, { ar: string; en: string }>;
export const ADVICE: { ar: string[]; en: string[] };
export const RULES: ReadonlyArray<{ id: string; category: string; weight: number; ar: string; en: string }>;
export const BRANDS: ReadonlyArray<{ name: string; nameAr: string; domains: string[]; tokens: string[] }>;
export const MAX_LENGTH: number;
