const NATO_PHONETIC: Record<string, string> = {
  A: 'Alpha', B: 'Bravo', C: 'Charlie', D: 'Delta', E: 'Echo',
  F: 'Foxtrot', G: 'Golf', H: 'Hotel', I: 'India', J: 'Juliet',
  K: 'Kilo', L: 'Lima', M: 'Mike', N: 'November', O: 'Oscar',
  P: 'Papa', Q: 'Quebec', R: 'Romeo', S: 'Sierra', T: 'Tango',
  U: 'Uniform', V: 'Victor', W: 'Whiskey', X: 'X-ray', Y: 'Yankee', Z: 'Zulu'
};

const COUNTRY_NAMES: Record<string, string> = {
  USA: 'United States', RUS: 'Russia', CHN: 'China', IND: 'India',
  PAK: 'Pakistan', GBR: 'United Kingdom', FRA: 'France', DEU: 'Germany',
  JPN: 'Japan', KOR: 'South Korea', PRK: 'North Korea', ISR: 'Israel',
  IRN: 'Iran', TUR: 'Turkey', AUS: 'Australia', TWN: 'Taiwan',
  BRA: 'Brazil', EGY: 'Egypt', SAU: 'Saudi Arabia', POL: 'Poland'
};

const COUNTRY_FLAGS: Record<string, string> = {
  USA: '🇺🇸', RUS: '🇷🇺', CHN: '🇨🇳', IND: '🇮🇳', PAK: '🇵🇰',
  GBR: '🇬🇧', FRA: '🇫🇷', DEU: '🇩🇪', JPN: '🇯🇵', KOR: '🇰🇷',
  PRK: '🇰🇵', ISR: '🇮🇱', IRN: '🇮🇷', TUR: '🇹🇷', AUS: '🇦🇺',
  TWN: '🇹🇼', BRA: '🇧🇷', EGY: '🇪🇬', SAU: '🇸🇦', POL: '🇵🇱'
};

const CALLSIGNS = [
  'VIPER', 'FALCON', 'THUNDER', 'SHADOW', 'REAPER', 'PHOENIX', 'MAVERICK',
  'RAPTOR', 'COBRA', 'EAGLE', 'STALLION', 'GHOST', 'HAMMER', 'TRIDENT',
  'SPARTAN', 'VALKYRIE', 'DAGGER', 'BULLDOG', 'RONIN', 'SENTINEL'
];

/**
 * Formats a Date to military time string (e.g. "1430Z")
 */
export function formatMilitaryTime(date: Date): string {
  const h = String(date.getUTCHours()).padStart(2, '0');
  const m = String(date.getUTCMinutes()).padStart(2, '0');
  return `${h}${m}Z`;
}

/**
 * Formats a Date to military date string (e.g. "23 MAR 2025")
 */
export function formatMilitaryDate(date: Date): string {
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${d} ${months[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

/**
 * Returns NATO phonetic alphabet word for a given letter
 */
export function getNatoPhonetic(letter: string): string {
  return NATO_PHONETIC[letter.toUpperCase()] || letter;
}

/**
 * Maps a country code to full country name
 */
export function getCountryName(code: string): string {
  return COUNTRY_NAMES[code.toUpperCase()] || code;
}

/**
 * Maps a country code to flag emoji
 */
export function getCountryFlag(code: string): string {
  return COUNTRY_FLAGS[code.toUpperCase()] || '🏳️';
}

/**
 * Formats large numbers: 1500000 → "1.5M", 2300 → "2.3K"
 */
export function formatLargeNumber(n: number): string {
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

/**
 * Calculates distance between two coordinates using Haversine formula (in km)
 */
export function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

/**
 * Converts a bearing (0-360) to cardinal direction
 */
export function getBearingCardinal(bearing: number): string {
  const b = ((bearing % 360) + 360) % 360;
  if (b >= 337.5 || b < 22.5) return 'N';
  if (b < 67.5) return 'NE';
  if (b < 112.5) return 'E';
  if (b < 157.5) return 'SE';
  if (b < 202.5) return 'S';
  if (b < 247.5) return 'SW';
  if (b < 292.5) return 'W';
  return 'NW';
}

/**
 * Returns a force ratio assessment string
 */
export function getForceRatio(sideA: number, sideB: number): string {
  if (sideA === 0 && sideB === 0) return '0:0 — no forces';
  if (sideB === 0) return 'Total advantage Side A';
  if (sideA === 0) return 'Total advantage Side B';
  const ratio = sideA / sideB;
  if (ratio >= 1) {
    return `${ratio.toFixed(1)}:1 advantage Side A`;
  }
  return `1:${(1 / ratio).toFixed(1)} advantage Side B`;
}

/**
 * Generates a random military callsign from a 20-word pool
 */
export function generateCallsign(): string {
  const idx = Math.floor(Math.random() * CALLSIGNS.length);
  const num = Math.floor(Math.random() * 9) + 1;
  return `${CALLSIGNS[idx]}-${num}`;
}
