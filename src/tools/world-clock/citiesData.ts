import { WorldCity } from './types';

export const GLOBAL_CITIES: WorldCity[] = [
  // ================= Pakistan =================
  { id: 'karachi', name: 'Karachi', country: 'Pakistan', flag: '🇵🇰', timezone: 'Asia/Karachi' },
  { id: 'lahore', name: 'Lahore', country: 'Pakistan', flag: '🇵🇰', timezone: 'Asia/Karachi' },
  { id: 'islamabad', name: 'Islamabad', country: 'Pakistan', flag: '🇵🇰', timezone: 'Asia/Karachi' },
  { id: 'rawalpindi', name: 'Rawalpindi', country: 'Pakistan', flag: '🇵🇰', timezone: 'Asia/Karachi' },
  { id: 'faisalabad', name: 'Faisalabad', country: 'Pakistan', flag: '🇵🇰', timezone: 'Asia/Karachi' },
  { id: 'peshawar', name: 'Peshawar', country: 'Pakistan', flag: '🇵🇰', timezone: 'Asia/Karachi' },
  { id: 'quetta', name: 'Quetta', country: 'Pakistan', flag: '🇵🇰', timezone: 'Asia/Karachi' },
  { id: 'multan', name: 'Multan', country: 'Pakistan', flag: '🇵🇰', timezone: 'Asia/Karachi' },

  // ================= India =================
  { id: 'mumbai', name: 'Mumbai', country: 'India', flag: '🇮🇳', timezone: 'Asia/Kolkata' },
  { id: 'delhi', name: 'New Delhi', country: 'India', flag: '🇮🇳', timezone: 'Asia/Kolkata' },
  { id: 'bengaluru', name: 'Bengaluru', country: 'India', flag: '🇮🇳', timezone: 'Asia/Kolkata' },
  { id: 'hyderabad', name: 'Hyderabad', country: 'India', flag: '🇮🇳', timezone: 'Asia/Kolkata' },
  { id: 'chennai', name: 'Chennai', country: 'India', flag: '🇮🇳', timezone: 'Asia/Kolkata' },
  { id: 'kolkata', name: 'Kolkata', country: 'India', flag: '🇮🇳', timezone: 'Asia/Kolkata' },
  { id: 'ahmedabad', name: 'Ahmedabad', country: 'India', flag: '🇮🇳', timezone: 'Asia/Kolkata' },
  { id: 'pune', name: 'Pune', country: 'India', flag: '🇮🇳', timezone: 'Asia/Kolkata' },
  { id: 'jaipur', name: 'Jaipur', country: 'India', flag: '🇮🇳', timezone: 'Asia/Kolkata' },

  // ================= United States =================
  { id: 'sf', name: 'San Francisco', country: 'United States', flag: '🇺🇸', timezone: 'America/Los_Angeles' },
  { id: 'ny', name: 'New York', country: 'United States', flag: '🇺🇸', timezone: 'America/New_York' },
  { id: 'chicago', name: 'Chicago', country: 'United States', flag: '🇺🇸', timezone: 'America/Chicago' },
  { id: 'la', name: 'Los Angeles', country: 'United States', flag: '🇺🇸', timezone: 'America/Los_Angeles' },
  { id: 'houston', name: 'Houston', country: 'United States', flag: '🇺🇸', timezone: 'America/Chicago' },
  { id: 'phoenix', name: 'Phoenix', country: 'United States', flag: '🇺🇸', timezone: 'America/Phoenix' },
  { id: 'seattle', name: 'Seattle', country: 'United States', flag: '🇺🇸', timezone: 'America/Los_Angeles' },
  { id: 'denver', name: 'Denver', country: 'United States', flag: '🇺🇸', timezone: 'America/Denver' },
  { id: 'boston', name: 'Boston', country: 'United States', flag: '🇺🇸', timezone: 'America/New_York' },
  { id: 'miami', name: 'Miami', country: 'United States', flag: '🇺🇸', timezone: 'America/New_York' },
  { id: 'austin', name: 'Austin', country: 'United States', flag: '🇺🇸', timezone: 'America/Chicago' },
  { id: 'dallas', name: 'Dallas', country: 'United States', flag: '🇺🇸', timezone: 'America/Chicago' },
  { id: 'atlanta', name: 'Atlanta', country: 'United States', flag: '🇺🇸', timezone: 'America/New_York' },
  { id: 'dc', name: 'Washington D.C.', country: 'United States', flag: '🇺🇸', timezone: 'America/New_York' },
  { id: 'las_vegas', name: 'Las Vegas', country: 'United States', flag: '🇺🇸', timezone: 'America/Los_Angeles' },
  { id: 'san_diego', name: 'San Diego', country: 'United States', flag: '🇺🇸', timezone: 'America/Los_Angeles' },
  { id: 'honolulu', name: 'Honolulu', country: 'United States', flag: '🇺🇸', timezone: 'Pacific/Honolulu' },
  { id: 'anchorage', name: 'Anchorage', country: 'United States', flag: '🇺🇸', timezone: 'America/Anchorage' },

  // ================= United Kingdom & Ireland =================
  { id: 'london', name: 'London', country: 'United Kingdom', flag: '🇬🇧', timezone: 'Europe/London' },
  { id: 'manchester', name: 'Manchester', country: 'United Kingdom', flag: '🇬🇧', timezone: 'Europe/London' },
  { id: 'edinburgh', name: 'Edinburgh', country: 'United Kingdom', flag: '🇬🇧', timezone: 'Europe/London' },
  { id: 'birmingham', name: 'Birmingham', country: 'United Kingdom', flag: '🇬🇧', timezone: 'Europe/London' },
  { id: 'dublin', name: 'Dublin', country: 'Ireland', flag: '🇮🇪', timezone: 'Europe/Dublin' },

  // ================= Middle East & Gulf =================
  { id: 'dubai', name: 'Dubai', country: 'United Arab Emirates', flag: '🇦🇪', timezone: 'Asia/Dubai' },
  { id: 'abu_dhabi', name: 'Abu Dhabi', country: 'United Arab Emirates', flag: '🇦🇪', timezone: 'Asia/Dubai' },
  { id: 'riyadh', name: 'Riyadh', country: 'Saudi Arabia', flag: '🇸🇦', timezone: 'Asia/Riyadh' },
  { id: 'jeddah', name: 'Jeddah', country: 'Saudi Arabia', flag: '🇸🇦', timezone: 'Asia/Riyadh' },
  { id: 'mecca', name: 'Mecca', country: 'Saudi Arabia', flag: '🇸🇦', timezone: 'Asia/Riyadh' },
  { id: 'doha', name: 'Doha', country: 'Qatar', flag: '🇶🇦', timezone: 'Asia/Qatar' },
  { id: 'kuwait_city', name: 'Kuwait City', country: 'Kuwait', flag: '🇰🇼', timezone: 'Asia/Kuwait' },
  { id: 'manama', name: 'Manama', country: 'Bahrain', flag: '🇧🇭', timezone: 'Asia/Bahrain' },
  { id: 'muscat', name: 'Muscat', country: 'Oman', flag: '🇴🇲', timezone: 'Asia/Muscat' },
  { id: 'istanbul', name: 'Istanbul', country: 'Turkey', flag: '🇹🇷', timezone: 'Europe/Istanbul' },
  { id: 'ankara', name: 'Ankara', country: 'Turkey', flag: '🇹🇷', timezone: 'Europe/Istanbul' },
  { id: 'tehran', name: 'Tehran', country: 'Iran', flag: '🇮🇷', timezone: 'Asia/Tehran' },
  { id: 'baghdad', name: 'Baghdad', country: 'Iraq', flag: '🇮🇶', timezone: 'Asia/Baghdad' },
  { id: 'beirut', name: 'Beirut', country: 'Lebanon', flag: '🇱🇧', timezone: 'Asia/Beirut' },
  { id: 'amman', name: 'Amman', country: 'Jordan', flag: '🇯🇴', timezone: 'Asia/Amman' },
  { id: 'jerusalem', name: 'Jerusalem', country: 'Israel', flag: '🇮🇱', timezone: 'Asia/Jerusalem' },
  { id: 'tel_aviv', name: 'Tel Aviv', country: 'Israel', flag: '🇮🇱', timezone: 'Asia/Jerusalem' },

  // ================= East & Southeast Asia =================
  { id: 'tokyo', name: 'Tokyo', country: 'Japan', flag: '🇯🇵', timezone: 'Asia/Tokyo' },
  { id: 'osaka', name: 'Osaka', country: 'Japan', flag: '🇯🇵', timezone: 'Asia/Tokyo' },
  { id: 'kyoto', name: 'Kyoto', country: 'Japan', flag: '🇯🇵', timezone: 'Asia/Tokyo' },
  { id: 'seoul', name: 'Seoul', country: 'South Korea', flag: '🇰🇷', timezone: 'Asia/Seoul' },
  { id: 'beijing', name: 'Beijing', country: 'China', flag: '🇨🇳', timezone: 'Asia/Shanghai' },
  { id: 'shanghai', name: 'Shanghai', country: 'China', flag: '🇨🇳', timezone: 'Asia/Shanghai' },
  { id: 'guangzhou', name: 'Guangzhou', country: 'China', flag: '🇨🇳', timezone: 'Asia/Shanghai' },
  { id: 'shenzhen', name: 'Shenzhen', country: 'China', flag: '🇨🇳', timezone: 'Asia/Shanghai' },
  { id: 'hong_kong', name: 'Hong Kong', country: 'Hong Kong', flag: '🇭🇰', timezone: 'Asia/Hong_Kong' },
  { id: 'taipei', name: 'Taipei', country: 'Taiwan', flag: '🇹🇼', timezone: 'Asia/Taipei' },
  { id: 'singapore', name: 'Singapore', country: 'Singapore', flag: '🇸🇬', timezone: 'Asia/Singapore' },
  { id: 'bangkok', name: 'Bangkok', country: 'Thailand', flag: '🇹🇭', timezone: 'Asia/Bangkok' },
  { id: 'kuala_lumpur', name: 'Kuala Lumpur', country: 'Malaysia', flag: '🇲🇾', timezone: 'Asia/Kuala_Lumpur' },
  { id: 'jakarta', name: 'Jakarta', country: 'Indonesia', flag: '🇮🇩', timezone: 'Asia/Jakarta' },
  { id: 'bali', name: 'Bali (Denpasar)', country: 'Indonesia', flag: '🇮🇩', timezone: 'Asia/Makassar' },
  { id: 'manila', name: 'Manila', country: 'Philippines', flag: '🇵🇭', timezone: 'Asia/Manila' },
  { id: 'hcmc', name: 'Ho Chi Minh City', country: 'Vietnam', flag: '🇻🇳', timezone: 'Asia/Ho_Chi_Minh' },
  { id: 'hanoi', name: 'Hanoi', country: 'Vietnam', flag: '🇻🇳', timezone: 'Asia/Bangkok' },
  { id: 'dhaka', name: 'Dhaka', country: 'Bangladesh', flag: '🇧🇩', timezone: 'Asia/Dhaka' },
  { id: 'colombo', name: 'Colombo', country: 'Sri Lanka', flag: '🇱🇰', timezone: 'Asia/Colombo' },
  { id: 'kathmandu', name: 'Kathmandu', country: 'Nepal', flag: '🇳🇵', timezone: 'Asia/Kathmandu' },
  { id: 'kabul', name: 'Kabul', country: 'Afghanistan', flag: '🇦🇫', timezone: 'Asia/Kabul' },

  // ================= Europe =================
  { id: 'paris', name: 'Paris', country: 'France', flag: '🇫🇷', timezone: 'Europe/Paris' },
  { id: 'berlin', name: 'Berlin', country: 'Germany', flag: '🇩🇪', timezone: 'Europe/Berlin' },
  { id: 'munich', name: 'Munich', country: 'Germany', flag: '🇩🇪', timezone: 'Europe/Berlin' },
  { id: 'frankfurt', name: 'Frankfurt', country: 'Germany', flag: '🇩🇪', timezone: 'Europe/Berlin' },
  { id: 'amsterdam', name: 'Amsterdam', country: 'Netherlands', flag: '🇳🇱', timezone: 'Europe/Amsterdam' },
  { id: 'brussels', name: 'Brussels', country: 'Belgium', flag: '🇧🇪', timezone: 'Europe/Brussels' },
  { id: 'vienna', name: 'Vienna', country: 'Austria', flag: '🇦🇹', timezone: 'Europe/Vienna' },
  { id: 'zurich', name: 'Zurich', country: 'Switzerland', flag: '🇨🇭', timezone: 'Europe/Zurich' },
  { id: 'geneva', name: 'Geneva', country: 'Switzerland', flag: '🇨🇭', timezone: 'Europe/Zurich' },
  { id: 'rome', name: 'Rome', country: 'Italy', flag: '🇮🇹', timezone: 'Europe/Rome' },
  { id: 'milan', name: 'Milan', country: 'Italy', flag: '🇮🇹', timezone: 'Europe/Rome' },
  { id: 'madrid', name: 'Madrid', country: 'Spain', flag: '🇪🇸', timezone: 'Europe/Madrid' },
  { id: 'barcelona', name: 'Barcelona', country: 'Spain', flag: '🇪🇸', timezone: 'Europe/Madrid' },
  { id: 'lisbon', name: 'Lisbon', country: 'Portugal', flag: '🇵🇹', timezone: 'Europe/Lisbon' },
  { id: 'stockholm', name: 'Stockholm', country: 'Sweden', flag: '🇸🇪', timezone: 'Europe/Stockholm' },
  { id: 'oslo', name: 'Oslo', country: 'Norway', flag: '🇳🇴', timezone: 'Europe/Oslo' },
  { id: 'copenhagen', name: 'Copenhagen', country: 'Denmark', flag: '🇩🇰', timezone: 'Europe/Copenhagen' },
  { id: 'helsinki', name: 'Helsinki', country: 'Finland', flag: '🇫🇮', timezone: 'Europe/Helsinki' },
  { id: 'warsaw', name: 'Warsaw', country: 'Poland', flag: '🇵🇱', timezone: 'Europe/Warsaw' },
  { id: 'prague', name: 'Prague', country: 'Czech Republic', flag: '🇨🇿', timezone: 'Europe/Prague' },
  { id: 'budapest', name: 'Budapest', country: 'Hungary', flag: '🇭🇺', timezone: 'Europe/Budapest' },
  { id: 'athens', name: 'Athens', country: 'Greece', flag: '🇬🇷', timezone: 'Europe/Athens' },
  { id: 'bucharest', name: 'Bucharest', country: 'Romania', flag: '🇷🇴', timezone: 'Europe/Bucharest' },
  { id: 'kyiv', name: 'Kyiv', country: 'Ukraine', flag: '🇺🇦', timezone: 'Europe/Kyiv' },
  { id: 'moscow', name: 'Moscow', country: 'Russia', flag: '🇷🇺', timezone: 'Europe/Moscow' },
  { id: 'reykjavik', name: 'Reykjavik', country: 'Iceland', flag: '🇮🇸', timezone: 'Atlantic/Reykjavik' },

  // ================= Canada =================
  { id: 'toronto', name: 'Toronto', country: 'Canada', flag: '🇨🇦', timezone: 'America/Toronto' },
  { id: 'vancouver', name: 'Vancouver', country: 'Canada', flag: '🇨🇦', timezone: 'America/Vancouver' },
  { id: 'montreal', name: 'Montreal', country: 'Canada', flag: '🇨🇦', timezone: 'America/Toronto' },
  { id: 'calgary', name: 'Calgary', country: 'Canada', flag: '🇨🇦', timezone: 'America/Edmonton' },
  { id: 'ottawa', name: 'Ottawa', country: 'Canada', flag: '🇨🇦', timezone: 'America/Toronto' },

  // ================= Australia & New Zealand =================
  { id: 'sydney', name: 'Sydney', country: 'Australia', flag: '🇦🇺', timezone: 'Australia/Sydney' },
  { id: 'melbourne', name: 'Melbourne', country: 'Australia', flag: '🇦🇺', timezone: 'Australia/Melbourne' },
  { id: 'brisbane', name: 'Brisbane', country: 'Australia', flag: '🇦🇺', timezone: 'Australia/Brisbane' },
  { id: 'perth', name: 'Perth', country: 'Australia', flag: '🇦🇺', timezone: 'Australia/Perth' },
  { id: 'adelaide', name: 'Adelaide', country: 'Australia', flag: '🇦🇺', timezone: 'Australia/Adelaide' },
  { id: 'auckland', name: 'Auckland', country: 'New Zealand', flag: '🇳🇿', timezone: 'Pacific/Auckland' },
  { id: 'wellington', name: 'Wellington', country: 'New Zealand', flag: '🇳🇿', timezone: 'Pacific/Auckland' },

  // ================= Latin America =================
  { id: 'mexico_city', name: 'Mexico City', country: 'Mexico', flag: '🇲🇽', timezone: 'America/Mexico_City' },
  { id: 'sao_paulo', name: 'São Paulo', country: 'Brazil', flag: '🇧🇷', timezone: 'America/Sao_Paulo' },
  { id: 'rio', name: 'Rio de Janeiro', country: 'Brazil', flag: '🇧🇷', timezone: 'America/Sao_Paulo' },
  { id: 'buenos_aires', name: 'Buenos Aires', country: 'Argentina', flag: '🇦🇷', timezone: 'America/Argentina/Buenos_Aires' },
  { id: 'santiago', name: 'Santiago', country: 'Chile', flag: '🇨🇱', timezone: 'America/Santiago' },
  { id: 'lima', name: 'Lima', country: 'Peru', flag: '🇵🇪', timezone: 'America/Lima' },
  { id: 'bogota', name: 'Bogotá', country: 'Colombia', flag: '🇨🇴', timezone: 'America/Bogota' },
  { id: 'caracas', name: 'Caracas', country: 'Venezuela', flag: '🇻🇪', timezone: 'America/Caracas' },
  { id: 'panama_city', name: 'Panama City', country: 'Panama', flag: '🇵🇦', timezone: 'America/Panama' },

  // ================= Africa =================
  { id: 'cairo', name: 'Cairo', country: 'Egypt', flag: '🇪🇬', timezone: 'Africa/Cairo' },
  { id: 'johannesburg', name: 'Johannesburg', country: 'South Africa', flag: '🇿🇦', timezone: 'Africa/Johannesburg' },
  { id: 'cape_town', name: 'Cape Town', country: 'South Africa', flag: '🇿🇦', timezone: 'Africa/Johannesburg' },
  { id: 'nairobi', name: 'Nairobi', country: 'Kenya', flag: '🇰🇪', timezone: 'Africa/Nairobi' },
  { id: 'lagos', name: 'Lagos', country: 'Nigeria', flag: '🇳🇬', timezone: 'Africa/Lagos' },
  { id: 'casablanca', name: 'Casablanca', country: 'Morocco', flag: '🇲🇦', timezone: 'Africa/Casablanca' },
  { id: 'addis_ababa', name: 'Addis Ababa', country: 'Ethiopia', flag: '🇪🇹', timezone: 'Africa/Addis_Ababa' },
  { id: 'accra', name: 'Accra', country: 'Ghana', flag: '🇬🇭', timezone: 'Africa/Accra' },
  { id: 'algiers', name: 'Algiers', country: 'Algeria', flag: '🇩🇿', timezone: 'Africa/Algiers' },
  { id: 'tunis', name: 'Tunis', country: 'Tunisia', flag: '🇹🇳', timezone: 'Africa/Tunis' },
];

// Helper to search across curated list AND dynamically discover any IANA timezone
export function searchWorldCities(query: string): WorldCity[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return GLOBAL_CITIES;
  }

  // 1. Matches in curated catalog with relevance scoring
  const catalogMatches = GLOBAL_CITIES.map((c) => {
    const nameLower = c.name.toLowerCase();
    const countryLower = c.country.toLowerCase();
    const tzLower = c.timezone.toLowerCase();

    let score = 0;
    if (nameLower === q) score += 1000;
    else if (nameLower.startsWith(q)) score += 500;
    else if (nameLower.includes(q)) score += 250;

    if (countryLower === q) score += 200;
    else if (countryLower.startsWith(q)) score += 150;
    else if (countryLower.includes(q)) score += 100;

    if (tzLower === q || tzLower.endsWith(`/${q}`)) score += 80;
    else if (tzLower.includes(q)) score += 40;

    return { city: c, score };
  })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.city);

  // Track existing timezones or IDs to prevent duplicates
  const seenIds = new Set<string>(catalogMatches.map((c) => `${c.name.toLowerCase()}-${c.timezone}`));

  // 2. Dynamic lookup from browser's IANA timezone database
  let ianaMatches: WorldCity[] = [];
  try {
    if (typeof Intl !== 'undefined' && typeof Intl.supportedValuesOf === 'function') {
      const allTimezones = Intl.supportedValuesOf('timeZone');
      for (const tz of allTimezones) {
        const lowerTz = tz.toLowerCase();
        const parts = tz.split('/');
        const cityPart = parts[parts.length - 1].replace(/_/g, ' ');
        const continentPart = parts[0];

        if (
          lowerTz.includes(q) ||
          cityPart.toLowerCase().includes(q) ||
          continentPart.toLowerCase().includes(q)
        ) {
          const key = `${cityPart.toLowerCase()}-${tz}`;
          if (!seenIds.has(key)) {
            seenIds.add(key);
            ianaMatches.push({
              id: `tz_${tz.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase()}`,
              name: cityPart,
              country: continentPart,
              flag: '🌐',
              timezone: tz,
            });
          }
        }
      }
    }
  } catch {
    // Ignore if supportedValuesOf is unavailable
  }

  return [...catalogMatches, ...ianaMatches];
}
