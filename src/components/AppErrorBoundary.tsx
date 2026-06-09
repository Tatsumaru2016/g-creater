import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

export class AppErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("[G.creater]", error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <div
          style={{
            minHeight: "100vh",
            padding: 24,
            fontFamily: "system-ui, sans-serif",
            background: "#0a0c10",
            color: "#f0f3fa",
          }}
        >
          <h1 style={{ color: "#ff6b7a", marginTop: 0 }}>G.creater — startup error</h1>
          <p>The editor failed to load. Open DevTools (F12) for details.</p>
          <pre
            style={{
              whiteSpace: "pre-wrap",
              background: "#12161e",
              padding: 16,
              borderRadius: 8,
              border: "1px solid #2e3648",
            }}
          >
            {this.state.error.message}
          </pre>
          <button
            type="button"
            style={{
              marginTop: 16,
              padding: "8px 16px",
              cursor: "pointer",
            }}
            onClick={() => window.location.reload()}
          >
            Reload
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
