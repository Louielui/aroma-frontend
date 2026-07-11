import { useState } from "react";
import type { Approval, Decision } from "../types/aroma";
import { Dot } from "./Dot";

function ApprovalCard({ a, onDecide }: { a: Approval; onDecide: (id: string, d: Decision) => void }) {
  const [resolved, setResolved] = useState(false);
  const decide = (d: Decision) => {
    if (resolved) return;
    setResolved(true);
    // let the collapse animation start, then notify parent
    setTimeout(() => onDecide(a.id, d), 40);
  };
  return (
    <div className={`dcard lvl-${a.level}${resolved ? " resolved" : ""}`} data-approval={a.id}>
      <div className="tag">
        <Dot status={a.level} />
        {a.kindLabel}
      </div>
      <h3>{a.title}</h3>
      <div className="meta">
        <div className="row">
          <span className="lab">原因</span>
          <span className="val">{a.reason}</span>
        </div>
        <div className="row">
          <span className="lab">影響</span>
          <span className="val">{a.affects}</span>
        </div>
        {a.cost && (
          <div className="row">
            <span className="lab">成本</span>
            <span className="val cost">{a.cost}</span>
          </div>
        )}
      </div>
      <div className="acts">
        <button className="btn approve" onClick={() => decide("approve")}>
          {a.approveLabel}
        </button>
        <button className="btn later" onClick={() => decide("later")}>
          {a.laterLabel}
        </button>
        <button className="btn reject" onClick={() => decide("reject")}>
          {a.rejectLabel}
        </button>
      </div>
    </div>
  );
}

export function DecisionQueue({
  approvals,
  remaining,
  onDecide,
}: {
  approvals: Approval[];
  remaining: number;
  onDecide: (id: string, d: Decision) => void;
}) {
  return (
    <>
      <div className="sec-head">
        <h2>等你決定</h2>
        <span className="count">{remaining}</span>
        <span className="hint">批准後,香香會自動記錄並派工</span>
      </div>
      <div className="queue">
        {approvals.map((a) => (
          <ApprovalCard key={a.id} a={a} onDecide={onDecide} />
        ))}
        {remaining === 0 && (
          <div className="queue-empty">
            <b>✓ 今日決策已清空</b>
            <br />
            香香已記錄你的每一個決定。可以放心去廚房了。
          </div>
        )}
      </div>
    </>
  );
}
