// M1 (conversation redesign) — "Talk to Aroma" client.
// The backend distills a message into a natural reply + structured outputs.

export interface IntakeDecision { id: string; statement: string; rationale: string }
export interface IntakeTask { id: string; title: string; note: string }
export interface IntakeRisk { title: string; detail: string }

export interface HistoryTurn { role: "louie" | "aroma"; text: string }

export interface IntakeResult {
  reply: string;          // 香香 natural conversational reply (Chinese)
  summary: string;        // 思考摘要 (conclusion-style, not raw chain-of-thought)
  decision: IntakeDecision | null;
  tasks: IntakeTask[];
  risks: IntakeRisk[];
  nextStep: string;
  mode: "ask" | "commit";
  blocked: boolean;
  blockedReason?: string;
  source: "aroma" | "local-preview";
}

const RED_LINE = [
  "td", "td bank", "銀行", "帳戶", "account number", "cra", "報稅", "manitoba",
  "sin", "social insurance", "身分證", "password", "密碼", "secret", "api key", "token", "信用卡", "credit card",
];
const looksRedLine = (m: string) => { const l = m.toLowerCase(); return RED_LINE.some((k) => l.includes(k)); };

async function realIntake(message: string, history: HistoryTurn[]): Promise<IntakeResult | null> {
  try {
    const res = await fetch("/api/v1/intake", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ message, history }),
    });
    if (!res.ok) return null;
    const d = await res.json();
    return {
      reply: d.reply ?? d.understanding ?? "",
      summary: d.summary ?? "",
      decision: d.decision ?? null,
      tasks: Array.isArray(d.tasks) ? d.tasks : [],
      risks: Array.isArray(d.risks) ? d.risks : [],
      nextStep: d.next_step ?? "",
      mode: d.mode === "ask" ? "ask" : "commit",
      blocked: !!d.blocked,
      blockedReason: d.blocked_reason,
      source: "aroma",
    };
  } catch {
    return null;
  }
}

function mockIntake(message: string): IntakeResult {
  const id = String(Date.now());
  if (looksRedLine(message)) {
    return {
      reply: "這句話含敏感資訊(可能涉及銀行、報稅或密鑰)。依政策,我不會把它送給外部模型,只在本機記錄。",
      summary: "", decision: null, tasks: [], risks: [], nextStep: "",
      mode: "commit",
      blocked: true,
      blockedReason: "red-line data — kept on Aroma Brain, not sent to any external model",
      source: "local-preview",
    };
  }
  const short = message.length > 30 ? message.slice(0, 30) + "…" : message;
  return {
    reply: `收到,我把「${short}」記下來了,並開了一個任務。`,
    summary: "這是本機示意,尚未接上香香大腦。接上後端後這裡會是香香的判斷摘要。",
    decision: { id: "dec_" + id, statement: short, rationale: "由 Louie 於首頁輸入,香香蒸餾為決定。" },
    tasks: [{ id: "task_" + id, title: short, note: "待辦 · 由對話蒸餾" }],
    risks: [], nextStep: "",
    mode: "commit",
    blocked: false,
    source: "local-preview",
  };
}

export async function submitIntake(message: string, history: HistoryTurn[] = []): Promise<IntakeResult> {
  const real = await realIntake(message, history);
  return real ?? mockIntake(message);
}
