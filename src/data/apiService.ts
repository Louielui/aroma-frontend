import type { AromaDataService } from "./service";
import type {
  Approval,
  ApprovalKind,
  AromaEvent,
  Briefing,
  Decision,
  PhaseStep,
  Risk,
  Status,
  Task,
  Worker,
} from "../types/aroma";

/**
 * Live implementation of AromaDataService against the Aroma Hub API (see api/openapi.yaml).
 *
 * Not wired in yet: the hub is built by Wall-E later. When it is live, flip App.tsx:
 *   const aroma = new HubApiService();   // instead of mockService
 * No component changes — this is the whole point of the single data seam.
 */

const BASE = (import.meta.env?.VITE_HUB_API as string | undefined) ?? "/api/v1";

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`Hub API ${res.status} on GET ${path}`);
  return (await res.json()) as T;
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Hub API ${res.status} on POST ${path}`);
  return (await res.json()) as T;
}

// ---- hub JSON (snake_case) -> UI types (camelCase) adapters ----

const KIND_LABEL: Record<ApprovalKind, string> = {
  purchase: "採購",
  dispatch: "派工",
  deploy: "部署",
  filing: "申報",
  config: "設定",
};

/* eslint-disable @typescript-eslint/no-explicit-any */
function toApproval(a: any): Approval {
  const kind = a.kind as ApprovalKind;
  return {
    id: a.id,
    kind,
    kindLabel: KIND_LABEL[kind] ?? "決策",
    level: a.level as Status,
    title: a.title,
    reason: a.reason,
    affects: a.affects,
    cost: a.cost ?? undefined,
    approveLabel: "批准",
    laterLabel: "稍後",
    rejectLabel: "拒絕",
  };
}

function toWorker(w: any): Worker {
  return {
    id: w.id,
    name: w.name,
    vendor: w.vendor,
    role: w.role,
    status: w.status as Status,
    statusLabel: w.status_label,
    capabilities: w.capabilities ?? [],
    detail: w.detail ?? "",
    locked: w.locked ?? false,
  };
}

function toBriefing(b: any): Briefing {
  // Tolerates both the contract shape and the current backend shape
  // ({ pending_approvals, active_tasks, recent_events, ... }).
  return {
    systemStatus: (b.system_status as Status) ?? "go",
    systemLabel: b.system_label ?? "真後端已連線",
    doneYesterday: b.done_yesterday ?? 0,
    inProgressToday: b.in_progress_today ?? b.active_tasks ?? 0,
    needsDecision: b.needs_decision ?? b.pending_approvals ?? 0,
    riskCount: b.risk_count ?? 0,
  };
}

function toRisk(r: any): Risk {
  return { id: r.id, level: r.level as Status, title: r.title, detail: r.detail, linkApprovalId: r.link_approval_id ?? undefined };
}

function toEvent(e: any): AromaEvent {
  return { id: e.id, text: e.data?.text ?? e.type, source: (e.actor?.toUpperCase?.() ?? "SYSTEM") as AromaEvent["source"], when: e.at, fresh: true };
}

function toTask(t: any): Task {
  const state: Task["state"] =
    t.state === "in_progress" ? "in_progress" : t.state === "done" ? "done" : t.state === "waiting_approval" ? "waiting_approval" : t.state === "blocked" ? "blocked" : "queued";
  return { id: t.id, title: t.title, state, workerId: t.worker_id ?? undefined, note: t.note ?? "", day: "today" };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

export class HubApiService implements AromaDataService {
  async getBriefing(): Promise<Briefing> {
    return toBriefing(await get("/home/briefing"));
  }
  async getApprovals(): Promise<Approval[]> {
    return (await get<unknown[]>("/approvals?status=pending")).map(toApproval);
  }
  async getWorkers(): Promise<Worker[]> {
    return (await get<unknown[]>("/workers")).map(toWorker);
  }
  async getTasks(): Promise<Task[]> {
    return (await get<unknown[]>("/tasks")).map(toTask);
  }
  async getRisks(): Promise<Risk[]> {
    return (await get<unknown[]>("/home/risks")).map(toRisk);
  }
  async getEvents(): Promise<AromaEvent[]> {
    return (await get<unknown[]>("/events")).map(toEvent);
  }
  async getPhaseProgress(): Promise<{ percent: number; steps: PhaseStep[] }> {
    return await get("/home/progress");
  }
  async decide(approvalId: string, decision: Decision): Promise<AromaEvent> {
    const ev = await post(`/approvals/${approvalId}/decide`, { decision, decided_by: "louie" });
    return toEvent(ev);
  }
}
