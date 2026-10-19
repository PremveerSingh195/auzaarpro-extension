export interface SubredditInfo {
  name: string; // e.g. "delhi"
  prefixedName: string; // e.g. "r/delhi"
  title: string; // e.g. "r/Delhi"
  publicDescription: string;
  subscribers: number;
  activeUsers: number | null; // may be null/hidden by Reddit
  createdUtc: number;
  ageFormatted: string; // e.g. "17 yrs"
  iconUrl?: string;
  bannerUrl?: string;
  isNsfw: boolean;
  subredditType: 'public' | 'restricted' | 'private' | string;
  url: string; // https://reddit.com/r/...
}

export interface SubredditRule {
  number: number;
  title: string;
  description: string;
  violationReason?: string;
}

export interface SubredditPost {
  id: string;
  rank: number;
  title: string;
  author: string;
  score: number;
  numComments: number;
  createdUtc: number;
  timeAgo: string; // e.g. "6d ago"
  flairText?: string;
  url: string;
  permalink: string; // https://reddit.com/...
  isSelf: boolean;
}

export interface HourlySlot {
  hour: number; // 0..23
  count: number;
  scoreTotal: number;
  level: number; // 0..3 (for color intensity)
}

export interface HeatmapData {
  peakDayName: string; // e.g. "Mon"
  peakHour: number; // e.g. 18
  peakHourFormatted: string; // e.g. "18:00"
  peakSummaryLabel: string; // e.g. "Mon 18:00 peak · local time"
  grid: number[][]; // 7 days (0=Mon..6=Sun) x 24 hours (0..23), values 0..3
  todayDayIndex: number; // 0..6
  todaySlots: HourlySlot[];
  todayPeakStart: number;
  todayPeakEnd: number;
  todayPeakLabel: string; // e.g. "Peak window today 16:00 - 19:00"
  peakStatusBadge: string; // e.g. "Peak window starts in 2 hours"
}

export interface SubredditInsightsData {
  info: SubredditInfo;
  rules: SubredditRule[];
  topPosts: SubredditPost[];
  heatmap: HeatmapData;
  avgPostScore: number;
  avgPostComments: number;
  topTopics: { topic: string; count: number }[];
  fetchedAt: number;
}
