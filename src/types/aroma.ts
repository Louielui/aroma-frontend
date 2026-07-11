// Aroma core concepts — the single shared language of the system.
// UI, mock data, and (later) the real Aroma System backend all speak this.

export type Status = "go" | "warn" | "stop" | "off";

/** A Worker is any entity that can execute Tasks (an AI or a person). */
export interface Worker {
  id: string;
  name: string;
  vendor: string; // e.g. "Manus", "Claude", "—". Display only; never a dependency.
  role: string; // what this worker is responsible for
  status: Status;
  statusLabel: string;
  capabilities: string[]; // Capability ids this worker provides
  detail: string; // one-line current context, shown when expanded
  locked?: boolean; // agent-assignment separation is enforced (e.g. Wall-E)
}

/** A Capability is a thing that can be done — Aroma invests in these, not in tools. */
export interface Capability {
  id: string;
  label: string;
}

export type TaskState = "in_progress" | "waiting_approval" | "queued" | "done" | "blocked";

/** A Task is an executable unit of work assigned (or to be assigned) to a Worker. */
export interface Task {
  id: string;
  title: string;
  state: TaskState;
  workerId?: string; // resolved capability -> worker; optional until dispatched
  note: string; // human-readable status line
  day: "today" | "yesterday";
}

export type ApprovalKind = "purchase" | "dispatch" | "deploy" | "filing" | "config";
export type Decision = "approve" | "later" | "reject";

/** An Approval is anything that needs Louie's decision before Aroma proceeds. */
export interface Approval {
  id: string;
  kind: ApprovalKind;
  kindLabel: string; // e.g. "採購 · 硬體保護"
  level: Status; // risk level
  title: string;
  reason: string;
  affects: string;
  cost?: string;
  approveLabel: string;
  laterLabel: string;
  rejectLabel: string;
}

export type EventSource = "LOUIE" | "CLAUDE" | "APPROVAL" | "SYSTEM";

/** An Event is a permanent record of anything important that happened. */
export interface AromaEvent {
  id: string;
  text: string;
  source: EventSource;
  when: string; // display string, e.g. "今天 09:14" / "昨天"
  badge?: { text: string; tone: "ap" | "rj" | "lt" };
  fresh?: boolean;
}

export interface Risk {
  id: string;
  level: Status; // "stop" | "warn"
  title: string;
  detail: string;
  linkApprovalId?: string; // jump to the Approval that resolves this risk
}

export interface PhaseStep {
  label: string;
  state: "done" | "now" | "todo";
}

/** The one-line daily briefing computed for Aroma Home. */
export interface Briefing {
  systemStatus: Status;
  systemLabel: string;
  doneYesterday: number;
  inProgressToday: number;
  needsDecision: number;
  riskCount: number;
}
