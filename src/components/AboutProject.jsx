import React from 'react';
import { Info, Cpu, Layers, Code2, ShieldCheck } from 'lucide-react';

export default function AboutProject() {
  const stack = [
    'React 19 + Vite',
    'Tailwind CSS v4',
    'Framer Motion',
    'Lucide React Icons',
    'Recharts Telemetry',
    'Client-Side 60fps ARQ Engine',
  ];

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-2xl p-6">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 text-white shadow-lg shadow-blue-500/25">
            <Info className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              About This Project
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
              <strong>STOP-AND-WAIT ARQ SIMULATOR</strong> is an interactive Computer Networks
              micro-project demonstrating how the Data Link Layer achieves reliable, ordered data
              delivery over an unreliable physical channel using 1-bit sequence numbers, positive
              acknowledgements, timeout timers, and duplicate frame detection.
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200/80 bg-white/60 p-4 dark:border-white/10 dark:bg-white/[0.02]">
            <Layers className="h-5 w-5 text-blue-500" />
            <h3 className="mt-2.5 text-sm font-bold text-slate-900 dark:text-white">
              OSI Layer 2 Focus
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Models framing, sequence numbering (0/1), flow control, and ARQ error recovery.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-white/60 p-4 dark:border-white/10 dark:bg-white/[0.02]">
            <ShieldCheck className="h-5 w-5 text-emerald-500" />
            <h3 className="mt-2.5 text-sm font-bold text-slate-900 dark:text-white">
              Deterministic &amp; Stochastic Faults
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Test both probabilistic channel loss rates and one-click manual DATA/ACK drops.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-white/60 p-4 dark:border-white/10 dark:bg-white/[0.02]">
            <Cpu className="h-5 w-5 text-violet-500" />
            <h3 className="mt-2.5 text-sm font-bold text-slate-900 dark:text-white">
              Zero-Backend Architecture
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Runs 100% client-side with a requestAnimationFrame protocol state machine.
            </p>
          </div>
        </div>

        <div className="mt-6 border-t border-slate-200/80 pt-5 dark:border-white/10">
          <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <Code2 className="h-4 w-4 text-blue-500" />
            Technology Stack
          </div>
          <div className="flex flex-wrap gap-2">
            {stack.map((tech) => (
              <span
                key={tech}
                className="rounded-lg border border-slate-200/80 bg-slate-100/80 px-3 py-1.5 font-mono text-xs font-medium text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
