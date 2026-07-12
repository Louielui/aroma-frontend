import { useEffect, useState } from "react";
import { HubApiService } from "../data/apiService";
import { buildBriefing } from "../data/briefingLayer";
import type { BriefingModel } from "../data/briefingLayer";
import { Conversation } from "./Conversation";
import { DispatchedWork } from "./DispatchedWork";

const aroma = new HubApiService();
const WD = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];

export function BriefingHome() {
  const [model, setModel] = useState<BriefingModel | null>(null);
  const [resolved, setResolved] = useState<Record<string, boolean>>({});
  const [decideDone, setDecideDone] = useState(false);
  const [recDone, setRecDone] = useState(false);
  const [workersOpen, setWorkersOpen] = useState(false);

  const load = () => buildBriefing(aroma).then(setModel);
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const d = new Date();
  const dateStr = `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日　${WD[d.getDay()]}`;
  const hour = d.getHours();
  const greeting = hour < 5 ? "夜深了,Louie。" : hour < 11 ? "早安,Louie。" : hour < 18 ? "午安,Louie。" : "晚安,Louie。";

  if (!model) {
    return (
      <div className="page">
        <div className="loading">香香整理今日匯報中…</div>
      </div>
    );
  }

  const resolve = (id: string, group: "decide" | "rec") => {
    setResolved((r) => ({ ...r, [id]: true }));
    if (group === "decide") setDecideDone(true);
    else setRecDone(true);
  };

  const remainingDecisions = model.decisions.filter((x) => !resolved[x.id]).length;

  return (
    <div className="page">
      <div className="masthead">
        <div className="mh-left">
          <div className="mark">香</div>
          <div className="nm">AROMA</div>
        </div>
        <div className="mh-right">
          <div className="d">{dateStr}</div>
          <div className="s">
            <span className="sdot" />
            香香在線 · 整晚為你工作
          </div>
        </div>
      </div>

      {/* Executive briefing */}
      <div className="hello">{greeting}</div>

      {/* M1 — Talk to Aroma */}
      <Conversation onDone={load} />

      <p className="brief-lede" dangerouslySetInnerHTML={{ __html: model.lede }} />
      <ul className="accomplish">
        {model.accomplishments.map((a, i) => (
          <li key={i}>
            <div className="what">{a.what}</div>
            <div className="mean" dangerouslySetInnerHTML={{ __html: a.meaning }} />
          </li>
        ))}
      </ul>
      <p className="brief-close">
        今天我需要你 <b>{model.decisionCount} 個決定</b>,並建議你把注意力放在一件事上。
        <span className="time">預計 {model.estMinutes} 分鐘。</span>
      </p>

      {/* Q2 Decisions */}
      <div className="bsec">
        <div className="sec-label">需要你決定</div>
        <div className="b-title">
          今天請你拍板
          <span className="meta">{remainingDecisions > 0 ? `${remainingDecisions} 件` : "已全部處理 ✓"}</span>
        </div>
        <div className="b-intro">這些是只有你能決定的事。我已備好背景,你只需選擇。</div>
        <div className="b-rule" />
        {model.decisions.map((it) => (
          <div key={it.id} className={`item${resolved[it.id] ? " done" : ""}`} data-approval={it.id}>
            <div className="body">
              <div className="t">{it.title}</div>
              <div className="why" dangerouslySetInnerHTML={{ __html: it.why }} />
              <div className="b-acts">
                <button className="b-btn primary" onClick={() => resolve(it.id, "decide")}>
                  {it.primaryLabel}
                </button>
                <button className="b-btn ghost" onClick={() => resolve(it.id, "decide")}>
                  {it.ghostLabel}
                </button>
              </div>
            </div>
          </div>
        ))}
        {decideDone && <div className="resolved-note">✓ 決定已記錄,香香會接手後續。</div>}
      </div>

      {/* M2 — real captured tasks (你交給香香的) */}
      <div className="bsec">
        <div className="sec-label">你交給香香的</div>
        <div className="b-title">最近交辦
          <span className="meta">{model.tasks.length} 件</span>
        </div>
        <div className="b-intro">你在上面說過的事,香香都記著。</div>
        <div className="b-rule" />
        {model.tasks.length === 0 ? (
          <div className="empty-line">還沒有交辦事項——在上面「跟香香說」一句話,它就會出現在這裡。</div>
        ) : (
          <div className="distilled">
            {model.tasks.slice(0, 8).map((t) => (
              <div className="d-card task" key={t.id}>
                <div className="d-kind">任務 · {t.state}</div>
                <div className="d-text">{t.title}</div>
                {t.note && <div className="d-why">{t.note}</div>}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* B2-8 — dispatched work + results (read-only) */}
      <DispatchedWork />

      {/* M2 — recent events (最近事件) */}
      {model.events.length > 0 && (
        <div className="bsec">
          <div className="sec-label">最近事件</div>
          <div className="b-title">香香記下的動作</div>
          <div className="b-rule" />
          <div className="ev-list">
            {model.events.slice(0, 8).map((e) => (
              <div className="ev-row" key={e.id}>
                <span className="ev-dot" />
                <span className="ev-label">{e.label}</span>
                <span className="ev-when">{e.when}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Q5 Today's Focus */}
      <div className="bsec">
        <div className="sec-label">今日該專注</div>
        <div className="b-title">我建議你把力氣放在這裡</div>
        <div className="b-intro">你不缺資訊,缺的是排序。這是我判斷今天槓桿最高的地方。</div>
        <div className="b-rule" />
        <div className="focus">
          {model.focus.map((f, i) => (
            <div className="f" key={i}>
              <div className="n">{i + 1}</div>
              <div>
                <div className="ft">{f.title}</div>
                <div className="fr" dangerouslySetInnerHTML={{ __html: "理由:" + f.reason }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recommendations */}
      <div className="bsec">
        <div className="sec-label">香香的建議</div>
        <div className="b-title">我先想過了,這是我的建議</div>
        <div className="b-intro">我不會等你逐項檢查。我先判斷,再給你建議與理由——你只需採納或否決。</div>
        <div className="b-rule" />
        {model.recommendations.map((it) => (
          <div key={it.id} className={`item${resolved[it.id] ? " done" : ""}`}>
            <div className="body">
              <div className="t">{it.title}</div>
              <div className="why" dangerouslySetInnerHTML={{ __html: it.why }} />
              {it.verdict && <span className={`rec-verdict ${it.verdict.tone}`}>● {it.verdict.text}</span>}
              <div className="b-acts">
                <button className="b-btn primary" onClick={() => resolve(it.id, "rec")}>
                  {it.primaryLabel}
                </button>
                <button className="b-btn ghost" onClick={() => resolve(it.id, "rec")}>
                  {it.ghostLabel}
                </button>
              </div>
            </div>
          </div>
        ))}
        {recDone && <div className="resolved-note">✓ 已採納,香香會據此行動。</div>}
      </div>

      {/* Q3 Risks */}
      {model.risks.length > 0 && (
        <div className="bsec">
          <div className="sec-label">卡住 / 風險</div>
          <div className="b-title">目前一件需要留意</div>
          <div className="b-rule" />
          {model.risks.map((r, i) => (
            <div className="risk-row" key={i}>
              <div className="rdot" />
              <div>
                <div className="rt">{r.title}</div>
                <div className="rm">{r.detail}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Q4 doing now + business progress */}
      <div className="ambient">
        <div className="now">
          <span className="npulse" />
          <span>
            香香正在做:<b>{model.doingNow.text}</b>
          </span>
          <span className="eta">{model.doingNow.eta}</span>
        </div>
        <div className="bprog">
          <div className="pt">
            <span className="l">{model.progress.label}</span>
            <span className="r">
              <b>{model.progress.percent}%</b> 完成 · {model.progress.remaining}
            </span>
          </div>
          <div className="bar">
            <span style={{ width: `${model.progress.percent}%` }} />
          </div>
        </div>
      </div>

      {/* Secondary: workers, demoted + collapsed */}
      <div className="secondary">
        <button className={`disclose${workersOpen ? " open" : ""}`} onClick={() => setWorkersOpen((v) => !v)}>
          <span className="chev">▶</span> 檢視內部執行(AI Workers)
        </button>
        <div className={`wkwrap${workersOpen ? " open" : ""}`}>
          {model.workers.map((w, i) => (
            <div className="wk" key={i}>
              <div className="av">{w.initial}</div>
              <div>
                <div className="wn">{w.name}</div>
                <div className="wr">{w.role}</div>
              </div>
              <span className={`wsx ${w.status}`}>
                {w.statusLabel}
                {w.locked && " · 🔒"}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="foot">AROMA · 香香　—　你只做決定,執行交給香香</div>
    </div>
  );
}
