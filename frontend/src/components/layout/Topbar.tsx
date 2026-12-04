import {
  FileText,
  Folder,
  Loader2,
  LogOut,
  Menu,
  Search,
  Settings,
  User as UserIcon,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { useDebounce } from "@/hooks/useDebounce";
import { useSearch } from "@/hooks/useSearch";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/stores/useUIStore";
import type { SearchType } from "@/types/api";

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";

const FILTER_OPTIONS: { label: string; value: SearchType }[] = [
  { label: "All", value: "all" },
  { label: "Folders", value: "directory" },
  { label: "Files", value: "file" },
];

export function Topbar() {
  const navigate = useNavigate();
  const { user, logout, isLoggingOut } = useAuth();
  const setMobileSidebarOpen = useUIStore((s) => s.setMobileSidebarOpen);
  const openModal = useUIStore((s) => s.openModal);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const searchContainerRef = useRef<HTMLDivElement | null>(null);

  const [query, setQuery] = useState("");
  const [searchType, setSearchType] = useState<SearchType>("all");
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const debouncedQuery = useDebounce(query.trim(), 300);
  const { data: results, isFetching } = useSearch({
    q: debouncedQuery,
    type: searchType,
    limit: 6,
  });

  // "/" focuses search (outside inputs), Escape closes it
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isEditable =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      if (event.key === "/" && !isEditable && !event.metaKey && !event.ctrlKey) {
        event.preventDefault();
        // Only swap to the mobile layout when search is hidden (< md).
        // On desktop it's always visible, so just focus it.
        const isDesktop = window.matchMedia("(min-width: 768px)").matches;
        if (!isDesktop) setMobileSearchOpen(true);
        window.requestAnimationFrame(() => searchInputRef.current?.focus());
      } else if (event.key === "Escape") {
        setPopoverOpen(false);
        setMobileSearchOpen(false);
        searchInputRef.current?.blur();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Close popover on outside click/tap (pointer events cover mouse, touch, pen)
  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setPopoverOpen(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, []);

  const showPopover = popoverOpen && debouncedQuery.length > 0;
  const directories = results?.directories ?? [];
  const files = results?.files ?? [];
  const hasResults = directories.length > 0 || files.length > 0;

  const closeSearch = () => {
    setQuery("");
    setPopoverOpen(false);
    setMobileSearchOpen(false);
  };

  const handleClear = () => {
    if (query) {
      setQuery("");
      searchInputRef.current?.focus();
    } else {
      // Input already empty: X exits mobile search
      setPopoverOpen(false);
      setMobileSearchOpen(false);
    }
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-border-default bg-shell px-4 lg:px-6">
      {/* Left: Mobile drawer trigger + Search */}
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        {!mobileSearchOpen && (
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

        <div
          ref={searchContainerRef}
          className={cn(
            "relative flex-1 md:max-w-xl",
            mobileSearchOpen ? "block" : "hidden md:block",
          )}
        >
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-muted"
            aria-hidden="true"
          />
          <Input
            ref={searchInputRef}
            type="search"
            value={query}
            onFocus={() => setPopoverOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setPopoverOpen(true);
            }}
            placeholder="Search files and folders (Press /)"
            aria-label="Search files and folders"
            className={cn(
              "h-10 rounded-md border-border-default bg-subtle pr-16 pl-9 text-sm text-text-primary placeholder:text-text-muted focus-visible:bg-canvas",
              FOCUS_RING,
            )}
          />

          <div className="absolute top-1/2 right-2 flex -translate-y-1/2 items-center gap-1">
            {isFetching && (
              <Loader2
                className="h-4 w-4 animate-spin text-text-muted"
                aria-label="Searching"
              />
            )}
            {(query || mobileSearchOpen) && (
              <button
                type="button"
                onClick={handleClear}
                aria-label={query ? "Clear search" : "Close search"}
                className={cn(
                  "rounded p-1 text-text-muted hover:text-text-primary",
                  FOCUS_RING,
                )}
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Search Results Popover */}
          {showPopover && (
            <div
              role="region"
              aria-label="Search results"
              className="absolute top-full right-0 left-0 z-30 mt-1.5 overflow-hidden rounded-lg border border-border-default bg-canvas shadow-popover"
            >
              <div className="flex items-center gap-1.5 border-b border-border-default px-3 py-2">
                {FILTER_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setSearchType(option.value)}
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors",
                      FOCUS_RING,
                      searchType === option.value
                        ? "bg-brand-tint text-brand"
                        : "bg-subtle text-text-secondary hover:text-text-primary",
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>

              <div className="max-h-80 overflow-y-auto p-1.5">
                {!isFetching && !hasResults && (
                  <p className="px-3 py-6 text-center text-xs text-text-muted">
                    No matches found for &ldquo;{debouncedQuery}&rdquo;
                  </p>
                )}

                {directories.length > 0 && (
                  <div className="mb-1">
                    <p className="px-2.5 py-1 text-[11px] font-semibold text-text-muted uppercase">
                      Folders
                    </p>
                    {directories.map((dir) => (
                      <button
                        key={dir._id}
                        type="button"
                        onClick={() => {
                          closeSearch();
                          navigate(`/drive/folder/${dir._id}`);
                        }}
                        className={cn(
                          "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm text-text-primary hover:bg-subtle",
                          FOCUS_RING,
                        )}
                      >
                        <Folder
                          className="h-4 w-4 shrink-0 text-file-folder"
                          aria-hidden="true"
                        />
                        <span className="truncate font-medium">{dir.name}</span>
                      </button>
                    ))}
                  </div>
                )}

                {files.length > 0 && (
                  <div>
                    <p className="px-2.5 py-1 text-[11px] font-semibold text-text-muted uppercase">
                      Files
                    </p>
                    {files.map((file) => (
                      <button
                        key={file._id}
                        type="button"
                        onClick={() => {
                          closeSearch();
                          openModal({
                            type: "preview",
                            fileId: file._id,
                            name: file.name,
                            extension: file.extension,
                          });
                        }}
                        className={cn(
                          "flex w-full items-center justify-between gap-2.5 rounded-md px-2.5 py-2 text-left text-sm text-text-primary hover:bg-subtle",
                          FOCUS_RING,
                        )}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <FileText
                            className="h-4 w-4 shrink-0 text-file-other"
                            aria-hidden="true"
                          />
                          <span className="truncate font-medium">
                            {file.name}
                          </span>
                        </span>
                        <span className="shrink-0 font-mono text-xs text-text-muted tabular-nums">
                          {formatBytes(file.size)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right: Mobile search toggle + Account menu */}
      {!mobileSearchOpen && (
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => {
              setMobileSearchOpen(true);
              window.requestAnimationFrame(() =>
                searchInputRef.current?.focus(),
              );
            }}
            aria-label="Open search"
            className={cn(
              "h-10 w-10 text-text-secondary hover:bg-subtle hover:text-text-primary md:hidden",
              FOCUS_RING,
            )}
          >
            <Search className="h-5 w-5" />
          </Button>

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
              <DropdownMenuLabel className="font-normal">
                <p className="truncate text-sm font-medium text-text-primary">
                  {user?.name ?? "User"}
                </p>
                <p className="truncate text-xs text-text-muted">
                  {user?.email ?? ""}
                </p>
              </DropdownMenuLabel>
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