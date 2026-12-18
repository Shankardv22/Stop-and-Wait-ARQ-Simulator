import React from 'react';
import {
  Send,
  CheckCircle2,
  XCircle,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  Monitor,
  Server,
  ArrowRight,
  Play,
  Activity,
} from 'lucide-react';

export default function Dashboard({ sim, onNavigate }) {
  const { simState, queue, successRate, isRunning, start } = sim;
  const { metrics, senderState, receiverState, senderSeq, receiverExpectedSeq, events, narration } =
    simState;

  const statCards = [
    {
      label: 'Total Packets',
      value: queue.length,
      sub: `${metrics.totalTransmissions} total tx attempts`,
      icon: Send,
      accent: 'from-blue-500 to-cyan-500',
      textAccent: 'text-blue-500',
    },
    {
      label: 'Successfully Transmitted',
      value: metrics.uniqueDelivered,
      sub: `of ${queue.length} queued frames`,
      icon: CheckCircle2,
      accent: 'from-emerald-500 to-teal-500',
      textAccent: 'text-emerald-500',
    },
    {
      label: 'Packets Lost',
      value: metrics.packetsLost + metrics.acksLost,
      sub: `${metrics.packetsLost} DATA • ${metrics.acksLost} ACK`,
      icon: XCircle,
      accent: 'from-rose-500 to-pink-500',
      textAccent: 'text-rose-500',
    },
    {
      label: 'Retransmissions',
      value: metrics.retransmissions,
      sub: `${metrics.duplicatesDiscarded} duplicates discarded`,
      icon: RefreshCw,
      accent: 'from-amber-500 to-orange-500',
      textAccent: 'text-amber-500',
    },
    {
      label: 'Successful Acknowledgements',
      value: metrics.successfulAcks,
      sub: 'Verified by Sender',
      icon: ShieldCheck,
      accent: 'from-violet-500 to-purple-500',
      textAccent: 'text-violet-500',
    },
    {
      label: 'Transmission Success Rate',
      value: `${successRate}%`,
      sub: 'Delivery efficiency',
      icon: TrendingUp,
      accent: 'from-indigo-500 to-blue-500',
      textAccent: 'text-indigo-500',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="glass-card relative overflow-hidden rounded-2xl p-6">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-gradient-to-br from-blue-500/20 to-violet-500/20 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/15 px-3 py-1 text-xs font-semibold text-blue-600 dark:text-blue-400">
              <Activity className="h-3.5 w-3.5" />
              Data Link Layer • Error & Flow Control
            </span>
            <h2 className="mt-2.5 text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
              Stop-and-Wait ARQ Control Center
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
              Monitor real-time frame delivery, sequence number toggling (0/1), timeout recovery, and
              duplicate frame detection across a simulated lossy channel.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2.5">
            <button
              onClick={() => {
                if (!isRunning && senderState !== 'COMPLETE') start();
                onNavigate('simulation');
              }}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-blue-500/25 transition hover:brightness-110"
            >
              <Play className="h-4 w-4" />
              Open Live Simulation
            </button>
            <button
              onClick={() => onNavigate('learn')}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
            >
              Protocol Guide
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 6 Dynamic Statistic Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="glass-card group rounded-2xl p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-500/30"
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {card.label}
                  </div>
                  <div className="mt-2 font-mono text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                    {card.value}
                  </div>
                  <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{card.sub}</div>
                </div>
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${card.accent} text-white shadow-md`}
                >
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Node Status + Current Transmission Status */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Sender Status */}
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/15 text-blue-500">
                <Monitor className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Sender Status</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Host A • Transmitter</p>
              </div>
            </div>
            <span className="rounded-full bg-blue-500/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-blue-600 dark:text-blue-400">
              {senderState}
            </span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-slate-100/80 p-3 dark:bg-white/[0.04]">
              <div className="text-slate-500 dark:text-slate-400">Active Seq Bit</div>
              <div className="mt-1 font-mono text-lg font-bold text-slate-900 dark:text-white">
                {senderSeq}
              </div>
            </div>
            <div className="rounded-xl bg-slate-100/80 p-3 dark:bg-white/[0.04]">
              <div className="text-slate-500 dark:text-slate-400">Window Size</div>
              <div className="mt-1 font-mono text-lg font-bold text-slate-900 dark:text-white">
                1 Frame
              </div>
            </div>
          </div>
        </div>

        {/* Receiver Status */}
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15 text-violet-500">
                <Server className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Receiver Status
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Host B • Verifier</p>
              </div>
            </div>
            <span className="rounded-full bg-violet-500/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-violet-600 dark:text-violet-400">
              {receiverState}
            </span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-slate-100/80 p-3 dark:bg-white/[0.04]">
              <div className="text-slate-500 dark:text-slate-400">Expected Seq</div>
              <div className="mt-1 font-mono text-lg font-bold text-slate-900 dark:text-white">
                {receiverExpectedSeq}
              </div>
            </div>
            <div className="rounded-xl bg-slate-100/80 p-3 dark:bg-white/[0.04]">
              <div className="text-slate-500 dark:text-slate-400">Duplicates Dropped</div>
              <div className="mt-1 font-mono text-lg font-bold text-slate-900 dark:text-white">
                {metrics.duplicatesDiscarded}
              </div>
            </div>
          </div>
        </div>

        {/* Current Transmission Status */}
        <div className="glass-card rounded-2xl p-5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Current Transmission Status
          </h3>
          <div className="mt-3 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 dark:border-white/10 dark:bg-white/[0.03]">
            <div className="text-xs font-semibold text-blue-600 dark:text-blue-400">
              {narration.stepTitle}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {narration.description}
            </p>
          </div>
        </div>
      </div>

      {/* Recent Packet Activity & Protocol Overview */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="glass-card rounded-2xl p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Recent Packet Activity
            </h3>
            <button
              onClick={() => onNavigate('monitor')}
              className="text-xs font-semibold text-blue-500 hover:underline"
            >
              View Full Monitor
            </button>
          </div>

          {events.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500 dark:border-white/10 dark:text-slate-400">
              No transmission events yet. Start the simulation to observe live packets and ACKs.
            </div>
          ) : (
            <div className="space-y-2.5">
              {events.slice(0, 6).map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200/70 bg-white/60 px-3.5 py-2.5 text-xs dark:border-white/10 dark:bg-white/[0.02]"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-[11px] text-slate-400">{ev.timestamp}</span>
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                        ev.status === 'DATA_LOST' ||
                        ev.status === 'ACK_LOST' ||
                        ev.status === 'TIMEOUT'
                          ? 'bg-rose-500/15 text-rose-500'
                          : ev.status === 'TRANSMISSION_COMPLETE' || ev.status === 'FILE_SELECTED'
                          ? 'bg-emerald-500/15 text-emerald-500'
                          : ev.type === 'ACK'
                          ? 'bg-violet-500/15 text-violet-500'
                          : 'bg-blue-500/15 text-blue-500'
                      }`}
                    >
                      {ev.type}
                    </span>
                    <span className="font-medium text-slate-800 dark:text-slate-200">{ev.note}</span>
                  </div>
                  <span className="ml-2 shrink-0 font-mono text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {ev.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass-card rounded-2xl p-5 lg:col-span-5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Stop-and-Wait ARQ Overview
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Stop-and-Wait ARQ is a fundamental Data Link Layer protocol providing reliable,
            in-order delivery over an unreliable physical medium:
          </p>
          <ul className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-300">
            <li className="flex items-start gap-2">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
              <span>
                <strong>1-Bit Sequence Numbers (0 &amp; 1):</strong> Distinguishes new frames from
                retransmitted duplicates.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-500" />
              <span>
                <strong>Positive Acknowledgements:</strong> Receiver sends an ACK for every valid
                frame before Sender advances.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
              <span>
                <strong>Timeout &amp; Retransmission:</strong> If DATA or ACK is lost, Sender&apos;s
                timer expires and resends the identical frame.
              </span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
