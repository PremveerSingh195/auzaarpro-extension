import assert from 'node:assert/strict';
import { TOOLBOX_TOOLS } from './src/tools/registry.ts';
import {
  cleanSubredditName,
  isValidSubredditName,
  calculateSubredditAge,
  calculateTimeAgo,
  buildPostingHeatmap,
  calculateAverageMetrics,
  extractRecurringTopics,
} from './src/tools/subreddit-insights/subredditInsightsEngine.ts';

console.log('🧪 Starting Subreddit Insights Unit Tests...\n');

// ==========================================
// 1. Tool Registration & Metadata
// ==========================================
console.log('--- 1. Tool Registration & Metadata ---');

const toolDef = TOOLBOX_TOOLS.find((t) => t.id === 'subreddit-insights');
assert.ok(toolDef, 'subreddit-insights must be registered in TOOLBOX_TOOLS');
assert.equal(toolDef.name, 'Subreddit Insights');
assert.equal(
  toolDef.description,
  'Stats · rules · best-time heatmap · top posts last 7d',
  'Description must match Screenshot 4'
);
assert.equal(toolDef.accentColor, '#f43f5e');
assert.equal(toolDef.status, 'active');
console.log('  ✓ subreddit-insights is registered in TOOLBOX_TOOLS with exact screenshot metadata');

// ==========================================
// 2. Subreddit Name Cleaning & Validation
// ==========================================
console.log('\n--- 2. Subreddit Name Cleaning & Validation ---');

assert.equal(cleanSubredditName('r/delhi'), 'delhi');
assert.equal(cleanSubredditName('/r/delhi/'), 'delhi');
assert.equal(cleanSubredditName('https://www.reddit.com/r/technology/top/'), 'technology');
assert.equal(cleanSubredditName('https://reddit.com/r/reactjs'), 'reactjs');
assert.equal(cleanSubredditName('  delhi  '), 'delhi');
assert.equal(cleanSubredditName(''), '');

// Validation
assert.equal(isValidSubredditName('delhi'), true);
assert.equal(isValidSubredditName('webdev'), true);
assert.equal(isValidSubredditName('Ask_Reddit'), true);
assert.equal(isValidSubredditName('a'), false, 'Subreddit name under 2 chars is invalid');
assert.equal(isValidSubredditName('this_is_an_extremely_long_name_exceeding_21_chars'), false);
assert.equal(isValidSubredditName('bad*name!'), false);
console.log('  ✓ Name cleaning and validation handles URLs, prefixes, and invalid characters');

// ==========================================
// 3. Subreddit Age Calculations
// ==========================================
console.log('\n--- 3. Subreddit Age Calculations ---');

const nowMs = 1776595200000; // Fixed timestamp for deterministic testing
// 17 years ago
const seventeenYearsAgoUtc = Math.floor((nowMs - 17 * 365.25 * 24 * 3600 * 1000) / 1000);
assert.equal(calculateSubredditAge(seventeenYearsAgoUtc, nowMs), '17 yrs');

// 6 months ago
const sixMonthsAgoUtc = Math.floor((nowMs - 180 * 24 * 3600 * 1000) / 1000);
assert.equal(calculateSubredditAge(sixMonthsAgoUtc, nowMs), '6 mos');

// 12 days ago
const twelveDaysAgoUtc = Math.floor((nowMs - 12 * 24 * 3600 * 1000) / 1000);
assert.equal(calculateSubredditAge(twelveDaysAgoUtc, nowMs), '12 days');

// Missing UTC
assert.equal(calculateSubredditAge(0), '—');
console.log('  ✓ Subreddit age formatting matches Screenshot 1 ("17 yrs")');

// ==========================================
// 4. Relative Time Calculations
// ==========================================
console.log('\n--- 4. Relative Time Calculations ---');

const testNow = 1700000000000;
assert.equal(calculateTimeAgo(Math.floor((testNow - 6 * 24 * 3600 * 1000) / 1000), testNow), '6d ago');
assert.equal(calculateTimeAgo(Math.floor((testNow - 2 * 24 * 3600 * 1000) / 1000), testNow), '2d ago');
assert.equal(calculateTimeAgo(Math.floor((testNow - 5 * 3600 * 1000) / 1000), testNow), '5h ago');
assert.equal(calculateTimeAgo(Math.floor((testNow - 30 * 60 * 1000) / 1000), testNow), '30m ago');
console.log('  ✓ Post relative time calculated accurately');

// ==========================================
// 5. Best Time to Post Heatmap (7x24 Matrix)
// ==========================================
console.log('\n--- 5. Best Time to Post Heatmap (7x24 Matrix) ---');

// Mock sample posts with concentrated activity on Monday at 18:00
const mockPosts = [
  {
    id: 'post_1',
    rank: 1,
    title: 'Major community discussion on web development',
    author: 'dev_user',
    score: 9582,
    numComments: 602,
    // Monday at 18:00 UTC
    createdUtc: 1715018400,
    timeAgo: '6d ago',
    flairText: 'Discussion',
    url: 'https://reddit.com/r/webdev/1',
    permalink: 'https://reddit.com/r/webdev/1',
    isSelf: true,
  },
  {
    id: 'post_2',
    rank: 2,
    title: 'Another great showcase for react devs',
    author: 'coder_99',
    score: 4710,
    numComments: 1019,
    createdUtc: 1715018400,
    timeAgo: '5d ago',
    flairText: 'Showcase',
    url: 'https://reddit.com/r/webdev/2',
    permalink: 'https://reddit.com/r/webdev/2',
    isSelf: true,
  },
  {
    id: 'post_3',
    rank: 3,
    title: 'Question about performance optimization',
    author: 'quick_tester',
    score: 1200,
    numComments: 80,
    createdUtc: 1715104800, // Tuesday
    timeAgo: '4d ago',
    flairText: 'Help',
    url: 'https://reddit.com/r/webdev/3',
    permalink: 'https://reddit.com/r/webdev/3',
    isSelf: true,
  },
];

const heatmap = buildPostingHeatmap(mockPosts, testNow);
assert.equal(heatmap.grid.length, 7, 'Heatmap must have 7 rows for days');
assert.equal(heatmap.grid[0].length, 24, 'Heatmap must have 24 columns for hours');
assert.ok(heatmap.peakSummaryLabel.includes('peak · local time'));
assert.equal(heatmap.todaySlots.length, 24);
assert.ok(heatmap.todayPeakLabel.includes('Peak window today'));
console.log(`  ✓ 7x24 matrix generated with peak: "${heatmap.peakSummaryLabel}"`);

// ==========================================
// 6. Engagement Averages
// ==========================================
console.log('\n--- 6. Engagement Averages ---');

const metrics = calculateAverageMetrics(mockPosts);
// Total score: 9582 + 4710 + 1200 = 15492 / 3 = 5164
assert.equal(metrics.avgScore, 5164);
// Total comments: 602 + 1019 + 80 = 1701 / 3 = 567
assert.equal(metrics.avgComments, 567);

// Empty posts array handles gracefully
const emptyMetrics = calculateAverageMetrics([]);
assert.equal(emptyMetrics.avgScore, 0);
assert.equal(emptyMetrics.avgComments, 0);
console.log('  ✓ Average score and comments computed accurately');

// ==========================================
// 7. Recurring Topics & Keyword Extraction
// ==========================================
console.log('\n--- 7. Recurring Topics & Keyword Extraction ---');

const topics = extractRecurringTopics(mockPosts);
assert.ok(topics.length > 0);
const topicNames = topics.map((t) => t.topic.toLowerCase());
assert.ok(topicNames.includes('showcase') || topicNames.includes('discussion'));
console.log('  ✓ Popular recurring community topics extracted');

console.log('\n🎉 ALL SUBREDDIT INSIGHTS TESTS PASSED SUCCESSFULLY! 🚀\n');
