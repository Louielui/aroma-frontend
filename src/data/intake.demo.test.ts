import { test, expect, vi, afterEach } from "vitest";

// XIANGXIANG_DEMO is an import-time constant, so ON/OFF cases stub the env and
// re-import a fresh module graph (vi.resetModules) to avoid cross-test pollution.

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
  vi.restoreAllMocks();
});

function stubFetch(responseObj: unknown) {
  const bodies: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_url: string, init: { body: string }) => {
      bodies.push(init.body);
      return { ok: true, json: async () => responseObj } as unknown as Response;
    })
  );
  return bodies;
}

test("OFF: request body is EXACTLY { message, history } — no contextCard key", async () => {
  vi.resetModules(); // fresh module with default (OFF) env
  const bodies = stubFetch({ reply: "hi", mode: "chat" });
  const { submitIntake } = await import("./intake");
  await submitIntake("hello", [], { note: "ctx" }); // a card is passed but must NOT be sent when OFF
  const body = JSON.parse(bodies[0]);
  expect("contextCard" in body).toBe(false);
  expect(body).toEqual({ message: "hello", history: [] });
});

test("OFF: demo response fields are neither read nor attached", async () => {
  vi.resetModules();
  stubFetch({ reply: "hi", mode: "commit", demoOutcome: "execution_proposal", proposals: [{ id: "prop_x", status: "pending", linkState: "ready" }] });
  const { submitIntake } = await import("./intake");
  const r = await submitIntake("do X", []);
  expect(r.demoOutcome).toBeUndefined();
  expect(r.proposals).toBeUndefined();
});

test("ON: request body includes the Context Card; demo fields parsed verbatim", async () => {
  vi.stubEnv("VITE_XIANGXIANG_DEMO", "on");
  vi.resetModules();
  const bodies = stubFetch({
    reply: "ok", mode: "commit", demoOutcome: "execution_proposal",
    proposals: [{ id: "prop_x", status: "pending", linkState: "ready" }],
    promoteErrors: [], contextCardWarnings: [{ field: "note", code: "truncated" }],
  });
  const { submitIntake } = await import("./intake");
  const r = await submitIntake("do X", [], { note: "ctx" });
  const body = JSON.parse(bodies[0]);
  expect(body.contextCard).toEqual({ note: "ctx" });
  expect(r.demoOutcome).toBe("execution_proposal");
  expect(r.proposals?.[0]).toEqual({ id: "prop_x", status: "pending", linkState: "ready" });
  expect(r.contextCardWarnings?.[0]).toEqual({ field: "note", code: "truncated" });
});
