import { useState } from "react";
import type { Worker } from "../types/aroma";
import { Dot } from "./Dot";

function initials(w: Worker): string {
  if (w.name === "小公公") return "公";
  if (w.name === "Claude") return "香";
  if (w.name === "Wall-E") return "E";
  return w.name.slice(0, 2);
}

function WorkerRow({ w }: { w: Worker }) {
  const [open, setOpen] = useState(false);
  const statClass = w.status === "go" ? "s-go" : w.status === "warn" ? "s-warn" : "s-off";
  return (
    <>
      <button className="worker" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <div className="av">{initials(w)}</div>
        <div className="wmain">
          <div className="wtop">
            <span className="wname">{w.name}</span>
            <span className="wrole">{w.vendor}</span>
          </div>
          <div className="wrole">{w.role}</div>
        </div>
        <span className={`wstat ${statClass}`}>
          <Dot status={w.status} live={w.status === "go"} style={{ width: 6, height: 6 }} />
          {w.statusLabel}
        </span>
      </button>
      <div className={`wdetail${open ? " open" : ""}`}>
        {w.locked && <span className="lock">🔒 分工鎖定 · </span>}
        {w.detail}
      </div>
    </>
  );
}

export function WorkerPanel({ workers }: { workers: Worker[] }) {
  return (
    <div>
      <div className="sec-head">
        <h2>AI Workers</h2>
        <span className="hint">點一下看詳情</span>
      </div>
      <div className="panel">
        {workers.map((w) => (
          <WorkerRow key={w.id} w={w} />
        ))}
      </div>
    </div>
  );
}
