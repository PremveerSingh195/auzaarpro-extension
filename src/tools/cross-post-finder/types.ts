export type TimeFilter = '7d' | '30d' | '1y';
export type SortFilter = 'top_score' | 'avg_score' | 'most_posts' | 'most_recent';

export interface CrossPostItem {
  id: string;
  title: string;
  subreddit: string;
  prefixedSubreddit: string;
  score: number;
  formattedScore: string;
  numComments?: number;
  author: string;
  createdUtc: number;
  timeAgo: string;
  permalink: string;
  url: string;
  thumbnail?: string;
  isConfirmedCrosspost?: boolean;
}

export interface SubredditCrossPostGroup {
  rank: number;
  subreddit: string;
  prefixedSubreddit: string;
  totalScore: number;
  formattedTotalScore: string;
  totalPosts: number;
  avgScore: number;
  formattedAvgScore: string;
  lastActiveUtc: number;
  lastActiveTimeAgo: string;
  posts: CrossPostItem[];
  submitUrl: string;
  subredditUrl: string;
}

export interface OriginalRedditPost {
  id: string;
  title: string;
  subreddit: string;
  prefixedSubreddit: string;
  author: string;
  score: number;
  numComments: number;
  createdUtc: number;
  timeAgo: string;
  permalink: string;
  url: string;
}

export interface CrossPostSearchResult {
  query: string;
  originalPost?: OriginalRedditPost;
  totalSubreddits: number;
  totalMatchingPosts: number;
  subreddits: SubredditCrossPostGroup[];
  timeFilter: TimeFilter;
  sortFilter: SortFilter;
  fetchedAt: number;
}
