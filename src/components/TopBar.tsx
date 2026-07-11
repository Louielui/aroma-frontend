import type { Briefing } from "../types/aroma";
import { Dot } from "./Dot";

const WD = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];

function greeting(h: number): string {
  if (h < 5) return "夜深了,Louie";
  if (h < 11) return "早安,Louie";
  if (h < 14) return "午安,Louie";
  if (h < 18) return "下午好,Louie";
  return "晚安,Louie";
}

export function TopBar({ briefing }: { briefing: Briefing }) {
  const d = new Date();
  const dateStr = `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日　${WD[d.getDay()]}`;
  return (
    <div className="top">
      <div className="brand">
        <div className="mark">香</div>
        <div>
          <div className="name">AROMA</div>
          <div className="sub">香香 · AI Operating System</div>
        </div>
      </div>
      <div className="top-right">
        <span className="date">{dateStr}</span>
        <span className="greet">{greeting(d.getHours())}</span>
        <span className="sys-pill">
          <Dot status={briefing.systemStatus} live />
          {briefing.systemLabel}
        </span>
      </div>
    </div>
  );
}
