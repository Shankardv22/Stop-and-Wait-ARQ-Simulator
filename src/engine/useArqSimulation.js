import { useCallback, useEffect, useRef, useState } from 'react';

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB limit for smooth browser simulation
const ALLOWED_EXTENSIONS = new Set([
  'txt',
  'pdf',
  'doc',
  'docx',
  'jpg',
  'jpeg',
  'png',
  'csv',
  'zip',
]);

export function formatFileSize(bytes) {
  if (bytes === 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatElapsedMMSS(ms) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const DEFAULT_PAYLOADS = [
  'FRAME_01: SYN_HELLO',
  'FRAME_02: AUTH_REQ',
  'FRAME_03: HDR_META',
  'FRAME_04: PAYLOAD_A',
  'FRAME_05: PAYLOAD_B',
  'FRAME_06: CHECKSUM',
  'FRAME_07: COMMIT_TX',
  'FRAME_08: FIN_CLOSE',
];

function formatTime(date = new Date()) {
  return date.toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function buildQueueFromText(text) {
  const cleaned = text.trim();
  if (!cleaned) return DEFAULT_PAYLOADS;
  if (cleaned.includes(',')) {
    return cleaned
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 16);
  }
  const chunks = cleaned.match(/.{1,4}/g) || [cleaned];
  return chunks.slice(0, 16).map((chunk, idx) => `DATA_${String(idx + 1).padStart(2, '0')}: "${chunk}"`);
}

export function useArqSimulation() {
  const [config, setConfig] = useState({
    dataLossRate: 15, // percentage 0-60
    ackLossRate: 10,  // percentage 0-60
    speed: 1,         // 0.5x to 3x
    timeoutSec: 3.5,  // 2.8s to 6.0s
    propSec: 1.25,    // one-way propagation time at 1x
    payloadInput: '',
  });

  const [queue, setQueue] = useState(DEFAULT_PAYLOADS);
  const [isRunning, setIsRunning] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileError, setFileError] = useState(null);
  const [reconstructedFile, setReconstructedFile] = useState(null);

  const fileChunksRef = useRef([]);
  const receivedChunksRef = useRef([]);
  const selectedFileRef = useRef(null);
  const reconstructedUrlRef = useRef(null);

  const [simState, setSimState] = useState(() => ({
    currentIndex: 0,
    senderSeq: 1,
    receiverExpectedSeq: 1,
    receiverDeliveredCount: 0,
    senderState: 'IDLE', // IDLE | TRANSMITTING | WAITING_ACK | TIMEOUT | COMPLETE
    receiverState: 'LISTENING', // LISTENING | PROCESSING | DUPLICATE_DISCARDED | SENDING_ACK
    inFlight: null,
    timerActive: false,
    elapsedMs: 0,
    timeoutRemaining: 3.5,
    timeoutTotal: 3.5,
    timeoutFlashUntil: 0,
    isRetransmittingCurrent: false,
    deliveredPackets: [],
    lastAckReceived: null,
    timelineEntries: [],
    narration: {
      phase: 'IDLE',
      stepTitle: 'Ready to Transmit',
      description:
        'Click "Start Simulation" or "Step Next" to begin Stop-and-Wait ARQ transmission from Sender to Receiver.',
    },
    metrics: {
      totalTransmissions: 0,
      uniqueDelivered: 0,
      packetsLost: 0,
      acksLost: 0,
      retransmissions: 0,
      successfulAcks: 0,
      duplicatesDiscarded: 0,
    },
    events: [],
    historySeries: [
      { step: 0, delivered: 0, retransmissions: 0, losses: 0, successRate: 100 },
    ],
  }));

  // Refs for deterministic 60fps loop and fault injection
  const configRef = useRef(config);
  const queueRef = useRef(queue);
  const isRunningRef = useRef(isRunning);
  const simRef = useRef(simState);

  useEffect(() => {
    configRef.current = config;
    queueRef.current = queue;
    isRunningRef.current = isRunning;
    simRef.current = simState;
  }, [config, queue, isRunning, simState]);

  const forceDropRef = useRef({ data: false, ack: false });
  const [forcedFaults, setForcedFaults] = useState({ data: false, ack: false });
  const stepModeRef = useRef(false);
  const packetStartTimeRef = useRef(null);
  const eventIdRef = useRef(1);

  const addEvent = useCallback((prevEvents, entry) => {
    const next = [
      {
        id: eventIdRef.current++,
        timestamp: formatTime(),
        ...entry,
      },
      ...prevEvents,
    ];
    return next.slice(0, 120);
  }, []);

  const launchPacket = useCallback((state, currentQueue, currentConfig, isRetransmit) => {
    const idx = state.currentIndex;
    if (idx >= currentQueue.length) {
      return {
        ...state,
        senderState: 'COMPLETE',
        receiverState: 'LISTENING',
        inFlight: null,
        timerActive: false,
        narration: {
          phase: 'COMPLETE',
          stepTitle: 'All Packets Transmitted Reliably',
          description: `All ${currentQueue.length} frames were acknowledged and delivered in order with zero data corruption.`,
        },
      };
    }

    const payload = currentQueue[idx];
    const seq = state.senderSeq;
    const frameId = `PKT-${String(idx + 1).padStart(2, '0')}`;

    const shouldDropData =
      forceDropRef.current.data || Math.random() * 100 < currentConfig.dataLossRate;

    if (forceDropRef.current.data) {
      forceDropRef.current.data = false;
      setForcedFaults((f) => ({ ...f, data: false }));
    }

    packetStartTimeRef.current = performance.now();

    const newMetrics = {
      ...state.metrics,
      totalTransmissions: state.metrics.totalTransmissions + 1,
      retransmissions: isRetransmit
        ? state.metrics.retransmissions + 1
        : state.metrics.retransmissions,
    };

    const nextEvents = addEvent(state.events, {
      frameId,
      type: 'DATA',
      seqBit: seq,
      payload,
      status: isRetransmit ? 'RETRANSMISSION' : 'DATA_SENT',
      rttMs: null,
      note: isRetransmit
        ? `Retransmitting ${frameId} with same Seq=${seq} after timeout`
        : `Sending ${frameId} with Seq=${seq}`,
    });

    const newTimelineEntry = {
      id: `tl-${eventIdRef.current}`,
      kind: 'DATA',
      frameId,
      seq,
      isRetransmit,
      status: 'IN_FLIGHT',
      progress: 0,
      lostAt: null,
      senderWinPos: idx,
      receiverWinPos: state.receiverDeliveredCount,
      timerEvent: isRetransmit ? 'T-Out' : 'Req',
    };

    return {
      ...state,
      senderState: 'TRANSMITTING',
      receiverState: 'LISTENING',
      timerActive: true,
      timeoutRemaining: currentConfig.timeoutSec,
      timeoutTotal: currentConfig.timeoutSec,
      isRetransmittingCurrent: isRetransmit,
      timelineEntries: [...state.timelineEntries.slice(-28), newTimelineEntry],
      inFlight: {
        kind: 'DATA',
        frameId,
        seq,
        payload,
        progress: 0,
        willLose: shouldDropData,
        lost: false,
        lostAt: 0.48 + Math.random() * 0.12,
        isRetransmission: isRetransmit,
      },
      metrics: newMetrics,
      events: nextEvents,
      narration: {
        phase: 'SEND',
        stepTitle: isRetransmit
          ? `Step 5: Retransmitting ${frameId} (Seq ${seq})`
          : `Step 1: Sending ${frameId} (Seq ${seq})`,
        description: isRetransmit
          ? `Timeout expired! Sender retransmits ${frameId} keeping Seq=${seq} and restarts the ${currentConfig.timeoutSec.toFixed(1)}s timer.`
          : `Sender encapsulates "${payload}" with Sequence Number ${seq}, starts timeout timer (${currentConfig.timeoutSec.toFixed(1)}s), and transmits on Data Channel.`,
      },
    };
  }, [addEvent]);

  // Main animation & protocol tick
  useEffect(() => {
    let rafId;
    let lastTime = performance.now();

    const tick = (now) => {
      const rawDt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      const cfg = configRef.current;
      const q = queueRef.current;

      if (isRunningRef.current || stepModeRef.current) {
        const dt = rawDt * cfg.speed;

        setSimState((prev) => {
          // Handle timeout flash pause before retransmitting
          if (prev.senderState === 'TIMEOUT') {
            if (now < prev.timeoutFlashUntil) {
              return prev;
            }
            // Retransmit now
            if (stepModeRef.current) {
              stepModeRef.current = false;
              setIsRunning(false);
            }
            return launchPacket(prev, q, cfg, true);
          }

          // If IDLE and running, launch first/current packet
          if (prev.senderState === 'IDLE') {
            if (prev.currentIndex >= q.length) {
              setIsRunning(false);
              return { ...prev, senderState: 'COMPLETE' };
            }
            return launchPacket(prev, q, cfg, false);
          }

          if (prev.senderState === 'COMPLETE') {
            setIsRunning(false);
            stepModeRef.current = false;
            return prev;
          }

          let next = { ...prev };
          let timerExpired = false;

          // Advance wall-clock elapsed timer while running and not complete
          if (isRunningRef.current && !stepModeRef.current) {
            next.elapsedMs = (next.elapsedMs || 0) + rawDt * 1000;
          }

          // Countdown sender timer if active
          if (next.timerActive) {
            const updatedRemaining = Math.max(0, next.timeoutRemaining - dt);
            next.timeoutRemaining = updatedRemaining;
            if (updatedRemaining <= 0) {
              timerExpired = true;
            }
          }

          // Advance in-flight packet
          if (next.inFlight && !next.inFlight.lost) {
            const stepProgress = dt / cfg.propSec;
            const newProgress = next.inFlight.progress + stepProgress;

            // Check mid-flight loss
            if (next.inFlight.willLose && newProgress >= next.inFlight.lostAt) {
              const lostPkt = next.inFlight;
              const isData = lostPkt.kind === 'DATA';

              const newMetrics = {
                ...next.metrics,
                packetsLost: isData ? next.metrics.packetsLost + 1 : next.metrics.packetsLost,
                acksLost: !isData ? next.metrics.acksLost + 1 : next.metrics.acksLost,
              };

              const lostEvent = addEvent(next.events, {
                frameId: lostPkt.frameId,
                type: lostPkt.kind,
                seqBit: isData ? lostPkt.seq : lostPkt.ackNum,
                payload: isData ? lostPkt.payload : `ACK for Seq ${lostPkt.seq}`,
                status: isData ? 'DATA_LOST' : 'ACK_LOST',
                rttMs: null,
                note: isData
                  ? `${lostPkt.frameId} (Seq ${lostPkt.seq}) dropped in Data Channel!`
                  : `ACK ${lostPkt.ackNum} dropped in ACK Channel!`,
              });

              const historyPoint = {
                step: next.historySeries.length,
                delivered: newMetrics.uniqueDelivered,
                retransmissions: newMetrics.retransmissions,
                losses: newMetrics.packetsLost + newMetrics.acksLost,
                successRate:
                  newMetrics.totalTransmissions > 0
                    ? Math.round(
                        (newMetrics.uniqueDelivered / newMetrics.totalTransmissions) * 100
                      )
                    : 100,
              };

              const updatedTimeline = next.timelineEntries.map((entry, idx) =>
                idx === next.timelineEntries.length - 1
                  ? { ...entry, status: 'LOST', progress: lostPkt.lostAt, lostAt: lostPkt.lostAt }
                  : entry
              );

              return {
                ...next,
                senderState: 'WAITING_ACK',
                timelineEntries: updatedTimeline,
                inFlight: { ...lostPkt, progress: lostPkt.lostAt, lost: true },
                metrics: newMetrics,
                events: lostEvent,
                historySeries: [...next.historySeries.slice(-24), historyPoint],
                narration: {
                  phase: 'LOSS',
                  stepTitle: isData
                    ? `Packet Loss: ${lostPkt.frameId} Dropped!`
                    : `ACK Loss: ACK ${lostPkt.ackNum} Dropped!`,
                  description: isData
                    ? `${lostPkt.frameId} was lost in transit. Receiver never sees it. Sender continues waiting until its timeout timer reaches 0.0s.`
                    : `Receiver already accepted ${lostPkt.frameId}, but ACK ${lostPkt.ackNum} was lost in transit. Sender will time out and retransmit.`,
                },
              };
            }

            // Packet arrived at destination
            if (newProgress >= 1) {
              const arrived = next.inFlight;

              if (arrived.kind === 'DATA') {
                // Step 2: Receiver receives DATA packet
                const isExpected = arrived.seq === next.receiverExpectedSeq;
                const nextExpected = next.receiverExpectedSeq + 1;
                const ackNum = isExpected ? nextExpected : next.receiverExpectedSeq;

                const shouldDropAck =
                  forceDropRef.current.ack || Math.random() * 100 < cfg.ackLossRate;

                if (forceDropRef.current.ack) {
                  forceDropRef.current.ack = false;
                  setForcedFaults((f) => ({ ...f, ack: false }));
                }

                if (isExpected) {
                  // Accept packet, deliver payload (and store file chunk once), toggle expectedSeq, send ACK
                  if (
                    fileChunksRef.current.length > 0 &&
                    receivedChunksRef.current.length === next.currentIndex
                  ) {
                    const chunk = fileChunksRef.current[next.currentIndex];
                    if (chunk) {
                      receivedChunksRef.current.push(chunk);
                    }
                  }

                  const newMetrics = {
                    ...next.metrics,
                    uniqueDelivered: next.metrics.uniqueDelivered + 1,
                  };

                  const withRecv = addEvent(next.events, {
                    frameId: arrived.frameId,
                    type: 'DATA',
                    seqBit: arrived.seq,
                    payload: arrived.payload,
                    status: 'DATA_RECEIVED',
                    rttMs: null,
                    note: `Receiver accepted ${arrived.frameId} (Seq=${arrived.seq} matched expected).`,
                  });
                  const recvEvents = addEvent(withRecv, {
                    frameId: arrived.frameId,
                    type: 'ACK',
                    seqBit: ackNum,
                    payload: `ACK ${ackNum}`,
                    status: 'ACK_SENT',
                    rttMs: null,
                    note: `Receiver flipped Expected Seq to ${nextExpected} and sent ACK ${ackNum}.`,
                  });

                  const newDeliveredCount = next.receiverDeliveredCount + 1;
                  const updatedTimeline = next.timelineEntries.map((entry, idx) =>
                    idx === next.timelineEntries.length - 1
                      ? {
                          ...entry,
                          status: 'DELIVERED',
                          progress: 1,
                          receiverWinPosAfter: newDeliveredCount,
                        }
                      : entry
                  );
                  const ackTimelineEntry = {
                    id: `tl-ack-${eventIdRef.current}`,
                    kind: 'ACK',
                    frameId: arrived.frameId,
                    seq: arrived.seq,
                    ackNum,
                    isDuplicateAck: false,
                    status: 'IN_FLIGHT',
                    progress: 0,
                    lostAt: null,
                    senderWinPos: next.currentIndex,
                    receiverWinPos: newDeliveredCount,
                  };

                  return {
                    ...next,
                    senderState: 'WAITING_ACK',
                    receiverState: 'SENDING_ACK',
                    receiverExpectedSeq: nextExpected,
                    receiverDeliveredCount: newDeliveredCount,
                    timelineEntries: [...updatedTimeline.slice(-28), ackTimelineEntry],
                    deliveredPackets: [
                      ...next.deliveredPackets,
                      {
                        frameId: arrived.frameId,
                        seq: arrived.seq,
                        payload: arrived.payload,
                        time: formatTime(),
                      },
                    ],
                    inFlight: {
                      kind: 'ACK',
                      frameId: arrived.frameId,
                      seq: arrived.seq,
                      ackNum,
                      payload: `ACK ${ackNum}`,
                      progress: 0,
                      willLose: shouldDropAck,
                      lost: false,
                      lostAt: 0.48 + Math.random() * 0.12,
                      isDuplicateAck: false,
                    },
                    metrics: newMetrics,
                    events: recvEvents,
                    narration: {
                      phase: 'ACK',
                      stepTitle: `Step 2 & 3: ${arrived.frameId} Accepted → Sending ACK ${ackNum}`,
                      description: `Receiver verified Seq=${arrived.seq} == Expected(${arrived.seq}). Payload delivered! Receiver flips Expected Seq to ${nextExpected} and sends ACK ${ackNum}.`,
                    },
                  };
                } else {
                  // Duplicate packet detected (e.g. previous ACK was lost)
                  const newMetrics = {
                    ...next.metrics,
                    duplicatesDiscarded: next.metrics.duplicatesDiscarded + 1,
                  };

                  const dupEvents = addEvent(next.events, {
                    frameId: arrived.frameId,
                    type: 'DATA',
                    seqBit: arrived.seq,
                    payload: arrived.payload,
                    status: 'DUPLICATE_DISCARDED',
                    rttMs: null,
                    note: `Duplicate ${arrived.frameId} (Seq=${arrived.seq} != Expected ${next.receiverExpectedSeq}). Discarded payload, resending ACK ${ackNum}.`,
                  });

                  const updatedTimeline = next.timelineEntries.map((entry, idx) =>
                    idx === next.timelineEntries.length - 1
                      ? {
                          ...entry,
                          status: 'DUPLICATE_DISCARDED',
                          progress: 1,
                          receiverWinPosAfter: next.receiverDeliveredCount,
                        }
                      : entry
                  );
                  const ackTimelineEntry = {
                    id: `tl-ack-${eventIdRef.current}`,
                    kind: 'ACK',
                    frameId: arrived.frameId,
                    seq: arrived.seq,
                    ackNum,
                    isDuplicateAck: true,
                    status: 'IN_FLIGHT',
                    progress: 0,
                    lostAt: null,
                    senderWinPos: next.currentIndex,
                    receiverWinPos: next.receiverDeliveredCount,
                  };

                  return {
                    ...next,
                    senderState: 'WAITING_ACK',
                    receiverState: 'DUPLICATE_DISCARDED',
                    timelineEntries: [...updatedTimeline.slice(-28), ackTimelineEntry],
                    inFlight: {
                      kind: 'ACK',
                      frameId: arrived.frameId,
                      seq: arrived.seq,
                      ackNum,
                      payload: `ACK ${ackNum}`,
                      progress: 0,
                      willLose: shouldDropAck,
                      lost: false,
                      lostAt: 0.48 + Math.random() * 0.12,
                      isDuplicateAck: true,
                    },
                    metrics: newMetrics,
                    events: dupEvents,
                    narration: {
                      phase: 'DUPLICATE',
                      stepTitle: `Duplicate Detected: ${arrived.frameId} (Seq ${arrived.seq}) Discarded`,
                      description: `Receiver expected Seq=${next.receiverExpectedSeq}, so Seq=${arrived.seq} is a duplicate from a lost ACK. Receiver discards duplicate data and resends ACK ${ackNum}.`,
                    },
                  };
                }
              } else {
                // Step 4: Sender receives ACK
                const expectedAck = next.senderSeq + 1;
                if (arrived.ackNum === expectedAck) {
                  const rttMs = packetStartTimeRef.current
                    ? Math.round((now - packetStartTimeRef.current) / cfg.speed)
                    : Math.round(cfg.propSec * 2000);

                  const newMetrics = {
                    ...next.metrics,
                    successfulAcks: next.metrics.successfulAcks + 1,
                  };

                  const withAckEvent = addEvent(next.events, {
                    frameId: arrived.frameId,
                    type: 'ACK',
                    seqBit: arrived.ackNum,
                    payload: `ACK ${arrived.ackNum} (Confirms Seq ${arrived.seq})`,
                    status: 'ACK_RECEIVED',
                    rttMs,
                    note: `Sender received ACK ${arrived.ackNum}. Timer stopped. Toggling Seq to ${expectedAck}.`,
                  });

                  const nextIdx = next.currentIndex + 1;
                  const isDone = nextIdx >= q.length;

                  const ackEvents = isDone
                    ? addEvent(withAckEvent, {
                        frameId: arrived.frameId,
                        type: 'SYSTEM',
                        seqBit: expectedAck,
                        payload: selectedFileRef.current
                          ? selectedFileRef.current.name
                          : `${q.length} Frames`,
                        status: 'TRANSMISSION_COMPLETE',
                        rttMs,
                        note: `All ${q.length} frames reliably transmitted and acknowledged.`,
                      })
                    : withAckEvent;

                  const historyPoint = {
                    step: next.historySeries.length,
                    delivered: newMetrics.uniqueDelivered,
                    retransmissions: newMetrics.retransmissions,
                    losses: newMetrics.packetsLost + newMetrics.acksLost,
                    successRate:
                      newMetrics.totalTransmissions > 0
                        ? Math.round(
                            (newMetrics.uniqueDelivered / newMetrics.totalTransmissions) * 100
                          )
                        : 100,
                  };

                  if (stepModeRef.current) {
                    stepModeRef.current = false;
                    setIsRunning(false);
                  }

                  const updatedTimeline = next.timelineEntries.map((entry, idx) =>
                    idx === next.timelineEntries.length - 1
                      ? {
                          ...entry,
                          status: 'ACKED',
                          progress: 1,
                          senderWinPosAfter: nextIdx,
                        }
                      : entry
                  );

                  const updatedState = {
                    ...next,
                    currentIndex: nextIdx,
                    senderSeq: expectedAck,
                    senderState: isDone ? 'COMPLETE' : 'IDLE',
                    receiverState: 'LISTENING',
                    timelineEntries: updatedTimeline,
                    inFlight: null,
                    timerActive: false,
                    timeoutRemaining: cfg.timeoutSec,
                    lastAckReceived: { ackNum: arrived.ackNum, frameId: arrived.frameId },
                    metrics: newMetrics,
                    events: ackEvents,
                    historySeries: [...next.historySeries.slice(-24), historyPoint],
                    narration: {
                      phase: isDone ? 'COMPLETE' : 'ACK_RECEIVED',
                      stepTitle: isDone
                        ? 'Transmission Complete!'
                        : `Step 4: ACK ${arrived.ackNum} Received → Seq Toggled to ${expectedAck}`,
                      description: isDone
                        ? `Final ACK ${arrived.ackNum} received! All ${q.length} packets were transmitted reliably.`
                        : `Sender received ACK ${arrived.ackNum}, stopped timeout timer, marked ${arrived.frameId} complete, and toggled Sequence Number to ${expectedAck}.`,
                    },
                  };

                  if (isDone) {
                    setIsRunning(false);
                  }
                  return updatedState;
                }
              }
            }

            // Still in flight
            next.inFlight = { ...next.inFlight, progress: newProgress };
            if (next.timelineEntries.length > 0) {
              const lastIdx = next.timelineEntries.length - 1;
              next.timelineEntries = next.timelineEntries.map((entry, idx) =>
                idx === lastIdx ? { ...entry, progress: newProgress } : entry
              );
            }
          }

          // Check if timeout expired
          if (timerExpired) {
            const frameId = `PKT-${String(next.currentIndex + 1).padStart(2, '0')}`;
            const timeoutEvents = addEvent(next.events, {
              frameId,
              type: 'TIMEOUT',
              seqBit: next.senderSeq,
              payload: 'Retransmission Timer Expired',
              status: 'TIMEOUT',
              rttMs: null,
              note: `Timeout (${cfg.timeoutSec.toFixed(1)}s) expired waiting for ACK of ${frameId} (Seq=${next.senderSeq}).`,
            });

            return {
              ...next,
              senderState: 'TIMEOUT',
              timerActive: false,
              timeoutRemaining: 0,
              timeoutFlashUntil: now + 750 / cfg.speed,
              inFlight: null,
              events: timeoutEvents,
              narration: {
                phase: 'TIMEOUT',
                stepTitle: `Timeout Expired for ${frameId} (Seq ${next.senderSeq})`,
                description: `No valid ACK arrived within ${cfg.timeoutSec.toFixed(1)}s. Sender triggers timeout recovery and prepares to retransmit ${frameId} with Seq=${next.senderSeq}.`,
              },
            };
          }

          return next;
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [addEvent, launchPacket]);

  // Reconstruct file when transmission completes
  useEffect(() => {
    if (
      simState.senderState === 'COMPLETE' &&
      selectedFile &&
      receivedChunksRef.current.length === selectedFile.totalFrames
    ) {
      const totalBytes = receivedChunksRef.current.reduce((acc, c) => acc + c.byteLength, 0);
      const merged = new Uint8Array(totalBytes);
      let offset = 0;
      for (const chunk of receivedChunksRef.current) {
        merged.set(chunk, offset);
        offset += chunk.byteLength;
      }
      const blob = new Blob([merged], {
        type: selectedFile.type || 'application/octet-stream',
      });
      if (reconstructedUrlRef.current) {
        URL.revokeObjectURL(reconstructedUrlRef.current);
      }
      const url = URL.createObjectURL(blob);
      reconstructedUrlRef.current = url;
      setReconstructedFile({
        url,
        name: selectedFile.name,
        size: merged.byteLength,
        verified: merged.byteLength === selectedFile.size,
      });
    }
  }, [simState.senderState, selectedFile]);

  useEffect(() => {
    return () => {
      if (reconstructedUrlRef.current) {
        URL.revokeObjectURL(reconstructedUrlRef.current);
      }
    };
  }, []);

  const start = useCallback(() => {
    stepModeRef.current = false;
    if (simRef.current.senderState === 'COMPLETE') return;
    setIsRunning(true);
  }, []);

  const pause = useCallback(() => {
    stepModeRef.current = false;
    setIsRunning(false);
  }, []);

  const stepNext = useCallback(() => {
    if (simRef.current.senderState === 'COMPLETE') return;
    stepModeRef.current = true;
    setIsRunning(true);
  }, []);

  const reset = useCallback(
    (customPayloadText = null, options = { keepFile: true }) => {
      stepModeRef.current = false;
      setIsRunning(false);
      forceDropRef.current = { data: false, ack: false };
      setForcedFaults({ data: false, ack: false });
      receivedChunksRef.current = [];
      if (reconstructedUrlRef.current) {
        URL.revokeObjectURL(reconstructedUrlRef.current);
        reconstructedUrlRef.current = null;
      }
      setReconstructedFile(null);

      let nextQueue;
      if (customPayloadText !== null) {
        fileChunksRef.current = [];
        selectedFileRef.current = null;
        setSelectedFile(null);
        setFileError(null);
        nextQueue = buildQueueFromText(customPayloadText);
      } else if (options?.keepFile && selectedFileRef.current && fileChunksRef.current.length > 0) {
        nextQueue = fileChunksRef.current.map(
          (chunk, i) => `CHUNK_${String(i + 1).padStart(2, '0')} (${formatFileSize(chunk.byteLength)})`
        );
      } else {
        fileChunksRef.current = [];
        selectedFileRef.current = null;
        setSelectedFile(null);
        setFileError(null);
        nextQueue = configRef.current.payloadInput.trim()
          ? buildQueueFromText(configRef.current.payloadInput)
          : DEFAULT_PAYLOADS;
      }

      setQueue(nextQueue);
      setSimState({
        currentIndex: 0,
        senderSeq: 1,
        receiverExpectedSeq: 1,
        receiverDeliveredCount: 0,
        senderState: 'IDLE',
        receiverState: 'LISTENING',
        inFlight: null,
        timerActive: false,
        elapsedMs: 0,
        timeoutRemaining: configRef.current.timeoutSec,
        timeoutTotal: configRef.current.timeoutSec,
        timeoutFlashUntil: 0,
        isRetransmittingCurrent: false,
        deliveredPackets: [],
        lastAckReceived: null,
        timelineEntries: [],
        narration: {
          phase: 'IDLE',
          stepTitle: 'Simulation Reset — Ready',
          description:
            'Sender Seq=1, Receiver Expected=1. Click "Start Simulation" or "Step Next" to begin.',
        },
        metrics: {
          totalTransmissions: 0,
          uniqueDelivered: 0,
          packetsLost: 0,
          acksLost: 0,
          retransmissions: 0,
          successfulAcks: 0,
          duplicatesDiscarded: 0,
        },
        events: [],
        historySeries: [
          { step: 0, delivered: 0, retransmissions: 0, losses: 0, successRate: 100 },
        ],
      });
    },
    []
  );

  const forceDropNextData = useCallback(() => {
    forceDropRef.current.data = true;
    setForcedFaults((f) => ({ ...f, data: true }));
  }, []);

  const forceDropNextAck = useCallback(() => {
    forceDropRef.current.ack = true;
    setForcedFaults((f) => ({ ...f, ack: true }));
  }, []);

  const updateConfig = useCallback((patch) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const applyCustomPayload = useCallback(
    (text) => {
      updateConfig({ payloadInput: text });
      reset(text);
    },
    [reset, updateConfig]
  );

  const selectFile = useCallback(
    async (file) => {
      if (!file) return;
      if (isRunningRef.current) {
        setFileError('Pause or reset the running simulation before selecting another file.');
        return;
      }

      const ext = file.name.includes('.') ? file.name.split('.').pop().toLowerCase() : '';
      if (!ALLOWED_EXTENSIONS.has(ext)) {
        setFileError(
          `Unsupported file type ".${ext || 'unknown'}". Allowed: TXT, PDF, DOC, DOCX, JPG, PNG, CSV, ZIP.`
        );
        return;
      }

      if (file.size === 0) {
        setFileError('Selected file is empty (0 bytes). Please choose a non-empty file.');
        return;
      }

      if (file.size > MAX_FILE_BYTES) {
        setFileError(
          `File size (${formatFileSize(file.size)}) exceeds the 10 MB simulation limit.`
        );
        return;
      }

      try {
        const buffer = await file.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        const chunkSize = Math.max(256, Math.ceil(bytes.byteLength / 20));
        const chunks = [];
        for (let i = 0; i < bytes.byteLength; i += chunkSize) {
          chunks.push(bytes.slice(i, i + chunkSize));
        }

        const meta = {
          name: file.name,
          type: file.type || ext.toUpperCase(),
          ext: ext.toUpperCase(),
          size: file.size,
          totalFrames: chunks.length,
          chunkSize,
        };

        fileChunksRef.current = chunks;
        receivedChunksRef.current = [];
        selectedFileRef.current = meta;
        setSelectedFile(meta);
        setFileError(null);

        if (reconstructedUrlRef.current) {
          URL.revokeObjectURL(reconstructedUrlRef.current);
          reconstructedUrlRef.current = null;
        }
        setReconstructedFile(null);

        const nextQueue = chunks.map(
          (chunk, i) => `CHUNK_${String(i + 1).padStart(2, '0')} (${formatFileSize(chunk.byteLength)})`
        );
        setQueue(nextQueue);

        setSimState({
          currentIndex: 0,
          senderSeq: 1,
          receiverExpectedSeq: 1,
          receiverDeliveredCount: 0,
          senderState: 'IDLE',
          receiverState: 'LISTENING',
          inFlight: null,
          timerActive: false,
          elapsedMs: 0,
          timeoutRemaining: configRef.current.timeoutSec,
          timeoutTotal: configRef.current.timeoutSec,
          timeoutFlashUntil: 0,
          isRetransmittingCurrent: false,
          deliveredPackets: [],
          lastAckReceived: null,
          timelineEntries: [],
          narration: {
            phase: 'IDLE',
            stepTitle: `File Loaded: ${file.name}`,
            description: `Split into ${chunks.length} frame(s) (${formatFileSize(file.size)}). Click "Start Simulation" to transmit via Stop-and-Wait ARQ.`,
          },
          metrics: {
            totalTransmissions: 0,
            uniqueDelivered: 0,
            packetsLost: 0,
            acksLost: 0,
            retransmissions: 0,
            successfulAcks: 0,
            duplicatesDiscarded: 0,
          },
          events: [
            {
              id: eventIdRef.current++,
              timestamp: formatTime(),
              frameId: 'FILE',
              type: 'SYSTEM',
              seqBit: '-',
              payload: `${file.name} (${formatFileSize(file.size)})`,
              status: 'FILE_SELECTED',
              rttMs: null,
              note: `Selected "${file.name}" (${chunks.length} chunks) for Stop-and-Wait ARQ transmission.`,
            },
          ],
          historySeries: [
            { step: 0, delivered: 0, retransmissions: 0, losses: 0, successRate: 100 },
          ],
        });
      } catch {
        setFileError('Failed to read the selected file. Please try another file.');
      }
    },
    []
  );

  const removeFile = useCallback(() => {
    if (isRunningRef.current) {
      setFileError('Pause or reset the running simulation before removing the file.');
      return;
    }
    reset(null, { keepFile: false });
  }, [reset]);

  const successRate =
    simState.metrics.totalTransmissions > 0
      ? Math.round(
          (simState.metrics.uniqueDelivered / simState.metrics.totalTransmissions) * 100
        )
      : 100;

  return {
    config,
    updateConfig,
    queue,
    isRunning,
    simState,
    formattedElapsed: formatElapsedMMSS(simState.elapsedMs || 0),
    selectedFile,
    fileError,
    reconstructedFile,
    selectFile,
    removeFile,
    successRate,
    forcedFaults,
    start,
    pause,
    stepNext,
    reset,
    forceDropNextData,
    forceDropNextAck,
    applyCustomPayload,
  };
}
