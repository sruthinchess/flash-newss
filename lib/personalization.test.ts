import assert from 'node:assert/strict';
import test from 'node:test';
import { ARTICLES } from './news-data';
import { toArticleCardSummary } from './discover';
import {
  MAX_READING_HISTORY,
  recordReadingHistoryEntry,
  scorePersonalizedArticles,
} from './personalization';
import {
  DAILY_POLLS,
  DAILY_QUIZ_QUESTIONS,
  computeQuizScore,
  tallyPollVotes,
} from './polls-quizzes';
import { validateNewsletterInput } from './newsletter-store';

test('reading history deduplicates slugs, prepends newest, and respects cap', () => {
  let history = recordReadingHistoryEntry([], {
    slug: 'story-a',
    title: 'Story A',
    category: 'technology',
    readAt: '2026-12-07T01:00:00Z',
  });
  history = recordReadingHistoryEntry(history, {
    slug: 'story-b',
    title: 'Story B',
    category: 'sports',
    readAt: '2026-12-07T02:00:00Z',
  });
  history = recordReadingHistoryEntry(history, {
    slug: 'story-a',
    title: 'Story A Updated',
    category: 'technology',
    readAt: '2026-12-07T03:00:00Z',
  });

  assert.equal(history.length, 2);
  assert.equal(history[0].slug, 'story-a');
  assert.equal(history[0].title, 'Story A Updated');

  for (let i = 0; i < MAX_READING_HISTORY + 10; i += 1) {
    history = recordReadingHistoryEntry(history, {
      slug: `extra-${i}`,
      title: `Extra ${i}`,
      category: 'world',
      readAt: '2026-12-07T04:00:00Z',
    });
  }
  assert.equal(history.length, MAX_READING_HISTORY);
});

test('personalized news feed ranks followed categories and reading history affinity higher', () => {
  const summaries = ARTICLES.slice(0, 60).map(toArticleCardSummary);
  const ranked = scorePersonalizedArticles(
    summaries,
    ['artificial-intelligence'],
    [
      {
        slug: summaries[summaries.length - 1].slug,
        title: summaries[summaries.length - 1].title,
        category: 'artificial-intelligence',
        readAt: '2026-12-07T04:00:00Z',
      },
    ],
    []
  );

  assert.equal(ranked.length, summaries.length);
  const topFiveCategories = ranked.slice(0, 5).map((a) => a.category);
  assert.ok(
    topFiveCategories.includes('artificial-intelligence'),
    'Expected followed/read category artificial-intelligence to rise to top of personalized feed'
  );
});

test('daily poll tally and daily quiz scorer compute accurate percentages and scores', () => {
  const poll = DAILY_POLLS[0];
  const baseline = tallyPollVotes(poll);
  assert.ok(baseline.totalVotes > 0);

  const afterVote = tallyPollVotes(poll, { [poll.options[0].id]: 100 });
  assert.equal(afterVote.totalVotes, baseline.totalVotes + 100);
  assert.equal(afterVote.options[0].votes, poll.options[0].initialVotes + 100);

  const answers: Record<string, number> = {};
  DAILY_QUIZ_QUESTIONS.forEach((q, idx) => {
    answers[q.id] = idx < 3 ? q.correctIndex : (q.correctIndex + 1) % q.options.length;
  });
  const score = computeQuizScore(DAILY_QUIZ_QUESTIONS, answers);
  assert.equal(score.answeredCount, DAILY_QUIZ_QUESTIONS.length);
  assert.equal(score.correctCount, 3);
  assert.equal(score.percentage, 60);
});

test('newsletter validation checks email format and category slugs cleanly', () => {
  assert.equal(validateNewsletterInput({ email: 'not-an-email' }).valid, false);
  assert.equal(
    validateNewsletterInput({
      email: 'Reader@FlashNewss.com',
      cadence: 'morning',
      categories: ['technology', 'artificial-intelligence'],
    }).normalizedEmail,
    'reader@flashnewss.com'
  );
});
