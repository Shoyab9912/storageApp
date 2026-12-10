import { LogOut, Menu, Search, Settings, User as UserIcon } from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { SearchBar } from "@/components/layout/SearchBar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/stores/useUIStore";

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";

export function Topbar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout, isLoggingOut } = useAuth();
  const setMobileSidebarOpen = useUIStore((s) => s.setMobileSidebarOpen);

  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const showSearch = pathname === "/drive" || pathname.startsWith("/drive/");
  const isMobileSearchActive = showSearch && mobileSearchOpen;

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-border-default bg-shell px-4 lg:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        {!isMobileSearchActive && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setMobileSidebarOpen(true)}
            aria-label="Open navigation menu"
            className={cn(
              "h-10 w-10 shrink-0 text-text-secondary hover:bg-subtle hover:text-text-primary md:hidden",
              FOCUS_RING,
            )}
          >
            <Menu className="h-5 w-5" />
          </Button>
        )}

        {showSearch && (
          <SearchBar
            mobileOpen={isMobileSearchActive}
            onMobileOpenChange={setMobileSearchOpen}
          />
        )}
      </div>

      {!isMobileSearchActive && (
        <div className="flex items-center gap-2">
          {showSearch && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setMobileSearchOpen(true)}
              aria-label="Open search"
              className={cn(
                "h-10 w-10 text-text-secondary hover:bg-subtle hover:text-text-primary md:hidden",
                FOCUS_RING,
              )}
            >
              <Search className="h-5 w-5" />
            </Button>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label="Account menu"
              className={cn(
                "inline-flex h-10 items-center gap-2 rounded-md border border-border-default bg-canvas px-2.5 text-sm font-medium text-text-primary transition-colors hover:bg-subtle",
                FOCUS_RING,
              )}
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-tint text-xs font-semibold text-brand">
                {user?.name?.charAt(0).toUpperCase() ?? (
                  <UserIcon className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </span>
              <span className="hidden max-w-28 truncate sm:inline">
                {user?.name ?? "Account"}
              </span>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-56 rounded-lg border-border-default bg-canvas shadow-popover"
            >
              <DropdownMenuGroup>
                <DropdownMenuLabel className="font-normal">
                  <p className="truncate text-sm font-medium text-text-primary">
                    {user?.name ?? "User"}
                  </p>
                  <p className="truncate text-xs text-text-muted">
                    {user?.email ?? ""}
                  </p>
                </DropdownMenuLabel>
              </DropdownMenuGroup>
              <DropdownMenuSeparator className="bg-border-default" />
              <DropdownMenuItem
                onClick={() => navigate("/settings")}
                className="cursor-pointer rounded-md text-sm text-text-secondary focus:bg-subtle focus:text-text-primary"
              >
                <Settings className="mr-2 h-4 w-4" aria-hidden="true" />
                <span>Account settings</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => logout()}
                disabled={isLoggingOut}
                className="cursor-pointer rounded-md text-sm text-danger focus:bg-danger-tint focus:text-danger"
              >
                <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
                <span>{isLoggingOut ? "Signing out…" : "Sign out"}</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-border-default" />
              <div className="flex items-center gap-3 px-2 py-1.5 text-[11px] text-text-muted">
                <Link to="/terms" className="hover:underline">
                  Terms
                </Link>
                <Link to="/privacy" className="hover:underline">
                  Privacy
                </Link>
              </div>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
    </header>
  );
}
