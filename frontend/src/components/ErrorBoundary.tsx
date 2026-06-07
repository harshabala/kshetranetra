"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  label?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    this.props.onError?.(error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  handleReport = () => {
    if (this.state.error) {
      console.error("[KSHETRANETRA ERROR REPORT]", {
        component: this.props.label || "Unknown",
        error: this.state.error.message,
        stack: this.state.error.stack,
        timestamp: new Date().toISOString(),
      });
    }
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="flex items-center justify-center rounded border border-kn-hostile/40 bg-canvas/80 p-6">
          <div className="w-full max-w-md">
            <div className="mb-4 flex items-center gap-3">
              <span className="h-2 w-2 rounded-full bg-kn-hostile animate-pulse" />
              <span className="font-mono text-xs tracking-caption-mono-sm text-kn-hostile">
                SYSTEM ERROR
              </span>
              {this.props.label && (
                <span className="font-mono text-[9px] tracking-caption-mono-sm text-body-mid">
                  // {this.props.label}
                </span>
              )}
            </div>

            <div className="mb-4 rounded border border-hairline bg-canvas-soft/60 p-3">
              <p className="font-mono text-[11px] leading-5 text-body break-words">
                {this.state.error?.message || "An unexpected error occurred."}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={this.handleRetry}
                className="rounded-pill border border-kn-info/40 bg-kn-info/10 px-4 py-1.5 font-mono text-[10px] tracking-caption-mono-sm text-kn-info transition hover:border-kn-info/60 hover:bg-kn-info/20"
              >
                RETRY
              </button>
              <button
                type="button"
                onClick={this.handleReport}
                className="rounded-pill border border-hairline px-4 py-1.5 font-mono text-[10px] tracking-caption-mono-sm text-body-mid transition hover:border-white/20 hover:text-body"
              >
                REPORT
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
