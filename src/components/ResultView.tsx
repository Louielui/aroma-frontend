import { useEffect, useRef, useState } from "react";
import { liveFetchers } from "../data/proposalResult";
import type { Fetchers, ProposalSummary, ResultView as RV } from "../data/proposalResult";

// Read-only view of ONE proposal's execution result (B2-8). Driven entirely by
// injectable `fetchers` so it is verifiable with fixtures — no live backend.
//
// States (all first-class): loading · notfound (404 → controlled empty) ·
// error (400/500/network → controlled message) · ok{pending|running|succeeded|
// failed}. While `running`, it polls every `pollMs` and stops on a terminal
// status. `pollMs <= 0` disables polling (used by non-poll tests).

interface Props {
  proposalId: string;
  /** From the list row — supplies sourceTaskId/linkState the result projection omits. */
  summary?: ProposalSummary;
  fetchers?: Fetchers;
  pollMs?: number;
}

type Phase =
  | { s: "loading" }
  | { s: "notfound" }
  | { s: "error"; message: string }
  | { s: "ok"; view: RV };

const STATUS_LABEL: Record<string, string> = {
  pending: "等待執行",
  running: "執行中",
  succeeded: "成功",
  failed: "失敗",
};
const STATUS_CLASS: Record<string, string> = {
  pending: "pend",
  running: "run",
  succeeded: "ok",
  failed: "fail",
};
const SUMMARY_CLAMP = 120;

function fmtElapsed(ms: number | null): string | null {
  if (ms == null) return null;
  return ms < 1000 ? `${ms} 毫秒` : `${(ms / 1000).toFixed(1)} 秒`;
}
function fmtCost(c: number | null): string {
  return c == null ? "成本:未提供" : `成本 $${c.toFixed(4)}`;
}

export function ResultView({ proposalId, summary, fetchers = liveFetchers, pollMs = 2000 }: Props) {
  const [phase, setPhase] = useState<Phase>({ s: "loading" });
  const [expanded, setExpanded] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    const load = async () => {
      const r = await fetchers.getProposalResult(proposalId);
      if (!alive.current) return;
      if (r.kind === "ok") {
        setPhase({ s: "ok", view: r.view });
        if (r.view.status === "running" && pollMs > 0) {
          timer.current = setTimeout(load, pollMs);
        }
      } else if (r.kind === "notfound") {
        setPhase({ s: "notfound" });
      } else {
        setPhase({ s: "error", message: r.message });
      }
    };
    void load();
    return () => {
      alive.current = false;
      if (timer.current) clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [proposalId]);

  if (phase.s === "loading") return <div className="rv rv-note">讀取結果中…</div>;
  if (phase.s === "notfound") return <div className="rv rv-note">找不到這筆派工的結果。</div>;
  if (phase.s === "error") return <div className="rv rv-err">讀取結果時發生問題:{phase.message}</div>;

  const v = phase.view;
  const label = STATUS_LABEL[v.status] ?? v.status;
  const cls = STATUS_CLASS[v.status] ?? "pend";
  const elapsed = fmtElapsed(v.elapsedMs);
  const src = summary?.sourceTaskId ?? null;
  const noRelay = v.relay && v.relay.toUser === 0 && v.relay.fromUser === 0 && v.relay.manual === 0;

  const summaryText = v.resultSummary ?? "";
  const isLong = summaryText.length > SUMMARY_CLAMP;
  const shownSummary = expanded || !isLong ? summaryText : summaryText.slice(0, SUMMARY_CLAMP) + "…";

  return (
    <div className="rv">
      <div className="rv-top">
        <span className={`rv-pill ${cls}`}>
          {v.status === "running" && <span className="rv-livedot" />}
          {label}
        </span>
        {v.status !== "pending" && v.exitCode != null && <span className="rv-meta">結束碼 {v.exitCode}</span>}
        {elapsed && <span className="rv-meta">耗時 {elapsed}</span>}
        <span className="rv-meta">{fmtCost(v.cost)}</span>
      </div>

      {v.status === "pending" && <div className="rv-note">尚未開始執行(等待工人)。</div>}

      {v.status === "failed" && v.error && (
        <div className="rv-errblock">
          <div className="rv-errlabel">錯誤</div>
          <pre className="rv-errtext">{v.error}</pre>
        </div>
      )}

      {summaryText && (
        <div className="rv-summary">
          <div className="rv-sumtext">{shownSummary}</div>
          {isLong && (
            <button className="rv-more" onClick={() => setExpanded((x) => !x)}>
              {expanded ? "收合" : "查看完整結果"}
            </button>
          )}
        </div>
      )}

      <div className="rv-facts">
        {src && (
          <span className="rv-fact">
            來源任務 <b>{src}</b>
          </span>
        )}
        {v.proposal.confirmedBy && (
          <span className="rv-fact">
            由 {v.proposal.confirmedBy} 確認
            {v.proposal.confirmedAt ? ` · ${v.proposal.confirmedAt}` : ""}
          </span>
        )}
        {noRelay && <span className="rv-fact">無人工介入 0/0/0</span>}
        <span className="rv-fact rv-dim">提案狀態 {v.proposal.status ?? "—"}</span>
      </div>
    </div>
  );
}
