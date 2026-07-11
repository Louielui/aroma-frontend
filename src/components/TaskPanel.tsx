import { useState } from "react";
import type { Task } from "../types/aroma";
import { Dot } from "./Dot";

function stateDot(t: Task) {
  if (t.state === "in_progress") return <Dot status="go" live style={{ marginTop: 6 }} />;
  if (t.state === "done") return <span className="check">✓</span>;
  return <Dot status="warn" style={{ marginTop: 6 }} />;
}

export function TaskPanel({ tasks }: { tasks: Task[] }) {
  const [tab, setTab] = useState<"today" | "yesterday">("today");
  const shown = tasks.filter((t) => t.day === tab);
  return (
    <div>
      <div className="sec-head">
        <h2>任務</h2>
      </div>
      <div className="panel panel-pad">
        <div className="tabs">
          <button className={`tab${tab === "today" ? " active" : ""}`} onClick={() => setTab("today")}>
            今日進行
          </button>
          <button className={`tab${tab === "yesterday" ? " active" : ""}`} onClick={() => setTab("yesterday")}>
            昨日完成
          </button>
        </div>
        <div className="tlist">
          {shown.map((t) => (
            <div key={t.id} className={`titem${t.state === "done" ? " done" : ""}`}>
              {stateDot(t)}
              <div className="body">
                <div className="tt">{t.title}</div>
                <div className="tm">{t.note}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
