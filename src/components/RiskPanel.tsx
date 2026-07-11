import type { Risk } from "../types/aroma";
import { Dot } from "./Dot";

export function RiskPanel({ risks, onJump }: { risks: Risk[]; onJump: (approvalId: string) => void }) {
  return (
    <div className="risk">
      <div className="sec-head" style={{ marginTop: 20 }}>
        <h2>風險提醒</h2>
      </div>
      {risks.map((r) => (
        <div key={r.id} className={`ritem${r.level === "warn" ? " warn" : ""}`}>
          <Dot status={r.level} style={{ marginTop: 6 }} />
          <div style={{ flex: 1 }}>
            <div className="rt">{r.title}</div>
            <div className="rm">
              {r.detail}
              {r.linkApprovalId && (
                <>
                  {" "}
                  <button className="link" onClick={() => onJump(r.linkApprovalId!)}>
                    → 前往決定
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
