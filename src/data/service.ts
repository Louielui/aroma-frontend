import type {
  Approval,
  AromaEvent,
  Briefing,
  Decision,
  PhaseStep,
  Risk,
  Task,
  Worker,
} from "../types/aroma";

/**
 * The ONLY data seam in Aroma Home.
 *
 * Principle 002 (invest in capability, not tools) + hub-and-spoke:
 * the UI talks to this interface only — never to Claude, Codex, Manus,
 * or any external system directly. Today it is backed by mock data.
 * Later, 小公公 implements the same interface against the real Aroma
 * System API. No component changes when the backend arrives.
 */
export interface AromaDataService {
  getBriefing(): Promise<Briefing>;
  getApprovals(): Promise<Approval[]>;
  getWorkers(): Promise<Worker[]>;
  getTasks(): Promise<Task[]>;
  getRisks(): Promise<Risk[]>;
  getEvents(): Promise<AromaEvent[]>;
  getPhaseProgress(): Promise<{ percent: number; steps: PhaseStep[] }>;

  /** Record Louie's decision on an Approval; returns the Event it produced. */
  decide(approvalId: string, decision: Decision): Promise<AromaEvent>;
}
