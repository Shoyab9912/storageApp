import { ChevronRight, Home, MoreHorizontal } from "lucide-react";
import { Link, useNavigate } from "react-router";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { AccessLevel, BreadcrumbItem } from "@/types/api";

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  access?: AccessLevel;
  isLoading?: boolean;
  className?: string;
}

const MAX_VISIBLE_DEPTH = 4;
const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";

export function Breadcrumbs({
  items,
  access,
  isLoading = false,
  className,
}: BreadcrumbsProps) {
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <div
        aria-label="Loading breadcrumb path"
        className={cn("flex items-center gap-2 py-1", className)}
      >
        <div className="h-5 w-20 animate-pulse rounded bg-subtle" />
        <ChevronRight className="h-4 w-4 text-text-muted" aria-hidden="true" />
        <div className="h-5 w-28 animate-pulse rounded bg-subtle" />
      </div>
    );
  }

  const shouldCollapse = items.length > MAX_VISIBLE_DEPTH;
  const firstItem = items[0];
  const hiddenMiddleItems = shouldCollapse ? items.slice(1, -2) : [];
  const tailItems = shouldCollapse ? items.slice(-2) : items.slice(1);

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <nav aria-label="Breadcrumb" className="min-w-0">
        <ol className="flex flex-wrap items-center gap-1 text-xs font-medium">
          {firstItem && (
            <li className="flex items-center gap-1">
              {items.length === 1 ? (
                <span
                  aria-current="page"
                  className="inline-flex max-w-52 items-center gap-1.5 truncate rounded-md px-1.5 py-1 text-sm font-semibold text-text-primary"
                >
                  <Home
                    className="h-3.5 w-3.5 shrink-0 text-text-secondary"
                    aria-hidden="true"
                  />
                  <span className="truncate">{firstItem.name}</span>
                </span>
              ) : (
                <Link
                  to="/drive"
                  className={cn(
                    "inline-flex max-w-40 items-center gap-1.5 truncate rounded-md px-1.5 py-1 text-text-secondary transition-colors hover:bg-subtle hover:text-text-primary",
                    FOCUS_RING,
                  )}
                >
                  <Home
                    className="h-3.5 w-3.5 shrink-0 text-text-muted"
                    aria-hidden="true"
                  />
                  <span className="truncate">{firstItem.name}</span>
                </Link>
              )}
            </li>
          )}

          {hiddenMiddleItems.length > 0 && (
            <li className="flex items-center gap-1">
              <ChevronRight
                className="h-3.5 w-3.5 shrink-0 text-text-muted"
                aria-hidden="true"
              />
              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label={`Show ${hiddenMiddleItems.length} parent folders`}
                  className={cn(
                    "inline-flex h-7 items-center rounded-md px-1.5 text-text-secondary hover:bg-subtle hover:text-text-primary",
                    FOCUS_RING,
                  )}
                >
                  <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="start"
                  className="w-52 rounded-lg border-border-default bg-canvas shadow-popover"
                >
                  {hiddenMiddleItems.map((hidden) => (
                    <DropdownMenuItem
                      key={hidden._id}
                      onClick={() => navigate(`/drive/folder/${hidden._id}`)}
                      className="cursor-pointer rounded-md text-sm text-text-secondary focus:bg-subtle focus:text-text-primary"
                    >
                      <span className="truncate">{hidden.name}</span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          )}

          {tailItems.map((item, idx) => {
            const isLast = idx === tailItems.length - 1;
            return (
              <li key={item._id} className="flex items-center gap-1">
                <ChevronRight
                  className="h-3.5 w-3.5 shrink-0 text-text-muted"
                  aria-hidden="true"
                />
                {isLast ? (
                  <span
                    aria-current="page"
                    className="inline-flex max-w-52 truncate rounded-md px-1.5 py-1 text-sm font-semibold text-text-primary"
                  >
                    {item.name}
                  </span>
                ) : (
                  <Link
                    to={`/drive/folder/${item._id}`}
                    className={cn(
                      "inline-flex max-w-40 truncate rounded-md px-1.5 py-1 text-text-secondary transition-colors hover:bg-subtle hover:text-text-primary",
                      FOCUS_RING,
                    )}
                  >
                    {item.name}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </nav>

      {access && access !== "owner" && (
        <span className="inline-flex items-center rounded-full border border-border-default bg-subtle px-2.5 py-0.5 text-[11px] font-semibold text-text-secondary capitalize">
          {access}
        </span>
      )}
    </div>
  );
}