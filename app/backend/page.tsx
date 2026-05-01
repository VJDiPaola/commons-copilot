'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import type { LocalIntent, AgentCursor } from '@/lib/intentSpace/adapter';

// ─── Color maps ──────────────────────────────────────────────────────────────

const KIND_COLORS: Record<string, string> = {
  intent: 'bg-gray-700 border-gray-600',
  match: 'bg-green-900 border-green-600',
  critique: 'bg-red-900 border-red-600',
  tag: 'bg-gray-800 border-gray-500',
  summary: 'bg-blue-900 border-blue-600',
  promise: 'bg-purple-900 border-purple-600',
  accept: 'bg-purple-900 border-purple-500',
  complete: 'bg-purple-800 border-purple-400',
  decline: 'bg-orange-900 border-orange-600',
  assess: 'bg-yellow-900 border-yellow-600',
};

const ROLE_BADGE: Record<string, string> = {
  human: 'bg-white text-gray-900',
  scout: 'bg-cyan-500 text-black',
  matchmaker: 'bg-green-500 text-black',
  'town-crier': 'bg-blue-500 text-black',
  skeptic: 'bg-red-500 text-black',
  narrator: 'bg-purple-500 text-white',
  'participant-standin': 'bg-yellow-400 text-black',
};

const KIND_BADGE: Record<string, string> = {
  match: 'bg-green-600 text-white',
  critique: 'bg-red-600 text-white',
  summary: 'bg-blue-600 text-white',
  tag: 'bg-gray-600 text-white',
  promise: 'bg-purple-600 text-white',
  accept: 'bg-purple-500 text-white',
  complete: 'bg-purple-400 text-black',
  decline: 'bg-orange-600 text-white',
  intent: 'bg-gray-600 text-white',
  assess: 'bg-yellow-600 text-black',
};

// ─── Components ───────────────────────────────────────────────────────────────

function Badge({ label, color }: { label: string; color: string }) {
  return (
    <span className={`inline-block px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wide ${color}`}>
      {label}
    </span>
  );
}

function ConfidencePill({ confidence }: { confidence: number }) {
  const muted = confidence < 0.6;
  return (
    <span className={`inline-block px-1.5 py-0.5 rounded text-xs font-mono ${muted ? 'text-gray-500' : 'text-green-300'}`}>
      {confidence.toFixed(2)}
    </span>
  );
}

function IntentCard({
  intent,
  selected,
  onClick,
  isNew,
}: {
  intent: LocalIntent;
  selected: boolean;
  onClick: () => void;
  isNew: boolean;
}) {
  const colorClass = KIND_COLORS[intent.kind] ?? 'bg-gray-800 border-gray-600';
  const roleBadge = intent.role ? ROLE_BADGE[intent.role] ?? 'bg-gray-500 text-white' : null;
  const kindBadge = KIND_BADGE[intent.kind] ?? 'bg-gray-600 text-white';
  const confidence = intent.payload?.confidence as number | undefined;

  return (
    <div
      onClick={onClick}
      className={`border rounded-lg p-3 mb-2 cursor-pointer transition-all duration-200 ${colorClass} ${
        selected ? 'ring-2 ring-white' : 'hover:brightness-110'
      } ${isNew ? 'opacity-0 animate-[fadeIn_0.3s_ease-in_forwards]' : ''}`}
    >
      <div className="flex items-center gap-2 mb-1 flex-wrap">
        <span className="text-xs text-gray-400 font-mono">{intent.author}</span>
        <Badge label={intent.kind} color={kindBadge} />
        {roleBadge && <Badge label={intent.role!} color={roleBadge} />}
        {confidence !== undefined && <ConfidencePill confidence={confidence} />}
        {!!intent.payload?.demo && <Badge label="demo" color="bg-yellow-600 text-black" />}
      </div>
      <p className="text-sm text-gray-200 whitespace-pre-wrap leading-relaxed line-clamp-3">
        {intent.content}
      </p>
      {intent.tags && intent.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-1">
          {intent.tags.map((t) => (
            <span key={t} className="text-xs px-1.5 py-0.5 bg-gray-700 text-gray-300 rounded">
              {t}
            </span>
          ))}
        </div>
      )}
      <div className="text-xs text-gray-500 mt-1">
        {new Date(intent.createdAt).toLocaleTimeString()}
        {intent.parentId && <span className="ml-2 text-gray-600">&darr; child</span>}
      </div>
    </div>
  );
}

function AgentCursorRow({ cursor }: { cursor: AgentCursor }) {
  const statusColors: Record<string, string> = {
    idle: 'text-gray-400',
    scanning: 'text-cyan-400',
    posting: 'text-green-400',
    error: 'text-red-400',
  };
  return (
    <div className="border border-gray-700 rounded p-2 mb-2 text-xs font-mono">
      <div className="flex items-center justify-between mb-1">
        <span className="text-white font-bold">{cursor.agentName}</span>
        <span className={statusColors[cursor.status] ?? 'text-gray-400'}>{cursor.status}</span>
      </div>
      <div className="text-gray-400">
        lastScan: {cursor.lastScanAt ? new Date(cursor.lastScanAt).toLocaleTimeString() : '—'}
      </div>
      <div className="text-gray-500 truncate">
        cursor: {cursor.cursor ? cursor.cursor.slice(0, 20) + '…' : '(none)'}
      </div>
    </div>
  );
}

// ─── Main page ─────────────────────────────────────────────────────────────────

export default function Dashboard() {
  const [allIntents, setAllIntents] = useState<LocalIntent[]>([]);
  const [cursors, setCursors] = useState<AgentCursor[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [childSpaceId, setChildSpaceId] = useState<string | null>(null);
  const [childIntents, setChildIntents] = useState<LocalIntent[]>([]);
  const [demoMode, setDemoMode] = useState(true);
  const [status, setStatus] = useState('');
  const [newIds, setNewIds] = useState<Set<string>>(new Set());
  const prevIdsRef = useRef<Set<string>>(new Set());

  const fetchAll = useCallback(async () => {
    try {
      const [intentsRes, cursorsRes] = await Promise.all([
        fetch('/api/intents/all'),
        fetch('/api/cursors'),
      ]);
      const { intents } = await intentsRes.json();
      const { cursors: c } = await cursorsRes.json();

      if (intents) {
        const incoming = intents as LocalIntent[];
        const incomingIds = new Set(incoming.map((i: LocalIntent) => i.id));
        const arrived = [...incomingIds].filter((id) => !prevIdsRef.current.has(id));
        if (arrived.length > 0) {
          setNewIds(new Set(arrived));
          setTimeout(() => setNewIds(new Set()), 600);
        }
        prevIdsRef.current = incomingIds;
        setAllIntents(incoming);
      }
      if (c) setCursors(c);
    } catch {
      // silent
    }
  }, []);

  const fetchChildSpace = useCallback(async (spaceId: string) => {
    try {
      const res = await fetch(`/api/intents/all?spaceId=${spaceId}`);
      const { intents } = await res.json();
      if (intents) setChildIntents(intents);
    } catch {
      setChildIntents([]);
    }
  }, []);

  useEffect(() => {
    fetchAll();
    const t = setInterval(fetchAll, 3000);
    return () => clearInterval(t);
  }, [fetchAll]);

  useEffect(() => {
    if (!childSpaceId) return;
    const firstLoad = window.setTimeout(() => fetchChildSpace(childSpaceId), 0);
    const t = window.setInterval(() => fetchChildSpace(childSpaceId), 3000);
    return () => {
      window.clearTimeout(firstLoad);
      window.clearInterval(t);
    };
  }, [childSpaceId, fetchChildSpace]);

  const rootIntents = allIntents.filter((i) => i.spaceId === 'root' && !i.parentId);
  const selectedIntent = allIntents.find((i) => i.id === selectedId);
  const children = selectedId
    ? allIntents.filter((i) => i.parentId === selectedId && i.spaceId === 'root')
    : [];
  const summaries = allIntents.filter((i) => i.kind === 'summary');
  const latestSummary = summaries[summaries.length - 1];

  const handleSeed = async () => {
    setStatus('Seeding…');
    const res = await fetch('/api/seed', { method: 'POST' });
    const data = await res.json();
    setStatus(`Seeded ${data.count ?? 0} intents`);
    fetchAll();
  };

  const handleDemoStart = async () => {
    setStatus('Starting demo timeline…');
    const res = await fetch('/api/demo', {
      method: 'POST',
      body: JSON.stringify({ action: 'start' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const data = await res.json();
    setStatus(data.ok ? 'Demo running — watch the intents arrive!' : data.error ?? 'Error');
  };

  const handleReset = async () => {
    setStatus('Resetting…');
    await fetch('/api/demo', {
      method: 'POST',
      body: JSON.stringify({ action: 'reset' }),
      headers: { 'Content-Type': 'application/json' },
    });
    setSelectedId(null);
    setChildSpaceId(null);
    setChildIntents([]);
    setAllIntents([]);
    setStatus('Room reset');
    fetchAll();
  };

  const handleEnter = async (intentId: string) => {
    const res = await fetch('/api/enter', {
      method: 'POST',
      body: JSON.stringify({ intentId }),
      headers: { 'Content-Type': 'application/json' },
    });
    const data = await res.json();
    if (data.spaceId) {
      setChildSpaceId(data.spaceId);
      fetchChildSpace(data.spaceId);
      setStatus(`Entered child space for ${intentId.slice(0, 12)}…`);
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 flex flex-col">
      {/* Header */}
      <header className="border-b border-gray-800 px-6 py-3 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Commons Copilot</h1>
          <p className="text-xs text-gray-500">Agents scan, self-select, coordinate — no dispatcher</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setDemoMode((v) => !v)}
            className={`px-3 py-1.5 rounded text-xs font-bold border ${
              demoMode
                ? 'bg-yellow-500 text-black border-yellow-400'
                : 'bg-gray-800 text-gray-300 border-gray-600'
            }`}
          >
            {demoMode ? '🎬 Demo Mode' : '🌀 Wild Mode'}
          </button>
          <button
            onClick={handleSeed}
            className="px-3 py-1.5 rounded text-xs font-semibold bg-gray-700 hover:bg-gray-600 border border-gray-600"
          >
            Seed Demo Room
          </button>
          <button
            onClick={handleDemoStart}
            className="px-3 py-1.5 rounded text-xs font-semibold bg-green-800 hover:bg-green-700 border border-green-600"
          >
            ▶ Run Demo Timeline
          </button>
          <button
            onClick={handleReset}
            className="px-3 py-1.5 rounded text-xs font-semibold bg-red-900 hover:bg-red-800 border border-red-700"
          >
            Reset Room
          </button>
        </div>
      </header>

      {status && (
        <div className="px-6 py-1.5 bg-gray-900 border-b border-gray-800 text-xs text-gray-400">
          {status}
        </div>
      )}

      {/* 3-column layout */}
      <div className="flex flex-1 overflow-hidden" style={{ height: 'calc(100vh - 64px)' }}>
        {/* LEFT: Room Commons */}
        <aside className="w-1/3 border-r border-gray-800 overflow-y-auto p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-gray-300 uppercase tracking-wider">Room Commons</h2>
            <span className="text-xs text-gray-500">{rootIntents.length} intents</span>
          </div>
          {rootIntents.length === 0 && (
            <p className="text-gray-600 text-sm text-center mt-8">
              No intents yet — click &quot;Seed Demo Room&quot; or &quot;Run Demo Timeline&quot;
            </p>
          )}
          {rootIntents.map((intent) => (
            <IntentCard
              key={intent.id}
              intent={intent}
              selected={selectedId === intent.id}
              onClick={() => {
                setSelectedId(intent.id);
                setChildSpaceId(null);
                setChildIntents([]);
              }}
              isNew={newIds.has(intent.id)}
            />
          ))}
        </aside>

        {/* MIDDLE: Selected Intent / Child Space */}
        <main className="w-1/3 border-r border-gray-800 overflow-y-auto p-4">
          {!selectedIntent ? (
            <div className="flex items-center justify-center h-full text-gray-600 text-sm">
              Select an intent to view its thread
            </div>
          ) : (
            <>
              <div className="mb-4">
                <div className="flex items-center gap-2 mb-2">
                  <h2 className="text-sm font-bold text-gray-300 uppercase tracking-wider">Selected Intent</h2>
                  {selectedIntent.kind === 'match' && (
                    <button
                      onClick={() => handleEnter(selectedIntent.id)}
                      className="text-xs px-2 py-1 bg-green-800 hover:bg-green-700 border border-green-600 rounded"
                    >
                      Enter Child Space →
                    </button>
                  )}
                </div>
                <IntentCard intent={selectedIntent} selected={false} onClick={() => {}} isNew={false} />
              </div>

              {children.length > 0 && (
                <div className="mb-4">
                  <h3 className="text-xs font-bold text-gray-400 uppercase mb-2">Responses</h3>
                  {children.map((c) => (
                    <div key={c.id} className="ml-3 border-l-2 border-gray-700 pl-3">
                      <IntentCard intent={c} selected={false} onClick={() => {}} isNew={newIds.has(c.id)} />
                    </div>
                  ))}
                </div>
              )}

              {childSpaceId && (
                <div>
                  <h3 className="text-xs font-bold text-purple-400 uppercase mb-2">
                    Child Collaboration Space
                    <span className="ml-2 text-gray-600 font-mono normal-case text-xs">
                      {childSpaceId.slice(0, 24)}…
                    </span>
                  </h3>
                  {childIntents.length === 0 && (
                    <p className="text-gray-600 text-xs">No posts yet in this space</p>
                  )}
                  {childIntents.map((c) => (
                    <IntentCard key={c.id} intent={c} selected={false} onClick={() => {}} isNew={newIds.has(c.id)} />
                  ))}
                </div>
              )}
            </>
          )}
        </main>

        {/* RIGHT: Agent Activity */}
        <aside className="w-1/3 overflow-y-auto p-4">
          <h2 className="text-sm font-bold text-gray-300 uppercase tracking-wider mb-3">Agent Activity</h2>

          {/* Per-agent cursor strip */}
          <div className="mb-4">
            <h3 className="text-xs font-bold text-gray-500 uppercase mb-2">
              Cursor Strip — proof of no shared queue
            </h3>
            {cursors.length === 0 && (
              <p className="text-gray-600 text-xs">
                Run <code className="bg-gray-800 px-1 rounded">npm run agents</code> to see independent cursors tick
              </p>
            )}
            {cursors.map((c) => (
              <AgentCursorRow key={`${c.agentName}__${c.spaceId}`} cursor={c} />
            ))}
          </div>

          {latestSummary && (
            <div className="mb-4">
              <h3 className="text-xs font-bold text-blue-400 uppercase mb-2">Latest Room Digest</h3>
              <div className="border border-blue-800 rounded p-3 bg-blue-950 text-xs text-blue-200 whitespace-pre-wrap leading-relaxed">
                {latestSummary.content}
              </div>
            </div>
          )}

          <div>
            <h3 className="text-xs font-bold text-gray-500 uppercase mb-2">
              Recent Agent Posts ({allIntents.filter((i) => i.role && i.role !== 'human').length})
            </h3>
            {allIntents
              .filter((i) => i.role && i.role !== 'human')
              .slice(-15)
              .reverse()
              .map((intent) => (
                <IntentCard
                  key={intent.id}
                  intent={intent}
                  selected={false}
                  onClick={() => setSelectedId(intent.id)}
                  isNew={newIds.has(intent.id)}
                />
              ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
