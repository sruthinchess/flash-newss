export interface PollOption {
  id: string;
  label: string;
  initialVotes: number;
}

export interface DailyPoll {
  id: string;
  question: string;
  category: string;
  closesLabel: string;
  options: PollOption[];
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  category: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  relatedSlug: string;
}

export const DAILY_POLLS: DailyPoll[] = [
  {
    id: 'poll-dec7-ai-silicon',
    question:
      'Which factor will decide the 2027 AI cloud race fastest: custom HBM memory supply or open-weight models?',
    category: 'AI & Silicon',
    closesLabel: 'Closes Dec 7 · 23:59 UTC',
    options: [
      { id: 'hbm-supply', label: 'Dedicated HBM memory & fab capacity', initialVotes: 428 },
      { id: 'open-weights', label: 'Open-weight enterprise fine-tuning', initialVotes: 312 },
      { id: 'energy-grids', label: 'Clean power & regional data-center grids', initialVotes: 249 },
      { id: 'regulation', label: 'Cross-border export & privacy rules', initialVotes: 118 },
    ],
  },
  {
    id: 'poll-dec7-market-hours',
    question:
      'Does extending Wall Street equities toward 23-hour trading help retail investors or increase volatility?',
    category: 'Global Markets',
    closesLabel: 'Closes Dec 7 · 23:59 UTC',
    options: [
      { id: 'helps-global', label: 'Helps Asian & European investors react live', initialVotes: 386 },
      { id: 'adds-volatility', label: 'Widens overnight spreads & volatility', initialVotes: 344 },
      { id: 'institutional-only', label: 'Mostly benefits institutional desks', initialVotes: 205 },
    ],
  },
];

export const DAILY_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1-smat-2026',
    prompt: 'Which domestic side defeated Andhra by 7 wickets in Nagpur to claim its third Syed Mushtaq Ali Trophy title?',
    category: 'Sports',
    options: ['Mumbai', 'Baroda', 'Karnataka', 'Tamil Nadu'],
    correctIndex: 1,
    explanation:
      'Baroda chased down Andhra in Nagpur to clinch their third Syed Mushtaq Ali Trophy crown.',
    relatedSlug: 'baroda-wins-syed-mushtaq-ali-trophy-2026-final-andhra-nagpur-highlights',
  },
  {
    id: 'q2-wall-street-23h',
    prompt: 'Which shift did major US equity exchanges prepare in December 2026 to capture global overnight order flow?',
    category: 'Business',
    options: [
      '4-day trading weeks',
      '23-hour weekday trading windows',
      'Zero pre-market auctions',
      'Crypto-only settlement',
    ],
    correctIndex: 1,
    explanation:
      'US exchanges including NYSE Arca, Nasdaq, and Cboe accelerated plans toward 23-hour weekday equities trading.',
    relatedSlug: 'wall-street-launches-23-hour-trading-nyse-arca-nasdaq-cboe-december-2026',
  },
  {
    id: 'q3-telangana-summit',
    prompt: 'How many industrial parks and investment policies did Telangana showcase at the December 2026 Global Summit?',
    category: 'Telangana',
    options: [
      '5 policies and 20 parks',
      '13 policies and 51 industrial parks',
      '25 policies and 100 parks',
      '8 policies and 32 parks',
    ],
    correctIndex: 1,
    explanation:
      'Telangana unveiled 13 sector-specific investment policies backed by 51 industrial parks around Hyderabad and Bharat Future City.',
    relatedSlug: 'telangana-13-investment-policies-51-industrial-parks-explained',
  },
  {
    id: 'q4-avengers-presales',
    prompt: 'Which milestone did Avengers: Doomsday cross in early Indian advance box-office pre-sales?',
    category: 'Entertainment',
    options: ['Rs 50 crore', 'Rs 75 crore', 'Rs 123 crore', 'Rs 200 crore'],
    correctIndex: 2,
    explanation:
      'Early advance ticket bookings in India pushed Avengers: Doomsday past the Rs 123 crore mark ahead of premiere weekend.',
    relatedSlug: 'avengers-doomsday-india-pre-sales-cross-123-crore-record-december-2026',
  },
  {
    id: 'q5-chess-2026',
    prompt: 'Who faced Javokhir Sindarov in Game 10 of the 2026 World Chess Championship coverage?',
    category: 'Sports',
    options: ['D Gukesh', 'R Praggnanandhaa', 'Arjun Erigaisi', 'Hikaru Nakamura'],
    correctIndex: 0,
    explanation:
      'Defending champion D Gukesh faced challenger Javokhir Sindarov in the 2026 World Chess Championship match.',
    relatedSlug: 'gukesh-vs-sindarov-world-chess-championship-2026-game-10-result-analysis',
  },
];

export interface PollTallyOption extends PollOption {
  votes: number;
  percentage: number;
}

export interface PollTallyResult {
  totalVotes: number;
  options: PollTallyOption[];
}

export function tallyPollVotes(
  poll: DailyPoll,
  extraVotesByOption: Record<string, number> = {}
): PollTallyResult {
  const rawCounts = poll.options.map((opt) => ({
    ...opt,
    votes: opt.initialVotes + Math.max(0, extraVotesByOption[opt.id] ?? 0),
  }));
  const totalVotes = rawCounts.reduce((sum, item) => sum + item.votes, 0);

  return {
    totalVotes,
    options: rawCounts.map((item) => ({
      ...item,
      percentage: totalVotes > 0 ? Math.round((item.votes / totalVotes) * 100) : 0,
    })),
  };
}

export function computeQuizScore(
  questions: QuizQuestion[],
  selectedAnswers: Record<string, number>
): { answeredCount: number; correctCount: number; totalCount: number; percentage: number } {
  let answeredCount = 0;
  let correctCount = 0;

  for (const q of questions) {
    const picked = selectedAnswers[q.id];
    if (typeof picked === 'number') {
      answeredCount += 1;
      if (picked === q.correctIndex) {
        correctCount += 1;
      }
    }
  }

  const totalCount = questions.length;
  return {
    answeredCount,
    correctCount,
    totalCount,
    percentage: totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0,
  };
}
