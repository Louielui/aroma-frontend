# Aroma Home (香香 · AI Operating System)

The first visible version of Aroma. A single dashboard where Louie opens the app
and immediately sees: what needs a decision, what the AI Workers are doing, what
happened, and what is at risk. Louie decides — Aroma executes.

## Run locally

```bash
npm install
npm run dev        # http://127.0.0.1:5173
```

## Build

```bash
npm run build      # outputs to dist/
npm run preview
```

## Deploy on Aroma Brain v1 (Docker)

```bash
docker compose up -d --build
# open http://127.0.0.1:8080
```

Bound to `127.0.0.1` only — no inbound connections from outside the machine
(local-first, cloud-portable).

## Architecture (why it is built this way)

The UI depends on exactly one seam: `src/data/service.ts` (`AromaDataService`).
Every screen reads from this interface and nothing else. It never imports Claude,
Codex, Manus, or any external system — this enforces **Principle 002 (invest in
capability, not tools)** and the hub-and-spoke rule in code.

- Today it is backed by `src/data/mockService.ts` (seeded with real Aroma context).
- Later, the real backend implements the **same interface** against the Aroma
  System API. Swap one line in `src/App.tsx`; no component changes.

```
src/
  types/aroma.ts        Core language: Intent/Task/Approval/Event/Worker/Capability
  data/service.ts       AromaDataService — the ONLY data seam
  data/mockService.ts   Mock backend (real project context)
  components/           Dashboard UI (TopBar, Briefing, DecisionQueue, Workers, ...)
  App.tsx               Loads data from the service, handles Louie's decisions
```

## Handoff to backend (小公公, later)

Implement `AromaDataService` against the Aroma System API. Keep `decide()`
side-effects (record Event, update Approval state) on the Aroma System hub. Do not
call external AI providers from the UI. All Manus work follows Rule 1 (per-task
approval) and Rule 2 (production protection).
