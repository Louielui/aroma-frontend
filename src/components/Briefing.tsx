import type { Briefing as B } from "../types/aroma";
import { Dot } from "./Dot";

export function Briefing({ b }: { b: B }) {
  return (
    <div className="brief">
      <Dot status={b.systemStatus} style={{ marginTop: 7 }} />
      <div>
        <div>
          <b>今日簡報</b>　昨天完成 <b>{b.doneYesterday}</b> 件、今天進行 <b>{b.inProgressToday}</b> 件。有{" "}
          <b>{b.needsDecision}</b> 件等你決定
          {b.riskCount > 0 && (
            <>
              ,其中 <b style={{ color: "var(--stop)" }}>{b.riskCount}</b> 件與資料安全風險相關
            </>
          )}
          。
        </div>
        <div className="k">AI 都在待命,沒有卡住。你只需要做決定。</div>
      </div>
    </div>
  );
}
