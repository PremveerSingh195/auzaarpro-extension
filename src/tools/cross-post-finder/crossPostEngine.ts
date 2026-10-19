import {
  TimeFilter,
  SortFilter,
  CrossPostItem,
  SubredditCrossPostGroup,
  OriginalRedditPost,
  CrossPostSearchResult,
} from './types';

// In-memory cache with 10-minute TTL
const cache = new Map<string, { data: CrossPostSearchResult; timestamp: number }>();
const CACHE_TTL_MS = 10 * 60 * 1000;

export function clearCrossPostCache(key?: string): void {
  if (key) {
    cache.delete(key.toLowerCase());
  } else {
    cache.clear();
  }
}

/**
 * Formats a number with comma separators (e.g. 18,320)
 */
export function formatNumber(num: number): string {
  if (typeof num !== 'number' || isNaN(num)) return '0';
  return num.toLocaleString('en-US');
}

/**
 * Formats relative time (e.g. "11d ago", "22d ago", "8h ago")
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
  if (diffDay < 365) return `${diffDay}d ago`;

  const diffYear = Math.floor(diffDay / 365);
  return `${diffYear}y ago`;
}

/**
 * Maps UI time filter ('7d', '30d', '1y') to Reddit API time parameter ('week', 'month', 'year')
 */
export function mapTimeFilterToReddit(filter: TimeFilter): string {
  switch (filter) {
    case '7d':
      return 'week';
    case '1y':
      return 'year';
    case '30d':
    default:
      return 'month';
  }
}

/**
 * Extracts Reddit post details (subreddit and post ID) from a URL or text
 */
export function extractRedditPostDetails(rawUrl: string): { subreddit?: string; postId?: string } | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const normalizedUrl = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(normalizedUrl);
    const isReddit = /^(?:[a-zA-Z0-9-]+\.)*reddit\.com$/i.test(parsed.hostname) || parsed.hostname === 'redd.it';
    if (!isReddit) return null;

    // Handle redd.it shortlink: https://redd.it/abc123
    if (parsed.hostname === 'redd.it') {
      const match = parsed.pathname.match(/^\/([a-zA-Z0-9_-]+)/);
      if (match && match[1]) {
        return { postId: match[1] };
      }
    }

    // Standard /r/{subreddit}/comments/{postId}/...
    const postMatch = parsed.pathname.match(/^\/r\/([a-zA-Z0-9_]+)\/comments\/([a-zA-Z0-9_]+)/i);
    if (postMatch && postMatch[1] && postMatch[2]) {
      return {
        subreddit: postMatch[1],
        postId: postMatch[2],
      };
    }

    // Direct /comments/{postId}
    const directMatch = parsed.pathname.match(/^\/comments\/([a-zA-Z0-9_]+)/i);
    if (directMatch && directMatch[1]) {
      return { postId: directMatch[1] };
    }

    return null;
  } catch {
    const fallbackMatch = trimmed.match(/(?:reddit\.com)?\/r\/([a-zA-Z0-9_]+)\/comments\/([a-zA-Z0-9_]+)/i);
    if (fallbackMatch && fallbackMatch[1] && fallbackMatch[2]) {
      return { subreddit: fallbackMatch[1], postId: fallbackMatch[2] };
    }
    return null;
  }
}

/**
 * Detects if the current active tab is viewing a Reddit post
 */
export function detectActiveTabRedditPost(): { subreddit?: string; postId?: string; url: string } | null {
  if (typeof window === 'undefined' || !window.location?.href) return null;
  const postInfo = extractRedditPostDetails(window.location.href);
  if (postInfo) {
    return {
      ...postInfo,
      url: window.location.href,
    };
  }
  return null;
}

/**
 * Reddit API fetcher (routes through background service worker to avoid CORS)
 */
async function fetchRedditEndpoint(url: string): Promise<any> {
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
      throw new Error('Reddit post or content not found.');
    }
    if (res.status === 403) {
      throw new Error('Reddit community or post is private or restricted.');
    }
    if (res.status === 429) {
      throw new Error('Reddit API rate limit reached. Please wait a moment.');
    }
    throw new Error(`Reddit API request failed with status ${res.status}`);
  }

  return await res.json();
}

/**
 * Normalizes a Reddit post item from API JSON
 */
function normalizePostItem(item: any, isConfirmed: boolean = false): CrossPostItem {
  const d = item.data || item || {};
  const score = typeof d.score === 'number' ? d.score : 0;
  const createdUtc = typeof d.created_utc === 'number' ? d.created_utc : Math.floor(Date.now() / 1000);
  const subreddit = d.subreddit || 'reddit';

  let thumbnail = d.thumbnail;
  if (!thumbnail || thumbnail === 'self' || thumbnail === 'default' || thumbnail === 'nsfw') {
    thumbnail = undefined;
  }

  return {
    id: d.id || `post_${Math.random().toString(36).substring(2, 9)}`,
    title: d.title || 'Untitled Reddit Post',
    subreddit,
    prefixedSubreddit: d.subreddit_name_prefixed || `r/${subreddit}`,
    score,
    formattedScore: `↑${formatNumber(score)}`,
    numComments: typeof d.num_comments === 'number' ? d.num_comments : 0,
    author: d.author || '[deleted]',
    createdUtc,
    timeAgo: calculateTimeAgo(createdUtc),
    permalink: `https://www.reddit.com${d.permalink || ''}`,
    url: d.url || (d.permalink ? `https://www.reddit.com${d.permalink}` : ''),
    thumbnail,
    isConfirmedCrosspost: isConfirmed,
  };
}

/**
 * Groups and sorts matching posts into Subreddit cards matching Screenshot 1
 */
export function groupPostsBySubreddit(
  posts: CrossPostItem[],
  sortFilter: SortFilter
): SubredditCrossPostGroup[] {
  const map = new Map<string, CrossPostItem[]>();

  for (const post of posts) {
    const subKey = post.subreddit.toLowerCase();
    const existing = map.get(subKey) || [];
    existing.push(post);
    map.set(subKey, existing);
  }

  const groups: SubredditCrossPostGroup[] = [];

  map.forEach((subPosts, _subKey) => {
    // Sort posts inside the subreddit by score descending
    subPosts.sort((a, b) => b.score - a.score);

    const first = subPosts[0];
    const totalScore = subPosts.reduce((acc, p) => acc + p.score, 0);
    const totalPosts = subPosts.length;
    const avgScore = totalPosts > 0 ? Math.round(totalScore / totalPosts) : 0;
    const lastActiveUtc = Math.max(...subPosts.map((p) => p.createdUtc));

    groups.push({
      rank: 0,
      subreddit: first.subreddit,
      prefixedSubreddit: first.prefixedSubreddit,
      totalScore,
      formattedTotalScore: `${formatNumber(totalScore)} total`,
      totalPosts,
      avgScore,
      formattedAvgScore: `avg ${avgScore}`,
      lastActiveUtc,
      lastActiveTimeAgo: `last ${calculateTimeAgo(lastActiveUtc)}`,
      posts: subPosts,
      submitUrl: `https://www.reddit.com/r/${first.subreddit}/submit`,
      subredditUrl: `https://www.reddit.com/r/${first.subreddit}`,
    });
  });

  // Sort groups based on user sort selection
  groups.sort((a, b) => {
    switch (sortFilter) {
      case 'top_score': {
        const maxScoreA = Math.max(...a.posts.map((p) => p.score));
        const maxScoreB = Math.max(...b.posts.map((p) => p.score));
        if (maxScoreB !== maxScoreA) return maxScoreB - maxScoreA;
        return b.totalScore - a.totalScore;
      }
      case 'avg_score': {
        if (b.avgScore !== a.avgScore) return b.avgScore - a.avgScore;
        return b.totalScore - a.totalScore;
      }
      case 'most_posts': {
        if (b.totalPosts !== a.totalPosts) return b.totalPosts - a.totalPosts;
        return b.totalScore - a.totalScore;
      }
      case 'most_recent': {
        return b.lastActiveUtc - a.lastActiveUtc;
      }
      default:
        return b.totalScore - a.totalScore;
    }
  });

  // Assign 1-indexed ranks (#1, #2, #3...)
  return groups.map((g, idx) => ({
    ...g,
    rank: idx + 1,
  }));
}

/**
 * Main cross-post search function
 */
export async function searchCrossPosts(
  rawQuery: string,
  timeFilter: TimeFilter = '30d',
  sortFilter: SortFilter = 'most_posts',
  forceRefresh: boolean = false
): Promise<CrossPostSearchResult> {
  const query = rawQuery.trim();
  if (!query) {
    throw new Error('Please enter a search topic, keyword, or Reddit post URL.');
  }

  const cacheKey = `${query.toLowerCase()}_${timeFilter}_${sortFilter}`;
  if (!forceRefresh) {
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      return cached.data;
    }
  }

  const redditTime = mapTimeFilterToReddit(timeFilter);
  const postDetails = extractRedditPostDetails(query);

  let originalPost: OriginalRedditPost | undefined;
  const collectedPosts: CrossPostItem[] = [];
  const seenIds = new Set<string>();

  if (postDetails?.postId) {
    // 1. Fetch the original post information
    try {
      const postUrl = `https://www.reddit.com/comments/${postDetails.postId}.json`;
      const postJson = await fetchRedditEndpoint(postUrl);

      if (Array.isArray(postJson) && postJson[0]?.data?.children?.[0]?.data) {
        const origData = postJson[0].data.children[0].data;
        originalPost = {
          id: origData.id,
          title: origData.title || '',
          subreddit: origData.subreddit || '',
          prefixedSubreddit: origData.subreddit_name_prefixed || `r/${origData.subreddit}`,
          author: origData.author || '',
          score: origData.score || 0,
          numComments: origData.num_comments || 0,
          createdUtc: origData.created_utc || Math.floor(Date.now() / 1000),
          timeAgo: calculateTimeAgo(origData.created_utc),
          permalink: `https://www.reddit.com${origData.permalink || ''}`,
          url: origData.url || '',
        };

        // If the post has native cross-post parents:
        if (Array.isArray(origData.crosspost_parent_list)) {
          for (const parent of origData.crosspost_parent_list) {
            const item = normalizePostItem(parent, true);
            if (!seenIds.has(item.id)) {
              seenIds.add(item.id);
              collectedPosts.push(item);
            }
          }
        }
      }
    } catch {
      // Continue to search duplicates/keywords if original post fetch failed
    }

    // 2. Fetch official Reddit duplicates (explicit cross-posts)
    try {
      const dupUrl = `https://www.reddit.com/duplicates/${postDetails.postId}.json?limit=50`;
      const dupJson = await fetchRedditEndpoint(dupUrl);

      if (Array.isArray(dupJson) && dupJson[1]?.data?.children) {
        for (const child of dupJson[1].data.children) {
          const item = normalizePostItem(child, true);
          if (!seenIds.has(item.id)) {
            seenIds.add(item.id);
            collectedPosts.push(item);
          }
        }
      }
    } catch {
      // Duplicates endpoint may be empty or unavailable for some posts
    }

    // 3. Search for broader cross-posts using title or keywords
    const searchQuery = originalPost?.title || postDetails.postId;
    try {
      const searchUrl = `https://www.reddit.com/search.json?q=${encodeURIComponent(
        searchQuery
      )}&sort=top&t=${redditTime}&limit=100`;
      const searchJson = await fetchRedditEndpoint(searchUrl);

      if (searchJson?.data?.children) {
        for (const child of searchJson.data.children) {
          const item = normalizePostItem(child, false);
          if (!seenIds.has(item.id)) {
            seenIds.add(item.id);
            collectedPosts.push(item);
          }
        }
      }
    } catch {
      // Continue with collected posts
    }
  } else {
    // Standard keyword / topic search (e.g. "client" in Screenshot 1)
    const searchUrl = `https://www.reddit.com/search.json?q=${encodeURIComponent(
      query
    )}&sort=top&t=${redditTime}&limit=100`;
    const searchJson = await fetchRedditEndpoint(searchUrl);

    if (searchJson?.data?.children) {
      for (const child of searchJson.data.children) {
        const item = normalizePostItem(child, false);
        if (!seenIds.has(item.id)) {
          seenIds.add(item.id);
          collectedPosts.push(item);
        }
      }
    }
  }

  // Group into subreddit cards and sort
  const subreddits = groupPostsBySubreddit(collectedPosts, sortFilter);

  const result: CrossPostSearchResult = {
    query,
    originalPost,
    totalSubreddits: subreddits.length,
    totalMatchingPosts: collectedPosts.length,
    subreddits,
    timeFilter,
    sortFilter,
    fetchedAt: Date.now(),
  };

  cache.set(cacheKey, { data: result, timestamp: Date.now() });

  return result;
}
