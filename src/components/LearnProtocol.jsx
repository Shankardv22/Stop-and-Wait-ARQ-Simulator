import React, { useState } from 'react';
import { BookOpen, CheckCircle2, AlertTriangle, RefreshCw, ShieldAlert } from 'lucide-react';

const SCENARIOS = [
  {
    id: 'normal',
    title: '1. Normal Operation (No Loss)',
    icon: CheckCircle2,
    color: 'text-emerald-500',
    steps: [
      'Sender transmits Frame with Seq=0 and starts the retransmission timer.',
      'Receiver expects Seq=0, accepts the payload, delivers it upward, and flips Expected Seq to 1.',
      'Receiver sends ACK 1 back to Sender.',
      'Sender receives ACK 1 before timeout, stops the timer, flips its Seq to 1, and sends the next frame.',
    ],
  },
  {
    id: 'data-loss',
    title: '2. Lost Data Packet',
    icon: AlertTriangle,
    color: 'text-rose-500',
    steps: [
      'Sender transmits Frame with Seq=0 and starts its timeout timer.',
      'The DATA frame is dropped in the noisy physical channel; Receiver never sees it.',
      'Sender waits until the timeout timer expires (0.0s remaining).',
      'Sender retransmits the exact same Frame with Seq=0 and restarts the timer.',
    ],
  },
  {
    id: 'ack-loss',
    title: '3. Lost ACK & Duplicate Detection',
    icon: RefreshCw,
    color: 'text-amber-500',
    steps: [
      'Sender transmits Frame (Seq=0). Receiver accepts it, delivers data, flips Expected Seq to 1, and sends ACK 1.',
      'ACK 1 is lost in transit! Sender never receives it and eventually times out.',
      'Sender retransmits Frame (Seq=0). Receiver sees Seq=0 != Expected (1) — a duplicate!',
      'Receiver discards the duplicate payload (preventing corrupted data) and resends ACK 1.',
    ],
  },
  {
    id: 'seq-bits',
    title: '4. Why 1-Bit Sequence Numbers (0 & 1)?',
    icon: ShieldAlert,
    color: 'text-blue-500',
    steps: [
      'Because Stop-and-Wait allows only 1 unacknowledged packet in flight at a time,',
      'the Receiver only needs to distinguish between the current frame and its immediate predecessor.',
      'Modulo-2 arithmetic (0 -> 1 -> 0 -> 1) requires only 1 bit in the frame header.',
    ],
  },
];

export default function LearnProtocol({ onStartSim }) {
  const [activeId, setActiveId] = useState('normal');
  const activeScenario = SCENARIOS.find((s) => s.id === activeId) || SCENARIOS[0];
  const ActiveIcon = activeScenario.icon;

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-2xl p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
              <BookOpen className="h-5 w-5 text-blue-500" />
              Learn Stop-and-Wait ARQ
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Interactive Computer Networks study guide covering protocol mechanics, error
              recovery, and efficiency analysis.
            </p>
          </div>
          <button
            onClick={onStartSim}
            className="rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2 text-xs font-semibold text-white shadow-md transition hover:brightness-110"
          >
            Try in Live Simulation
          </button>
        </div>

        {/* Interactive Scenario Selector */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SCENARIOS.map((s) => {
            const Icon = s.icon;
            const selected = s.id === activeId;
            return (
              <button
                key={s.id}
                onClick={() => setActiveId(s.id)}
                className={`rounded-xl border p-3.5 text-left transition ${
                  selected
                    ? 'border-blue-500/60 bg-blue-500/10 ring-1 ring-blue-500/30'
                    : 'border-slate-200/80 bg-white/60 hover:bg-slate-50 dark:border-white/10 dark:bg-white/[0.02] dark:hover:bg-white/[0.05]'
                }`}
              >
                <Icon className={`h-4 w-4 ${s.color}`} />
                <div className="mt-2 text-xs font-bold text-slate-900 dark:text-white">
                  {s.title}
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Scenario Walkthrough */}
        <div className="mt-5 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5 dark:border-white/10 dark:bg-[#070d1f]/60">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <ActiveIcon className={`h-4 w-4 ${activeScenario.color}`} />
            {activeScenario.title}
          </div>
          <ol className="mt-3 space-y-2.5">
            {activeScenario.steps.map((step, i) => (
              <li key={i} className="flex items-start gap-3 text-xs text-slate-700 dark:text-slate-300">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-500/15 font-mono text-[11px] font-bold text-blue-600 dark:text-blue-400">
                  {i + 1}
                </span>
                <span className="pt-0.5 leading-relaxed">{step}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {/* Efficiency Formula & Comparison */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="glass-card rounded-2xl p-5 lg:col-span-5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Channel Utilization Formula
          </h3>
          <div className="mt-3 rounded-xl border border-blue-500/20 bg-blue-500/5 p-4 font-mono text-xs text-blue-600 dark:text-blue-300">
            U = T_trans / (T_trans + 2 · T_prop) = 1 / (1 + 2a)
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Where <strong>a = T_prop / T_trans</strong>. When propagation delay is large compared to
            frame transmission time, Stop-and-Wait spends most of its time waiting for ACKs —
            motivating pipelined protocols like Go-Back-N and Selective Repeat.
          </p>
        </div>

        <div className="glass-card rounded-2xl p-5 lg:col-span-7">
          <h3 className="mb-3 text-sm font-bold text-slate-900 dark:text-white">
            ARQ Protocol Comparison
          </h3>
          <div className="grid grid-cols-4 gap-2 border-b border-slate-200/80 pb-2 font-mono text-[11px] font-semibold text-slate-500 dark:border-white/10 dark:text-slate-400">
            <div>Protocol</div>
            <div>Sender Win</div>
            <div>Receiver Win</div>
            <div>Complexity</div>
          </div>
          <div className="divide-y divide-slate-200/60 text-xs dark:divide-white/5">
            <div className="grid grid-cols-4 gap-2 py-2.5 font-semibold text-blue-600 dark:text-blue-400">
              <div>Stop-and-Wait</div>
              <div className="font-mono">1</div>
              <div className="font-mono">1</div>
              <div>Low</div>
            </div>
            <div className="grid grid-cols-4 gap-2 py-2.5 text-slate-700 dark:text-slate-300">
              <div>Go-Back-N</div>
              <div className="font-mono">N (2^k - 1)</div>
              <div className="font-mono">1</div>
              <div>Medium</div>
            </div>
            <div className="grid grid-cols-4 gap-2 py-2.5 text-slate-700 dark:text-slate-300">
              <div>Selective Repeat</div>
              <div className="font-mono">N (2^(k-1))</div>
              <div className="font-mono">N (2^(k-1))</div>
              <div>High</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
