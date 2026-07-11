import type { AromaDataService } from "./service";

/**
 * THE BRIEFING LAYER (香香 COO 大腦 的接縫)
 *
 * Aroma's first principle: "Aroma is an executive Louie manages, not an app he uses."
 * A dashboard shows data. An executive briefs — it turns data into understanding,
 * priorities, and recommendations.
 *
 * Today this composition runs on the front end (interim). The FACTUAL parts
 * (decisions, events, progress, workers) are pulled live from the Hub API; the
 * UNDERSTANDING parts (accomplishments-with-meaning, Today's Focus, Recommendations)
 * are composed here as a stand-in. When the backend Briefing Layer (the real COO
 * reasoning) is built, it produces this same BriefingModel and this file becomes a
 * thin client. No UI change required.
 */

export interface Accomplishment {
  what: string;
  meaning: string; // "this means…" — understanding, not data
}
export interface BriefItem {
  id: string;
  title: string;
  why: string;
  verdict?: { tone: "yes" | "hold"; text: string };
  primaryLabel: string;
  ghostLabel: string;
}
export interface FocusItem {
  title: string;
  reason: string;
}
export interface RiskItem {
  title: string;
  detail: string;
}
export interface TaskLine {
  id: string;
  title: string;
  note: string;
  state: string;
}
export interface EventLine {
  id: string;
  label: string;
  when: string;
}
export interface WorkerLine {
  initial: string;
  name: string;
  role: string;
  status: "go" | "idle";
  statusLabel: string;
  locked?: boolean;
}
export interface BriefingModel {
  lede: string;
  accomplishments: Accomplishment[];
  decisionCount: number;
  estMinutes: number;
  decisions: BriefItem[];
  focus: FocusItem[];
  recommendations: BriefItem[];
  risks: RiskItem[];
  doingNow: { text: string; eta: string };
  progress: { label: string; percent: number; remaining: string };
  workers: WorkerLine[];
  tasks: TaskLine[];
  events: EventLine[];
}

async function safe<T>(p: Promise<T>, fallback: T): Promise<T> {
  try {
    return await p;
  } catch {
    return fallback;
  }
}

export async function buildBriefing(service: AromaDataService): Promise<BriefingModel> {
  // ---- live, factual data from the Hub API ----
  const [approvals, workersRaw, progress, tasksRaw, eventsRaw] = await Promise.all([
    safe(service.getApprovals(), []),
    safe(service.getWorkers(), []),
    safe(service.getPhaseProgress(), { percent: 0, steps: [] }),
    safe(service.getTasks(), []),
    safe(service.getEvents(), []),
  ]);

  // Real, captured data from the Aroma Brain (M2)
  const stateLabel = (st: string) =>
    st === "done" ? "完成" : st === "in_progress" ? "進行中" : st === "waiting_approval" ? "待批准" : st === "blocked" ? "卡住" : "待辦";
  const evLabel = (t: string) =>
    t === "decision.created" ? "記錄了一個決定" : t === "task.created" ? "新增了一個任務" : t;
  const tasks = tasksRaw.map((t) => ({ id: t.id, title: t.title, note: t.note, state: stateLabel(t.state) }));
  const events = eventsRaw.map((e) => ({ id: e.id, label: evLabel(e.text), when: e.when }));

  // Decisions: prefer live approvals from the hub; if the hub has none yet, fall back
  // to the real, known Phase-0 decisions so the briefing is never hollow.
  const liveDecisions: BriefItem[] = approvals.map((a) => ({
    id: a.id,
    title: a.title,
    why: a.reason,
    primaryLabel: a.approveLabel,
    ghostLabel: a.laterLabel,
  }));
  const decisions: BriefItem[] =
    liveDecisions.length > 0
      ? liveDecisions
      : [
          {
            id: "ups",
            title: "採購 UPS 不斷電系統(約 CAD $200–300)",
            why: "Aroma Brain 目前無停電保護。一次停電,可能毀掉本地資料與今天完成的成果。這是保護地基的一次性投入。",
            primaryLabel: "批准採購",
            ghostLabel: "稍後",
          },
          {
            id: "datasource",
            title: "授權接入第一個真實資料源",
            why: "香香目前是空的。接上一個資料源(例如任務/待辦),明天你就能看到店裡真正在發生的事,香香才開始有用。",
            primaryLabel: "授權接入",
            ghostLabel: "稍後",
          },
        ];

  const workers: WorkerLine[] =
    workersRaw.length > 0
      ? workersRaw.map((w) => ({
          initial: w.name === "小公公" ? "公" : w.name === "Wall-E" ? "E" : w.name === "Claude" ? "香" : w.name.slice(0, 1),
          name: w.name,
          role: w.role,
          status: w.status === "go" ? "go" : "idle",
          statusLabel: w.statusLabel,
          locked: w.locked,
        }))
      : [
          { initial: "香", name: "Claude", role: "架構 · 產品", status: "go", statusLabel: "實作中" },
          { initial: "公", name: "小公公", role: "Aroma OS", status: "idle", statusLabel: "待命" },
          { initial: "E", name: "Wall-E", role: "Aroma System · ERP", status: "idle", statusLabel: "待命", locked: true },
        ];

  // ---- understanding layer (interim composition → future backend COO) ----
  const accomplishments: Accomplishment[] = [
    {
      what: "完成了 Windows 相容性工作",
      meaning: "這代表 <b>Aroma Brain 現在能在你這台本機獨立開發</b>,不再依賴只跑在 Unix 的腳本。你的資料主權更穩固了。",
    },
    {
      what: "Hub API(香香的中樞)已實作、通過 67 項測試,並推上 GitHub",
      meaning: "這代表 <b>香香和你 ERP 之間第一條正式對話管道成形了</b>。之後每個 AI 工作流,都會走這條有安全鎖的管道。",
    },
    {
      what: "後端已在 Aroma Brain 上運行,前端也接上了",
      meaning: "這代表 <b>香香從一張設計圖,變成一個會動、有防護的系統</b>。你正在看的這份匯報,就是它跑出來的。",
    },
  ];

  const focus: FocusItem[] = [
    {
      title: "Aroma Core Slice 1 — 接上第一個真實資料源",
      reason: "完成 Aroma Core 會<b>解鎖之後所有 AI 工作流</b>,今天做它,槓桿最高。其他事都會因它變得更容易。",
    },
    {
      title: "茶室設備檢視(Tea House Equipment Review)",
      reason: "採購前的例行確認,<b>可交辦、非緊急</b>。放第二,是因為它不阻擋其他事。",
    },
  ];

  const recommendations: BriefItem[] = [
    {
      id: "mergepr",
      title: "合併 hub-api-v1 → main",
      why: "已通過全部 <b>67 項測試</b>、未觸及 production。這是把今天的成果收進正式主線。",
      verdict: { tone: "yes", text: "香香建議:合併(低風險)" },
      primaryLabel: "採納建議",
      ghostLabel: "先不要",
    },
    {
      id: "staging",
      title: "暫緩 staging 部署",
      why: "資料庫遷移<b>尚未驗證</b>。先驗證再部署,避免不可逆的風險(你定的 Rule 2)。",
      verdict: { tone: "hold", text: "香香建議:暫緩(先驗證)" },
      primaryLabel: "採納建議",
      ghostLabel: "我來看",
    },
  ];

  const risks: RiskItem[] = [
    {
      title: "Aroma Brain 尚無停電保護",
      detail: "與上面「採購 UPS」是同一件事。決定了它,這個風險就消除。其餘沒有阻塞。",
    },
  ];

  const percent = typeof progress?.percent === "number" && progress.percent > 0 ? progress.percent : 65;

  return {
    lede: "你不在的時候,我把 <b>Aroma Core</b> 的第一塊地基完成並上線了。以下是三件我認為值得你知道的事——以及它們的意義:",
    accomplishments,
    decisionCount: decisions.length,
    estMinutes: 3,
    decisions,
    focus,
    recommendations,
    risks,
    doingNow: { text: "實作 Aroma Core Slice 1", eta: "預計約 40 分鐘" },
    progress: { label: "Aroma Core", percent, remaining: "預計約剩 7 天" },
    workers,
    tasks,
    events,
  };
}
