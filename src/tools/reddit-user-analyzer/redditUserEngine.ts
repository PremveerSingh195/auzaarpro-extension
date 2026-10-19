import {
  RedditUserProfile,
  RedditUserAction,
  SubredditActivity,
  RedditUserAnalysis,
} from './types';

// In-memory cache with 10-minute TTL
const memoryCache = new Map<string, { data: RedditUserAnalysis; timestamp: number }>();
const CACHE_TTL_MS = 10 * 60 * 1000;

/**
 * Clears the user analysis cache (or specific user if provided)
 */
export function clearUserCache(username?: string): void {
  if (username) {
    const clean = cleanUsername(username).toLowerCase();
    memoryCache.delete(clean);
  } else {
    memoryCache.clear();
  }
}

/**
 * Validates Reddit username (3-20 alphanumeric characters, underscores, hyphens)
 */
export function isValidUsername(name: string): boolean {
  if (!name || typeof name !== 'string') return false;
  return /^[a-zA-Z0-9_-]{3,20}$/.test(name.trim());
}

/**
 * Extracts Reddit username from any valid Reddit profile URL
 * Handles variations:
 * - https://www.reddit.com/user/Ordinary-Stuff9826/
 * - https://www.reddit.com/u/Ordinary-Stuff9826/
 * - https://reddit.com/user/Ordinary-Stuff9826
 * - https://old.reddit.com/user/Ordinary-Stuff9826/comments?sort=top
 * - https://sh.reddit.com/u/Ordinary-Stuff9826/
 * - reddit.com/user/Ordinary-Stuff9826/
 */
export function extractUsernameFromUrl(rawUrl: string): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const normalizedUrl = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(normalizedUrl);

    // Hostname must be a reddit domain (reddit.com, www.reddit.com, old.reddit.com, sh.reddit.com, etc.)
    const isReddit = /^(?:[a-zA-Z0-9-]+\.)*reddit\.com$/i.test(parsed.hostname);
    if (!isReddit) return null;

    // Path must start with /user/{username} or /u/{username}
    const match = parsed.pathname.match(/^\/(?:user|u)\/([a-zA-Z0-9_-]+)/i);
    if (!match || !match[1]) return null;

    const user = match[1];
    return isValidUsername(user) ? user : null;
  } catch {
    const regexMatch = trimmed.match(/(?:reddit\.com)?\/(?:user|u)\/([a-zA-Z0-9_-]+)/i);
    if (regexMatch && regexMatch[1] && isValidUsername(regexMatch[1])) {
      return regexMatch[1];
    }
    return null;
  }
}

/**
 * Detects the Reddit username from the active browser tab/window location
 */
export function detectActiveTabRedditUsername(): string | null {
  if (typeof window === 'undefined' || !window.location?.href) return null;
  return extractUsernameFromUrl(window.location.href);
}

/**
 * Cleans user input to extract pure Reddit username
 * e.g. "u/spez" -> "spez", "https://reddit.com/user/Ordinary-Stuff9826/" -> "Ordinary-Stuff9826"
 */
export function cleanUsername(raw: string): string {
  if (!raw || typeof raw !== 'string') return '';
  const fromUrl = extractUsernameFromUrl(raw);
  if (fromUrl) return fromUrl;

  let cleaned = raw.trim();

  // Remove full Reddit domain if provided
  cleaned = cleaned.replace(/^https?:\/\/([a-zA-Z0-9-]+\.)*reddit\.com\//i, '');

  // Remove leading user/, /user/, u/, /u/
  cleaned = cleaned.replace(/^\/?(user|u)\//i, '');

  // Strip trailing slashes, query params, overview, comments, submitted paths
  cleaned = cleaned.replace(/[?#].*$/, '');
  cleaned = cleaned.replace(/\/.*$/, '');
  cleaned = cleaned.trim();

  return cleaned;
}

/**
 * Formats joined date matching Screenshot 2 (e.g. "joined 03/10/2026")
 */
export function formatJoinedDate(createdUtc: number): string {
  if (!createdUtc) return '—';
  const date = new Date(createdUtc * 1000);
  const mm = (date.getUTCMonth() + 1).toString().padStart(2, '0');
  const dd = date.getUTCDate().toString().padStart(2, '0');
  const yyyy = date.getUTCFullYear();
  return `${mm}/${dd}/${yyyy}`;
}

/**
 * Formats account age matching Screenshot 2 (e.g. "0 years old" or "3 years old")
 */
export function formatAccountAge(createdUtc: number, nowMs: number = Date.now()): string {
  if (!createdUtc) return '0 years old';
  const createdDate = new Date(createdUtc * 1000);
  const nowDate = new Date(nowMs);
  let years = nowDate.getUTCFullYear() - createdDate.getUTCFullYear();
  const m = nowDate.getUTCMonth() - createdDate.getUTCMonth();
  if (m < 0 || (m === 0 && nowDate.getUTCDate() < createdDate.getUTCDate())) {
    years--;
  }
  const y = Math.max(0, years);
  return `${y} ${y === 1 ? 'year' : 'years'} old`;
}

/**
 * Formats relative time for actions (e.g. "8h ago", "1d ago", "2d ago")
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
 * Calculates user activity cadence (actions per day) matching Screenshot 2 (e.g. "1.3 / day")
 */
export function calculateCadence(
  actions: RedditUserAction[],
  createdUtc: number,
  nowMs: number = Date.now()
): string {
  if (!actions || actions.length === 0) {
    return '0.0 / day';
  }

  // Find oldest action timestamp
  const timestamps = actions.map((a) => a.createdUtc * 1000).filter(Boolean);
  const oldestActionMs = timestamps.length > 0 ? Math.min(...timestamps) : createdUtc * 1000;

  // Compute active span in days (minimum 0.5 day to avoid division by zero)
  const spanMs = Math.max(12 * 3600 * 1000, nowMs - oldestActionMs);
  const spanDays = spanMs / (1000 * 60 * 60 * 24);

  const rate = actions.length / spanDays;
  return `${rate.toFixed(1)} / day`;
}

/**
 * Calculates average score across all retrieved actions, rounded to 1 decimal place
 * (e.g. "avg 37.7 score" matching Screenshot 2)
 */
export function calculateAvgScore(actions: RedditUserAction[]): number {
  if (!actions || actions.length === 0) return 0;
  const total = actions.reduce((sum, a) => sum + (a.score || 0), 0);
  return Math.round((total / actions.length) * 10) / 10;
}

/**
 * Calculates most active subreddits with action counts and bar fill percentages
 */
export function calculateSubredditDistribution(actions: RedditUserAction[]): SubredditActivity[] {
  if (!actions || actions.length === 0) return [];

  const counts = new Map<string, number>();
  actions.forEach((a) => {
    if (!a.subreddit) return;
    const sub = a.subreddit;
    counts.set(sub, (counts.get(sub) || 0) + 1);
  });

  const sorted = Array.from(counts.entries())
    .map(([name, count]) => ({
      name,
      prefixedName: `r/${name}`,
      count,
      percentage: 0,
    }))
    .sort((a, b) => b.count - a.count);

  if (sorted.length === 0) return [];

  const maxCount = sorted[0].count;
  return sorted.map((s) => ({
    ...s,
    percentage: Math.max(15, Math.round((s.count / maxCount) * 100)),
  }));
}

/**
 * Core Reddit API fetcher (routes through background script to bypass CSP/CORS)
 */
async function fetchRedditEndpoint(url: string, targetUser?: string): Promise<any> {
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
      if (response?.error) {
        throw new Error(response.error);
      }
    } catch (err: any) {
      if (err?.message && !err.message.includes('Could not establish connection')) {
        throw err;
      }
      // Fall through to direct fetch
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
      throw new Error(
        targetUser
          ? `Reddit user "u/${targetUser}" not found or account has been deleted.`
          : 'Reddit user not found or account has been deleted.'
      );
    }
    if (res.status === 403) {
      throw new Error(
        targetUser
          ? `Reddit profile "u/${targetUser}" is private, restricted, or suspended.`
          : 'Reddit profile is private, restricted, or suspended.'
      );
    }
    if (res.status === 429) {
      throw new Error('Reddit API rate limit reached. Please wait a moment.');
    }
    throw new Error(`Reddit request failed with status ${res.status}`);
  }

  return await res.json();
}

/**
 * Main analysis function: fetches user profile and overview activity
 */
export async function fetchRedditUserAnalysis(
  usernameInput: string,
  forceRefresh: boolean = false
): Promise<RedditUserAnalysis> {
  const clean = cleanUsername(usernameInput);
  if (!clean) {
    throw new Error('Please enter a valid Reddit username or profile URL.');
  }

  if (!isValidUsername(clean)) {
    throw new Error(`Invalid Reddit username "${clean}". Usernames must be 3-20 characters long.`);
  }

  const cacheKey = clean.toLowerCase();
  const cached = memoryCache.get(cacheKey);
  if (!forceRefresh && cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    if (cached.data.profile.username.toLowerCase() === cacheKey) {
      return cached.data;
    }
  }

  const aboutUrl = `https://www.reddit.com/user/${clean}/about.json`;
  const overviewUrl = `https://www.reddit.com/user/${clean}/overview.json?limit=50`;

  const [aboutData, overviewData] = await Promise.all([
    fetchRedditEndpoint(aboutUrl, clean),
    fetchRedditEndpoint(overviewUrl, clean).catch(() => ({ data: { children: [] } })),
  ]);

  if (!aboutData?.data) {
    throw new Error(`Could not retrieve profile data for u/${clean}.`);
  }

  const d = aboutData.data;

  // Verify that the returned profile data strictly matches requested user
  const returnedUsername = d.name || clean;
  if (returnedUsername.toLowerCase() !== clean.toLowerCase()) {
    throw new Error(
      `Profile data mismatch: requested "u/${clean}", but Reddit returned "u/${returnedUsername}".`
    );
  }

  // 1. Process Actions (posts and comments)
  const children = overviewData?.data?.children || [];
  const actions: RedditUserAction[] = children.map((c: any, idx: number) => {
    const item = c.data || {};
    const isComment = c.kind === 't1';

    let title = '';
    if (isComment) {
      title = item.body || item.link_title || 'Comment';
    } else {
      title = item.title || 'Untitled Post';
    }

    return {
      id: item.id || `action_${idx}`,
      kind: isComment ? 'comment' : 'post',
      title,
      bodyPreview: isComment ? item.body : item.selftext,
      subreddit: item.subreddit || 'reddit',
      prefixedSubreddit: item.subreddit_name_prefixed || `r/${item.subreddit || 'reddit'}`,
      score: typeof item.score === 'number' ? item.score : 0,
      numComments: typeof item.num_comments === 'number' ? item.num_comments : undefined,
      createdUtc: item.created_utc || Math.floor(Date.now() / 1000),
      timeAgo: calculateTimeAgo(item.created_utc),
      permalink: `https://www.reddit.com${item.permalink || `/user/${clean}`}`,
      url: item.url,
    };
  });

  // 2. Compute Profile Metrics
  const postKarma = typeof d.link_karma === 'number' ? d.link_karma : 0;
  const commentKarma = typeof d.comment_karma === 'number' ? d.comment_karma : 0;
  const totalKarma =
    typeof d.total_karma === 'number' ? d.total_karma : postKarma + commentKarma;

  const createdUtc = d.created_utc || Math.floor(Date.now() / 1000);
  const accountAgeFormatted = formatAccountAge(createdUtc);
  const joinedDateFormatted = formatJoinedDate(createdUtc);
  const cadenceFormatted = calculateCadence(actions, createdUtc);

  const profile: RedditUserProfile = {
    username: d.name || clean,
    prefixedUsername: `u/${d.name || clean}`,
    totalKarma,
    postKarma,
    commentKarma,
    createdUtc,
    accountAgeFormatted,
    joinedDateFormatted,
    avatarUrl: d.snoovatar_img || (d.icon_img ? d.icon_img.split('?')[0] : undefined),
    bio: d.subreddit?.public_description || undefined,
    isSuspended: Boolean(d.is_suspended),
    cadenceFormatted,
    profileUrl: `https://www.reddit.com/user/${clean}`,
  };

  // 3. Compute Aggregates
  const postCount = actions.filter((a) => a.kind === 'post').length;
  const commentCount = actions.filter((a) => a.kind === 'comment').length;
  const avgScore = calculateAvgScore(actions);
  const mostActiveSubreddits = calculateSubredditDistribution(actions);

  const analysis: RedditUserAnalysis = {
    profile,
    actions,
    totalActions: actions.length,
    postCount,
    commentCount,
    avgScore,
    mostActiveSubreddits,
    fetchedAt: Date.now(),
  };

  memoryCache.set(cacheKey, { data: analysis, timestamp: Date.now() });

  return analysis;
}
