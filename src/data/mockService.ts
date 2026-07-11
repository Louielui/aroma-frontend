import type { AromaDataService } from "./service";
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

// ---- seed data: real Aroma context, so Louie sees his own system on day one ----

const workers: Worker[] = [
  {
    id: "claude",
    name: "Claude",
    vendor: "Claude",
    role: "Head of Product Eng · 架構 · 產品",
    status: "go",
    statusLabel: "進行中",
    capabilities: ["architecture", "product", "code"],
    detail: "正在設計 Aroma Home 第一個可見版本 — 就是你現在看到的畫面。",
  },
  {
    id: "xiaogonggong",
    name: "小公公",
    vendor: "Manus",
    role: "Aroma AI Agent 開發",
    status: "warn",
    statusLabel: "待命",
    capabilities: ["ai-agent-dev"],
    detail: "等待你批准「API Gap 分析」派工。上次:協助整理 Blueprint 附錄。",
  },
  {
    id: "walle",
    name: "Wall-E",
    vendor: "Manus",
    role: "Aroma System (ERP) 開發",
    status: "warn",
    statusLabel: "待命",
    capabilities: ["erp-dev"],
    locked: true,
    detail: "分工鎖定:只接 ERP 任務,永不接 AI Agent 任務。目前無指派。",
  },
  {
    id: "codex",
    name: "Codex",
    vendor: "—",
    role: "程式碼",
    status: "off",
    statusLabel: "未連線",
    capabilities: ["code"],
    detail: "尚未接入。屬於未來的 Capability,不影響現在的工作。",
  },
  {
    id: "gpt",
    name: "GPT",
    vendor: "—",
    role: "通用",
    status: "off",
    statusLabel: "未連線",
    capabilities: ["general"],
    detail: "尚未接入。香香只認能力,不綁工具 — 隨時可加入或替換。",
  },
];

let approvals: Approval[] = [
  {
    id: "ups",
    kind: "purchase",
    kindLabel: "採購 · 硬體保護",
    level: "stop",
    title: "採購 UPS 不斷電系統",
    reason: "Aroma Brain 目前無停電保護,停電可能損毀資料",
    affects: "保護大腦與所有本地資料",
    cost: "CAD $200–300",
    approveLabel: "批准採購",
    laterLabel: "稍後",
    rejectLabel: "不採購",
  },
  {
    id: "drive",
    kind: "purchase",
    kindLabel: "採購 · 備份",
    level: "warn",
    title: "採購備份外接硬碟",
    reason: "3-2-1 備份策略缺少本地第二份拷貝",
    affects: "資料安全,符合備份策略",
    cost: "待報價",
    approveLabel: "批准採購",
    laterLabel: "稍後",
    rejectLabel: "不採購",
  },
  {
    id: "api",
    kind: "dispatch",
    kindLabel: "派工 · Rule 1 批准關卡",
    level: "go",
    title: "授權開始 API Gap 分析",
    reason: "盤點 Aroma System 現有 API 與缺口 (Phase 0 收尾)",
    affects: "派給小公公 · 不碰 production",
    approveLabel: "批准派工",
    laterLabel: "暫緩",
    rejectLabel: "不派工",
  },
];

const tasks: Task[] = [
  { id: "t1", title: "設計 Aroma Home 第一個可見版本", state: "in_progress", workerId: "claude", note: "CLAUDE · 進行中", day: "today" },
  { id: "t2", title: "Aroma System API Gap 分析", state: "waiting_approval", note: "待你批准派工 → 小公公", day: "today" },
  { id: "t3", title: "設定 Git · Docker · 私有 GitHub repo", state: "queued", note: "於 Aroma Brain v1 · 待排程", day: "today" },
  { id: "y1", title: "Blueprint v1.0 提交並獲 CEO 批准", state: "done", note: "已完成", day: "yesterday" },
  { id: "y2", title: "七層架構 + Trust Ladder 定稿", state: "done", note: "已完成", day: "yesterday" },
];

const risks: Risk[] = [
  { id: "r1", level: "stop", title: "UPS 尚未購買", detail: "停電時 Aroma Brain 無保護,資料有損毀風險。", linkApprovalId: "ups" },
  { id: "r2", level: "warn", title: "本地備份硬碟未購買", detail: "3-2-1 備份尚缺一份,暫時可接受。" },
];

const phaseSteps: PhaseStep[] = [
  { label: "Blueprint v1.0 批准", state: "done" },
  { label: "七層架構定稿", state: "done" },
  { label: "Aroma Home 可見版本", state: "now" },
  { label: "API Gap 分析", state: "todo" },
  { label: "Git · Docker · GitHub 設定", state: "todo" },
  { label: "UPS + 備份硬碟", state: "todo" },
];

let events: AromaEvent[] = [
  { id: "e1", text: "Aroma Home 設計啟動", source: "CLAUDE", when: "今天" },
  { id: "e2", text: "Blueprint v1.0 獲 CEO 批准", source: "APPROVAL", when: "昨天" },
  { id: "e3", text: "七層架構 + Trust Ladder 定稿", source: "CLAUDE", when: "昨天" },
  { id: "e4", text: "多實體資料模型確認 (Org→BU→Location)", source: "CLAUDE", when: "本週" },
];

const wait = <T,>(v: T, ms = 120): Promise<T> => new Promise((r) => setTimeout(() => r(v), ms));

function nowTime(): string {
  const t = new Date();
  return `今天 ${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")}`;
}

function briefing(): Briefing {
  return {
    systemStatus: "go",
    systemLabel: "系統正常",
    doneYesterday: tasks.filter((t) => t.day === "yesterday" && t.state === "done").length,
    inProgressToday: tasks.filter((t) => t.day === "today" && t.state === "in_progress").length,
    needsDecision: approvals.length,
    riskCount: risks.filter((r) => r.level === "stop").length,
  };
}

export const mockService: AromaDataService = {
  getBriefing: () => wait(briefing()),
  getApprovals: () => wait([...approvals]),
  getWorkers: () => wait([...workers]),
  getTasks: () => wait([...tasks]),
  getRisks: () => wait([...risks]),
  getEvents: () => wait([...events]),
  getPhaseProgress: () => {
    const done = phaseSteps.filter((s) => s.state === "done").length;
    const now = phaseSteps.filter((s) => s.state === "now").length * 0.5;
    const percent = Math.round(((done + now) / phaseSteps.length) * 100);
    return wait({ percent, steps: [...phaseSteps] });
  },
  decide: (approvalId: string, decision: Decision) => {
    const a = approvals.find((x) => x.id === approvalId);
    approvals = approvals.filter((x) => x.id !== approvalId);
    const verb =
      decision === "approve" ? a?.approveLabel ?? "批准" : decision === "reject" ? a?.rejectLabel ?? "拒絕" : a?.laterLabel ?? "稍後";
    const label = a ? `${verb}:${a.title}` : verb;
    const badge =
      decision === "approve"
        ? ({ text: "批准", tone: "ap" } as const)
        : decision === "reject"
        ? ({ text: "拒絕", tone: "rj" } as const)
        : ({ text: "稍後", tone: "lt" } as const);
    const ev: AromaEvent = { id: `e${Date.now()}`, text: label, source: "LOUIE", when: nowTime(), badge, fresh: true };
    events = [ev, ...events];
    return wait(ev, 60);
  },
};
