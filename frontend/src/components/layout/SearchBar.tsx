import { FileText, Folder, Loader2, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

interface SearchBarProps {
  mobileOpen: boolean;
  onMobileOpenChange: (open: boolean) => void;
}

export function SearchBar({ mobileOpen, onMobileOpenChange }: SearchBarProps) {
  const navigate = useNavigate();
  const openModal = useUIStore((s) => s.openModal);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const searchContainerRef = useRef<HTMLDivElement | null>(null);

  const [query, setQuery] = useState("");
  const [searchType, setSearchType] = useState<SearchType>("all");
  const [popoverOpen, setPopoverOpen] = useState(false);

  const debouncedQuery = useDebounce(query.trim(), 300);
  const { data: results, isFetching } = useSearch({
    q: debouncedQuery,
    type: searchType,
    limit: 6,
  });

  useEffect(() => {
    if (!mobileOpen) return;
    window.requestAnimationFrame(() => searchInputRef.current?.focus());
  }, [mobileOpen]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isEditable =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      if (event.key === "/" && !isEditable && !event.metaKey && !event.ctrlKey) {
        event.preventDefault();

        const isDesktop = window.matchMedia("(min-width: 768px)").matches;
        if (!isDesktop) onMobileOpenChange(true);
        window.requestAnimationFrame(() => searchInputRef.current?.focus());
      } else if (event.key === "Escape") {
        setPopoverOpen(false);
        onMobileOpenChange(false);
        searchInputRef.current?.blur();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onMobileOpenChange]);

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
    onMobileOpenChange(false);
  };

  const handleClear = () => {
    if (query) {
      setQuery("");
      searchInputRef.current?.focus();
    } else {
      setPopoverOpen(false);
      onMobileOpenChange(false);
    }
  };

  return (
    <div
      ref={searchContainerRef}
      className={cn(
        "relative flex-1 md:max-w-xl",
        mobileOpen ? "block" : "hidden md:block",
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

      <div className="absolute top-1/2 right-1.5 flex -translate-y-1/2 items-center gap-1">
        {isFetching && (
          <Loader2
            className="h-4 w-4 animate-spin text-text-muted"
            aria-label="Searching"
          />
        )}
        {(query || mobileOpen) && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={handleClear}
            aria-label={query ? "Clear search" : "Close search"}
            className={cn(
              "h-7 w-7 rounded text-text-muted hover:bg-transparent hover:text-text-primary",
              FOCUS_RING,
            )}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        )}
      </div>

      {showPopover && (
        <div
          role="region"
          aria-label="Search results"
          className="absolute top-full right-0 left-0 z-30 mt-1.5 overflow-hidden rounded-lg border border-border-default bg-canvas shadow-popover"
        >
          <div className="flex items-center gap-1.5 border-b border-border-default px-3 py-2">
            {FILTER_OPTIONS.map((option) => (
              <Button
                key={option.value}
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setSearchType(option.value)}
                className={cn(
                  "h-6 rounded-full px-2.5 text-[11px] font-semibold transition-colors",
                  FOCUS_RING,
                  searchType === option.value
                    ? "bg-brand-tint text-brand hover:bg-brand-tint hover:text-brand"
                    : "bg-subtle text-text-secondary hover:bg-subtle hover:text-text-primary",
                )}
              >
                {option.label}
              </Button>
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
                  <Button
                    key={dir._id}
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      closeSearch();
                      navigate(`/drive/folder/${dir._id}`);
                    }}
                    className={cn(
                      "h-auto w-full justify-start gap-2.5 rounded-md px-2.5 py-2 text-left text-sm font-normal text-text-primary hover:bg-subtle hover:text-text-primary",
                      FOCUS_RING,
                    )}
                  >
                    <Folder
                      className="h-4 w-4 shrink-0 text-file-folder"
                      aria-hidden="true"
                    />
                    <span className="truncate font-medium">{dir.name}</span>
                  </Button>
                ))}
              </div>
            )}

            {files.length > 0 && (
              <div>
                <p className="px-2.5 py-1 text-[11px] font-semibold text-text-muted uppercase">
                  Files
                </p>
                {files.map((file) => (
                  <Button
                    key={file._id}
                    type="button"
                    variant="ghost"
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
                      "h-auto w-full justify-between gap-2.5 rounded-md px-2.5 py-2 text-left text-sm font-normal text-text-primary hover:bg-subtle hover:text-text-primary",
                      FOCUS_RING,
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <FileText
                        className="h-4 w-4 shrink-0 text-file-other"
                        aria-hidden="true"
                      />
                      <span className="truncate font-medium">{file.name}</span>
                    </span>
                    <span className="shrink-0 font-mono text-xs text-text-muted tabular-nums">
                      {formatBytes(file.size)}
                    </span>
                  </Button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}