import { useEffect, useState } from "react";
import { liveFetchers } from "../data/proposalResult";
import type { Fetchers, ProposalSummary } from "../data/proposalResult";
import { ResultView } from "./ResultView";

// Read-only "dispatched work" panel (B2-8): lists proposals from
// GET /api/v1/proposals; each row expands into its ResultView. Injectable
// `fetchers` make it fixture-testable with no live backend.

interface Props {
  fetchers?: Fetchers;
  /** Forwarded to ResultView's poll interval (tests set/disable it). */
  pollMs?: number;
}

type Phase =
  | { s: "loading" }
  | { s: "error"; message: string }
  | { s: "ok"; proposals: ProposalSummary[] };

function statusPill(status: string): { cls: string; label: string } {
  if (status === "confirmed") return { cls: "ok", label: "已確認" };
  if (status === "cancelled") return { cls: "fail", label: "已取消" };
  return { cls: "pend", label: "待確認" };
}

export function DispatchedWork({ fetchers = liveFetchers, pollMs }: Props) {
  const [phase, setPhase] = useState<Phase>({ s: "loading" });
  const [open, setOpen] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let alive = true;
    fetchers.listProposals().then((r) => {
      if (!alive) return;
      if (r.kind === "ok") setPhase({ s: "ok", proposals: r.proposals });
      else setPhase({ s: "error", message: r.message });
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="bsec">
      <div className="sec-label">已派工 / 執行結果</div>
      <div className="b-title">
        香香派出去的工作
        <span className="meta">{phase.s === "ok" ? `${phase.proposals.length} 件` : ""}</span>
      </div>
      <div className="b-intro">你確認過的提案會派給工人;這裡是它們的狀態與結果(唯讀)。</div>
      <div className="b-rule" />

      {phase.s === "loading" && <div className="empty-line">讀取派工清單中…</div>}
      {phase.s === "error" && <div className="rv-err">讀取派工清單時發生問題:{phase.message}</div>}
      {phase.s === "ok" && phase.proposals.length === 0 && (
        <div className="empty-line">還沒有派工——確認一個提案後,結果會出現在這裡。</div>
      )}
      {phase.s === "ok" && phase.proposals.length > 0 && (
        <div className="dw-list">
          {phase.proposals.map((p) => {
            const pill = statusPill(p.status);
            const isOpen = !!open[p.id];
            return (
              <div className="dw-item" key={p.id}>
                <button
                  className="dw-row"
                  aria-expanded={isOpen}
                  onClick={() => setOpen((o) => ({ ...o, [p.id]: !o[p.id] }))}
                >
                  <span className={`dw-caret${isOpen ? " open" : ""}`}>▶</span>
                  <span className={`rv-pill ${pill.cls}`}>{pill.label}</span>
                  <span className="dw-src">{p.sourceTaskId ? `來源 ${p.sourceTaskId}` : p.id}</span>
                  {p.linkState && <span className="dw-link">{p.linkState}</span>}
                  {p.confirmedAt && <span className="dw-when">{p.confirmedAt}</span>}
                </button>
                {isOpen && (
                  <div className="dw-body">
                    <ResultView proposalId={p.id} summary={p} fetchers={fetchers} pollMs={pollMs} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
