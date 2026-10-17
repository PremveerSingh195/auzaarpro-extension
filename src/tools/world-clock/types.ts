export interface WorldCity {
  id: string;
  name: string;
  customName?: string;
  country: string;
  flag: string;
  timezone: string;
}

// Default initial cities matching reference screenshot
export const DEFAULT_CITIES: WorldCity[] = [
  {
    id: 'sf',
    name: 'San Francisco',
    country: 'United States',
    flag: '🇺🇸',
    timezone: 'America/Los_Angeles',
  },
  {
    id: 'ny',
    name: 'New York',
    country: 'United States',
    flag: '🇺🇸',
    timezone: 'America/New_York',
  },
  {
    id: 'london',
    name: 'London',
    country: 'United Kingdom',
    flag: '🇬🇧',
    timezone: 'Europe/London',
  },
  {
    id: 'mumbai',
    name: 'Mumbai',
    country: 'India',
    flag: '🇮🇳',
    timezone: 'Asia/Kolkata',
  },
  {
    id: 'tokyo',
    name: 'Tokyo',
    country: 'Japan',
    flag: '🇯🇵',
    timezone: 'Asia/Tokyo',
  },
];

import { GLOBAL_CITIES, searchWorldCities } from './citiesData';

export { GLOBAL_CITIES, searchWorldCities };
export const POPULAR_CITIES = GLOBAL_CITIES;

export interface TimezoneDisplay {
  timeStr: string;
  dateStr: string;
  gmtStr: string;
  relativeStr: string;
}

// Compute timezone offset minutes from UTC
export function getTimezoneOffsetMinutes(tz: string, date: Date = new Date()): number {
  try {
    const utcDate = new Date(date.toLocaleString('en-US', { timeZone: 'UTC' }));
    const tzDate = new Date(date.toLocaleString('en-US', { timeZone: tz }));
    return Math.round((tzDate.getTime() - utcDate.getTime()) / 60000);
  } catch {
    return 0;
  }
}

// Format relative difference between city and local time
export function getRelativeToLocal(cityTz: string, localTz: string, date: Date = new Date()): string {
  try {
    const cityOffset = getTimezoneOffsetMinutes(cityTz, date);
    const localOffset = getTimezoneOffsetMinutes(localTz, date);
    const diffMinutes = cityOffset - localOffset;

    if (diffMinutes === 0) return 'Same as your local time';

    const isAhead = diffMinutes > 0;
    const absDiff = Math.abs(diffMinutes);
    const hours = Math.floor(absDiff / 60);
    const minutes = absDiff % 60;

    let str = '';
    if (hours > 0 && minutes > 0) {
      str = `${hours}h ${minutes}m`;
    } else if (hours > 0) {
      str = `${hours}h`;
    } else {
      str = `${minutes}m`;
    }

    return `${str} ${isAhead ? 'ahead of local' : 'behind of local'}`;
  } catch {
    return 'Time difference unavailable';
  }
}

// Get full display details for a given timezone
export function getCityTimeDetails(
  cityTz: string,
  localTz: string,
  date: Date = new Date(),
  use24Hour: boolean = true
): TimezoneDisplay {
  try {
    // Format digital time
    const timeFormatter = new Intl.DateTimeFormat('en-US', {
      timeZone: cityTz,
      hour: '2-digit',
      minute: '2-digit',
      hour12: !use24Hour,
    });
    const timeStr = timeFormatter.format(date);

    // Format date string (e.g. Mon, Oct 12)
    const dateFormatter = new Intl.DateTimeFormat('en-US', {
      timeZone: cityTz,
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
    const dateStr = dateFormatter.format(date);

    // Format GMT offset (e.g. GMT-7, GMT+5:30)
    let gmtStr = 'GMT';
    try {
      const offsetFormatter = new Intl.DateTimeFormat('en-US', {
        timeZone: cityTz,
        timeZoneName: 'shortOffset',
      });
      const parts = offsetFormatter.formatToParts(date);
      const tzPart = parts.find((p) => p.type === 'timeZoneName');
      if (tzPart?.value) gmtStr = tzPart.value;
    } catch {
      const mins = getTimezoneOffsetMinutes(cityTz, date);
      const sign = mins >= 0 ? '+' : '-';
      const absH = Math.floor(Math.abs(mins) / 60);
      const absM = Math.abs(mins) % 60;
      gmtStr = `GMT${sign}${absH}${absM > 0 ? `:${absM}` : ''}`;
    }

    // Relative to local
    const relativeStr = getRelativeToLocal(cityTz, localTz, date);

    return { timeStr, dateStr, gmtStr, relativeStr };
  } catch {
    return {
      timeStr: '--:--',
      dateStr: '',
      gmtStr: 'GMT',
      relativeStr: '',
    };
  }
}

// Detect user's local timezone
export function getLocalTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

// Get formatted local GMT string (e.g. GMT+5:30)
export function getLocalGmtString(localTz: string, date: Date = new Date()): string {
  try {
    const offsetFormatter = new Intl.DateTimeFormat('en-US', {
      timeZone: localTz,
      timeZoneName: 'shortOffset',
    });
    const parts = offsetFormatter.formatToParts(date);
    const tzPart = parts.find((p) => p.type === 'timeZoneName');
    if (tzPart?.value) return tzPart.value;
  } catch {}

  const mins = getTimezoneOffsetMinutes(localTz, date);
  const sign = mins >= 0 ? '+' : '-';
  const absH = Math.floor(Math.abs(mins) / 60);
  const absM = Math.abs(mins) % 60;
  return `GMT${sign}${absH}${absM > 0 ? `:${absM}` : ''}`;
}
