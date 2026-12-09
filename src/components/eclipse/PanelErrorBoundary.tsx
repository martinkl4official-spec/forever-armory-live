import { Component, type ErrorInfo, type ReactNode } from "react";

type Props = {
  children: ReactNode;
  title?: string;
};

type State = { error: Error | null };

/** Local boundary so one ForeverDB panel can't blank the whole Intelligence page. */
export class PanelErrorBoundary extends Component<Props, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[PanelErrorBoundary]", error, info.componentStack);
  }

  override render() {
    if (this.state.error) {
      return (
        <div className="intel-panel space-y-2">
          <p className="intel-kicker">{this.props.title ?? "Panel"}</p>
          <p className="intel-muted text-destructive">
            Something went wrong loading this section. Try another tab or refresh.
          </p>
          <button
            type="button"
            className="eclipse-chip pressable text-[11px]"
            onClick={() => this.setState({ error: null })}
          >
            Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
