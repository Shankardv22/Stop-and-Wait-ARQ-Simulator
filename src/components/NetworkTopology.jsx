import React from 'react';
import { Monitor, Server, ArrowLeftRight, Layers, Cpu, Gauge } from 'lucide-react';

export default function NetworkTopology({ sim }) {
  const { config, simState, queue } = sim;
  const { senderSeq, receiverExpectedSeq, senderState, receiverState, inFlight } = simState;

  const rttSec = (config.propSec * 2).toFixed(2);
  const channelUtil = ((0.35 / (0.35 + config.propSec * 2)) * 100).toFixed(1);

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-2xl p-6">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Network Topology &amp; Layer Architecture
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Point-to-point full-duplex Stop-and-Wait ARQ link topology showing protocol stack layers
          and live channel telemetry.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Sender Stack */}
          <div className="rounded-2xl border border-blue-500/30 bg-blue-500/[0.04] p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white">
                <Monitor className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  Host A (Sender)
                </div>
                <div className="font-mono text-xs text-blue-500">
                  State: {senderState} • Seq: {senderSeq}
                </div>
              </div>
            </div>

            <div className="mt-4 space-y-2.5 text-xs">
              <div className="rounded-xl border border-slate-200/80 bg-white/70 p-3 dark:border-white/10 dark:bg-white/[0.03]">
                <div className="font-semibold text-slate-800 dark:text-slate-200">
                  Application / Network Layer
                </div>
                <div className="mt-0.5 text-slate-500 dark:text-slate-400">
                  Generates {queue.length} SDUs queued for reliable delivery.
                </div>
              </div>
              <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-3">
                <div className="font-semibold text-blue-700 dark:text-blue-300">
                  Data Link Layer (ARQ)
                </div>
                <div className="mt-0.5 text-slate-600 dark:text-slate-300">
                  Appends 1-bit Seq ({senderSeq}), buffers frame, starts {config.timeoutSec.toFixed(1)}s
                  timer.
                </div>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-white/70 p-3 dark:border-white/10 dark:bg-white/[0.03]">
                <div className="font-semibold text-slate-800 dark:text-slate-200">
                  Physical Medium Interface
                </div>
                <div className="mt-0.5 text-slate-500 dark:text-slate-400">
                  Transmits bits onto forward Data Channel.
                </div>
              </div>
            </div>
          </div>

          {/* Physical Channel Characteristics */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5 dark:border-white/10 dark:bg-white/[0.02]">
            <div>
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <ArrowLeftRight className="h-4 w-4 text-cyan-500" />
                Communication Channels
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Simulated noisy point-to-point link with independent forward &amp; reverse paths.
              </p>
            </div>

            <div className="my-5 space-y-3 font-mono text-xs">
              <div className="flex items-center justify-between rounded-xl bg-white p-3 dark:bg-[#070d1f]">
                <span className="text-slate-500 dark:text-slate-400">Propagation Delay (Tp)</span>
                <span className="font-bold text-slate-900 dark:text-white">{config.propSec}s</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-white p-3 dark:bg-[#070d1f]">
                <span className="text-slate-500 dark:text-slate-400">Round-Trip Time (RTT)</span>
                <span className="font-bold text-blue-500">{rttSec}s</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-white p-3 dark:bg-[#070d1f]">
                <span className="text-slate-500 dark:text-slate-400">Forward Loss Prob.</span>
                <span className="font-bold text-rose-500">{config.dataLossRate}%</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-white p-3 dark:bg-[#070d1f]">
                <span className="text-slate-500 dark:text-slate-400">Reverse ACK Loss</span>
                <span className="font-bold text-amber-500">{config.ackLossRate}%</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-white p-3 dark:bg-[#070d1f]">
                <span className="text-slate-500 dark:text-slate-400">Active In-Flight</span>
                <span className="font-bold text-emerald-500">
                  {inFlight ? `${inFlight.kind} (${inFlight.frameId})` : 'IDLE'}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-2.5 text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-cyan-700 dark:text-cyan-300">
                <Gauge className="h-4 w-4" />
                Est. Link Utilization
              </span>
              <span className="font-mono font-bold text-cyan-700 dark:text-cyan-300">
                {channelUtil}%
              </span>
            </div>
          </div>

          {/* Receiver Stack */}
          <div className="rounded-2xl border border-violet-500/30 bg-violet-500/[0.04] p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-600 text-white">
                <Server className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  Host B (Receiver)
                </div>
                <div className="font-mono text-xs text-violet-500">
                  State: {receiverState} • Expected: {receiverExpectedSeq}
                </div>
              </div>
            </div>

            <div className="mt-4 space-y-2.5 text-xs">
              <div className="rounded-xl border border-slate-200/80 bg-white/70 p-3 dark:border-white/10 dark:bg-white/[0.03]">
                <div className="font-semibold text-slate-800 dark:text-slate-200">
                  Application Delivery Buffer
                </div>
                <div className="mt-0.5 text-slate-500 dark:text-slate-400">
                  Receives strictly ordered, deduplicated payloads.
                </div>
              </div>
              <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-3">
                <div className="font-semibold text-violet-700 dark:text-violet-300">
                  Data Link Layer (Verifier)
                </div>
                <div className="mt-0.5 text-slate-600 dark:text-slate-300">
                  Checks Seq == {receiverExpectedSeq}. Discards duplicates &amp; generates ACK.
                </div>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-white/70 p-3 dark:border-white/10 dark:bg-white/[0.03]">
                <div className="font-semibold text-slate-800 dark:text-slate-200">
                  Physical Medium Interface
                </div>
                <div className="mt-0.5 text-slate-500 dark:text-slate-400">
                  Receives DATA frames and emits ACK frames.
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Key Architectural Properties */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="glass-card flex items-start gap-3.5 rounded-2xl p-5">
          <div className="rounded-xl bg-blue-500/15 p-2.5 text-blue-500">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Half-Duplex Frame Discipline
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Only one unacknowledged frame is ever in flight at a time (Sender Window = 1, Receiver
              Window = 1), keeping buffer requirements minimal.
            </p>
          </div>
        </div>
        <div className="glass-card flex items-start gap-3.5 rounded-2xl p-5">
          <div className="rounded-xl bg-violet-500/15 p-2.5 text-violet-500">
            <Cpu className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              1-Bit Modulo-2 Sequence Space
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Because at most one packet is outstanding, alternating between sequence numbers 0 and 1
              is sufficient to detect every duplicate frame.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
