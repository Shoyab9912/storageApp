import {
  FolderPlus,
  LayoutGrid,
  List,
  Plus,
  Upload,
} from "lucide-react";
import { Breadcrumbs } from "@/components/drive/Breadcrumbs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/stores/useUIStore";
import type { AccessLevel, BreadcrumbItem } from "@/types/api";

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";

interface NewMenuItemsProps {
  onNewFolder: () => void;
  onUploadFiles: () => void;
}

function NewMenuItems({ onNewFolder, onUploadFiles }: NewMenuItemsProps) {
  return (
    <>
      <DropdownMenuItem
        onClick={onNewFolder}
        className="cursor-pointer rounded-md text-sm text-text-secondary focus:bg-subtle focus:text-text-primary"
      >
        <FolderPlus className="mr-2 h-4 w-4" aria-hidden="true" />
        <span>New folder</span>
      </DropdownMenuItem>
      <DropdownMenuItem
        onClick={onUploadFiles}
        className="cursor-pointer rounded-md text-sm text-text-secondary focus:bg-subtle focus:text-text-primary"
      >
        <Upload className="mr-2 h-4 w-4" aria-hidden="true" />
        <span>Upload files</span>
      </DropdownMenuItem>
    </>
  );
}

interface DriveToolbarProps {
  breadcrumbItems: BreadcrumbItem[];
  access: AccessLevel;
  isBreadcrumbLoading: boolean;
  canCreate: boolean;
  onNewFolder: () => void;
  onUploadFiles: () => void;
}

export function DriveToolbar({
  breadcrumbItems,
  access,
  isBreadcrumbLoading,
  canCreate,
  onNewFolder,
  onUploadFiles,
}: DriveToolbarProps) {
  const viewMode = useUIStore((s) => s.viewMode);
  const setViewMode = useUIStore((s) => s.setViewMode);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-default pb-4">
        <Breadcrumbs
          items={breadcrumbItems}
          access={access}
          isLoading={isBreadcrumbLoading}
        />

        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label="View mode"
            className="inline-flex items-center rounded-md border border-border-default bg-shell p-0.5"
          >
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-label="Grid view"
              aria-pressed={viewMode === "grid"}
              className={cn(
                "inline-flex h-8 w-8 items-center justify-center rounded-sm transition-colors",
                FOCUS_RING,
                viewMode === "grid"
                  ? "bg-canvas text-brand"
                  : "text-text-secondary hover:text-text-primary",
              )}
            >
              <LayoutGrid className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              aria-label="List view"
              aria-pressed={viewMode === "list"}
              className={cn(
                "inline-flex h-8 w-8 items-center justify-center rounded-sm transition-colors",
                FOCUS_RING,
                viewMode === "list"
                  ? "bg-canvas text-brand"
                  : "text-text-secondary hover:text-text-primary",
              )}
            >
              <List className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {canCreate && (
            <DropdownMenu>
              <DropdownMenuTrigger
                className={cn(
                  "hidden h-10 items-center gap-1.5 rounded-md bg-brand px-3.5 text-sm font-medium text-white transition-colors hover:bg-brand-hover md:inline-flex",
                  FOCUS_RING,
                )}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>New</span>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-44 rounded-lg border-border-default bg-canvas shadow-popover"
              >
                <NewMenuItems
                  onNewFolder={onNewFolder}
                  onUploadFiles={onUploadFiles}
                />
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      {canCreate && (
        <div className="fixed right-5 bottom-5 z-30 md:hidden">
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label="Create new item"
              className={cn(
                "inline-flex h-12 w-12 items-center justify-center rounded-full bg-brand text-white shadow-modal transition-colors hover:bg-brand-hover",
                FOCUS_RING,
              )}
            >
              <Plus className="h-5 w-5" aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              side="top"
              className="w-44 rounded-lg border-border-default bg-canvas shadow-popover"
            >
              <NewMenuItems
                onNewFolder={onNewFolder}
                onUploadFiles={onUploadFiles}
              />
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
    </>
  );
}