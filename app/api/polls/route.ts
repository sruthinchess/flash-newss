import { NextRequest, NextResponse } from 'next/server';
import { DAILY_POLLS, tallyPollVotes } from '@/lib/polls-quizzes';
import { newsletterStore } from '@/lib/newsletter-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export function GET() {
  const polls = DAILY_POLLS.map((poll) => {
    const extra = newsletterStore.getPollVotes(poll.id);
    const tally = tallyPollVotes(poll, extra);
    return {
      ...poll,
      totalVotes: tally.totalVotes,
      options: tally.options,
    };
  });

  return NextResponse.json({ ok: true, polls });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { pollId?: string; optionId?: string };
    const poll = DAILY_POLLS.find((p) => p.id === body.pollId);
    if (!poll) {
      return NextResponse.json({ ok: false, error: 'Poll not found.' }, { status: 404 });
    }
    const validOption = poll.options.some((opt) => opt.id === body.optionId);
    if (!validOption || !body.optionId) {
      return NextResponse.json({ ok: false, error: 'Invalid poll option.' }, { status: 400 });
    }

    const extra = newsletterStore.recordPollVote(poll.id, body.optionId);
    const tally = tallyPollVotes(poll, extra);
    return NextResponse.json({
      ok: true,
      pollId: poll.id,
      totalVotes: tally.totalVotes,
      options: tally.options,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Could not record poll vote.' },
      { status: 400 }
    );
  }
}
