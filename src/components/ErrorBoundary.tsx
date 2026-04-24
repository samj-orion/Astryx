import React, { Component, ErrorInfo, ReactNode } from "react";
import { AlertTriangle, RefreshCcw } from "lucide-react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

/**
 * Global Error Boundary for the Astryx Platform.
 * Ensures that a single component failure does not crash the entire application.
 */
class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false
  };

  public static getDerivedStateFromError(_: Error): State {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
    alert("CRITICAL ERROR: " + error.message);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center">
          <div className="w-20 h-20 bg-destructive/10 rounded-full flex items-center justify-center mb-6 border border-destructive/20 text-destructive animate-pulse">
            <AlertTriangle size={40} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight mb-2">SYSTEM ANOMALY DETECTED</h1>
          <p className="text-muted-foreground text-sm max-w-md mb-8">
            An unexpected error occurred within the platform. Our automated recovery systems are attempting to stabilize the session.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="flex items-center gap-2 px-8 py-3 bg-primary text-primary-foreground font-bold rounded-xl shadow-lg hover:shadow-primary/40 transition-all"
          >
            <RefreshCcw size={18} /> INITIALIZE SYSTEM RECOVERY
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
