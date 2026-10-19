export interface RedditUserProfile {
  username: string; // e.g. "choabblykool8"
  prefixedUsername: string; // e.g. "u/choabblykool8"
  totalKarma: number;
  postKarma: number;
  commentKarma: number;
  createdUtc: number;
  accountAgeFormatted: string; // e.g. "0 years old"
  joinedDateFormatted: string; // e.g. "03/10/2026"
  avatarUrl?: string;
  bio?: string;
  isSuspended: boolean;
  cadenceFormatted: string; // e.g. "1.3 / day"
  profileUrl: string; // https://www.reddit.com/user/...
}

export type RedditActionKind = 'post' | 'comment';

export interface RedditUserAction {
  id: string;
  kind: RedditActionKind;
  title: string;
  bodyPreview?: string;
  subreddit: string; // e.g. "Amsterdam"
  prefixedSubreddit: string; // e.g. "r/Amsterdam"
  score: number;
  numComments?: number;
  createdUtc: number;
  timeAgo: string; // e.g. "8h ago"
  permalink: string; // https://www.reddit.com/...
  url?: string;
}

export interface SubredditActivity {
  name: string; // e.g. "Amsterdam"
  prefixedName: string; // e.g. "r/Amsterdam"
  count: number;
  percentage: number; // 0..100
}

export interface RedditUserAnalysis {
  profile: RedditUserProfile;
  actions: RedditUserAction[];
  totalActions: number;
  postCount: number;
  commentCount: number;
  avgScore: number;
  mostActiveSubreddits: SubredditActivity[];
  fetchedAt: number;
}
