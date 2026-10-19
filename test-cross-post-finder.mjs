import assert from 'node:assert/strict';
import { TOOLBOX_TOOLS } from './src/tools/registry.ts';
import {
  extractRedditPostDetails,
  formatNumber,
  calculateTimeAgo,
  mapTimeFilterToReddit,
  groupPostsBySubreddit,
  clearCrossPostCache,
} from './src/tools/cross-post-finder/crossPostEngine.ts';

console.log('🧪 Starting Cross-Post Finder Unit Tests...\n');

// ==========================================
// 1. Tool Registration & Metadata
// ==========================================
console.log('--- 1. Tool Registration & Metadata ---');

const toolDef = TOOLBOX_TOOLS.find((t) => t.id === 'cross-post-finder');
assert.ok(toolDef, 'cross-post-finder must be registered in TOOLBOX_TOOLS');
assert.equal(toolDef.name, 'Cross-Post Finder');
assert.equal(
  toolDef.description,
  'Find subs where similar content has scored well',
  'Description must match Screenshot 3'
);
assert.equal(toolDef.accentColor, '#c084fc');
assert.equal(toolDef.status, 'active');
console.log('  ✓ cross-post-finder is registered in TOOLBOX_TOOLS with exact screenshot metadata');

// ==========================================
// 2. Reddit Post URL & ID Parsing
// ==========================================
console.log('\n--- 2. Post URL & ID Extraction ---');

const standardUrl = 'https://www.reddit.com/r/technology/comments/18abc99/open_ai_announces_new_model/';
const extracted1 = extractRedditPostDetails(standardUrl);
assert.deepEqual(extracted1, { subreddit: 'technology', postId: '18abc99' });

const noSlugUrl = 'https://reddit.com/r/AskReddit/comments/123456/';
const extracted2 = extractRedditPostDetails(noSlugUrl);
assert.deepEqual(extracted2, { subreddit: 'AskReddit', postId: '123456' });

const shortLink = 'https://redd.it/18abc99';
const extracted3 = extractRedditPostDetails(shortLink);
assert.deepEqual(extracted3, { postId: '18abc99' });

const directComments = 'https://www.reddit.com/comments/xyz789';
const extracted4 = extractRedditPostDetails(directComments);
assert.deepEqual(extracted4, { postId: 'xyz789' });

// Query search / non-URL inputs return null
assert.equal(extractRedditPostDetails('client'), null);
assert.equal(extractRedditPostDetails('https://google.com/search?q=reddit'), null);
assert.equal(extractRedditPostDetails(''), null);
console.log('  ✓ Reddit post URLs and shortlinks parsed accurately');

// ==========================================
// 3. Number & Score Formatting
// ==========================================
console.log('\n--- 3. Number Formatting ---');

assert.equal(formatNumber(18320), '18,320', 'Matches Screenshot 1: 18,320 total');
assert.equal(formatNumber(15332), '15,332', 'Matches Screenshot 1: 15,332 total');
assert.equal(formatNumber(60773), '60,773', 'Matches Screenshot 1: 60,773 total');
assert.equal(formatNumber(0), '0');
console.log('  ✓ Number formatting matches Screenshot 1 with comma grouping');

// ==========================================
// 4. Time Filter to Reddit API Mapping
// ==========================================
console.log('\n--- 4. Time Filter Mapping ---');

assert.equal(mapTimeFilterToReddit('7d'), 'week');
assert.equal(mapTimeFilterToReddit('30d'), 'month');
assert.equal(mapTimeFilterToReddit('1y'), 'year');
console.log('  ✓ UI time filters map correctly to Reddit search time parameters');

// ==========================================
// 5. Relative Time Formatting
// ==========================================
console.log('\n--- 5. Relative Time Formatting ---');

const nowTestMs = 1776595200000;
const elevenDaysAgo = Math.floor((nowTestMs - 11 * 86400 * 1000) / 1000);
const twentyTwoDaysAgo = Math.floor((nowTestMs - 22 * 86400 * 1000) / 1000);
const oneDayAgo = Math.floor((nowTestMs - 1 * 86400 * 1000) / 1000);

assert.equal(calculateTimeAgo(elevenDaysAgo, nowTestMs), '11d ago');
assert.equal(calculateTimeAgo(twentyTwoDaysAgo, nowTestMs), '22d ago');
assert.equal(calculateTimeAgo(oneDayAgo, nowTestMs), '1d ago');
console.log('  ✓ Relative time formatting matches Screenshot 1 ("11d ago", "22d ago", "1d ago")');

// ==========================================
// 6. Subreddit Grouping & Aggregations
// ==========================================
console.log('\n--- 6. Subreddit Grouping & Aggregations ---');

// Mock posts matching Screenshot 1 (WeirdSideHustles, Nails, MadeMeSmile)
const mockPosts = [
  // r/WeirdSideHustles
  {
    id: 'post_w1',
    title: 'I make a living staging fake crime scenes for paranoid real estat...',
    subreddit: 'WeirdSideHustles',
    prefixedSubreddit: 'r/WeirdSideHustles',
    score: 11474,
    formattedScore: '↑11,474',
    author: 'user1',
    createdUtc: twentyTwoDaysAgo,
    timeAgo: '22d ago',
    permalink: 'https://reddit.com/r/WeirdSideHustles/comments/w1',
    url: 'https://reddit.com/r/WeirdSideHustles/comments/w1',
  },
  {
    id: 'post_w2',
    title: "I get paid to sit in the waiting room so elderly patients aren't alo...",
    subreddit: 'WeirdSideHustles',
    prefixedSubreddit: 'r/WeirdSideHustles',
    score: 4023,
    formattedScore: '↑4,023',
    author: 'user2',
    createdUtc: Math.floor((nowTestMs - 20 * 86400 * 1000) / 1000),
    timeAgo: '20d ago',
    permalink: 'https://reddit.com/r/WeirdSideHustles/comments/w2',
    url: 'https://reddit.com/r/WeirdSideHustles/comments/w2',
  },
  {
    id: 'post_w3',
    title: 'I get paid $35/hr to pretend to be people\'s "nosy neighbor" to h...',
    subreddit: 'WeirdSideHustles',
    prefixedSubreddit: 'r/WeirdSideHustles',
    score: 2823,
    formattedScore: '↑2,823',
    author: 'user3',
    createdUtc: elevenDaysAgo,
    timeAgo: '11d ago',
    permalink: 'https://reddit.com/r/WeirdSideHustles/comments/w3',
    url: 'https://reddit.com/r/WeirdSideHustles/comments/w3',
  },
  // r/Nails
  {
    id: 'post_n1',
    title: 'Spent forever on this set and the client filed a chargeback :(',
    subreddit: 'Nails',
    prefixedSubreddit: 'r/Nails',
    score: 6560,
    formattedScore: '↑6,560',
    author: 'user4',
    createdUtc: Math.floor((nowTestMs - 14 * 86400 * 1000) / 1000),
    timeAgo: '14d ago',
    permalink: 'https://reddit.com/r/Nails/comments/n1',
    url: 'https://reddit.com/r/Nails/comments/n1',
  },
  {
    id: 'post_n2',
    title: "Nails I've done recently",
    subreddit: 'Nails',
    prefixedSubreddit: 'r/Nails',
    score: 5016,
    formattedScore: '↑5,016',
    author: 'user5',
    createdUtc: Math.floor((nowTestMs - 13 * 86400 * 1000) / 1000),
    timeAgo: '13d ago',
    permalink: 'https://reddit.com/r/Nails/comments/n2',
    url: 'https://reddit.com/r/Nails/comments/n2',
  },
  {
    id: 'post_n3',
    title: 'Same Client, same set, 3 years later',
    subreddit: 'Nails',
    prefixedSubreddit: 'r/Nails',
    score: 3756,
    formattedScore: '↑3,756',
    author: 'user6',
    createdUtc: Math.floor((nowTestMs - 26 * 86400 * 1000) / 1000),
    timeAgo: '26d ago',
    permalink: 'https://reddit.com/r/Nails/comments/n3',
    url: 'https://reddit.com/r/Nails/comments/n3',
  },
  // r/MadeMeSmile
  {
    id: 'post_m1',
    title: 'What Working at a Food Bank Taught Me',
    subreddit: 'MadeMeSmile',
    prefixedSubreddit: 'r/MadeMeSmile',
    score: 57727,
    formattedScore: '↑57,727',
    author: 'user7',
    createdUtc: Math.floor((nowTestMs - 19 * 86400 * 1000) / 1000),
    timeAgo: '19d ago',
    permalink: 'https://reddit.com/r/MadeMeSmile/comments/m1',
    url: 'https://reddit.com/r/MadeMeSmile/comments/m1',
  },
  {
    id: 'post_m2',
    title: 'I left the house to pick up one cat, came home with two',
    subreddit: 'MadeMeSmile',
    prefixedSubreddit: 'r/MadeMeSmile',
    score: 3046,
    formattedScore: '↑3,046',
    author: 'user8',
    createdUtc: Math.floor((nowTestMs - 5 * 86400 * 1000) / 1000),
    timeAgo: '5d ago',
    permalink: 'https://reddit.com/r/MadeMeSmile/comments/m2',
    url: 'https://reddit.com/r/MadeMeSmile/comments/m2',
  },
];

// Group by 'most_posts'
const groupsMostPosts = groupPostsBySubreddit(mockPosts, 'most_posts');

// WeirdSideHustles and Nails have 3 posts, MadeMeSmile has 2
const weirdSub = groupsMostPosts.find((g) => g.subreddit === 'WeirdSideHustles');
assert.ok(weirdSub);
assert.equal(weirdSub.totalPosts, 3);
assert.equal(weirdSub.totalScore, 18320, '11474 + 4023 + 2823 = 18320 total matching Screenshot 1');
assert.equal(weirdSub.formattedTotalScore, '18,320 total');
assert.equal(weirdSub.avgScore, 6107, '18320 / 3 = 6107 avg matching Screenshot 1');
assert.equal(weirdSub.formattedAvgScore, 'avg 6107');
assert.equal(weirdSub.submitUrl, 'https://www.reddit.com/r/WeirdSideHustles/submit');

const nailsSub = groupsMostPosts.find((g) => g.subreddit === 'Nails');
assert.ok(nailsSub);
assert.equal(nailsSub.totalPosts, 3);
assert.equal(nailsSub.totalScore, 15332, '6560 + 5016 + 3756 = 15332 total matching Screenshot 1');
assert.equal(nailsSub.avgScore, 5111, '15332 / 3 = 5111 avg matching Screenshot 1');

const mmsSub = groupsMostPosts.find((g) => g.subreddit === 'MadeMeSmile');
assert.ok(mmsSub);
assert.equal(mmsSub.totalPosts, 2);
assert.equal(mmsSub.totalScore, 60773, '57727 + 3046 = 60773 total matching Screenshot 1');
assert.equal(mmsSub.avgScore, 30387, '60773 / 2 = 30387 avg matching Screenshot 1');

console.log('  ✓ Subreddit metrics (18,320 total · 3 posts · avg 6107) calculated accurately');

// ==========================================
// 7. Sorting Strategies Verification
// ==========================================
console.log('\n--- 7. Sorting Strategies ---');

// Top score: MadeMeSmile has 57,727 -> Rank 1
const groupsTopScore = groupPostsBySubreddit(mockPosts, 'top_score');
assert.equal(groupsTopScore[0].subreddit, 'MadeMeSmile');
assert.equal(groupsTopScore[0].rank, 1);

// Avg score: MadeMeSmile has avg 30,387 -> Rank 1
const groupsAvgScore = groupPostsBySubreddit(mockPosts, 'avg_score');
assert.equal(groupsAvgScore[0].subreddit, 'MadeMeSmile');
assert.equal(groupsAvgScore[0].rank, 1);

// Most posts: WeirdSideHustles (3) & Nails (3) are ranked #1 & #2 ahead of MadeMeSmile (2)
assert.equal(groupsMostPosts[0].totalPosts, 3);
assert.equal(groupsMostPosts[1].totalPosts, 3);
assert.equal(groupsMostPosts[2].totalPosts, 2);
console.log('  ✓ Sorting by Top score, Avg score, and Most posts functions correctly');

// ==========================================
// 8. Cache Integrity
// ==========================================
console.log('\n--- 8. Cache Integrity ---');

clearCrossPostCache('client');
clearCrossPostCache();
console.log('  ✓ Cache operations execute cleanly');

console.log('\n🎉 ALL CROSS-POST FINDER TESTS PASSED SUCCESSFULLY! 🚀\n');
