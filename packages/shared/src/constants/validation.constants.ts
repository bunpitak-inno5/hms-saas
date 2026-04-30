// Regex Patterns
export const REGEX_PATTERNS = {
  PHONE: /^[0-9]{9,10}$/,
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  ID_CARD: /^[0-9]{13}$/,
  VEHICLE_PLATE: /^[ก-ฮ]{2,3}\s*[0-9]{1,4}$/,
} as const
