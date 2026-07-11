import { useState } from "react";
import { submitIntake } from "../data/intake";
import type { IntakeResult } from "../data/intake";

export function IntakeBox() {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<IntakeResult | null>(null);

  const send = async () => {
    const msg = text.trim();
    if (!msg || busy) return;
    setBusy(true);
    setResult(null);
    const r = await submitIntake(msg);
    setResult(r);
    setBusy(false);
    setText("");
  };

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      send();
    }
  };

  return (
    <div className="intake">
      <div className="intake-label">跟香香說</div>
      <div className="intake-row">
        <textarea
          className="intake-input"
          placeholder="用一句話告訴我你想做什麼,例如:合併前先跑一次測試…"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKey}
          rows={2}
        />
        <button className="intake-send" onClick={send} disabled={busy || !text.trim()}>
          {busy ? "理解中…" : "交給香香"}
        </button>
      </div>
      <div className="intake-hint">⌘/Ctrl + Enter 送出</div>

      {result && (
        <div className="intake-result">
          <div className={`understanding${result.blocked ? " blocked" : ""}`}>
            <span className="u-tag">{result.blocked ? "政策攔截" : "我聽懂的"}</span>
            {result.understanding}
          </div>

          {result.decision && (
            <div className="distilled">
              <div className="d-card">
                <div className="d-kind">決定 · Decision</div>
                <div className="d-text">{result.decision.statement}</div>
                <div className="d-why">{result.decision.rationale}</div>
              </div>
              {result.tasks.map((t) => (
                <div className="d-card task" key={t.id}>
                  <div className="d-kind">任務 · Task</div>
                  <div className="d-text">{t.title}</div>
                  <div className="d-why">{t.note}</div>
                </div>
              ))}
            </div>
          )}

          {result.source === "local-preview" && (
            <div className="intake-note">預覽模式:尚未接上香香大腦,以上為本機示意。接上後端後即為真實蒸餾。</div>
          )}
        </div>
      )}
    </div>
  );
}
