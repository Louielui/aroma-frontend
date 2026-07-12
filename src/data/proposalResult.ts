// Read-only client for the Aroma backend result endpoints (B2-8).
//
// Mirrors intake.ts: a direct fetch through the existing /api proxy — NOT the
// HubApiService mock seam. All three endpoints are token-free GET reads:
//   GET /api/v1/proposals            → ProposalSummary[]
//   GET /api/v1/proposals/:id        → ProposalSummary (full snapshot)
//   GET /api/v1/proposals/:id/result → ResultView (buildResultView projection)
//
// Every call returns a TAGGED union (ok | notfound | error) so components render
// controlled states (empty / pending / error) without try/catch. A `Fetchers`
// interface is the injection seam: tests supply deterministic fixtures, so the
// whole slice is verifiable with NO live backend and NO running worker.

export interface Relay {
  toUser: number;
  fromUser: number;
  manual: number;
}

// The worker/result lifecycle as derived by the backend projection.
export type ResultStatus = "pending" | "running" | "succeeded" | "failed";

// Exactly the fields buildResultView returns (executionResultView.js).
export interface ResultView {
  proposalId: string;
  executionId: string | null;
  status: ResultStatus;
  ok: boolean | null;
  worker: string;
  provider: string;
  startedAt: string | null;
  finishedAt: string | null;
  elapsedMs: number | null;
  exitCode: number | null;
  resultSummary: string | null;
  cost: number | null;
  error: string | null;
  relay: Relay;
  proposal: {
    id: string;
    status: string | null;
    confirmedBy: string | null;
    confirmedAt: string | null;
  };
}

// The proposal snapshot fields we display (GET /proposals and /proposals/:id).
// sourceTaskId/linkState live here — the result projection does NOT carry them.
export interface ProposalSummary {
  id: string;
  status: string;
  linkState?: string | null;
  sourceTaskId?: string | null;
  confirmedBy?: string | null;
  confirmedAt?: string | null;
  targetProject?: string;
  createdAt?: string;
  task?: string;
}

export type ListFetch =
  | { kind: "ok"; proposals: ProposalSummary[] }
  | { kind: "error"; message: string };

export type ProposalFetch =
  | { kind: "ok"; proposal: ProposalSummary }
  | { kind: "notfound" }
  | { kind: "error"; message: string };

export type ResultFetch =
  | { kind: "ok"; view: ResultView }
  | { kind: "notfound" }
  | { kind: "error"; message: string };

export interface Fetchers {
  listProposals(): Promise<ListFetch>;
  getProposal(id: string): Promise<ProposalFetch>;
  getProposalResult(id: string): Promise<ResultFetch>;
}

const BASE = "/api/v1";

function msg(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

async function jsonGet(path: string): Promise<{ status: number; body: unknown }> {
  const res = await fetch(`${BASE}${path}`, { headers: { Accept: "application/json" } });
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  return { status: res.status, body };
}

/** The production fetchers, hitting the live backend through the /api proxy. */
export const liveFetchers: Fetchers = {
  async listProposals() {
    try {
      const { status, body } = await jsonGet("/proposals");
      if (status === 200 && Array.isArray(body)) return { kind: "ok", proposals: body as ProposalSummary[] };
      return { kind: "error", message: `無法讀取派工清單 (${status})` };
    } catch (e) {
      return { kind: "error", message: msg(e) };
    }
  },

  async getProposal(id) {
    try {
      const { status, body } = await jsonGet(`/proposals/${encodeURIComponent(id)}`);
      if (status === 200 && body && typeof body === "object") return { kind: "ok", proposal: body as ProposalSummary };
      if (status === 404) return { kind: "notfound" };
      return { kind: "error", message: `無法讀取提案 (${status})` };
    } catch (e) {
      return { kind: "error", message: msg(e) };
    }
  },

  async getProposalResult(id) {
    try {
      const { status, body } = await jsonGet(`/proposals/${encodeURIComponent(id)}/result`);
      const b = body as { status?: unknown; error?: unknown } | null;
      if (status === 200 && b && typeof b === "object" && typeof b.status === "string") {
        return { kind: "ok", view: body as ResultView };
      }
      if (status === 404) return { kind: "notfound" };
      // 400 / 500 / controlled backend error → surface the message honestly.
      const em = b && typeof b.error === "string" ? b.error : `無法讀取結果 (${status})`;
      return { kind: "error", message: em };
    } catch (e) {
      return { kind: "error", message: msg(e) };
    }
  },
};
