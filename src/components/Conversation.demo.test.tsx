import { test, expect, vi, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/react";
import { ProposalCard, DemoReply, AromaReply } from "./Conversation";
import type { IntakeResult } from "../data/intake";

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.resetModules();
  vi.restoreAllMocks();
});

function res(over: Partial<IntakeResult>): IntakeResult {
  return { reply: "r", summary: "", decision: null, tasks: [], risks: [], nextStep: "", mode: "commit", blocked: false, source: "aroma", ...over };
}

test("DemoReply renders the four backend outcomes with distinct badges", () => {
  const { container: c1 } = render(<DemoReply r={res({ demoOutcome: "speech" })} />);
  expect(c1.textContent).toContain("對話");
  cleanup();
  const { container: c2 } = render(<DemoReply r={res({ demoOutcome: "context" })} />);
  expect(c2.textContent).toContain("已理解背景");
  cleanup();
  const { container: c3 } = render(<DemoReply r={res({ demoOutcome: "clarification", clarificationReason: "no_actionable_task" })} />);
  expect(c3.textContent).toContain("需要釐清");
  expect(c3.textContent).toContain("可執行的動作");
  cleanup();
  const { container: c4 } = render(<DemoReply r={res({ demoOutcome: "execution_proposal", proposals: [{ id: "prop_1a2b", status: "pending", linkState: "ready" }] })} />);
  expect(c4.textContent).toContain("執行提案");
  expect(c4.textContent).toContain("prop_1a2b");
});

test("ProposalCard shows ONLY id/status/linkState; no lifecycle inference, no action control", () => {
  const { container } = render(<ProposalCard p={{ id: "prop_x", status: "pending", linkState: "ready" }} />);
  const t = container.textContent || "";
  expect(t).toContain("prop_x");
  expect(t).toContain("pending");
  expect(t).toContain("ready");
  // never invents lifecycle state
  expect(t).not.toContain("approved");
  expect(t).not.toContain("running");
  expect(t).not.toContain("completed");
  // no approve / confirm / run control
  expect(container.querySelector("button")).toBeNull();
});

test("ProposalCard is defensive: a missing required field → no card, observable warning, no fabricated values", () => {
  const { container } = render(<ProposalCard p={{ id: "prop_x", status: "pending" } as never} />);
  const t = container.textContent || "";
  expect(t).toContain("提案資料不完整");
  expect(container.querySelector(".proposal-card")).toBeNull();
  expect(t).not.toContain("ready"); // no fabricated linkState
});

test("execution promote failure is visible but does NOT leak the raw internal message", () => {
  const secret = "Error: ENOENT C:/Users/louis/.env at Object.<anonymous>";
  const { container } = render(
    <DemoReply r={res({ demoOutcome: "execution_proposal", proposals: [], promoteErrors: [{ code: "promote_error", message: secret }] })} />
  );
  const t = container.textContent || "";
  expect(t).toContain("建立提案時發生問題"); // safe code → copy
  expect(t).not.toContain(secret);
  expect(t).not.toContain(".env");
});

test("context outcome surfaces observable Context Card warnings", () => {
  const { container } = render(
    <DemoReply r={res({ demoOutcome: "context", contextCardWarnings: [{ field: "note", code: "truncated" }, { field: "evil", code: "dropped_not_in_whitelist" }] })} />
  );
  const t = container.textContent || "";
  expect(t).toContain("過長已截斷");
  expect(t).toContain("欄位未採用");
});

test("OFF: AromaReply with a demoOutcome still uses the existing (non-demo) render", () => {
  // default env → XIANGXIANG_DEMO false → must NOT route to the demo view
  const { container } = render(
    <AromaReply r={res({ demoOutcome: "execution_proposal", proposals: [{ id: "prop_x", status: "pending", linkState: "ready" }], decision: { id: "d", statement: "S-DEC", rationale: "" } })} />
  );
  const t = container.textContent || "";
  expect(container.querySelector(".demo-badge")).toBeNull();
  expect(t).toContain("S-DEC"); // existing struct (decision) render
});

test("hook order is stable across demo/non-demo results (no rules-of-hooks warning)", () => {
  const errs: string[] = [];
  const spy = vi.spyOn(console, "error").mockImplementation((...a: unknown[]) => { errs.push(String(a[0])); });
  const { rerender } = render(<AromaReply r={res({ demoOutcome: "speech" })} />);
  rerender(<AromaReply r={res({ demoOutcome: undefined, decision: { id: "d", statement: "x", rationale: "" } })} />);
  rerender(<AromaReply r={res({ demoOutcome: "execution_proposal", proposals: [] })} />);
  spy.mockRestore();
  expect(errs.some((e) => /hook/i.test(e))).toBe(false);
});

test("ON: AromaReply routes a demoOutcome result to the demo view", async () => {
  vi.stubEnv("VITE_XIANGXIANG_DEMO", "on");
  vi.resetModules();
  const mod = await import("./Conversation");
  const { container } = render(<mod.AromaReply r={res({ demoOutcome: "speech" })} />);
  expect(container.querySelector(".demo-badge")).not.toBeNull();
});
