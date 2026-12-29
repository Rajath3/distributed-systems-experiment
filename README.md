# Distributed Systems Lab

Interactive, deterministic experiments based on distributed systems courses and engineering literature. Each of the twenty labs has four focused views: Understand, Predict, Experiment, and Review. Start with a plain-language explanation, labeled concept diagram, analogy and glossary; predict the outcome; run three guided steps or freely explore; review the actual simulated state and try a specific follow-up challenge.

## Run locally

Node.js 22+ recommended.

```sh
npm ci
npm run dev
npm test
npm run build
```

The app is static; it does not require accounts, external APIs, a backend, network permissions or database setup. Progress, Light/Paper/Dark theme, and complete in-progress attempts (including virtual time, pending events, random seed, nodes, prediction and guided step) are stored in browser localStorage per origin. Reset resets only the active simulation, not completed lessons.

## Architecture

- React + TypeScript + Vite, Lucide icons, D3 shape for the hash ring, SVG packet topology.
- `src/engine.ts`: generic deterministic discrete-event simulation engine and independent protocol handlers. The priority queue orders events by virtual time then creation ID. Seeded PRNG decides packet loss and duplication at send time; partitions and destination generations are checked at delivery. Real-time playback controls only how fast events are stepped; it never decides protocol outcomes.
- `src/lessons.ts`: 20 lab definitions, configurations, predictions, challenges, explanations, limitations, source links.
- `src/curriculum.ts`: twenty beginner explanations and concept diagrams, sixty executable guided steps, and twenty follow-up challenges.
- `src/visuals.tsx`: original protocol-specific figures, runtime state diagrams, D3 hash rings, responsive interactive topology and packet animations.
- `src/observations.ts`: metrics and explanations derived from the actual simulation state.
- `src/main.tsx`: four-stage React learning experience, focused inspector tabs, network settings, theme and session persistence.
- `tests/engine.test.ts`: deterministic and protocol tests (24 original tests), including all lab actions, safety, failure and recovery paths.
- `tests/learning.test.ts`: ten additional tests for guided scenarios, all lesson content, packet mutation, custom partition groups and exact snapshot replay.
- `PROGRESS.md`: work log, QA and known limits.

## Learning scope

All protocol state is simulated in browser memory. A node crash changes liveness and generation; durable protocol fields are retained, with volatile roles reset for Raft. There is no real disk, network, authentication, or cluster. Labs use fixed small groups, explicit repair and retry actions, and intentionally simplified coordination. The hash ring computes ownership (not actual data migrations), partition group assignments are deterministic and editable, clocks use fixed participants, Raft uses fixed membership, and delivery guarantees are demonstrated by bounded retries and local atomic deduplication, not claims of universal exactly-once. See each lab's expandable explanation and source.

## Authoritative reading

The sources appear in the labs. Principal references: [Dynamo](https://web.eecs.umich.edu/~manosk/assets/papers/dynamo.pdf), [Raft](https://raft.github.io/raft.pdf), [Lamport logical clocks](https://lamport.azurewebsites.net/pubs/time-clocks.pdf), [Gilbert & Lynch CAP](https://groups.csail.mit.edu/tds/papers/Gilbert/Brewer6.pdf), [PostgreSQL prepared transactions](https://www.postgresql.org/docs/current/sql-prepare-transaction.html), [Azure Saga](https://learn.microsoft.com/azure/architecture/patterns/saga), [AWS outbox](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html), [Kafka delivery semantics](https://kafka.apache.org/43/design/design/), [Reactive Streams](https://www.reactive-streams.org/), [fencing tokens](https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html), [AWS safe retries](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/), [AWS load shedding](https://aws.amazon.com/builders-library/using-load-shedding-to-avoid-overload/), [Azure circuit breaker](https://learn.microsoft.com/azure/architecture/patterns/circuit-breaker).

## Testing

The automated suite checks 34 cases. V1 browser QA tested all 20 actions and shared controls. V2 browser QA verified all 20 full learning flows (including all three guided steps per lesson), search, prediction, review, theme selection, packet-specific delay/duplicate/drop, step, Play/Pause, Run 20, custom network groups, node kill/restart and persisted state after reload. Desktop and 390px-wide embedded browser viewport screenshots were inspected; mobile menu, inspector navigation and lack of horizontal page overflow were verified. The embedded preview exercises actual responsive CSS; a physical phone was not tested. No application console errors appeared during the checked runs.

## V2 usability changes

V1 showed the prediction too early and placed many controls and notes together. V2 separates learning, prediction, simulation, and review; uses consistent readable typography, muted colors, and subtle reduced-motion-aware transitions; groups lesson navigation; and shows protocol-specific data rather than only generic nodes. Network settings allow two editable partition groups, with exact per-message faults available in the packet inspector. Guided steps use the same deterministic engine as the manual controls. The review distinguishes the expected answer from measurements in the current simulation.
