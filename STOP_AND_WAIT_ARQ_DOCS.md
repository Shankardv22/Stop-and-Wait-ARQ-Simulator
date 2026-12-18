# Stop-and-Wait ARQ Protocol & Codebase Documentation

## 1. What is Stop-and-Wait ARQ?

**Stop-and-Wait Automatic Repeat reQuest (ARQ)** is a fundamental **Data Link Layer** (OSI Layer 2) error-control and flow-control protocol. It guarantees **reliable, in-order delivery** of data frames over an unreliable physical medium where packets or acknowledgements can be lost.

The core rule is simple:
- The **Sender** transmits **one frame at a time** (Sender Window Size = 1) and **stops and waits** for a positive acknowledgement (**ACK**) from the **Receiver** before sending the next frame.
- Both Sender and Receiver maintain a **1-bit sequence number** (`0` or `1`, using modulo-2 arithmetic) so the Receiver can distinguish a newly transmitted frame from a retransmitted duplicate.

### Key Components
1. **1-Bit Sequence Number (`0` / `1`)**: Alternates (`0 → 1 → 0 → 1`) with every newly acknowledged frame.
2. **Positive Acknowledgement (`ACK 0` / `ACK 1`)**: Sent by the Receiver to confirm receipt of the frame and indicate the next expected sequence number (`1 - seq`).
3. **Retransmission Timeout Timer**: Started by the Sender whenever a DATA frame is transmitted. If no valid ACK arrives before the timer expires, the Sender assumes loss and retransmits the exact same frame.
4. **Duplicate Detection**: If an ACK is lost, the Sender times out and resends the same frame. The Receiver compares the incoming `seq` against its `receiverExpectedSeq`; on mismatch, it discards the duplicate payload and resends the ACK.

---

## 2. How Stop-and-Wait ARQ Works

### Step-by-Step Workflow
1. **Send Data Frame (`Req`)**:
   - Sender encapsulates the next payload with its current sequence bit (`senderSeq`, `0` or `1`).
   - Sender starts the timeout timer and transmits the frame onto the Data Channel.
2. **Receive & Verify (`pArr`)**:
   - Receiver checks `incoming.seq === receiverExpectedSeq`.
   - **If equal**: Receiver accepts and delivers the payload upward, flips `receiverExpectedSeq` (`0 ↔ 1`), and prepares an ACK for the next expected sequence number.
   - **If not equal**: Frame is a duplicate (caused by a previously lost ACK). Receiver discards the duplicate payload and resends the ACK for `receiverExpectedSeq`.
3. **Send Acknowledgement**:
   - Receiver transmits `ACK` back across the Acknowledgement Channel.
4. **Receive ACK (`aArr`)**:
   - Sender verifies the ACK matches `1 - senderSeq`.
   - Sender stops the timeout timer, marks the frame as acknowledged, toggles `senderSeq` (`0 ↔ 1`), and advances to the next frame.
5. **Packet / ACK Loss & Timeout (`T-Out`)**:
   - **DATA Lost**: Frame never reaches Receiver. Sender's timer counts down to `0.0s`, triggers a timeout, and retransmits the same frame with the same `senderSeq`.
   - **ACK Lost**: Receiver already delivered the frame and flipped `receiverExpectedSeq`, but the ACK is dropped in transit. Sender times out, retransmits the frame with the same `senderSeq`, and Receiver detects the duplicate and resends the ACK.

### Channel Utilization Formula
$$U = \frac{T_{\text{trans}}}{T_{\text{trans}} + 2 \cdot T_{\text{prop}}} = \frac{1}{1 + 2a}, \quad a = \frac{T_{\text{prop}}}{T_{\text{trans}}}$$

Because only one frame is in flight per Round-Trip Time ($RTT \approx 2 \cdot T_{\text{prop}}$), Stop-and-Wait has low utilization on high-latency links, which motivates pipelined protocols like Go-Back-N and Selective Repeat.

---

## 3. How It Is Implemented in This Codebase

The simulator runs **100% client-side** in React with a deterministic `requestAnimationFrame` loop.

### 3.1 Protocol Engine (`src/engine/useArqSimulation.js`)
The custom hook `useArqSimulation()` encapsulates the entire Stop-and-Wait ARQ state machine, animation progress, fault injection, and telemetry:

- **Core Protocol State (`simState`)**:
  - `currentIndex`: Index of the active frame in `queue`.
  - `senderSeq` (`0` | `1`) and `receiverExpectedSeq` (`0` | `1`).
  - `senderState`: `'IDLE' | 'TRANSMITTING' | 'WAITING_ACK' | 'TIMEOUT' | 'COMPLETE'`.
  - `receiverState`: `'LISTENING' | 'PROCESSING' | 'DUPLICATE_DISCARDED' | 'SENDING_ACK'`.
  - `inFlight`: Active frame object (`kind: 'DATA' | 'ACK'`, `progress: 0..1`, `willLose`, `lost`, `lostAt`, `isRetransmission`, `isDuplicateAck`).
  - `timerActive`, `timeoutRemaining`, `timeoutTotal`: Drives the Sender's retransmission countdown.
  - `timelineEntries`: Structured list of `DATA` and `ACK` events (including `senderWinPos`, `receiverWinPos`, `timerEvent`, `progress`, and `status`) used to draw the Space-Time Diagram.
  - `events` and `historySeries`: Frame-level logs for the Packet Monitor and time-series data for Recharts.

- **60fps Simulation Loop (`useEffect` with `requestAnimationFrame`)**:
  - Advances `timeoutRemaining` by `dt = rawDt * config.speed` while `timerActive` is true.
  - Advances `inFlight.progress` at rate `dt / config.propSec`.
  - **Mid-flight loss**: When `inFlight.willLose && newProgress >= inFlight.lostAt`, marks the packet/ACK `lost: true`, increments `packetsLost` or `acksLost`, and logs a `'LOST'` event.
  - **Arrival at Receiver (`kind === 'DATA'`)**: Checks `arrived.seq === next.receiverExpectedSeq`. Accepts and delivers on match (`uniqueDelivered + 1`, flips `receiverExpectedSeq`), or discards on mismatch (`duplicatesDiscarded + 1`, sets `isDuplicateAck: true`), then spawns the reverse `ACK` frame.
  - **Arrival at Sender (`kind === 'ACK'`)**: Checks `arrived.ackNum === 1 - next.senderSeq`, stops the timer, increments `successfulAcks`, toggles `senderSeq`, and advances `currentIndex`.
  - **Timeout Expiration (`timerExpired`)**: Transitions `senderState` to `'TIMEOUT'` for a brief visual flash (`timeoutFlashUntil`), then calls `launchPacket(..., isRetransmit = true)` keeping the same `senderSeq`.

- **Controls & Fault Injection**:
  - `start()`, `pause()`, `stepNext()`, `reset(customPayloadText)`.
  - `forceDropNextData()` and `forceDropNextAck()` set `forceDropRef.current` flags so the next DATA or ACK frame is deterministically dropped.
  - `updateConfig()` adjusts `dataLossRate`, `ackLossRate`, `timeoutSec`, and `speed`.

### 3.2 UI & Visualization Components
- **`src/App.jsx`**: Root layout managing theme (`darkMode`), active navigation tab, and passing the `sim` object from `useArqSimulation()` to all views.
- **`src/components/Sidebar.jsx` & `src/components/TopBar.jsx`**: Sidebar navigation across all 7 sections, live connection status badge, dark/light theme toggle, and global Reset button.
- **`src/components/LiveSimulation.jsx`**: Main interactive view combining:
  - Live narration banner explaining the current protocol step.
  - View switcher (`Split View`, `Space-Time Diagram`, `Channel View`).
  - **Channel View**: Host A (Sender) and Host B (Receiver) connected by separate forward Data and reverse ACK channels with Framer Motion packet/loss animations and timeout progress bar.
  - Control Deck: Play/Pause/Step/Reset, manual `Drop Next DATA` / `Drop Next ACK` buttons, custom payload loader, and parameter sliders.
- **`src/components/SpaceTimeDiagram.jsx`**: Real-time Forouzan-style Space-Time Ladder Diagram with the `Events` legend (`Req`, `pArr`, `aArr`, `T-Out`), `S` and `R` sliding-window strips (`SeqWindowStrip`), timer clock indicators, slanted diagonal SVG arrows, bent `Lost` arrows, and duplicate discard labels.
- **`src/components/Dashboard.jsx`**: 6 dynamic KPI cards, Sender/Receiver status cards, current transmission status, and recent packet activity.
- **`src/components/NetworkTopology.jsx`**: OSI Layer 2/Layer 1 breakdown, propagation delay, RTT, and estimated link utilization.
- **`src/components/PacketMonitor.jsx`**: Searchable and filterable (`ALL`, `DATA`, `ACK`, `LOST`, `RETRANSMITTED`, `DUPLICATE_DISCARDED`) live event table.
- **`src/components/Statistics.jsx`**: Recharts `AreaChart`, `PieChart`, and `BarChart` visualizing delivery timeline, outcome mix, and retransmission overhead.
- **`src/components/LearnProtocol.jsx` & `src/components/AboutProject.jsx`**: Interactive scenario walkthroughs, ARQ comparison table, and project overview.
