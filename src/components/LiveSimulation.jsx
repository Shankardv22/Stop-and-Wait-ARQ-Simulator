import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import SpaceTimeDiagram from './SpaceTimeDiagram';
import { formatFileSize } from '../engine/useArqSimulation';
import {
  Play,
  Pause,
  SkipForward,
  RotateCcw,
  Monitor,
  Server,
  ArrowRight,
  ArrowLeft,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Flame,
  Send,
  Layers,
  Sliders,
  ZapOff,
  Upload,
  FileText,
  Trash2,
  Download,
  Timer,
} from 'lucide-react';

const PHASE_STYLES = {
  IDLE: 'border-slate-500/30 bg-slate-500/10 text-slate-600 dark:text-slate-300',
  SEND: 'border-blue-500/40 bg-blue-500/10 text-blue-600 dark:text-blue-300',
  ACK: 'border-violet-500/40 bg-violet-500/10 text-violet-600 dark:text-violet-300',
  ACK_RECEIVED: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300',
  LOSS: 'border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-300',
  TIMEOUT: 'border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-300',
  DUPLICATE: 'border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-300',
  COMPLETE: 'border-emerald-500/50 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300',
};

export default function LiveSimulation({ sim }) {
  const {
    config,
    updateConfig,
    queue,
    isRunning,
    simState,
    formattedElapsed,
    selectedFile,
    fileError,
    reconstructedFile,
    selectFile,
    removeFile,
    forcedFaults,
    start,
    pause,
    stepNext,
    reset,
    forceDropNextData,
    forceDropNextAck,
    applyCustomPayload,
  } = sim;

  const [payloadDraft, setPayloadDraft] = useState(config.payloadInput || '');
  const [simView, setSimView] = useState('split'); // 'split' | 'ladder' | 'topology'
  const fileInputRef = useRef(null);

  const {
    currentIndex,
    senderSeq,
    receiverExpectedSeq,
    senderState,
    receiverState,
    inFlight,
    timerActive,
    timeoutRemaining,
    timeoutTotal,
    deliveredPackets,
    metrics,
    narration,
  } = simState;

  const progressPercent =
    queue.length > 0 ? Math.round((metrics.successfulAcks / queue.length) * 100) : 0;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      selectFile(file);
    }
    e.target.value = '';
  };

  const timeoutRatio = timeoutTotal > 0 ? Math.max(0, timeoutRemaining / timeoutTotal) : 0;
  const isLowTimer = timerActive && timeoutRemaining <= 1.1;

  const handlePayloadSubmit = (e) => {
    e.preventDefault();
    applyCustomPayload(payloadDraft);
  };

  return (
    <div className="space-y-5">
      {/* Live Protocol Narration Banner */}
      <motion.div
        key={narration.stepTitle}
        initial={{ opacity: 0.7, y: -4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className={`glass-card rounded-2xl border p-4 ${PHASE_STYLES[narration.phase] || PHASE_STYLES.IDLE}`}
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 rounded-lg bg-current/10 p-2">
              {narration.phase === 'LOSS' || narration.phase === 'TIMEOUT' ? (
                <AlertTriangle className="h-4 w-4" />
              ) : narration.phase === 'COMPLETE' || narration.phase === 'ACK_RECEIVED' ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight">{narration.stepTitle}</div>
              <p className="mt-0.5 text-xs opacity-90 sm:text-sm">{narration.description}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
            <div className="flex rounded-xl border border-black/10 bg-black/5 p-0.5 text-[11px] font-semibold dark:border-white/10 dark:bg-white/5">
              {[
                { id: 'split', label: 'Split View' },
                { id: 'ladder', label: 'Space-Time Diagram' },
                { id: 'topology', label: 'Channel View' },
              ].map((v) => (
                <button
                  key={v.id}
                  onClick={() => setSimView(v.id)}
                  className={`rounded-lg px-2.5 py-1 transition ${
                    simView === v.id
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'opacity-75 hover:opacity-100'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
            <div className="flex shrink-0 items-center gap-1.5 rounded-full bg-black/10 px-3 py-1 font-mono text-xs font-semibold dark:bg-white/10">
              <Timer className="h-3.5 w-3.5 text-cyan-500" />
              <span>{formattedElapsed}</span>
            </div>
            <div className="flex shrink-0 items-center gap-2 rounded-full bg-black/10 px-3 py-1 font-mono text-xs font-semibold dark:bg-white/10">
              Frame {Math.min(currentIndex + 1, queue.length)} / {queue.length}
            </div>
          </div>
        </div>
      </motion.div>

      {/* File Selection, Elapsed Timer & Transmission Progress Panel */}
      <div className="glass-card rounded-2xl p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-blue-500">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                File Transmission &amp; Simulation Timer
              </h3>
              {selectedFile ? (
                <p className="mt-0.5 font-mono text-xs text-slate-600 dark:text-slate-300">
                  <span className="font-semibold text-blue-500">{selectedFile.name}</span> •{' '}
                  {selectedFile.ext} • {formatFileSize(selectedFile.size)} •{' '}
                  {selectedFile.totalFrames} frames
                </p>
              ) : (
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  No file selected — choose a file (TXT, PDF, DOC/DOCX, JPG/PNG, CSV, ZIP) to
                  transmit real chunks via Stop-and-Wait ARQ.
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.pdf,.doc,.docx,.jpg,.jpeg,.png,.csv,.zip"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isRunning}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-md shadow-blue-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" />
              {selectedFile ? 'Choose Another File' : 'Choose File'}
            </button>

            {selectedFile && (
              <button
                type="button"
                onClick={removeFile}
                disabled={isRunning}
                className="flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-50 dark:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove File
              </button>
            )}

            {reconstructedFile && (
              <a
                href={reconstructedFile.url}
                download={`reconstructed_${reconstructedFile.name}`}
                className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-md shadow-emerald-500/25 transition hover:brightness-110"
              >
                <Download className="h-3.5 w-3.5" />
                Download Reconstructed File
              </a>
            )}
          </div>
        </div>

        {fileError && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-600 dark:text-rose-300">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{fileError}</span>
          </div>
        )}

        {reconstructedFile && (
          <div className="mt-3 flex items-center justify-between rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-700 dark:text-emerald-300">
            <span className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-4 w-4" />
              File reconstructed in original order!
            </span>
            <span className="font-mono font-semibold">
              Verified Size: {formatFileSize(reconstructedFile.size)} /{' '}
              {formatFileSize(selectedFile?.size || 0)}
            </span>
          </div>
        )}

        {/* Progress Bar */}
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600 dark:text-slate-300">
              Transmission Progress
            </span>
            <span className="font-mono font-bold text-blue-500">{progressPercent}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-500 transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Live Telemetry Summary Grid */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-4 lg:grid-cols-8">
          <div className="rounded-xl bg-slate-100/80 p-2.5 dark:bg-white/[0.03]">
            <div className="text-[10px] text-slate-500 dark:text-slate-400">Elapsed Time</div>
            <div className="mt-0.5 font-mono font-bold text-cyan-600 dark:text-cyan-400">
              {formattedElapsed}
            </div>
          </div>
          <div className="rounded-xl bg-slate-100/80 p-2.5 dark:bg-white/[0.03]">
            <div className="text-[10px] text-slate-500 dark:text-slate-400">Timeout Timer</div>
            <div className="mt-0.5 font-mono font-bold text-amber-500">
              {timerActive ? `${timeoutRemaining.toFixed(1)}s` : `${timeoutTotal.toFixed(1)}s`}
            </div>
          </div>
          <div className="rounded-xl bg-slate-100/80 p-2.5 dark:bg-white/[0.03]">
            <div className="text-[10px] text-slate-500 dark:text-slate-400">Current Frame</div>
            <div className="mt-0.5 font-mono font-bold text-slate-900 dark:text-white">
              {Math.min(currentIndex + 1, queue.length)} / {queue.length}
            </div>
          </div>
          <div className="rounded-xl bg-slate-100/80 p-2.5 dark:bg-white/[0.03]">
            <div className="text-[10px] text-slate-500 dark:text-slate-400">Transmitted</div>
            <div className="mt-0.5 font-mono font-bold text-emerald-500">
              {metrics.uniqueDelivered}
            </div>
          </div>
          <div className="rounded-xl bg-slate-100/80 p-2.5 dark:bg-white/[0.03]">
            <div className="text-[10px] text-slate-500 dark:text-slate-400">Acknowledged</div>
            <div className="mt-0.5 font-mono font-bold text-violet-500">
              {metrics.successfulAcks}
            </div>
          </div>
          <div className="rounded-xl bg-slate-100/80 p-2.5 dark:bg-white/[0.03]">
            <div className="text-[10px] text-slate-500 dark:text-slate-400">Lost DATA</div>
            <div className="mt-0.5 font-mono font-bold text-rose-500">{metrics.packetsLost}</div>
          </div>
          <div className="rounded-xl bg-slate-100/80 p-2.5 dark:bg-white/[0.03]">
            <div className="text-[10px] text-slate-500 dark:text-slate-400">Lost ACK</div>
            <div className="mt-0.5 font-mono font-bold text-rose-400">{metrics.acksLost}</div>
          </div>
          <div className="rounded-xl bg-slate-100/80 p-2.5 dark:bg-white/[0.03]">
            <div className="text-[10px] text-slate-500 dark:text-slate-400">Retransmits</div>
            <div className="mt-0.5 font-mono font-bold text-amber-500">
              {metrics.retransmissions}
            </div>
          </div>
        </div>
      </div>

      {/* Main Network Topology Stage */}
      {(simView === 'split' || simView === 'topology') && (
      <div className="glass-card bg-network-grid relative overflow-hidden rounded-2xl p-5 sm:p-7">
        {/* Ambient radial glow */}
        <div className="pointer-events-none absolute -left-24 -top-24 h-64 w-64 rounded-full bg-blue-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 h-64 w-64 rounded-full bg-violet-500/10 blur-3xl" />

        <div className="relative grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          {/* LEFT: SENDER NODE */}
          <div className="lg:col-span-3">
            <div
              className={`relative rounded-2xl border p-5 transition-all duration-300 ${
                senderState === 'TIMEOUT'
                  ? 'border-rose-500/60 bg-rose-500/10 shadow-lg shadow-rose-500/20'
                  : senderState === 'TRANSMITTING' || senderState === 'WAITING_ACK'
                  ? 'border-blue-500/50 bg-blue-500/5 shadow-lg shadow-blue-500/15'
                  : 'border-slate-200/80 bg-white/60 dark:border-white/10 dark:bg-white/[0.03]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="rounded-md bg-blue-500/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  Sender Node
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
                    senderState === 'TIMEOUT'
                      ? 'bg-rose-500/20 text-rose-500'
                      : senderState === 'COMPLETE'
                      ? 'bg-emerald-500/20 text-emerald-500'
                      : 'bg-slate-500/15 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {senderState}
                </span>
              </div>

              <div className="mt-4 flex items-center gap-3.5">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-500/25">
                  <Monitor className="h-7 w-7" />
                </div>
                <div>
                  <div className="text-base font-bold text-slate-900 dark:text-white">
                    Host A (Sender)
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="text-xs text-slate-500 dark:text-slate-400">Current Seq:</span>
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-blue-500 font-mono text-xs font-bold text-white shadow-sm">
                      {senderSeq}
                    </span>
                  </div>
                </div>
              </div>

              {/* Timeout Countdown Timer */}
              <div className="mt-5 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-white/10 dark:bg-[#070d1f]/70">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
                    <Clock className={`h-3.5 w-3.5 ${isLowTimer ? 'animate-spin text-rose-500' : 'text-blue-500'}`} />
                    Timeout Timer
                  </span>
                  <span
                    className={`font-mono font-bold ${
                      senderState === 'TIMEOUT' || isLowTimer
                        ? 'text-rose-500'
                        : timerActive
                        ? 'text-blue-600 dark:text-blue-400'
                        : 'text-slate-400'
                    }`}
                  >
                    {timerActive ? `${timeoutRemaining.toFixed(1)}s` : `${timeoutTotal.toFixed(1)}s`}
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                  <div
                    className={`h-full rounded-full transition-all duration-75 ${
                      senderState === 'TIMEOUT' || isLowTimer
                        ? 'bg-gradient-to-r from-amber-500 to-rose-500'
                        : 'bg-gradient-to-r from-blue-500 to-cyan-400'
                    }`}
                    style={{ width: `${timerActive ? timeoutRatio * 100 : 0}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* CENTER: DUAL COMMUNICATION CHANNELS */}
          <div className="space-y-8 lg:col-span-6">
            {/* CHANNEL 1: DATA CHANNEL (Sender -> Receiver) */}
            <div className="relative rounded-2xl border border-blue-500/20 bg-blue-500/[0.04] px-4 py-6">
              <div className="mb-3 flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-semibold text-blue-600 dark:text-blue-400">
                  <span>Data Transmission Channel</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  Loss Rate: {config.dataLossRate}%
                </span>
              </div>

              {/* Channel Track */}
              <div className="relative flex h-14 items-center">
                <div className="h-1 w-full rounded-full bg-slate-200 dark:bg-white/10" />
                <div
                  className="absolute inset-x-0 h-0.5 border-t-2 border-dashed border-blue-500/40"
                />

                {/* Direction chevrons */}
                <div className="pointer-events-none absolute inset-x-4 flex justify-between text-blue-500/30">
                  <ArrowRight className="h-4 w-4" />
                  <ArrowRight className="h-4 w-4" />
                  <ArrowRight className="h-4 w-4" />
                </div>

                {/* Animated DATA Packet */}
                <AnimatePresence>
                  {inFlight && inFlight.kind === 'DATA' && (
                    <div
                      className="absolute top-1/2 z-10 -translate-x-1/2 -translate-y-1/2"
                      style={{ left: `${8 + inFlight.progress * 84}%` }}
                    >
                      {inFlight.lost ? (
                        <motion.div
                          initial={{ scale: 1, opacity: 1 }}
                          animate={{ scale: [1, 1.35, 0.9], opacity: [1, 1, 0.85] }}
                          transition={{ duration: 0.45 }}
                          className="flex items-center gap-1.5 rounded-xl border border-rose-500 bg-rose-600 px-3 py-1.5 text-xs font-bold text-white shadow-lg shadow-rose-500/40"
                        >
                          <Flame className="h-4 w-4" />
                          <span>PKT LOST!</span>
                        </motion.div>
                      ) : (
                        <motion.div
                          initial={{ scale: 0.85 }}
                          animate={{ scale: 1 }}
                          className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold text-white shadow-xl ${
                            inFlight.isRetransmission
                              ? 'border-amber-300/60 bg-gradient-to-r from-amber-500 to-orange-600 shadow-amber-500/30'
                              : 'border-blue-300/50 bg-gradient-to-r from-blue-600 to-indigo-600 shadow-blue-500/35'
                          }`}
                        >
                          <span className="rounded bg-black/25 px-1.5 py-0.5 font-mono text-[10px] font-bold">
                            SEQ {inFlight.seq}
                          </span>
                          <span className="whitespace-nowrap font-mono">{inFlight.frameId}</span>
                          {inFlight.isRetransmission && (
                            <span className="rounded bg-white/20 px-1 text-[9px] uppercase">
                              Retry
                            </span>
                          )}
                        </motion.div>
                      )}
                    </div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* CHANNEL 2: ACKNOWLEDGEMENT CHANNEL (Receiver -> Sender) */}
            <div className="relative rounded-2xl border border-violet-500/20 bg-violet-500/[0.04] px-4 py-6">
              <div className="mb-3 flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-semibold text-violet-600 dark:text-violet-400">
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Acknowledgement Channel</span>
                </span>
                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  ACK Loss: {config.ackLossRate}%
                </span>
              </div>

              {/* Channel Track */}
              <div className="relative flex h-14 items-center">
                <div className="h-1 w-full rounded-full bg-slate-200 dark:bg-white/10" />
                <div className="absolute inset-x-0 h-0.5 border-t-2 border-dashed border-violet-500/40" />

                {/* Direction chevrons */}
                <div className="pointer-events-none absolute inset-x-4 flex justify-between text-violet-500/30">
                  <ArrowLeft className="h-4 w-4" />
                  <ArrowLeft className="h-4 w-4" />
                  <ArrowLeft className="h-4 w-4" />
                </div>

                {/* Animated ACK Packet (moves Right -> Left: 92% down to 8%) */}
                <AnimatePresence>
                  {inFlight && inFlight.kind === 'ACK' && (
                    <div
                      className="absolute top-1/2 z-10 -translate-x-1/2 -translate-y-1/2"
                      style={{ left: `${92 - inFlight.progress * 84}%` }}
                    >
                      {inFlight.lost ? (
                        <motion.div
                          initial={{ scale: 1, opacity: 1 }}
                          animate={{ scale: [1, 1.35, 0.9], opacity: [1, 1, 0.85] }}
                          transition={{ duration: 0.45 }}
                          className="flex items-center gap-1.5 rounded-xl border border-rose-500 bg-rose-600 px-3 py-1.5 text-xs font-bold text-white shadow-lg shadow-rose-500/40"
                        >
                          <Flame className="h-4 w-4" />
                          <span>ACK LOST!</span>
                        </motion.div>
                      ) : (
                        <motion.div
                          initial={{ scale: 0.85 }}
                          animate={{ scale: 1 }}
                          className="flex items-center gap-2 rounded-xl border border-violet-300/50 bg-gradient-to-r from-violet-600 to-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xl shadow-violet-500/35"
                        >
                          <span className="rounded bg-black/25 px-1.5 py-0.5 font-mono text-[10px] font-bold">
                            ACK {inFlight.ackNum}
                          </span>
                          <span className="whitespace-nowrap font-mono text-[11px]">
                            {inFlight.isDuplicateAck ? 'Resent ACK' : `OK Seq ${inFlight.seq}`}
                          </span>
                        </motion.div>
                      )}
                    </div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* RIGHT: RECEIVER NODE */}
          <div className="lg:col-span-3">
            <div
              className={`relative rounded-2xl border p-5 transition-all duration-300 ${
                receiverState === 'DUPLICATE_DISCARDED'
                  ? 'border-amber-500/60 bg-amber-500/10 shadow-lg shadow-amber-500/20'
                  : receiverState === 'SENDING_ACK'
                  ? 'border-emerald-500/50 bg-emerald-500/5 shadow-lg shadow-emerald-500/15'
                  : 'border-slate-200/80 bg-white/60 dark:border-white/10 dark:bg-white/[0.03]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="rounded-md bg-violet-500/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                  Receiver Node
                </span>
                <span className="rounded-full bg-slate-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                  {receiverState}
                </span>
              </div>

              <div className="mt-4 flex items-center gap-3.5">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-purple-700 text-white shadow-lg shadow-violet-500/25">
                  <Server className="h-7 w-7" />
                </div>
                <div>
                  <div className="text-base font-bold text-slate-900 dark:text-white">
                    Host B (Receiver)
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="text-xs text-slate-500 dark:text-slate-400">Expected Seq:</span>
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-violet-600 font-mono text-xs font-bold text-white shadow-sm">
                      {receiverExpectedSeq}
                    </span>
                  </div>
                </div>
              </div>

              {/* Delivered Buffer Preview */}
              <div className="mt-5 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-white/10 dark:bg-[#070d1f]/70">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-600 dark:text-slate-300">
                    Delivered Buffer
                  </span>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    {deliveredPackets.length} / {queue.length}
                  </span>
                </div>
                <div className="mt-1.5 truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  {deliveredPackets.length > 0
                    ? `Last: ${deliveredPackets[deliveredPackets.length - 1].payload}`
                    : 'Waiting for incoming frames...'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Frame Queue Progress Strip */}
        <div className="mt-6 border-t border-slate-200/80 pt-4 dark:border-white/10">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300">
              <Layers className="h-3.5 w-3.5 text-blue-500" />
              Transmission Queue
            </span>
            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
              {deliveredPackets.length} acknowledged • {queue.length - deliveredPackets.length} remaining
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {queue.map((item, idx) => {
              const isDone = idx < currentIndex;
              const isActive = idx === currentIndex && senderState !== 'COMPLETE';
              return (
                <div
                  key={`${item}-${idx}`}
                  className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[11px] transition-all ${
                    isDone
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                      : isActive
                      ? 'border-blue-500/60 bg-blue-500/20 font-bold text-blue-600 ring-1 ring-blue-500/40 dark:text-blue-300'
                      : 'border-slate-200/80 bg-slate-100/70 text-slate-500 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-400'
                  }`}
                >
                  <span>#{idx + 1}</span>
                  <span className="max-w-[110px] truncate">{item}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      )}

      {/* Live Space-Time (Ladder) Diagram */}
      {(simView === 'split' || simView === 'ladder') && <SpaceTimeDiagram sim={sim} />}

      {/* Controls & Fault Injection Panel */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Playback & Fault Injection */}
        <div className="glass-card rounded-2xl p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Simulation Controls & Fault Injection
            </h3>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
              {isRunning ? 'AUTO-RUNNING' : 'PAUSED'}
            </span>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {!isRunning ? (
              <button
                onClick={start}
                disabled={senderState === 'COMPLETE'}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-blue-500/25 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Play className="h-4 w-4" />
                {currentIndex === 0 && senderState === 'IDLE' ? 'Start Simulation' : 'Resume'}
              </button>
            ) : (
              <button
                onClick={pause}
                className="flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-amber-500/25 transition hover:brightness-110"
              >
                <Pause className="h-4 w-4" />
                Pause
              </button>
            )}

            <button
              onClick={stepNext}
              disabled={isRunning || senderState === 'COMPLETE'}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
            >
              <SkipForward className="h-4 w-4 text-blue-500" />
              Step Next
            </button>

            <button
              onClick={() => reset(null)}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-slate-200/80 pt-4 dark:border-white/10">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Manual Fault Injection:
            </span>
            <button
              onClick={forceDropNextData}
              disabled={forcedFaults.data}
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                forcedFaults.data
                  ? 'border-rose-500 bg-rose-500/20 text-rose-500'
                  : 'border-rose-500/30 bg-rose-500/10 text-rose-600 hover:bg-rose-500/20 dark:text-rose-400'
              }`}
            >
              <ZapOff className="h-3.5 w-3.5" />
              {forcedFaults.data ? 'Armed: Next DATA Will Drop' : 'Drop Next DATA'}
            </button>

            <button
              onClick={forceDropNextAck}
              disabled={forcedFaults.ack}
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                forcedFaults.ack
                  ? 'border-amber-500 bg-amber-500/20 text-amber-500'
                  : 'border-amber-500/30 bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 dark:text-amber-400'
              }`}
            >
              <ZapOff className="h-3.5 w-3.5" />
              {forcedFaults.ack ? 'Armed: Next ACK Will Drop' : 'Drop Next ACK'}
            </button>
          </div>

          {/* Custom Payload Form */}
          <form
            onSubmit={handlePayloadSubmit}
            className="mt-4 flex flex-col gap-2 border-t border-slate-200/80 pt-4 dark:border-white/10 sm:flex-row"
          >
            <input
              type="text"
              value={payloadDraft}
              onChange={(e) => setPayloadDraft(e.target.value)}
              placeholder='Custom message (e.g. "HELLO NETWORK" or "PKT1,PKT2,PKT3")'
              className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none dark:border-white/10 dark:bg-[#070d1f] dark:text-white"
            />
            <button
              type="submit"
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 dark:bg-white/10 dark:hover:bg-white/20"
            >
              Load Payload
            </button>
          </form>
        </div>

        {/* Channel Parameters */}
        <div className="glass-card rounded-2xl p-5 lg:col-span-5">
          <div className="mb-4 flex items-center gap-2">
            <Sliders className="h-4 w-4 text-violet-500" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Channel & Timer Parameters
            </h3>
          </div>

          <div className="space-y-4">
            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-300">Data Packet Loss Rate</span>
                <span className="font-mono font-semibold text-blue-500">{config.dataLossRate}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="60"
                step="5"
                value={config.dataLossRate}
                onChange={(e) => updateConfig({ dataLossRate: Number(e.target.value) })}
                className="w-full accent-blue-500"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-300">ACK Loss Rate</span>
                <span className="font-mono font-semibold text-violet-500">{config.ackLossRate}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="60"
                step="5"
                value={config.ackLossRate}
                onChange={(e) => updateConfig({ ackLossRate: Number(e.target.value) })}
                className="w-full accent-violet-500"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-300">Timeout Duration</span>
                <span className="font-mono font-semibold text-amber-500">
                  {config.timeoutSec.toFixed(1)}s
                </span>
              </div>
              <input
                type="range"
                min="2.8"
                max="6.0"
                step="0.2"
                value={config.timeoutSec}
                onChange={(e) => updateConfig({ timeoutSec: Number(e.target.value) })}
                className="w-full accent-amber-500"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-300">Simulation Speed</span>
                <span className="font-mono font-semibold text-emerald-500">{config.speed}x</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="3"
                step="0.5"
                value={config.speed}
                onChange={(e) => updateConfig({ speed: Number(e.target.value) })}
                className="w-full accent-emerald-500"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
