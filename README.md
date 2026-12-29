# Distributed Systems Lab

Interactive, deterministic experiments based on distributed systems courses and engineering literature. Each lab has its own route, prediction question, protocol actions, fault injection, node inspection, challenge, results, and deeper reading.

## Run locally

Node.js 22+ recommended.

```sh
npm ci
npm run dev
npm test
npm run build
```

The app is static; it does not require accounts, external APIs, a backend, network permissions or database setup. Progress and theme are stored in browser localStorage (per origin). Reset resets only the active simulation, not completed lessons.

## Architecture

- React + TypeScript + Vite, Lucide icons, D3 shape for the hash ring, SVG packet topology.
- `src/engine.ts`: generic deterministic discrete-event simulation engine and independent protocol handlers. The priority queue orders events by virtual time then creation ID. Seeded PRNG decides packet loss and duplication at send time; partitions and destination generations are checked at delivery. Real-time playback controls only how fast events are stepped; it never decides protocol outcomes.
- `src/lessons.ts`: 20 lab definitions, configurations, predictions, challenges, explanations, limitations, source links.
- `src/main.tsx`: React view, node and packet inspector, event queue, trace, theme and progress.
- `tests/engine.test.ts`: deterministic and protocol tests (24 at release), including all lab actions, safety, failure and recovery paths.
- `PROGRESS.md`: work log, QA and known limits.

## Learning scope

All protocol state is simulated in browser memory. A node crash changes liveness and generation; durable protocol fields are retained, with volatile roles reset for Raft. There is no real disk, network, authentication, or cluster. Labs use fixed small groups, explicit repair and retry actions, and intentionally simplified coordination. The hash ring computes ownership (not actual data migrations), the partition split is deterministic, clocks use fixed participants, Raft uses fixed membership, and delivery guarantees are demonstrated by bounded retries and local atomic deduplication, not claims of universal exactly-once. See each lab's expandable explanation and source.

## Authoritative reading

The sources appear in the labs. Principal references: [Dynamo](https://web.eecs.umich.edu/~manosk/assets/papers/dynamo.pdf), [Raft](https://raft.github.io/raft.pdf), [Lamport logical clocks](https://lamport.azurewebsites.net/pubs/time-clocks.pdf), [Gilbert & Lynch CAP](https://groups.csail.mit.edu/tds/papers/Gilbert/Brewer6.pdf), [PostgreSQL prepared transactions](https://www.postgresql.org/docs/current/sql-prepare-transaction.html), [Azure Saga](https://learn.microsoft.com/azure/architecture/patterns/saga), [AWS outbox](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html), [Kafka delivery semantics](https://kafka.apache.org/43/design/design/), [Reactive Streams](https://www.reactive-streams.org/), [fencing tokens](https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html), [AWS safe retries](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/), [AWS load shedding](https://aws.amazon.com/builders-library/using-load-shedding-to-avoid-overload/), [Azure circuit breaker](https://learn.microsoft.com/azure/architecture/patterns/circuit-breaker).

## Testing

The engine suite checks 24 cases. Browser QA exercises all 20 lab routes and their actions, selectors, step, playback, pause, reset, partition/heal, node kill/restart, queue and event log, settings, search, prediction review, light/dark modes, and progress persistence. Desktop screenshots were reviewed and the layout was improved so controls sit above the simulation. The available browser viewport could not be resized; mobile breakpoints and responsive graph layout are implemented but not visually verified at a true mobile viewport.
