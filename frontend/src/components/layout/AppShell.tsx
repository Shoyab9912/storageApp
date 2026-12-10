import { WifiOff } from "lucide-react";
import { Outlet, useLocation } from "react-router";
import { ErrorBoundary } from "@/components/common/ErrorBoundary";
import {
  ErrorFallback,
  type ErrorFallbackProps,
} from "@/components/common/ErrorFallback";
import { AppModals } from "@/components/layout/AppModals";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import {
  WriteAccessBanner,
  type WriteAccessMode,
} from "@/components/layout/WriteAccessBanner";
import { UploadDrawer } from "@/components/upload/UploadDrawer";
import { useIsOnline } from "@/hooks/useIsOnline";

interface AppShellProps {
  writeAccessMode?: WriteAccessMode;
  writeAccessMessage?: string;
}

function OverlayErrorFallback({ error, onRetry }: ErrorFallbackProps) {
  return (
    <div className="fixed right-4 bottom-4 z-50 w-full max-w-sm">
      <ErrorFallback error={error} onRetry={onRetry} />
    </div>
  );
}

export function AppShell({
  writeAccessMode = "active",
  writeAccessMessage,
}: AppShellProps) {
  const isOnline = useIsOnline();
  const { pathname } = useLocation();

  return (
    <div className="flex min-h-screen bg-canvas text-text-primary">
      <a
        href="#main-workspace"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-brand focus:px-3.5 focus:py-2 focus:text-sm focus:font-medium focus:text-white focus:outline-none focus:ring-2 focus:ring-brand focus:ring-offset-2"
      >
        Skip to main workspace
      </a>

      <ErrorBoundary>
        <Sidebar />
      </ErrorBoundary>

      <div className="flex min-w-0 flex-1 flex-col">
        <ErrorBoundary>
          <Topbar />
        </ErrorBoundary>

        {!isOnline && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 border-b border-border-default bg-subtle px-4 py-2 text-xs font-medium text-text-secondary lg:px-6"
          >
            <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>You&apos;re offline — viewing cached files</span>
          </div>
        )}

        <ErrorBoundary resetKey={pathname}>
          <WriteAccessBanner
            mode={writeAccessMode}
            message={writeAccessMessage}
          />
        </ErrorBoundary>

        <div
          id="main-workspace"
          tabIndex={-1}
          className="flex-1 bg-canvas px-4 py-5 focus:outline-none lg:px-6 lg:py-6"
        >
          <ErrorBoundary resetKey={pathname}>
            <Outlet />
          </ErrorBoundary>
        </div>
      </div>

      <ErrorBoundary fallback={OverlayErrorFallback}>
        <UploadDrawer />
      </ErrorBoundary>

      <ErrorBoundary fallback={OverlayErrorFallback} resetKey={pathname}>
        <AppModals />
      </ErrorBoundary>
    </div>
  );
}
