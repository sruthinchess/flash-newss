'use client';

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  HelpCircle,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import {
  DAILY_POLLS,
  DAILY_QUIZ_QUESTIONS,
  computeQuizScore,
  tallyPollVotes,
  type PollTallyOption,
} from '@/lib/polls-quizzes';

const POLL_STORAGE_KEY = 'flash_newss_poll_votes_v1';
const QUIZ_STORAGE_KEY = 'flash_newss_daily_quiz_v1';
const EMPTY_STRING_MAP: Record<string, string> = {};
const EMPTY_NUMBER_MAP: Record<string, number> = {};
const storageListeners = new Set<() => void>();
const rawCache = new Map<string, string | null>();
const parsedCache = new Map<string, unknown>();

function subscribeStorage(listener: () => void): () => void {
  storageListeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === POLL_STORAGE_KEY || e.key === QUIZ_STORAGE_KEY) {
      listener();
    }
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', onStorage);
  }
  return () => {
    storageListeners.delete(listener);
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', onStorage);
    }
  };
}

function readJsonRecord<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (rawCache.has(key) && rawCache.get(key) === raw) {
      return parsedCache.get(key) as T;
    }
    const parsed = raw ? (JSON.parse(raw) as T) : fallback;
    rawCache.set(key, raw);
    parsedCache.set(key, parsed);
    return parsed;
  } catch {
    return fallback;
  }
}

function writeJsonRecord(key: string, value: unknown) {
  if (typeof window === 'undefined') return;
  try {
    if (value === null) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // ignore storage errors
  }
  storageListeners.forEach((fn) => fn());
}

interface LivePollData {
  id: string;
  question: string;
  category: string;
  closesLabel: string;
  totalVotes: number;
  options: PollTallyOption[];
}

export function DailyPollsQuizzes() {
  const [polls, setPolls] = useState<LivePollData[]>(() =>
    DAILY_POLLS.map((poll) => {
      const tally = tallyPollVotes(poll);
      return {
        ...poll,
        totalVotes: tally.totalVotes,
        options: tally.options,
      };
    })
  );
  const votedOptions = useSyncExternalStore(
    subscribeStorage,
    () => readJsonRecord(POLL_STORAGE_KEY, EMPTY_STRING_MAP),
    () => EMPTY_STRING_MAP
  );
  const quizAnswers = useSyncExternalStore(
    subscribeStorage,
    () => readJsonRecord(QUIZ_STORAGE_KEY, EMPTY_NUMBER_MAP),
    () => EMPTY_NUMBER_MAP
  );
  const [activeQuizIdx, setActiveQuizIdx] = useState(0);

  useEffect(() => {
    fetch('/api/polls')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { ok?: boolean; polls?: LivePollData[] } | null) => {
        if (data?.ok && Array.isArray(data.polls)) {
          setPolls(data.polls);
        }
      })
      .catch(() => {});
  }, []);

  const handleVote = async (pollId: string, optionId: string) => {
    if (votedOptions[pollId]) return;

    const nextVoted = { ...votedOptions, [pollId]: optionId };
    writeJsonRecord(POLL_STORAGE_KEY, nextVoted);

    setPolls((prev) =>
      prev.map((poll) => {
        if (poll.id !== pollId) return poll;
        const base = DAILY_POLLS.find((p) => p.id === pollId);
        if (!base) return poll;
        const extraVotes = Object.fromEntries(
          poll.options.map((o) => [
            o.id,
            Math.max(0, o.votes - (base.options.find((b) => b.id === o.id)?.initialVotes ?? 0)) +
              (o.id === optionId ? 1 : 0),
          ])
        );
        const tally = tallyPollVotes(base, extraVotes);
        return { ...poll, totalVotes: tally.totalVotes, options: tally.options };
      })
    );

    if (process.env.NEXT_PUBLIC_STATIC_EXPORT === '1') {
      return;
    }

    try {
      const res = await fetch('/api/polls', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pollId, optionId }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          pollId: string;
          totalVotes: number;
          options: PollTallyOption[];
        };
        setPolls((prev) =>
          prev.map((p) =>
            p.id === data.pollId
              ? { ...p, totalVotes: data.totalVotes, options: data.options }
              : p
          )
        );
      }
    } catch {
      // optimistic local vote stays intact
    }
  };

  const currentQuestion = DAILY_QUIZ_QUESTIONS[activeQuizIdx];
  const selectedForCurrent = quizAnswers[currentQuestion.id];
  const hasAnsweredCurrent = typeof selectedForCurrent === 'number';
  const score = computeQuizScore(DAILY_QUIZ_QUESTIONS, quizAnswers);

  const handleSelectQuizAnswer = (optionIdx: number) => {
    if (hasAnsweredCurrent) return;
    const next = { ...quizAnswers, [currentQuestion.id]: optionIdx };
    writeJsonRecord(QUIZ_STORAGE_KEY, next);
  };

  const handleResetQuiz = () => {
    setActiveQuizIdx(0);
    writeJsonRecord(QUIZ_STORAGE_KEY, null);
  };

  return (
    <section
      id="daily-engagement"
      aria-labelledby="daily-polls-quizzes-heading"
      className="mt-14 rounded-2xl border border-slate-200 bg-slate-50/70 p-5 sm:p-7 dark:border-slate-800 dark:bg-[#0F1522]"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#B91C1C] dark:text-[#F87171]">
            Reader Desk Interaction
          </span>
          <h2
            id="daily-polls-quizzes-heading"
            className="mt-1 font-serif text-2xl font-bold tracking-tight text-slate-950 dark:text-white"
          >
            Daily Polls &amp; News Quiz
          </h2>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-300">
          Vote on today&apos;s top debates and test your December 7 news recall.
        </p>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Daily Polls Column */}
        <div className="space-y-4 lg:col-span-6">
          {polls.map((poll) => {
            const chosenOptionId = votedOptions[poll.id];
            return (
              <div
                key={poll.id}
                data-testid={`daily-poll-${poll.id}`}
                className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1.5 uppercase tracking-wider text-[#B91C1C] dark:text-[#F87171]">
                    <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{poll.category} Poll</span>
                  </span>
                  <span className="tabular-nums">{poll.totalVotes.toLocaleString()} votes</span>
                </div>

                <h3 className="mt-2 font-serif text-base font-bold leading-snug text-slate-950 dark:text-white">
                  {poll.question}
                </h3>

                <div className="mt-4 space-y-2">
                  {poll.options.map((opt) => {
                    const isSelected = chosenOptionId === opt.id;
                    const showResults = Boolean(chosenOptionId);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={showResults}
                        onClick={() => handleVote(poll.id, opt.id)}
                        aria-pressed={isSelected}
                        data-testid={`poll-option-${poll.id}-${opt.id}`}
                        className={`relative w-full overflow-hidden rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition-colors ${
                          isSelected
                            ? 'border-[#B91C1C] text-slate-950 dark:border-[#F87171] dark:text-white'
                            : showResults
                              ? 'border-slate-200 text-slate-700 dark:border-slate-800 dark:text-slate-300'
                              : 'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-[#B91C1C] hover:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-[#F87171]'
                        }`}
                      >
                        {showResults && (
                          <span
                            aria-hidden="true"
                            style={{ width: `${opt.percentage}%` }}
                            className={`absolute inset-y-0 left-0 transition-all duration-300 ${
                              isSelected
                                ? 'bg-[#B91C1C]/15 dark:bg-[#F87171]/20'
                                : 'bg-slate-200/70 dark:bg-slate-800/80'
                            }`}
                          />
                        )}
                        <span className="relative flex items-center justify-between gap-3">
                          <span>{opt.label}</span>
                          {showResults && (
                            <span className="shrink-0 font-mono font-bold tabular-nums">
                              {opt.percentage}%
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <p className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
                  {chosenOptionId ? 'Vote recorded · ' : 'Select an option to view live results · '}
                  {poll.closesLabel}
                </p>
              </div>
            );
          })}
        </div>

        {/* Daily News Quiz Column */}
        <div
          data-testid="daily-news-quiz"
          className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-6 dark:border-slate-800 dark:bg-[#111827]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#B91C1C] dark:text-[#F87171]">
              <HelpCircle className="h-4 w-4" aria-hidden="true" />
              <span>Daily News Quiz</span>
            </div>
            <div className="flex items-center gap-3 text-xs font-semibold text-slate-700 dark:text-slate-200">
              <span className="tabular-nums">
                Score: {score.correctCount}/{score.totalCount}
              </span>
              {score.answeredCount > 0 && (
                <button
                  type="button"
                  onClick={handleResetQuiz}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-[#B91C1C] dark:text-slate-400"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>

          {/* Question Stepper */}
          <div className="mt-4 flex items-center gap-1.5" role="group" aria-label="Quiz questions">
            {DAILY_QUIZ_QUESTIONS.map((q, idx) => {
              const picked = quizAnswers[q.id];
              const isCorrect = picked === q.correctIndex;
              const isAnswered = typeof picked === 'number';
              const active = idx === activeQuizIdx;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setActiveQuizIdx(idx)}
                  aria-label={`Question ${idx + 1}`}
                  className={`h-8 flex-1 rounded-lg border text-xs font-bold tabular-nums transition-colors ${
                    active
                      ? 'border-slate-950 bg-slate-950 text-white dark:border-white dark:bg-white dark:text-slate-950'
                      : isAnswered
                        ? isCorrect
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                          : 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="mt-5 flex-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Question {activeQuizIdx + 1} of {DAILY_QUIZ_QUESTIONS.length} ·{' '}
              {currentQuestion.category}
            </span>
            <h3 className="mt-1.5 font-serif text-lg font-bold leading-snug text-slate-950 dark:text-white">
              {currentQuestion.prompt}
            </h3>

            <div className="mt-4 space-y-2">
              {currentQuestion.options.map((optLabel, optIdx) => {
                const isPicked = selectedForCurrent === optIdx;
                const isRightOption = currentQuestion.correctIndex === optIdx;
                let stateClass =
                  'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-[#B91C1C] hover:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200';
                if (hasAnsweredCurrent) {
                  if (isRightOption) {
                    stateClass =
                      'border-emerald-600 bg-emerald-50 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-950/40 dark:text-emerald-200';
                  } else if (isPicked) {
                    stateClass =
                      'border-rose-600 bg-rose-50 text-rose-950 dark:border-rose-500 dark:bg-rose-950/40 dark:text-rose-200';
                  } else {
                    stateClass =
                      'border-slate-200 bg-white text-slate-500 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400';
                  }
                }
                return (
                  <button
                    key={optLabel}
                    type="button"
                    disabled={hasAnsweredCurrent}
                    onClick={() => handleSelectQuizAnswer(optIdx)}
                    data-testid={`quiz-option-${optIdx}`}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${stateClass}`}
                  >
                    <span>{optLabel}</span>
                    {hasAnsweredCurrent && isRightOption && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                    )}
                    {hasAnsweredCurrent && isPicked && !isRightOption && (
                      <XCircle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>

            {hasAnsweredCurrent && (
              <div
                data-testid="quiz-explanation"
                className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
              >
                <p>{currentQuestion.explanation}</p>
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                  <Link
                    href={`/article/${currentQuestion.relatedSlug}`}
                    className="inline-flex items-center gap-1 font-semibold text-[#B91C1C] hover:underline dark:text-[#F87171]"
                  >
                    <span>Read source report</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  {activeQuizIdx < DAILY_QUIZ_QUESTIONS.length - 1 && (
                    <button
                      type="button"
                      onClick={() => setActiveQuizIdx((i) => i + 1)}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-950 px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#B91C1C] dark:bg-white dark:text-slate-950"
                    >
                      <span>Next Question</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
