import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { ResultView } from "./ResultView";
import type { Fetchers, ProposalSummary, ResultFetch, ResultView as RV } from "../data/proposalResult";

// Deterministic fixtures / injected fetchers only — NO live backend, NO worker.

afterEach(cleanup);

function view(over: Partial<RV> = {}): RV {
  return {
    proposalId: "prop_1",
    executionId: "task_e1",
    status: "succeeded",
    ok: true,
    worker: "claude",
    provider: "anthropic-claude",
    startedAt: "2026-07-11T23:22:00.000Z",
    finishedAt: "2026-07-11T23:22:09.000Z",
    elapsedMs: 9303,
    exitCode: 0,
    resultSummary: "Done. Committed hello.txt (containing OK).",
    cost: 0.1066525,
    error: null,
    relay: { toUser: 0, fromUser: 0, manual: 0 },
    proposal: { id: "prop_1", status: "confirmed", confirmedBy: "louie", confirmedAt: "2026-07-11T23:22:10.019Z" },
    ...over,
  };
}

// A Fetchers whose getProposalResult returns each element of `seq` on successive
// calls (last element repeats), so we can drive running→terminal poll sequences.
function fetchersReturning(seq: ResultFetch[]): { fetchers: Fetchers; calls: () => number } {
  let i = 0;
  const getProposalResult = vi.fn(async () => seq[Math.min(i++, seq.length - 1)]);
  const fetchers: Fetchers = {
    listProposals: vi.fn(async () => ({ kind: "ok", proposals: [] })),
    getProposal: vi.fn(async () => ({ kind: "notfound" })),
    getProposalResult,
  };
  return { fetchers, calls: () => getProposalResult.mock.calls.length };
}

const summary: ProposalSummary = {
  id: "prop_1",
  status: "confirmed",
  sourceTaskId: "task_src9",
  confirmedAt: "2026-07-11T23:22:10.019Z",
};

describe("ResultView states", () => {
  it("succeeded: renders status, exitCode, elapsed, cost, confirmedBy, sourceTaskId", async () => {
    const { fetchers } = fetchersReturning([{ kind: "ok", view: view() }]);
    const { container } = render(<ResultView proposalId="prop_1" summary={summary} fetchers={fetchers} pollMs={0} />);
    await screen.findByText("成功");
    const txt = container.textContent ?? "";
    expect(txt).toContain("結束碼 0");
    expect(txt).toContain("耗時 9.3 秒");
    expect(txt).toContain("成本 $0.1067");
    expect(txt).toContain("由 louie 確認");
    expect(txt).toContain("2026-07-11T23:22:10.019Z");
    expect(txt).toContain("來源任務");
    expect(txt).toContain("task_src9");
    expect(txt).toContain("無人工介入 0/0/0");
  });

  it("failed: shows 失敗 + error block", async () => {
    const { fetchers } = fetchersReturning([{ kind: "ok", view: view({ status: "failed", ok: false, error: "boom exit 1", resultSummary: null }) }]);
    const { container } = render(<ResultView proposalId="prop_1" fetchers={fetchers} pollMs={0} />);
    await screen.findByText("失敗");
    const txt = container.textContent ?? "";
    expect(txt).toContain("錯誤");
    expect(txt).toContain("boom exit 1");
  });

  it("pending / no result yet: shows 等待執行 + 尚未開始 note + cost not reported", async () => {
    const { fetchers } = fetchersReturning([
      { kind: "ok", view: view({ status: "pending", ok: null, executionId: null, exitCode: null, elapsedMs: null, cost: null, resultSummary: null, startedAt: null, finishedAt: null }) },
    ]);
    const { container } = render(<ResultView proposalId="prop_1" fetchers={fetchers} pollMs={0} />);
    await screen.findByText("等待執行");
    const txt = container.textContent ?? "";
    expect(txt).toContain("尚未開始執行");
    expect(txt).toContain("成本:未提供");
  });

  it("cost null on a succeeded result → 成本:未提供", async () => {
    const { fetchers } = fetchersReturning([{ kind: "ok", view: view({ cost: null }) }]);
    const { container } = render(<ResultView proposalId="prop_1" fetchers={fetchers} pollMs={0} />);
    await screen.findByText("成功");
    expect(container.textContent ?? "").toContain("成本:未提供");
  });

  it("notfound (404) → controlled empty state, not a crash", async () => {
    const { fetchers } = fetchersReturning([{ kind: "notfound" }]);
    render(<ResultView proposalId="prop_x" fetchers={fetchers} pollMs={0} />);
    await screen.findByText(/找不到這筆派工的結果/);
  });

  it("error (controlled backend 500) → controlled error message, not a crash", async () => {
    const { fetchers } = fetchersReturning([{ kind: "error", message: "a stored result is unreadable" }]);
    const { container } = render(<ResultView proposalId="prop_1" fetchers={fetchers} pollMs={0} />);
    await screen.findByText(/讀取結果時發生問題/);
    expect(container.textContent ?? "").toContain("a stored result is unreadable");
  });

  it("view full result: collapsed truncates, expand shows the full resultSummary", async () => {
    const tail = "TAIL_MARKER_END";
    const long = "x".repeat(200) + tail; // > 120 → clamped
    const { fetchers } = fetchersReturning([{ kind: "ok", view: view({ resultSummary: long }) }]);
    const { container } = render(<ResultView proposalId="prop_1" fetchers={fetchers} pollMs={0} />);
    await screen.findByText("成功");
    // collapsed: the tail is NOT shown; the expand control is present
    expect(container.textContent ?? "").not.toContain(tail);
    const btn = screen.getByText("查看完整結果");
    fireEvent.click(btn);
    // expanded: full text incl. the tail now visible; control flips to 收合
    expect(container.textContent ?? "").toContain(tail);
    expect(screen.getByText("收合")).toBeTruthy();
  });

  it("running: polls while running and STOPS on terminal (injected pollMs)", async () => {
    const { fetchers, calls } = fetchersReturning([
      { kind: "ok", view: view({ status: "running", ok: null, resultSummary: null, exitCode: null, elapsedMs: null, cost: null }) },
      { kind: "ok", view: view({ status: "succeeded" }) },
    ]);
    render(<ResultView proposalId="prop_1" fetchers={fetchers} pollMs={15} />);
    // it polls until it reaches the terminal state
    await screen.findByText("成功");
    expect(calls()).toBeGreaterThanOrEqual(2); // at least: running fetch + poll fetch
    // and then it stops — no further polls after terminal
    const settled = calls();
    await new Promise((r) => setTimeout(r, 60));
    expect(calls()).toBe(settled);
  });
});
