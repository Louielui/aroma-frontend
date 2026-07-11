import { Component } from "react";
import type { ReactNode } from "react";
import { BriefingHome } from "./components/BriefingHome";

// Aroma's first principle: "Aroma is an executive Louie manages, not an app he uses."
// The homepage is an AI COO morning briefing (see components/BriefingHome + data/briefingLayer).

class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div className="page" style={{ padding: 24 }}>
          <h2 style={{ fontFamily: "var(--serif)", color: "var(--stop)", marginBottom: 10 }}>香香畫面遇到一個錯誤</h2>
          <pre style={{ whiteSpace: "pre-wrap", color: "var(--text)", fontSize: 13, lineHeight: 1.6 }}>
            {String(this.state.error?.message ?? this.state.error)}
          </pre>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <BriefingHome />
    </ErrorBoundary>
  );
}
