import type { AromaEvent, PhaseStep } from "../types/aroma";

function ProgressCard({ percent, steps }: { percent: number; steps: PhaseStep[] }) {
  return (
    <div className="panel panel-pad">
      <div className="prog-top">
        <span className="lab">Phase 0 進度</span>
        <span className="pct">{percent}%</span>
      </div>
      <div className="bar">
        <span style={{ width: `${percent}%` }} />
      </div>
      <div className="plist">
        {steps.map((s, i) => (
          <div key={i} className={`pitem ${s.state}`}>
            <span className="box">{s.state === "done" ? "✓" : ""}</span>
            {s.label}
          </div>
        ))}
      </div>
    </div>
  );
}

function Timeline({ events }: { events: AromaEvent[] }) {
  return (
    <div className="panel panel-pad">
      <h2 className="sub">最近事件</h2>
      <div className="tl">
        {events.map((e) => (
          <div key={e.id} className={`ev${e.fresh ? " fresh" : ""}`}>
            <div className="et">
              {e.text}
              {e.badge && <span className={`badge ${e.badge.tone}`}>{e.badge.text}</span>}
            </div>
            <div className="em">
              {e.when} · {e.source}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProgressBand({
  percent,
  steps,
  events,
}: {
  percent: number;
  steps: PhaseStep[];
  events: AromaEvent[];
}) {
  return (
    <div className="band">
      <ProgressCard percent={percent} steps={steps} />
      <Timeline events={events} />
    </div>
  );
}
