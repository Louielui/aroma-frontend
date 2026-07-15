// B2-2 Conversation Demo flag. Fail-closed: ONLY the exact string 'on' enables the
// demo — any other value (undefined, '', 'true', 'ON', etc.) resolves to false.
export const XIANGXIANG_DEMO = import.meta.env?.VITE_XIANGXIANG_DEMO === "on";
