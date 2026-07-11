import { useEffect, useRef, useState } from "react";
import { submitIntake } from "../data/intake";
import type { IntakeResult, HistoryTurn } from "../data/intake";

interface Msg {
  id: string;
  role: "louie" | "aroma";
  text?: string; // for louie, or a plain aroma line
  result?: IntakeResult; // for a rich aroma reply
}

function AromaReply({ r }: { r: IntakeResult }) {
  const [openSummary, setOpenSummary] = useState(false);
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
    const r = await submitIntake(msg, history);
    setMsgs((m) => [...m, { id: "a" + Date.now(), role: "aroma", result: r }]);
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
