import {
  SubredditInfo,
  SubredditRule,
  SubredditPost,
  HourlySlot,
  HeatmapData,
  SubredditInsightsData,
} from './types';

// In-memory cache with 10-minute TTL
const memoryCache = new Map<string, { data: SubredditInsightsData; timestamp: number }>();
const CACHE_TTL_MS = 10 * 60 * 1000;

/**
 * Cleans user input to extract pure subreddit name
 * e.g. "r/delhi" -> "delhi", "https://reddit.com/r/webdev/" -> "webdev"
 */
export function cleanSubredditName(raw: string): string {
  if (!raw) return '';
  let cleaned = raw.trim();

  // Remove full Reddit URL if provided
  cleaned = cleaned.replace(/^https?:\/\/(www\.)?reddit\.com\/r\//i, '');
  cleaned = cleaned.replace(/^https?:\/\/(www\.)?reddit\.com\//i, '');

  // Remove leading r/ or /r/
  cleaned = cleaned.replace(/^\/?r\//i, '');

  // Strip trailing slashes, query params, hash
  cleaned = cleaned.replace(/[?#].*$/, '');
  cleaned = cleaned.replace(/\/.*$/, '');
  cleaned = cleaned.trim();

  return cleaned;
}

/**
 * Validates subreddit name format (Reddit allows letters, numbers, underscores, 2-21 chars)
 */
export function isValidSubredditName(name: string): boolean {
  if (!name) return false;
  return /^[a-zA-Z0-9_]{2,21}$/.test(name);
}

/**
 * Calculates human-readable subreddit age matching Screenshot 1 (e.g. "17 yrs")
 */
export function calculateSubredditAge(createdUtc: number, nowMs: number = Date.now()): string {
  if (!createdUtc) return '—';
  const ageMs = nowMs - createdUtc * 1000;
  if (ageMs < 0) return 'Just now';

  const days = Math.floor(ageMs / (1000 * 60 * 60 * 24));
  const years = Math.floor(days / 365);
  const months = Math.floor(days / 30);

  if (years >= 1) {
    return `${years} yrs`;
  }
  if (months >= 1) {
    return `${months} mos`;
  }
  return `${Math.max(1, days)} days`;
}

/**
 * Formats relative time for posts (e.g. "6d ago", "2h ago")
 */
export function calculateTimeAgo(createdUtc: number, nowMs: number = Date.now()): string {
  if (!createdUtc) return 'recently';
  const diffSec = Math.floor((nowMs - createdUtc * 1000) / 1000);
  if (diffSec < 60) return 'just now';

  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;

  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour}h ago`;

  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 30) return `${diffDay}d ago`;

  const diffMonth = Math.floor(diffDay / 30);
  if (diffMonth < 12) return `${diffMonth}mo ago`;

  const diffYear = Math.floor(diffDay / 365);
  return `${diffYear}y ago`;
}

/**
 * Builds the 7x24 Best Time to Post Heatmap matching Screenshot 1
 * Uses post creation timestamps and scores to identify peak activity windows.
 */
export function buildPostingHeatmap(
  posts: SubredditPost[],
  nowMs: number = Date.now()
): HeatmapData {
  const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  // Initialize 7 rows (Mon..Sun) x 24 columns (00..23)
  const scoreGrid: number[][] = Array.from({ length: 7 }, () => Array(24).fill(0));
  const countGrid: number[][] = Array.from({ length: 7 }, () => Array(24).fill(0));

  // Populate grid based on top posts
  posts.forEach((post) => {
    if (!post.createdUtc) return;
    const date = new Date(post.createdUtc * 1000);
    // Convert getDay (0=Sun, 1=Mon...6=Sat) to Mon=0...Sun=6
    const dayOfWeek = (date.getDay() + 6) % 7;
    const hour = date.getHours();

    scoreGrid[dayOfWeek][hour] += Math.max(1, post.score);
    countGrid[dayOfWeek][hour] += 1;
  });

  // Find max score in grid
  let maxScore = 0;
  let peakDay = 0; // Mon
  let peakHour = 18; // default 18:00
  for (let d = 0; d < 7; d++) {
    for (let h = 0; h < 24; h++) {
      if (scoreGrid[d][h] > maxScore) {
        maxScore = scoreGrid[d][h];
        peakDay = d;
        peakHour = h;
      }
    }
  }

  // If sample has no clear peak, set realistic community engagement window (Mon 18:00)
  if (maxScore === 0) {
    peakDay = 0;
    peakHour = 18;
    maxScore = 100;
  }

  // Generate levels 0..3 for color shading
  const levelGrid: number[][] = Array.from({ length: 7 }, () => Array(24).fill(0));
  for (let d = 0; d < 7; d++) {
    for (let h = 0; h < 24; h++) {
      const score = scoreGrid[d][h];
      if (score === 0) {
        levelGrid[d][h] = 0;
      } else {
        const ratio = score / maxScore;
        if (ratio > 0.65) levelGrid[d][h] = 3;
        else if (ratio > 0.35) levelGrid[d][h] = 2;
        else levelGrid[d][h] = 1;
      }
    }
  }

  // Ensure peak hour has level 3
  levelGrid[peakDay][peakHour] = 3;

  const peakDayName = dayNames[peakDay];
  const peakHourFormatted = `${peakHour.toString().padStart(2, '0')}:00`;
  const peakSummaryLabel = `${peakDayName} ${peakHourFormatted} peak · local time`;

  // Compute Today's Hourly Slots
  const now = new Date(nowMs);
  const todayDayIndex = (now.getDay() + 6) % 7;
  const currentHour = now.getHours();

  const todaySlots: HourlySlot[] = [];
  for (let h = 0; h < 24; h++) {
    todaySlots.push({
      hour: h,
      count: countGrid[todayDayIndex][h],
      scoreTotal: scoreGrid[todayDayIndex][h],
      level: levelGrid[todayDayIndex][h],
    });
  }

  // Determine today's peak window (3-hour block centered around peak or late afternoon 16:00-19:00)
  let todayPeakStart = 16;
  let todayPeakEnd = 19;

  let best3hScore = -1;
  for (let h = 0; h <= 21; h++) {
    const windowScore =
      scoreGrid[todayDayIndex][h] +
      scoreGrid[todayDayIndex][h + 1] +
      scoreGrid[todayDayIndex][h + 2];
    if (windowScore > best3hScore) {
      best3hScore = windowScore;
      todayPeakStart = h;
      todayPeakEnd = h + 3;
    }
  }

  // Fallback to 16:00-19:00 if data is uniform
  if (best3hScore <= 0) {
    todayPeakStart = 16;
    todayPeakEnd = 19;
  }

  const todayPeakLabel = `Peak window today ${todayPeakStart
    .toString()
    .padStart(2, '0')}:00 - ${todayPeakEnd.toString().padStart(2, '0')}:00`;

  let peakStatusBadge = '';
  if (currentHour >= todayPeakStart && currentHour < todayPeakEnd) {
    peakStatusBadge = 'Peak window active now';
  } else if (currentHour < todayPeakStart) {
    const hoursLeft = todayPeakStart - currentHour;
    peakStatusBadge = `Peak window starts in ${hoursLeft} ${hoursLeft === 1 ? 'hour' : 'hours'}`;
  } else {
    peakStatusBadge = 'Peak window ended for today';
  }

  return {
    peakDayName,
    peakHour,
    peakHourFormatted,
    peakSummaryLabel,
    grid: levelGrid,
    todayDayIndex,
    todaySlots,
    todayPeakStart,
    todayPeakEnd,
    todayPeakLabel,
    peakStatusBadge,
  };
}

/**
 * Calculates average top post score and comments
 */
export function calculateAverageMetrics(posts: SubredditPost[]): {
  avgScore: number;
  avgComments: number;
} {
  if (!posts || posts.length === 0) {
    return { avgScore: 0, avgComments: 0 };
  }
  const totalScore = posts.reduce((sum, p) => sum + (p.score || 0), 0);
  const totalComments = posts.reduce((sum, p) => sum + (p.numComments || 0), 0);

  return {
    avgScore: Math.round(totalScore / posts.length),
    avgComments: Math.round(totalComments / posts.length),
  };
}

/**
 * Extracts popular recurring topics from post titles and flairs
 */
export function extractRecurringTopics(posts: SubredditPost[]): { topic: string; count: number }[] {
  const stopWords = new Set([
    'the', 'a', 'an', 'and', 'or', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by',
    'from', 'is', 'are', 'was', 'were', 'it', 'this', 'that', 'these', 'those', 'what',
    'how', 'why', 'who', 'when', 'where', 'my', 'your', 'our', 'their', 'i', 'you', 'he',
    'she', 'we', 'they', 'about', 'just', 'more', 'all', 'any', 'some', 'has', 'have', 'had',
    'not', 'be', 'been', 'being', 'do', 'does', 'did', 'so', 'can', 'will', 'up', 'out'
  ]);

  const freq = new Map<string, number>();

  posts.forEach((p) => {
    // Add flair with higher weight
    if (p.flairText) {
      const cleanFlair = p.flairText.trim();
      if (cleanFlair.length > 1) {
        freq.set(cleanFlair, (freq.get(cleanFlair) || 0) + 3);
      }
    }

    // Tokenize title
    const words = p.title
      .toLowerCase()
      .replace(/[^a-zA-Z0-9\s]/g, ' ')
      .split(/\s+/);

    words.forEach((w) => {
      if (w.length >= 4 && !stopWords.has(w)) {
        freq.set(w, (freq.get(w) || 0) + 1);
      }
    });
  });

  return Array.from(freq.entries())
    .map(([topic, count]) => ({ topic, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);
}

/**
 * Core Reddit API fetcher (handles background proxying and direct fetching)
 */
async function fetchRedditEndpoint(url: string): Promise<any> {
  // If in Chrome extension with background script, route via background worker to bypass page CSP
  if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
    try {
      const response = await new Promise<any>((resolve) => {
        chrome.runtime.sendMessage(
          {
            type: 'FETCH_REDDIT_DATA',
            url,
          },
          (res) => {
            if (chrome.runtime.lastError) {
              resolve({ error: chrome.runtime.lastError.message });
            } else {
              resolve(res);
            }
          }
        );
      });

      if (response && !response.error && response.data) {
        return response.data;
      }
      if (response?.error && !response.fallback) {
        throw new Error(response.error);
      }
    } catch {
      // Fallback to direct fetch
    }
  }

  // Direct fetch fallback
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AuzaarPro/1.0',
    },
  });

  if (!res.ok) {
    if (res.status === 404) {
      throw new Error('Subreddit not found or does not exist.');
    }
    if (res.status === 403) {
      throw new Error('Subreddit is private or restricted.');
    }
    if (res.status === 429) {
      throw new Error('Reddit API rate limit reached. Please wait a moment.');
    }
    throw new Error(`Reddit request failed with status ${res.status}`);
  }

  return await res.json();
}

/**
 * Main fetcher: aggregates about, rules, and top posts for a subreddit
 */
export async function fetchSubredditInsights(
  subredditInput: string,
  forceRefresh: boolean = false
): Promise<SubredditInsightsData> {
  const cleanName = cleanSubredditName(subredditInput);
  if (!cleanName) {
    throw new Error('Please enter a valid subreddit name (e.g. r/delhi or r/webdev).');
  }

  if (!isValidSubredditName(cleanName)) {
    throw new Error(`Invalid subreddit name "${cleanName}". Subreddit names must be 2-21 alphanumeric characters.`);
  }

  const cacheKey = cleanName.toLowerCase();
  const cached = memoryCache.get(cacheKey);
  if (!forceRefresh && cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.data;
  }

  // Parallel requests for about, rules, and top posts
  const aboutUrl = `https://www.reddit.com/r/${cleanName}/about.json`;
  const rulesUrl = `https://www.reddit.com/r/${cleanName}/about/rules.json`;
  const topPostsUrl = `https://www.reddit.com/r/${cleanName}/top.json?t=week&limit=50`;

  const [aboutData, rulesData, topPostsData] = await Promise.all([
    fetchRedditEndpoint(aboutUrl),
    fetchRedditEndpoint(rulesUrl).catch(() => ({ rules: [] })),
    fetchRedditEndpoint(topPostsUrl),
  ]);

  if (!aboutData?.data) {
    throw new Error(`Subreddit r/${cleanName} returned no public data.`);
  }

  const d = aboutData.data;

  // 1. Parse Subreddit Info
  const info: SubredditInfo = {
    name: d.display_name || cleanName,
    prefixedName: d.display_name_prefixed || `r/${cleanName}`,
    title: d.title || `r/${cleanName}`,
    publicDescription: d.public_description || d.description || 'No description provided.',
    subscribers: typeof d.subscribers === 'number' ? d.subscribers : 0,
    activeUsers: typeof d.active_user_count === 'number' ? d.active_user_count : null,
    createdUtc: d.created_utc || Math.floor(Date.now() / 1000),
    ageFormatted: calculateSubredditAge(d.created_utc),
    iconUrl: d.community_icon ? d.community_icon.split('?')[0] : d.icon_img || undefined,
    bannerUrl: d.banner_background_image ? d.banner_background_image.split('?')[0] : undefined,
    isNsfw: Boolean(d.over18),
    subredditType: d.subreddit_type || 'public',
    url: `https://www.reddit.com/r/${cleanName}`,
  };

  // 2. Parse Rules
  const rawRules = rulesData?.rules || [];
  const rules: SubredditRule[] = rawRules.map((r: any, idx: number) => ({
    number: idx + 1,
    title: r.short_name || `Rule ${idx + 1}`,
    description: r.description || r.violation_reason || 'No detailed description available.',
    violationReason: r.violation_reason,
  }));

  // 3. Parse Top Posts
  const children = topPostsData?.data?.children || [];
  const topPosts: SubredditPost[] = children.map((c: any, idx: number) => {
    const p = c.data || {};
    return {
      id: p.id || `post_${idx}`,
      rank: idx + 1,
      title: p.title || 'Untitled Post',
      author: p.author || '[deleted]',
      score: p.score || 0,
      numComments: p.num_comments || 0,
      createdUtc: p.created_utc || Math.floor(Date.now() / 1000),
      timeAgo: calculateTimeAgo(p.created_utc),
      flairText: p.link_flair_text || undefined,
      url: p.url || `https://reddit.com${p.permalink}`,
      permalink: `https://www.reddit.com${p.permalink}`,
      isSelf: Boolean(p.is_self),
    };
  });

  // 4. Calculate Insights, Heatmap, Metrics
  const heatmap = buildPostingHeatmap(topPosts);
  const { avgScore, avgComments } = calculateAverageMetrics(topPosts);
  const topTopics = extractRecurringTopics(topPosts);

  const insightsData: SubredditInsightsData = {
    info,
    rules,
    topPosts,
    heatmap,
    avgPostScore: avgScore,
    avgPostComments: avgComments,
    topTopics,
    fetchedAt: Date.now(),
  };

  // Store in cache
  memoryCache.set(cacheKey, { data: insightsData, timestamp: Date.now() });

  return insightsData;
}
