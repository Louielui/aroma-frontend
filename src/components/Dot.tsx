import type { Status } from "../types/aroma";

export function Dot({ status, live, style }: { status: Status; live?: boolean; style?: React.CSSProperties }) {
  return <span className={`dot ${status}${live ? " live" : ""}`} style={style} />;
}
