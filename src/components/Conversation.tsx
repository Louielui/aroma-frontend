import { useEffect, useRef, useState } from "react";
import { submitIntake } from "../data/intake";
import type { IntakeResult, HistoryTurn, ContextCard, DemoProposal } from "../data/intake";
import { XIANGXIANG_DEMO } from "../data/flags";

interface Msg {
  id: string;
  role: "louie" | "aroma";
  text?: string; // for louie, or a plain aroma line
  result?: IntakeResult; // for a rich aroma reply
}

// ── B2-2 demo helpers ─────────────────────────────────────────────────────────
// Human-readable badges (UI copy) — the wire `demoOutcome` value is unchanged.
const OUTCOME_BADGE: Record<string, string> = {
  speech: "對話",
  context: "已理解背景",
  clarification: "需要釐清",
  execution_proposal: "執行提案",
};
// Promote-error codes → SAFE, user-facing copy. We NEVER render the raw
// promoteErrors[].message (it may carry internal/exception/provider text).
const PROMOTE_ERROR_TEXT: Record<string, string> = {
  seam_not_wired: "提案通道尚未接上,未建立提案。",
  persist_failed: "任務未能儲存,無法建立提案。",
  promote_rejected: "後端未接受這次提案。",
  promote_error: "建立提案時發生問題。",
  proposal_record_missing: "提案已送出,但找不到官方紀錄。",
};
const promoteErrorText = (code: string): string => PROMOTE_ERROR_TEXT[code] || "提案未能建立。";
const WARN_TEXT: Record<string, string> = {
  truncated: "過長已截斷",
  dropped_not_in_whitelist: "欄位未採用",
  delimiter_stripped: "特殊符號已移除",
};
const warnText = (code: string): string => WARN_TEXT[code] || code;
const clarifyText = (reason?: string): string =>
  reason === "multiple_tasks_narrow_to_one" ? "請聚焦單一件事,我才能建立提案。"
  : reason === "no_actionable_task" ? "這句還沒有可執行的動作,想做什麼?"
  : "";

// Context Card note: bounded merge, keep the most-recent tail. Only the `note`
// field is touched — project/branch/commit/status are NEVER inferred from text.
const NOTE_CAP = 300;
function mergeNote(prev: string | undefined, next: string): string {
  const merged = prev ? `${prev} | ${next}` : next;
  return merged.length > NOTE_CAP ? merged.slice(merged.length - NOTE_CAP) : merged;
}

// Official Proposal — renders ONLY id/status/linkState. Missing any required
// field → no card, an observable "incomplete" warning instead. No fallback
// values are invented, and there is NO approve / confirm / run control.
export function ProposalCard({ p }: { p: DemoProposal | undefined }) {
  if (!p || typeof p.id !== "string" || typeof p.status !== "string" || typeof p.linkState !== "string") {
    return <div className="demo-warn">提案資料不完整,未顯示官方提案。</div>;
  }
  return (
    <div className="proposal-card">
      <div className="pc-id">官方提案 · {p.id}</div>
      <div className="pc-meta">狀態:{p.status} · linkState:{p.linkState}</div>
      <div className="pc-note">批准與執行不在本次對話 demo 範圍。</div>
    </div>
  );
}

export function DemoReply({ r }: { r: IntakeResult }) {
  const outcome = r.demoOutcome!;
  const proposals = r.proposals ?? [];
  const promoteErrors = r.promoteErrors ?? [];
  const warnings = r.contextCardWarnings ?? [];
  return (
    <div className="a-reply">
      <span className="demo-badge">{OUTCOME_BADGE[outcome] ?? "對話"}</span>
      <div className="a-text">{r.reply}</div>

      {outcome === "context" && <div className="a-note">背景已記錄(僅本次對話,不落地)。</div>}

      {outcome === "clarification" && clarifyText(r.clarificationReason) && (
        <div className="a-note">{clarifyText(r.clarificationReason)}</div>
      )}

      {outcome === "execution_proposal" && (
        <>
          {proposals.length > 0
            ? proposals.map((p, i) => <ProposalCard key={i} p={p} />)
            : promoteErrors.length > 0
              ? <div className="demo-warn">{promoteErrorText(promoteErrors[0].code)}</div>
              : <div className="demo-warn">未建立官方提案。</div>}
        </>
      )}

      {warnings.length > 0 && (
        <div className="a-note">背景卡片:{warnings.map((w) => `${w.field} ${warnText(w.code)}`).join("、")}</div>
      )}
    </div>
  );
}

export function AromaReply({ r }: { r: IntakeResult }) {
  // Hooks must run unconditionally BEFORE any early return so the hook count is
  // stable across renders (React rules-of-hooks).
  const [openSummary, setOpenSummary] = useState(false);

  if (XIANGXIANG_DEMO && r.demoOutcome) {
    return <DemoReply r={r} />;
  }

  // ── existing (non-demo) rendering — unchanged ──
  return (
    <div className="a-reply">
      <div className={`a-text${r.blocked ? " blocked" : ""}`}>{r.reply}</div>

      {r.summary && (
        <div className="think">
          <button className={`think-toggle${openSummary ? " open" : ""}`} onClick={() => setOpenSummary((v) => !v)}>
            <span className="chev">▸</span> 思考摘要
          </button>
          {openSummary && <div className="think-body">{r.summary}</div>}
        </div>
      )}

      {!r.blocked && (r.decision || r.tasks.length > 0 || r.risks.length > 0 || r.nextStep) && (
        <div className="struct">
          {r.decision && (
            <div className="struct-row">
              <span className="struct-tag dec">決定</span>
              <div>
                <div className="struct-main">{r.decision.statement}</div>
                {r.decision.rationale && <div className="struct-sub">{r.decision.rationale}</div>}
              </div>
            </div>
          )}

          {r.tasks.length > 0 && (
            <div className="struct-row">
              <span className="struct-tag task">任務</span>
              <div className="chips">
                {r.tasks.map((t) => (
                  <span className="chip" key={t.id} title={t.note}>
                    {t.title}
                  </span>
                ))}
              </div>
            </div>
          )}

          {r.risks.length > 0 && (
            <div className="struct-row">
              <span className="struct-tag risk">風險</span>
              <div>
                {r.risks.map((rk, i) => (
                  <div className="struct-sub" key={i}>
                    <b style={{ color: "var(--text)" }}>{rk.title}</b>
                    {rk.detail ? ` — ${rk.detail}` : ""}
                  </div>
                ))}
              </div>
            </div>
          )}

          {r.nextStep && (
            <div className="struct-row">
              <span className="struct-tag next">下一步</span>
              <div className="struct-main" style={{ fontWeight: 400 }}>{r.nextStep}</div>
            </div>
          )}
        </div>
      )}

      {r.source === "local-preview" && (
        <div className="a-note">預覽模式:尚未接上香香大腦。接上後端後即為真實理解。</div>
      )}
    </div>
  );
}

export function Conversation({ onDone }: { onDone?: () => void }) {
  const [msgs, setMsgs] = useState<Msg[]>([
    { id: "seed", role: "aroma", text: "早安,Louie。跟我說說今天想推進什麼?說得含糊也沒關係,我會問清楚,再幫你變成決定與任務。" },
  ]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  // B2-2 — session-only Context Card (not persisted). Sent each turn when the flag is on.
  const [card, setCard] = useState<ContextCard>({});
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs, busy]);

  const send = async () => {
    const msg = text.trim();
    if (!msg || busy) return;
    setText("");
    setBusy(true);
    const history: HistoryTurn[] = msgs
      .filter((x) => x.id !== "seed")
      .map((x) => ({ role: x.role, text: x.text ?? x.result?.reply ?? "" }));
    setMsgs((m) => [...m, { id: "u" + Date.now(), role: "louie", text: msg }]);
    const r = await submitIntake(msg, history, XIANGXIANG_DEMO ? card : undefined);
    setMsgs((m) => [...m, { id: "a" + Date.now(), role: "aroma", result: r }]);
    // A context turn updates ONLY the whitelisted `note` (bounded); nothing else.
    if (XIANGXIANG_DEMO && r.demoOutcome === "context") {
      setCard((c) => ({ ...c, note: mergeNote(c.note, msg) }));
    }
    setBusy(false);
    if (!r.blocked && r.mode === "commit" && onDone) onDone();
  };

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <div className="chat">
      <div className="chat-head">
        <span className="chat-title">跟香香說</span>
        <span className="chat-sub">像跟 ChatGPT 一樣對話,香香會把它變成決定與任務</span>
      </div>

      <div className="chat-thread">
        {msgs.map((m) =>
          m.role === "louie" ? (
            <div className="row louie" key={m.id}>
              <div className="bubble louie">{m.text}</div>
            </div>
          ) : (
            <div className="row aroma" key={m.id}>
              <div className="av">香</div>
              <div className="bubble aroma">{m.result ? <AromaReply r={m.result} /> : m.text}</div>
            </div>
          )
        )}
        {busy && (
          <div className="row aroma">
            <div className="av">香</div>
            <div className="bubble aroma typing">
              <span></span><span></span><span></span>
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div className="chat-input">
        <textarea
          rows={1}
          placeholder="跟香香說…(Enter 送出,Shift+Enter 換行)"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKey}
        />
        <button onClick={send} disabled={busy || !text.trim()}>
          {busy ? "…" : "送出"}
        </button>
      </div>
    </div>
  );
}
