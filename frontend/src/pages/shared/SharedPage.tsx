import {
  Download,
  Eye,
  FileText,
  Folder,
  Loader2,
  Pencil,
  Users,
} from "lucide-react";
import { useNavigate } from "react-router";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { ListSkeleton } from "@/components/common/ListSkeleton";
import { Button } from "@/components/ui/button";
import { useFileMutations } from "@/hooks/useFiles";
import { useSharedWithMe } from "@/hooks/useShares";
import { formatBytes, formatDate } from "@/lib/format";
import { getApiErrorMessage } from "@/lib/queryClient";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/stores/useUIStore";
import type { SharedWithMeItem } from "@/types/api";

function SharedHeader() {
  return (
    <div>
      <h1 className="text-[22px] leading-7 font-semibold text-text-primary">
        Shared with me
      </h1>
      <p className="mt-0.5 text-xs text-text-muted">
        Files and folders other people have shared with your email.
      </p>
    </div>
  );
}

export function SharedPage() {
  const navigate = useNavigate();
  const openModal = useUIStore((s) => s.openModal);
  const { downloadFileMutation } = useFileMutations();

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useSharedWithMe();

  const items: SharedWithMeItem[] =
    data?.pages.flatMap((page) => page.items) ?? [];

  const handleOpenItem = (item: SharedWithMeItem) => {
    if (item.resourceType === "directory") {
      navigate(`/drive/folder/${item.resource._id}`);
      return;
    }

    openModal({
      type: "preview",
      fileId: item.resource._id,
      name: item.resource.name,
      extension: "extension" in item.resource ? item.resource.extension : "",
    });
  };

  const handleRenameItem = (item: SharedWithMeItem) => {
    openModal({
      type: "rename",
      resourceType: item.resourceType,
      id: item.resource._id,
      currentName: item.resource.name,
      extension:
        "extension" in item.resource ? item.resource.extension : undefined,
    });
  };

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-6xl space-y-5">
        <SharedHeader />
        <ListSkeleton rows={6} label="Loading shared items" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="mx-auto w-full max-w-6xl space-y-5">
        <SharedHeader />
        <ErrorState
          message={getApiErrorMessage(error, "Could not load shared items")}
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto w-full max-w-6xl space-y-5">
        <SharedHeader />
        <EmptyState
          icon={Users}
          title="Nothing shared with you yet"
          description="Files and folders others share with your email will appear here."
        />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5">
      <SharedHeader />

      <div className="overflow-hidden rounded-lg border border-border-default bg-canvas">
        <div className="hidden grid-cols-[minmax(0,1fr)_180px_100px_110px_120px] items-center gap-3 border-b border-border-default bg-shell px-4 py-2.5 text-xs font-medium text-text-secondary md:grid">
          <span>Name</span>
          <span>Shared by</span>
          <span>Access</span>
          <span>Shared</span>
          <span className="text-right">Actions</span>
        </div>

        <ul className="divide-y divide-border-default">
          {items.map((item) => {
            const isFolder = item.resourceType === "directory";

            return (
              <li
                key={item.shareId}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-2 transition-colors hover:bg-subtle/70 md:grid-cols-[minmax(0,1fr)_180px_100px_110px_120px]"
              >
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => handleOpenItem(item)}
                  className="h-auto min-w-0 justify-start gap-3 px-0 py-1 text-left font-normal hover:bg-transparent"
                >
                  {isFolder ? (
                    <Folder
                      className="h-4 w-4 shrink-0 text-file-folder"
                      aria-hidden="true"
                    />
                  ) : (
                    <FileText
                      className="h-4 w-4 shrink-0 text-file-doc"
                      aria-hidden="true"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-text-primary">
                      {item.resource.name}
                    </p>
                    <p className="truncate text-xs text-text-muted md:hidden">
                      {item.owner?.name ?? "Unknown"} ·{" "}
                      {isFolder ? "Folder" : formatBytes(item.resource.size)}
                    </p>
                  </div>
                </Button>

                <div className="hidden min-w-0 md:block">
                  <p className="truncate text-xs font-medium text-text-primary">
                    {item.owner?.name ?? "Unknown"}
                  </p>
                  <p className="truncate text-xs text-text-muted">
                    {item.owner?.email ?? ""}
                  </p>
                </div>

                <div className="hidden md:block">
                  <span
                    className={cn(
                      "inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize",
                      item.permission === "editor"
                        ? "bg-brand-tint text-brand"
                        : "bg-subtle text-text-secondary",
                    )}
                  >
                    {item.permission}
                  </span>
                </div>

                <span className="hidden text-xs text-text-muted tabular-nums md:block">
                  {formatDate(item.sharedAt)}
                </span>

                <div className="flex items-center justify-end gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => handleOpenItem(item)}
                    aria-label={`Open ${item.resource.name}`}
                    className="h-8 w-8 rounded-md text-text-secondary hover:bg-subtle hover:text-text-primary"
                  >
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  </Button>

                  {item.permission === "editor" && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRenameItem(item)}
                      aria-label={`Rename ${item.resource.name}`}
                      className="h-8 w-8 rounded-md text-text-secondary hover:bg-subtle hover:text-text-primary"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  )}

                  {!isFolder && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={downloadFileMutation.isPending}
                      onClick={() =>
                        downloadFileMutation.mutate(item.resource._id)
                      }
                      aria-label={`Download ${item.resource.name}`}
                      className="h-8 w-8 rounded-md text-text-secondary hover:bg-subtle hover:text-text-primary"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {hasNextPage && (
        <div className="flex justify-center pt-2">
          <Button
            type="button"
            variant="outline"
            disabled={isFetchingNextPage}
            onClick={() => void fetchNextPage()}
            className="h-9 rounded-md border-border-default bg-canvas px-4 text-xs font-medium text-text-primary shadow-none hover:bg-subtle"
          >
            {isFetchingNextPage && (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            )}
            Load more
          </Button>
        </div>
      )}
    </div>
  );
}