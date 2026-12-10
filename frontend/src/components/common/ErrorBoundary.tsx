import {
  Component,
  Fragment,
  type ComponentType,
  type ErrorInfo,
  type ReactNode,
} from "react";
import {
  ErrorFallback,
  type ErrorFallbackProps,
} from "@/components/common/ErrorFallback";

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ComponentType<ErrorFallbackProps>;
  resetKey?: string | number;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  retryKey: number;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = {
    hasError: false,
    error: null,
    retryKey: 0,
  };

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Error:", error.message);
    console.error("Component stack:", info.componentStack);
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({
        hasError: false,
        error: null,
      });
    }
  }

  handleRetry = () => {
    this.setState((prev) => ({
      hasError: false,
      error: null,
      retryKey: prev.retryKey + 1,
    }));
  };

  render() {
    const { hasError, error, retryKey } = this.state;
    const { fallback: Fallback = ErrorFallback, children } = this.props;

    if (hasError) {
      return <Fallback error={error} onRetry={this.handleRetry} />;
    }

    return <Fragment key={retryKey}>{children}</Fragment>;
  }
}