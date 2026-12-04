import { WifiOff } from "lucide-react";
import { Outlet } from "react-router";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import {
  WriteAccessBanner,
  type WriteAccessMode,
} from "@/components/layout/WriteAccessBanner";
import { useIsOnline } from "@/hooks/useIsOnline";
import { UploadDrawer } from "@/components/upload/UploadDrawer";



interface AppShellProps {
  writeAccessMode?: WriteAccessMode;
  writeAccessMessage?: string;
}

export function AppShell({
  writeAccessMode = "active",
  writeAccessMessage,
}: AppShellProps) {
  const isOnline = useIsOnline();

  return (
    <div className="flex min-h-screen bg-canvas text-text-primary">
      <a
        href="#main-workspace"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-brand focus:px-3.5 focus:py-2 focus:text-sm focus:font-medium focus:text-white focus:outline-none focus:ring-2 focus:ring-brand focus:ring-offset-2"
      >
        Skip to main workspace
      </a>

      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />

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

        <WriteAccessBanner
          mode={writeAccessMode}
          message={writeAccessMessage}
        />

        <main
          id="main-workspace"
          tabIndex={-1}
          className="flex-1 bg-canvas px-4 py-5 focus:outline-none lg:px-6 lg:py-6"
        >
          <Outlet />
        </main>
      </div>
      <UploadDrawer />
    </div>
  );
}