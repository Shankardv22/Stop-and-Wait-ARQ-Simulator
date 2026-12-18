import React, { useMemo, useState } from 'react';
import { Search, Filter, Activity } from 'lucide-react';

const FILTERS = [
  'ALL',
  'DATA_SENT',
  'DATA_RECEIVED',
  'ACK_SENT',
  'ACK_RECEIVED',
  'DATA_LOST',
  'ACK_LOST',
  'TIMEOUT',
  'RETRANSMISSION',
  'DUPLICATE_DISCARDED',
  'FILE_SELECTED',
  'TRANSMISSION_COMPLETE',
];

export default function PacketMonitor({ sim }) {
  const { events } = sim.simState;
  const [filter, setFilter] = useState('ALL');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    return events.filter((ev) => {
      const matchesFilter =
        filter === 'ALL' ||
        ev.type === filter ||
        ev.status === filter;

      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        ev.frameId.toLowerCase().includes(q) ||
        ev.payload.toLowerCase().includes(q) ||
        ev.note.toLowerCase().includes(q) ||
        ev.status.toLowerCase().includes(q);

      return matchesFilter && matchesQuery;
    });
  }, [events, filter, query]);

  const statusBadge = (status) => {
    switch (status) {
      case 'ACK_RECEIVED':
      case 'DATA_RECEIVED':
      case 'TRANSMISSION_COMPLETE':
        return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400';
      case 'DATA_LOST':
      case 'ACK_LOST':
      case 'TIMEOUT':
        return 'bg-rose-500/15 text-rose-600 dark:text-rose-400';
      case 'RETRANSMISSION':
      case 'DUPLICATE_DISCARDED':
        return 'bg-amber-500/15 text-amber-600 dark:text-amber-400';
      case 'FILE_SELECTED':
        return 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400';
      case 'ACK_SENT':
        return 'bg-violet-500/15 text-violet-600 dark:text-violet-400';
      default:
        return 'bg-blue-500/15 text-blue-600 dark:text-blue-400';
    }
  };

  return (
    <div className="space-y-5">
      <div className="glass-card rounded-2xl p-5">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
              <Activity className="h-5 w-5 text-blue-500" />
              Live Packet Monitor
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Real-time frame-level telemetry capturing DATA frames, ACKs, drops, timeouts, and
              duplicate discards.
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search frame, payload, note..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none dark:border-white/10 dark:bg-[#070d1f] dark:text-white"
            />
          </div>
        </div>

        {/* Filter Pills */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Filter className="mr-1 h-3.5 w-3.5 text-slate-400" />
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-lg px-3 py-1 font-mono text-[11px] font-semibold transition ${
                filter === f
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10'
              }`}
            >
              {f.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Packet Feed */}
      <div className="glass-card overflow-hidden rounded-2xl">
        <div className="hidden grid-cols-12 gap-3 border-b border-slate-200/80 bg-slate-50/70 px-5 py-3 font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-400 md:grid">
          <div className="col-span-2">Timestamp</div>
          <div className="col-span-1">Frame</div>
          <div className="col-span-1">Type</div>
          <div className="col-span-1">Seq/Ack</div>
          <div className="col-span-3">Payload / Event</div>
          <div className="col-span-2">Status</div>
          <div className="col-span-2 text-right">RTT / Detail</div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">
            No matching packet events recorded yet. Run the simulation to capture live frames.
          </div>
        ) : (
          <div className="divide-y divide-slate-200/70 dark:divide-white/5">
            {filtered.map((ev) => (
              <div
                key={ev.id}
                className="grid grid-cols-1 items-center gap-2 px-5 py-3.5 text-xs transition hover:bg-slate-50/70 dark:hover:bg-white/[0.02] md:grid-cols-12 md:gap-3"
              >
                <div className="col-span-2 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  {ev.timestamp}
                </div>
                <div className="col-span-1 font-mono font-bold text-slate-800 dark:text-slate-200">
                  {ev.frameId}
                </div>
                <div className="col-span-1">
                  <span
                    className={`inline-block rounded px-2 py-0.5 font-mono text-[10px] font-bold ${
                      ev.type === 'ACK'
                        ? 'bg-violet-500/15 text-violet-500'
                        : ev.type === 'TIMEOUT'
                        ? 'bg-amber-500/15 text-amber-500'
                        : 'bg-blue-500/15 text-blue-500'
                    }`}
                  >
                    {ev.type}
                  </span>
                </div>
                <div className="col-span-1 font-mono font-bold text-slate-700 dark:text-slate-300">
                  {ev.seqBit}
                </div>
                <div className="col-span-3 truncate font-mono text-slate-700 dark:text-slate-200">
                  {ev.payload}
                </div>
                <div className="col-span-2">
                  <span
                    className={`inline-block rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold ${statusBadge(
                      ev.status
                    )}`}
                  >
                    {ev.status}
                  </span>
                </div>
                <div className="col-span-2 text-right font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  {ev.rttMs ? `${ev.rttMs} ms RTT` : '—'}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
