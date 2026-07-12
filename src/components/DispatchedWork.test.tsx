import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { DispatchedWork } from "./DispatchedWork";
import type { Fetchers, ProposalSummary, ResultView as RV } from "../data/proposalResult";

afterEach(cleanup);

function view(over: Partial<RV> = {}): RV {
  return {
    proposalId: "prop_1", executionId: "task_e1", status: "succeeded", ok: true,
    worker: "claude", provider: "anthropic-claude", startedAt: null, finishedAt: null,
    elapsedMs: 1200, exitCode: 0, resultSummary: "ok done", cost: 0.01, error: null,
    relay: { toUser: 0, fromUser: 0, manual: 0 },
    proposal: { id: "prop_1", status: "confirmed", confirmedBy: "louie", confirmedAt: "2026-07-11T00:00:00.000Z" },
    ...over,
  };
}

function makeFetchers(over: Partial<Fetchers>): Fetchers {
  return {
    listProposals: vi.fn(async () => ({ kind: "ok", proposals: [] })),
    getProposal: vi.fn(async () => ({ kind: "notfound" })),
    getProposalResult: vi.fn(async () => ({ kind: "ok", view: view() })),
    ...over,
  };
}

const rows: ProposalSummary[] = [
  { id: "prop_1", status: "confirmed", linkState: "ready", sourceTaskId: "task_src1", confirmedAt: "2026-07-11T00:00:00.000Z" },
];

describe("DispatchedWork states", () => {
  it("empty list → first-class 'no dispatched work' empty state", async () => {
    const fetchers = makeFetchers({ listProposals: vi.fn(async () => ({ kind: "ok", proposals: [] })) });
    render(<DispatchedWork fetchers={fetchers} pollMs={0} />);
    await screen.findByText(/還沒有派工/);
  });

  it("list error → controlled error message, not a crash", async () => {
    const fetchers = makeFetchers({ listProposals: vi.fn(async () => ({ kind: "error", message: "無法讀取派工清單 (500)" })) });
    const { container } = render(<DispatchedWork fetchers={fetchers} pollMs={0} />);
    await screen.findByText(/讀取派工清單時發生問題/);
    expect(container.textContent ?? "").toContain("無法讀取派工清單 (500)");
  });

  it("rows: renders proposal rows with sourceTaskId + linkState + count", async () => {
    const fetchers = makeFetchers({ listProposals: vi.fn(async () => ({ kind: "ok", proposals: rows })) });
    const { container } = render(<DispatchedWork fetchers={fetchers} pollMs={0} />);
    await screen.findByText(/來源 task_src1/);
    const txt = container.textContent ?? "";
    expect(txt).toContain("1 件");
    expect(txt).toContain("ready");
    expect(txt).toContain("已確認");
  });

  it("expand a row → ResultView loads that proposal's result via the API path", async () => {
    const getProposalResult = vi.fn(async () => ({ kind: "ok" as const, view: view({ status: "succeeded" }) }));
    const fetchers = makeFetchers({ listProposals: vi.fn(async () => ({ kind: "ok", proposals: rows })), getProposalResult });
    render(<DispatchedWork fetchers={fetchers} pollMs={0} />);
    const row = await screen.findByText(/來源 task_src1/);
    fireEvent.click(row);
    await screen.findByText("成功"); // ResultView rendered the fetched result
    expect(getProposalResult).toHaveBeenCalledWith("prop_1");
  });
});
