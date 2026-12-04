export const APP_NAME = "Clementi Cares (TBC)";
export const STARTER_HP_BALANCE = 5.0;
export const MIN_HP_BALANCE = -2.0;
export const REPAYMENT_WINDOW_DAYS = 60;

export const LANGUAGES_LIST = [
  "English",
  "Mandarin",
  "Malay",
  "Tamil",
  "Hokkien",
  "Cantonese",
  "Teochew",
];

export const AVAILABILITY_WINDOWS = [
  "Weekdays",
  "Weekends",
  "Mornings",
  "Afternoons",
  "Evenings",
  "Flexible",
];

export const MEMBER_TAGS = ["Senior", "Caregiver", "Volunteer", "Youth Helper"];

export const QUICK_CHAT_TEMPLATES = [
  "Hi! I can help with this.",
  "Where should we meet?",
  "Can we do Tuesday?",
  "Please send me approximate location.",
  "Any special instructions?",
];

export const WHAT_I_CANT_DO_OPTIONS = [
  "No medical or clinical procedures",
  "No handling of controlled medication",
  "No financial or investment advice",
  "No heavy lifting above 10kg",
  "No unlicensed electrical/plumbing work",
  "No cash handling above $30 without receipt",
];

export const DISALLOWED_ACTIVITIES = [
  "Illegal activities",
  "Financial or investment advice",
  "Medical or clinical procedures",
  "Handling controlled medication",
  "Unlicensed work requiring legal certification",
];

export const GRATITUDE_PROMPTS = [
  "I appreciated how you helped me!",
  "Very patient, punctual, and kind neighbour.",
  "Made my day much easier — thank you!",
];

export function formatHp(value: number): string {
  const fixed = Math.round(value * 10) / 10;
  return Number.isInteger(fixed) ? `${fixed}.0` : fixed.toFixed(1);
}

export function formatTenure(createdAt: string): string {
  const diffMs = Math.max(0, Date.now() - new Date(createdAt).getTime());
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (days < 14) return `${Math.max(1, days)} days on platform`;
  const weeks = Math.floor(days / 7);
  if (weeks < 8) return `${weeks} wks on platform`;
  const months = Math.max(1, Math.floor(days / 30));
  return `${months} mths on platform`;
}

export function isValidSingaporeMobile(mobile: string): boolean {
  return /^(\+65\s?)?[89][0-9]{3}\s?[0-9]{4}$/.test(mobile.trim());
}

export function normalizeSingaporeMobile(mobile: string): string {
  const digits = mobile.replace(/\D/g, "");
  const local = digits.startsWith("65") && digits.length === 10 ? digits.slice(2) : digits;
  if (local.length === 8 && /^[89]/.test(local)) {
    return `+65 ${local.slice(0, 4)} ${local.slice(4)}`;
  }
  return mobile.trim();
}
