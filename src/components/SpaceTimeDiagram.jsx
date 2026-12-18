import React, { useEffect, useRef } from 'react';
import { Clock } from 'lucide-react';

function SeqWindowStrip({ pointerLabel, activeIndex, totalSlots = 6, color = 'blue' }) {
  const startOffset = Math.max(0, activeIndex - 1);
  const slots = Array.from({ length: totalSlots }, (_, i) => startOffset + i + 1);
  const localActive = activeIndex - startOffset;

  const borderActive =
    color === 'blue'
      ? 'border-blue-500 bg-blue-500/20 text-blue-600 dark:text-blue-300 ring-1 ring-blue-500/50'
      : 'border-violet-500 bg-violet-500/20 text-violet-600 dark:text-violet-300 ring-1 ring-violet-500/50';

  return (
    <div className="inline-flex flex-col items-start">
      <div className="flex items-center">
        {slots.map((bit, i) => {
          const isCurrent = i === localActive;
          return (
            <div key={i} className="relative flex flex-col items-center">
              {isCurrent && (
                <span
                  className={`mb-0.5 font-mono text-[10px] font-bold italic ${
                    color === 'blue' ? 'text-blue-500' : 'text-violet-500'
                  }`}
                >
                  {pointerLabel}
                </span>
              )}
              {!isCurrent && <span className="mb-0.5 h-[15px]" />}
              <div
                className={`flex h-6 w-5 items-center justify-center border font-mono text-[11px] font-bold ${
                  isCurrent
                    ? borderActive
                    : 'border-dashed border-slate-300 bg-white/50 text-slate-500 dark:border-white/15 dark:bg-white/[0.02] dark:text-slate-400'
                }`}
              >
                {bit}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function SpaceTimeDiagram({ sim }) {
  const { simState } = sim;
  const { timelineEntries, timerActive, senderState } = simState;
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [timelineEntries.length]);

  const rowHeight = 68;
  const svgWidth = 340;
  const leftX = 18;
  const rightX = svgWidth - 18;

  return (
    <div className="glass-card rounded-2xl p-5">
      {/* Header & Events Legend */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200/80 pb-4 dark:border-white/10 lg:flex-row lg:items-center">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Stop-and-Wait ARQ Space-Time Diagram (Live Sequence Timeline)
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Real-time protocol ladder showing timers, S/R sliding windows, diagonal propagation,
            losses, timeouts, and duplicate discards.
          </p>
        </div>

        {/* Events Legend Box */}
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2 text-[11px] dark:border-white/10 dark:bg-[#070d1f]/70">
          <span className="font-bold text-blue-500">Events:</span>
          <span className="font-mono text-slate-700 dark:text-slate-300">
            <strong>Req</strong>: Request from process
          </span>
          <span className="font-mono text-cyan-600 dark:text-cyan-400">
            <strong>pArr</strong>: Packet arrival
          </span>
          <span className="font-mono text-violet-600 dark:text-violet-400">
            <strong>aArr</strong>: ACK arrival
          </span>
          <span className="font-mono text-amber-600 dark:text-amber-400">
            <strong>T-Out</strong>: Time out occurs
          </span>
        </div>
      </div>

      {/* Scrollable Diagram Canvas */}
      <div ref={scrollRef} className="mt-4 max-h-[520px] overflow-x-auto overflow-y-auto pr-1">
        <div className="min-w-[860px]">
          {/* Column Headers: Timer | Sender | Channel | Receiver */}
          <div className="grid grid-cols-12 items-center pb-3 text-center">
            <div className="col-span-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400">
              Timer &amp; Sender Window (S)
            </div>
            <div className="col-span-5 flex items-center justify-between px-4">
              <div className="rounded-xl border border-blue-500/40 bg-blue-500/10 px-3.5 py-1.5 text-xs font-bold text-blue-600 dark:text-blue-300">
                Sender
                <div className="text-[10px] font-normal opacity-80">Data Link Layer</div>
              </div>
              <div className="rounded-xl border border-violet-500/40 bg-violet-500/10 px-3.5 py-1.5 text-xs font-bold text-violet-600 dark:text-violet-300">
                Receiver
                <div className="text-[10px] font-normal opacity-80">Data Link Layer</div>
              </div>
            </div>
            <div className="col-span-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400">
              Receiver Window (R) &amp; Events
            </div>
          </div>

          {timelineEntries.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-xs text-slate-500 dark:border-white/10 dark:text-slate-400">
              Start or step through the simulation to watch the live Space-Time diagram draw
              diagonal Packet &amp; ACK arrows, timers, and S/R window pointers.
            </div>
          ) : (
            <div className="relative space-y-0">
              {timelineEntries.map((entry, idx) => {
                const isData = entry.kind === 'DATA';
                const isLost = entry.status === 'LOST';
                const isDup = entry.status === 'DUPLICATE_DISCARDED';
                const isAcked = entry.status === 'ACKED';
                const p = Math.min(1, Math.max(0, entry.progress || 0));

                // Diagonal arrow endpoints inside SVG
                const yStart = 12;
                const yEnd = rowHeight - 10;
                const curX = isData
                  ? leftX + (rightX - leftX) * p
                  : rightX - (rightX - leftX) * p;
                const curY = yStart + (yEnd - yStart) * p;

                const isLast = idx === timelineEntries.length - 1;

                return (
                  <div
                    key={entry.id}
                    className="grid grid-cols-12 items-center"
                    style={{ height: `${rowHeight}px` }}
                  >
                    {/* LEFT: Timer + Sender Window S */}
                    <div className="col-span-4 flex items-center justify-between gap-2 pr-3">
                      {isData ? (
                        <>
                          <div className="flex items-center gap-1.5">
                            <div
                              className={`flex h-6 w-6 items-center justify-center rounded-full border ${
                                isLast && timerActive
                                  ? 'animate-pulse border-blue-400 bg-blue-500 text-white'
                                  : entry.timerEvent === 'T-Out'
                                  ? 'border-amber-400 bg-amber-500/20 text-amber-500'
                                  : 'border-blue-500/40 bg-blue-500/15 text-blue-500'
                              }`}
                            >
                              <Clock className="h-3.5 w-3.5" />
                            </div>
                            <div className="text-[10px] leading-tight">
                              <div className="font-semibold text-slate-700 dark:text-slate-200">
                                {entry.timerEvent === 'T-Out' ? 'Time-out; restart' : 'Start'}
                              </div>
                              <div className="font-mono text-amber-600 dark:text-amber-400">
                                {entry.timerEvent} →
                              </div>
                            </div>
                          </div>

                          <SeqWindowStrip
                            pointerLabel="S"
                            activeIndex={entry.senderWinPos}
                            color="blue"
                          />
                        </>
                      ) : (
                        <>
                          <div className="flex items-center gap-1.5">
                            <div
                              className={`flex h-6 w-6 items-center justify-center rounded-full border ${
                                isAcked
                                  ? 'border-slate-300 bg-slate-100 text-slate-500 dark:border-white/20 dark:bg-white/10 dark:text-slate-300'
                                  : isLast && senderState === 'TIMEOUT'
                                  ? 'border-rose-500 bg-rose-500/20 text-rose-500'
                                  : 'border-transparent'
                              }`}
                            >
                              {isAcked && <Clock className="h-3.5 w-3.5" />}
                            </div>
                            <div className="text-[10px] leading-tight">
                              {isAcked && (
                                <>
                                  <div className="font-semibold text-slate-600 dark:text-slate-300">
                                    Stop
                                  </div>
                                  <div className="font-mono text-violet-500">← aArr</div>
                                </>
                              )}
                            </div>
                          </div>

                          {isAcked ? (
                            <SeqWindowStrip
                              pointerLabel="S"
                              activeIndex={entry.senderWinPosAfter ?? entry.senderWinPos + 1}
                              color="blue"
                            />
                          ) : (
                            <div className="h-6" />
                          )}
                        </>
                      )}
                    </div>

                    {/* CENTER: Vertical Timelines + Slanted Diagonal Arrow */}
                    <div className="col-span-5 flex justify-center">
                      <svg
                        width={svgWidth}
                        height={rowHeight}
                        className="overflow-visible"
                      >
                        <defs>
                          <marker
                            id={`arrow-blue-${entry.id}`}
                            markerWidth="8"
                            markerHeight="8"
                            refX="6"
                            refY="3"
                            orient="auto"
                          >
                            <path d="M0,0 L0,6 L7,3 z" fill="#38bdf8" />
                          </marker>
                          <marker
                            id={`arrow-ack-${entry.id}`}
                            markerWidth="8"
                            markerHeight="8"
                            refX="6"
                            refY="3"
                            orient="auto"
                          >
                            <path d="M0,0 L0,6 L7,3 z" fill="#a78bfa" />
                          </marker>
                          <marker
                            id={`arrow-lost-${entry.id}`}
                            markerWidth="8"
                            markerHeight="8"
                            refX="6"
                            refY="3"
                            orient="auto"
                          >
                            <path d="M0,0 L0,6 L7,3 z" fill="#f43f5e" />
                          </marker>
                        </defs>

                        {/* Sender & Receiver vertical dashed timelines */}
                        <line
                          x1={leftX}
                          y1={0}
                          x2={leftX}
                          y2={rowHeight}
                          stroke="currentColor"
                          strokeDasharray="4 4"
                          className="text-slate-300 dark:text-white/20"
                          strokeWidth="1.5"
                        />
                        <line
                          x1={rightX}
                          y1={0}
                          x2={rightX}
                          y2={rowHeight}
                          stroke="currentColor"
                          strokeDasharray="4 4"
                          className="text-slate-300 dark:text-white/20"
                          strokeWidth="1.5"
                        />

                        {/* Diagonal Arrow */}
                        {isData ? (
                          <>
                            <line
                              x1={leftX}
                              y1={yStart}
                              x2={curX}
                              y2={curY}
                              stroke={isLost ? '#f43f5e' : '#38bdf8'}
                              strokeWidth="2.2"
                              markerEnd={
                                isLost
                                  ? undefined
                                  : `url(#arrow-blue-${entry.id})`
                              }
                            />
                            {isLost && (
                              <line
                                x1={curX}
                                y1={curY}
                                x2={curX + 16}
                                y2={curY + 18}
                                stroke="#f43f5e"
                                strokeWidth="2.2"
                                markerEnd={`url(#arrow-lost-${entry.id})`}
                              />
                            )}
                            <text
                              x={leftX + 36}
                              y={yStart + 4}
                              fill={isLost ? '#fb7185' : '#38bdf8'}
                              fontSize="11"
                              fontFamily="JetBrains Mono, monospace"
                              fontWeight="600"
                            >
                              Packet {entry.seq}
                              {entry.isRetransmit ? ' (resent)' : ''}
                            </text>
                            {isLost && (
                              <text
                                x={curX - 18}
                                y={curY + 24}
                                fill="#f43f5e"
                                fontSize="11"
                                fontWeight="700"
                                fontFamily="JetBrains Mono, monospace"
                              >
                                Lost
                              </text>
                            )}
                          </>
                        ) : (
                          <>
                            <line
                              x1={rightX}
                              y1={yStart}
                              x2={curX}
                              y2={curY}
                              stroke={isLost ? '#f43f5e' : '#a78bfa'}
                              strokeWidth="2.2"
                              markerEnd={
                                isLost
                                  ? undefined
                                  : `url(#arrow-ack-${entry.id})`
                              }
                            />
                            {isLost && (
                              <line
                                x1={curX}
                                y1={curY}
                                x2={curX - 16}
                                y2={curY + 18}
                                stroke="#f43f5e"
                                strokeWidth="2.2"
                                markerEnd={`url(#arrow-lost-${entry.id})`}
                              />
                            )}
                            <text
                              x={rightX - 88}
                              y={yStart + 5}
                              fill={isLost ? '#fb7185' : '#a78bfa'}
                              fontSize="11"
                              fontFamily="JetBrains Mono, monospace"
                              fontWeight="600"
                            >
                              ACK {entry.ackNum}
                            </text>
                            {isLost && (
                              <text
                                x={curX - 12}
                                y={curY + 24}
                                fill="#f43f5e"
                                fontSize="11"
                                fontWeight="700"
                                fontFamily="JetBrains Mono, monospace"
                              >
                                Lost
                              </text>
                            )}
                          </>
                        )}
                      </svg>
                    </div>

                    {/* RIGHT: Receiver Window R + pArr / Duplicate */}
                    <div className="col-span-3 flex items-center gap-2 pl-2">
                      {isData && entry.status === 'DELIVERED' && (
                        <>
                          <span className="font-mono text-[10px] font-semibold text-cyan-500">
                            pArr →
                          </span>
                          <SeqWindowStrip
                            pointerLabel="R"
                            activeIndex={entry.receiverWinPosAfter ?? entry.receiverWinPos + 1}
                            color="violet"
                          />
                        </>
                      )}

                      {isData && isDup && (
                        <div className="text-left text-[11px] leading-tight">
                          <span className="font-mono font-semibold text-cyan-500">pArr → </span>
                          <span className="font-semibold text-amber-500">
                            Packet {entry.seq} discarded (a duplicate)
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
