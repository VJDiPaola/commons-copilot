'use client';

import Link from 'next/link';
import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import type { LocalIntent } from '@/lib/intentSpace/adapter';

type ParticipantMode = 'need' | 'offer' | 'build';

const MODES: Array<{ id: ParticipantMode; label: string; helper: string }> = [
  { id: 'need', label: 'Need help', helper: 'Ask for a collaborator, unblocker, or review.' },
  { id: 'offer', label: 'Can help', helper: 'Offer a skill, tool, credit, or fast build path.' },
  { id: 'build', label: 'Building', helper: 'Share the project you want the room to notice.' },
];

const TAGS = ['frontend', 'backend', 'design', 'demo', 'data', 'evaluation', 'onboarding', 'story'];

const MODE_STYLES: Record<ParticipantMode, string> = {
  need: 'border-[#c44232] bg-[#fff7f2] text-[#5c150e]',
  offer: 'border-[#245f73] bg-[#edf8fb] text-[#123b49]',
  build: 'border-[#b88a16] bg-[#fff8df] text-[#4c3606]',
};

function getMode(intent: LocalIntent): ParticipantMode {
  const payloadMode = intent.payload?.participantMode;
  if (payloadMode === 'need' || payloadMode === 'offer' || payloadMode === 'build') {
    return payloadMode;
  }

  const text = intent.content.toLowerCase();
  if (/\b(can build|can help|offer|have|skilled|credits)\b/.test(text)) return 'offer';
  if (/\b(need|stuck|looking for|help|blocked)\b/.test(text)) return 'need';
  return 'build';
}

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function CubistRoomMark() {
  return (
    <svg
      viewBox="0 0 620 520"
      role="img"
      aria-label="Cubist room illustration"
      className="h-full min-h-[340px] w-full"
    >
      <rect width="620" height="520" fill="#f7f7f4" />
      <path d="M56 432 L188 76 L325 443 Z" fill="#e1b436" stroke="#16130f" strokeWidth="7" />
      <path d="M190 72 L558 155 L326 444 Z" fill="#245f73" stroke="#16130f" strokeWidth="7" />
      <path d="M64 434 L328 444 L554 154 L531 446 Z" fill="#ffffff" stroke="#16130f" strokeWidth="7" />
      <path d="M250 124 L424 109 L386 290 L226 302 Z" fill="#c44232" stroke="#16130f" strokeWidth="7" />
      <path d="M251 125 L316 193 L226 303 Z" fill="#f6d66f" stroke="#16130f" strokeWidth="6" />
      <path d="M319 194 L424 110 L386 290 Z" fill="#f7f7f4" stroke="#16130f" strokeWidth="6" />
      <path d="M240 318 C292 260 366 262 421 329 L382 419 L270 414 Z" fill="#1f7a5f" stroke="#16130f" strokeWidth="7" />
      <circle cx="284" cy="238" r="23" fill="#16130f" />
      <circle cx="362" cy="218" r="18" fill="#16130f" />
      <path d="M315 238 L344 310 L279 299 Z" fill="#f7f7f4" stroke="#16130f" strokeWidth="6" />
      <path d="M254 349 C302 376 355 377 409 348" fill="none" stroke="#16130f" strokeWidth="7" />
      <path d="M93 153 L181 98 L177 205 L105 231 Z" fill="#ffffff" stroke="#16130f" strokeWidth="7" />
      <path d="M443 322 L540 267 L542 393 L445 424 Z" fill="#e7c1a7" stroke="#16130f" strokeWidth="7" />
      <path d="M462 340 L525 306" stroke="#16130f" strokeWidth="6" />
      <path d="M467 382 L528 356" stroke="#16130f" strokeWidth="6" />
      <path d="M111 374 L190 360 L178 450 L102 447 Z" fill="#245f73" stroke="#16130f" strokeWidth="7" />
      <path d="M104 162 L172 203" stroke="#16130f" strokeWidth="6" />
      <path d="M131 122 L134 222" stroke="#16130f" strokeWidth="6" />
      <path d="M68 454 H559" stroke="#16130f" strokeWidth="8" />
    </svg>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="border-l border-[#16130f] pl-4">
      <div className="font-mono text-2xl text-[#16130f]">{value}</div>
      <div className="text-sm text-[#5a5146]">{label}</div>
    </div>
  );
}

function IntentCard({ intent }: { intent: LocalIntent }) {
  const mode = getMode(intent);
  const label = MODES.find((item) => item.id === mode)?.label ?? 'Building';

  return (
    <article className="rounded-[8px] border border-[#16130f] bg-white p-4 shadow-[5px_5px_0_#16130f]">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${MODE_STYLES[mode]}`}>
          {label}
        </span>
        <span className="font-mono text-xs text-[#6b6257]">{formatTime(intent.createdAt)}</span>
      </div>
      <p className="text-sm font-semibold text-[#16130f]">{intent.author}</p>
      <p className="mt-2 text-[15px] leading-6 text-[#2b261f]">{intent.content}</p>
      {intent.tags && intent.tags.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {intent.tags.slice(0, 5).map((tag) => (
            <span key={tag} className="rounded-full border border-[#b8ab98] px-2 py-0.5 text-xs text-[#5a5146]">
              {tag}
            </span>
          ))}
        </div>
      )}
    </article>
  );
}

function MatchCard({ match }: { match: LocalIntent }) {
  const confidence = typeof match.payload?.confidence === 'number' ? match.payload.confidence : undefined;

  return (
    <article className="rounded-[8px] border border-[#16130f] bg-[#f2f8f8] p-4 shadow-[5px_5px_0_#245f73]">
      <div className="mb-3 flex items-center justify-between gap-3">
        <span className="rounded-full border border-[#245f73] bg-white px-2.5 py-1 text-xs font-semibold text-[#123b49]">
          Match
        </span>
        {confidence !== undefined && (
          <span className="font-mono text-xs text-[#123b49]">{Math.round(confidence * 100)}%</span>
        )}
      </div>
      <p className="text-[15px] leading-6 text-[#1c2f35]">{match.content}</p>
    </article>
  );
}

export default function ParticipantHome() {
  const [intents, setIntents] = useState<LocalIntent[]>([]);
  const [mode, setMode] = useState<ParticipantMode>('need');
  const [author, setAuthor] = useState('');
  const [content, setContent] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>(['demo']);
  const [status, setStatus] = useState('');
  const [isPosting, setIsPosting] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchRoom = useCallback(async () => {
    const res = await fetch('/api/intents/all', { cache: 'no-store' });
    const data = await res.json();
    setIntents(data.intents ?? []);
    setLastUpdated(new Date());
  }, []);

  useEffect(() => {
    const firstLoad = window.setTimeout(() => {
      fetchRoom().catch(() => setStatus('Could not load the room yet.'));
    }, 0);
    const timer = window.setInterval(() => {
      fetchRoom().catch(() => undefined);
    }, 3000);
    return () => {
      window.clearTimeout(firstLoad);
      window.clearInterval(timer);
    };
  }, [fetchRoom]);

  const rootIntents = useMemo(
    () =>
      intents
        .filter((intent) => intent.spaceId === 'root' && !intent.parentId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [intents],
  );

  const participantIntents = rootIntents.filter((intent) => intent.kind === 'intent');
  const matches = rootIntents.filter((intent) => intent.kind === 'match').slice(0, 3);
  const latestSummary = [...intents]
    .filter((intent) => intent.kind === 'summary')
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
  const activePeople = new Set(participantIntents.map((intent) => intent.author)).size;
  const childPosts = intents.filter((intent) => intent.spaceId && intent.spaceId !== 'root').length;

  const currentMode = MODES.find((item) => item.id === mode)!;

  const toggleTag = (tag: string) => {
    setSelectedTags((current) =>
      current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag],
    );
  };

  const submitIntent = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedAuthor = author.trim();
    const trimmedContent = content.trim();
    if (!trimmedAuthor || !trimmedContent) {
      setStatus('Name and intent are required.');
      return;
    }

    setIsPosting(true);
    setStatus('Posting to the room...');
    try {
      const res = await fetch('/api/intents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          author: trimmedAuthor,
          role: 'human',
          kind: 'intent',
          content: trimmedContent,
          tags: selectedTags,
          payload: { participantMode: mode },
        }),
      });

      if (!res.ok) throw new Error('post failed');
      setContent('');
      setStatus('Posted. The room will pick it up on the next scan.');
      await fetchRoom();
    } catch {
      setStatus('Post failed. Try again from the room or backstage.');
    } finally {
      setIsPosting(false);
    }
  };

  const seedRoom = async () => {
    setStatus('Loading demo room...');
    const res = await fetch('/api/seed', { method: 'POST' });
    const data = await res.json();
    setStatus(`Loaded ${data.count ?? 0} demo posts.`);
    await fetchRoom();
  };

  return (
    <div className="min-h-screen bg-[#f7f7f4] text-[#16130f]">
      <header className="border-b border-[#16130f] bg-[#f7f7f4]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4">
          <Link href="/" className="font-mono text-sm font-bold text-[#16130f]">
            Commons Copilot
          </Link>
          <nav className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fetchRoom().catch(() => undefined)}
              className="rounded-[8px] border border-[#16130f] bg-white px-3 py-2 text-sm font-semibold shadow-[3px_3px_0_#16130f] transition hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0_#16130f]"
            >
              Refresh
            </button>
            <Link
              href="/backend"
              className="rounded-[8px] border border-[#16130f] bg-[#16130f] px-3 py-2 text-sm font-semibold text-white shadow-[3px_3px_0_#c44232] transition hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0_#c44232]"
            >
              Backstage
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="border-b border-[#16130f]">
          <div className="mx-auto grid max-w-7xl gap-8 px-5 py-8 lg:grid-cols-[minmax(0,0.96fr)_minmax(340px,0.74fr)] lg:items-stretch">
            <div className="flex flex-col justify-between gap-8">
              <div>
                <p className="font-mono text-sm text-[#6b3129]">Hackathon room</p>
                <h1 className="mt-3 max-w-3xl text-5xl font-black leading-[1.02] text-[#16130f] sm:text-6xl">
                  Find your useful overlap.
                </h1>
                <p className="mt-5 max-w-2xl text-lg leading-7 text-[#4f463b]">
                  Post what you need, what you can offer, or what you are building. The room turns those signals into
                  visible matches and focused collaboration spaces.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <Stat label="people in view" value={activePeople} />
                <Stat label="matches proposed" value={rootIntents.filter((intent) => intent.kind === 'match').length} />
                <Stat label="child-space posts" value={childPosts} />
              </div>
            </div>

            <div className="relative overflow-hidden rounded-[8px] border border-[#16130f] bg-[#f7f7f4] shadow-[7px_7px_0_#16130f]">
              <CubistRoomMark />
            </div>
          </div>
        </section>

        <section className="mx-auto grid max-w-7xl gap-8 px-5 py-8 lg:grid-cols-[minmax(340px,0.85fr)_minmax(0,1.15fr)]">
          <form onSubmit={submitIntent} className="rounded-[8px] border border-[#16130f] bg-white p-5 shadow-[6px_6px_0_#16130f]">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-black">Add your signal</h2>
                <p className="mt-1 text-sm text-[#6b6257]">{currentMode.helper}</p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-3 rounded-[8px] border border-[#16130f] bg-white p-1">
              {MODES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMode(item.id)}
                  className={`rounded-[6px] px-2 py-2 text-sm font-semibold transition ${
                    mode === item.id ? 'bg-[#16130f] text-white' : 'text-[#4f463b] hover:bg-[#e9edf0]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <label className="mt-5 block text-sm font-semibold" htmlFor="author">
              Name or team
            </label>
            <input
              id="author"
              value={author}
              onChange={(event) => setAuthor(event.target.value)}
              placeholder="participant-a"
              className="mt-2 w-full rounded-[8px] border border-[#16130f] bg-white px-3 py-3 text-base outline-none focus:ring-2 focus:ring-[#245f73]"
            />

            <label className="mt-5 block text-sm font-semibold" htmlFor="intent">
              Intent
            </label>
            <textarea
              id="intent"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="I am building..."
              rows={6}
              className="mt-2 w-full resize-none rounded-[8px] border border-[#16130f] bg-white px-3 py-3 text-base leading-6 outline-none focus:ring-2 focus:ring-[#245f73]"
            />

            <div className="mt-5">
              <p className="text-sm font-semibold">Tags</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {TAGS.map((tag) => {
                  const selected = selectedTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      className={`rounded-full border px-3 py-1.5 text-sm font-semibold transition ${
                        selected
                          ? 'border-[#16130f] bg-[#e1b436] text-[#16130f]'
                          : 'border-[#b8ab98] bg-white text-[#5a5146] hover:border-[#16130f]'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={isPosting}
              className="mt-6 w-full rounded-[8px] border border-[#16130f] bg-[#c44232] px-4 py-3 text-base font-black text-white shadow-[4px_4px_0_#16130f] transition hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[3px_3px_0_#16130f] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isPosting ? 'Posting...' : 'Post to room'}
            </button>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-[#6b6257]">
              <span>{status || (lastUpdated ? `Updated ${formatTime(lastUpdated.toISOString())}` : 'Room ready')}</span>
              {participantIntents.length === 0 && (
                <button type="button" onClick={seedRoom} className="font-semibold text-[#245f73] underline underline-offset-4">
                  Load demo room
                </button>
              )}
            </div>
          </form>

          <div className="grid gap-6">
            <section>
              <div className="mb-3 flex items-end justify-between gap-4">
                <div>
                  <p className="font-mono text-sm text-[#6b3129]">Live commons</p>
                  <h2 className="text-2xl font-black">What the room is saying</h2>
                </div>
                <span className="font-mono text-sm text-[#6b6257]">{participantIntents.length} posts</span>
              </div>

              {participantIntents.length === 0 ? (
                <div className="rounded-[8px] border border-dashed border-[#7a7064] bg-white p-6 text-[#5a5146]">
                  No room posts yet.
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {participantIntents.slice(0, 6).map((intent) => (
                    <IntentCard key={intent.id} intent={intent} />
                  ))}
                </div>
              )}
            </section>

            <section className="grid gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(280px,0.7fr)]">
              <div>
                <div className="mb-3 flex items-end justify-between gap-4">
                  <div>
                    <p className="font-mono text-sm text-[#245f73]">Match table</p>
                    <h2 className="text-2xl font-black">Useful overlaps</h2>
                  </div>
                  <span className="font-mono text-sm text-[#6b6257]">{matches.length} shown</span>
                </div>

                {matches.length === 0 ? (
                  <div className="rounded-[8px] border border-dashed border-[#7a7064] bg-white p-6 text-[#5a5146]">
                    Matches will appear here after the agents scan.
                  </div>
                ) : (
                  <div className="grid gap-4">
                    {matches.map((match) => (
                      <MatchCard key={match.id} match={match} />
                    ))}
                  </div>
                )}
              </div>

              <aside className="rounded-[8px] border border-[#16130f] bg-[#f6d66f] p-5 shadow-[6px_6px_0_#16130f]">
                <p className="font-mono text-sm text-[#6b3129]">Room pulse</p>
                <h2 className="mt-1 text-2xl font-black">Current read</h2>
                <p className="mt-4 whitespace-pre-wrap text-[15px] leading-6 text-[#2f281c]">
                  {latestSummary?.content ?? 'Waiting for a room brief.'}
                </p>
              </aside>
            </section>
          </div>
        </section>
      </main>
    </div>
  );
}
