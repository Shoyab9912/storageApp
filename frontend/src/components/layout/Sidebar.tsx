import {
  ChevronLeft,
  ChevronRight,
  CreditCard,
  FolderOpen,
  Settings,
  Share2,
  Trash2,
  X,
} from "lucide-react";
import { useState } from "react";
import { NavLink } from "react-router";
import { StorageMeter } from "@/components/layout/StorageMeter";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/stores/useUIStore";

interface NavItem {
  label: string;
  to: string;
  icon: typeof FolderOpen;
  end?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { label: "My Drive", to: "/drive", icon: FolderOpen, end: false },
  { label: "Shared with me", to: "/shared", icon: Share2 },
  { label: "Bin", to: "/bin", icon: Trash2 },
  { label: "Billing", to: "/billing", icon: CreditCard },
  { label: "Settings", to: "/settings", icon: Settings },
];

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";

interface SidebarContentProps {
  isCompact: boolean;
  isDrawer: boolean;
  toggleLabel: string;
  usedBytes: number;
  maxBytes: number;
  onToggleClick: () => void;
  closeDrawer?: () => void;
}

function SidebarContent({
  isCompact,
  isDrawer,
  toggleLabel,
  usedBytes,
  maxBytes,
  onToggleClick,
  closeDrawer,
}: SidebarContentProps) {
  const showLabels = !isCompact || isDrawer;

  return (
    <div className="flex h-full flex-col bg-shell">
      <div
        className={cn(
          "flex h-16 items-center border-b border-border-default px-3",
          showLabels ? "justify-between" : "justify-center",
        )}
      >
        {showLabels && (
          <NavLink
            to="/drive"
            onClick={closeDrawer}
            className={cn(
              "flex items-center gap-2.5 rounded-md px-1.5 py-1 text-sm font-semibold tracking-tight text-text-primary",
              FOCUS_RING,
            )}
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-brand text-white">
              <FolderOpen className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>Cloud Drive</span>
          </NavLink>
        )}

        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onToggleClick}
          aria-label={toggleLabel}
          className={cn(
            "h-9 w-9 text-text-secondary hover:bg-subtle hover:text-text-primary",
            FOCUS_RING,
          )}
        >
          {isDrawer ? (
            <X className="h-4 w-4" />
          ) : isCompact ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </Button>
      </div>

      <nav aria-label="Primary navigation" className="space-y-1 p-2.5">
        {NAV_ITEMS.map(({ label, to, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={closeDrawer}
            title={!showLabels ? label : undefined}
            aria-label={label}
            className={({ isActive }) =>
              cn(
                "flex min-h-10 items-center rounded-full text-sm font-medium transition-colors",
                FOCUS_RING,
                showLabels ? "gap-3 px-3.5" : "justify-center px-0",
                isActive
                  ? "bg-brand-tint text-brand"
                  : "text-text-secondary hover:bg-subtle hover:text-text-primary",
              )
            }
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            {showLabels && <span className="truncate">{label}</span>}
          </NavLink>
        ))}
      </nav>

      <div className="mx-2.5 mt-2 border-t border-border-default pt-3">
        <StorageMeter
          usedBytes={usedBytes}
          maxBytes={maxBytes}
          collapsed={!showLabels}
        />
      </div>
    </div>
  );
}

export function Sidebar() {
  const { user } = useAuth();
  const sidebarCollapsed = useUIStore((s) => s.sidebarCollapsed);
  const toggleSidebarCollapsed = useUIStore((s) => s.toggleSidebarCollapsed);
  const mobileSidebarOpen = useUIStore((s) => s.mobileSidebarOpen);
  const setMobileSidebarOpen = useUIStore((s) => s.setMobileSidebarOpen);

  // Tablet (md..lg) defaults to 64px icon rail and expands as an overlay when toggled
  const [tabletOverlayOpen, setTabletOverlayOpen] = useState(false);

  const usedBytes = user?.usedStorageInBytes ?? 0;
  const maxBytes = user?.maxStorageInBytes ?? 0;

  return (
    <>
      {/* Desktop (>= 1024px): persistent 240px, collapsible to 64px rail */}
      <aside
        aria-label="Workspace sidebar"
        className={cn(
          "hidden shrink-0 border-r border-border-default bg-shell transition-[width] duration-150 lg:block",
          sidebarCollapsed ? "w-16" : "w-60",
        )}
      >
        <SidebarContent
          isCompact={sidebarCollapsed}
          isDrawer={false}
          toggleLabel={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          usedBytes={usedBytes}
          maxBytes={maxBytes}
          onToggleClick={toggleSidebarCollapsed}
        />
      </aside>

      {/* Tablet (768px - 1023px): 64px rail by default, expands as overlay */}
      <aside
        aria-label="Compact workspace sidebar"
        className="hidden w-16 shrink-0 border-r border-border-default bg-shell md:block lg:hidden"
      >
        <SidebarContent
          isCompact={true}
          isDrawer={false}
          toggleLabel="Expand sidebar"
          usedBytes={usedBytes}
          maxBytes={maxBytes}
          onToggleClick={() => setTabletOverlayOpen(true)}
        />
      </aside>

      {tabletOverlayOpen && (
        <div className="fixed inset-0 z-40 hidden md:flex lg:hidden">
          <button
            type="button"
            aria-label="Dismiss sidebar overlay"
            onClick={() => setTabletOverlayOpen(false)}
            className="fixed inset-0 bg-text-primary/30"
          />
          <aside
            aria-label="Expanded sidebar"
            className="relative z-10 h-full w-60 border-r border-border-default bg-shell shadow-modal"
          >
            <SidebarContent
              isCompact={false}
              isDrawer={true}
              toggleLabel="Collapse sidebar"
              usedBytes={usedBytes}
              maxBytes={maxBytes}
              onToggleClick={() => setTabletOverlayOpen(false)}
              closeDrawer={() => setTabletOverlayOpen(false)}
            />
          </aside>
        </div>
      )}

      {/* Mobile (< 768px): slide-over drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <button
            type="button"
            aria-label="Dismiss navigation"
            onClick={() => setMobileSidebarOpen(false)}
            className="fixed inset-0 bg-text-primary/30"
          />
          <aside
            aria-label="Mobile navigation"
            className="relative z-10 h-full w-64 max-w-[80vw] border-r border-border-default bg-shell shadow-modal"
          >
            <SidebarContent
              isCompact={false}
              isDrawer={true}
              toggleLabel="Close navigation menu"
              usedBytes={usedBytes}
              maxBytes={maxBytes}
              onToggleClick={() => setMobileSidebarOpen(false)}
              closeDrawer={() => setMobileSidebarOpen(false)}
            />
          </aside>
        </div>
      )}
    </>
  );
}