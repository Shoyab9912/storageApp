import { Loader2 } from "lucide-react";
import { useRef } from "react";
import { Link, useParams } from "react-router";
import { ErrorState } from "@/components/common/ErrorState";
import { DriveToolbar } from "@/components/drive/DriveToolbar";
import { FileGrid } from "@/components/drive/FileGrid";
import { FileList } from "@/components/drive/FileList";
import { Button } from "@/components/ui/button";
import { DropzoneOverlay } from "@/components/upload/DropZoneOverlay";
import { useAuth } from "@/hooks/useAuth";
import { useChildDirectories, useDirectoryView } from "@/hooks/useDirectory";
import { useDirectoryFiles, useFileMutations } from "@/hooks/useFiles";
import { getApiErrorMessage } from "@/lib/queryClient";
import { useUIStore } from "@/stores/useUIStore";
import { useUploadStore } from "@/stores/useUploadStore";
import type { AccessLevel, BreadcrumbItem } from "@/types/api";

function getBreadcrumbs(
  items: BreadcrumbItem[] | undefined,
  access: AccessLevel,
): BreadcrumbItem[] {
  if (!items || items.length === 0) return [];
  if (access !== "owner") return items;

  const [root, ...rest] = items;
  return [{ ...root, name: "My Drive" }, ...rest];
}

export function DrivePage() {
  const { dirId } = useParams<{ dirId?: string }>();
  const { user } = useAuth();
  const viewMode = useUIStore((s) => s.viewMode);
  const openModal = useUIStore((s) => s.openModal);
  const enqueueFiles = useUploadStore((s) => s.enqueueFiles);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const resolvedDirId = dirId ?? user?.rootDirId;
  const directoryView = useDirectoryView(resolvedDirId);
  const hasSeededView = Boolean(directoryView.data);

  const childDirsQuery = useChildDirectories(resolvedDirId, 20, hasSeededView);
  const filesQuery = useDirectoryFiles(resolvedDirId, 20, hasSeededView);
  const { downloadFileMutation } = useFileMutations(resolvedDirId);

  const access = directoryView.data?.directory.access ?? "owner";
  const canCreate = access === "owner";

  const directories =
    childDirsQuery.data?.pages.flatMap((page) => page.directories) ??
    directoryView.data?.childDirectories.directories ??
    [];
  const files =
    filesQuery.data?.pages.flatMap((page) => page.files) ??
    directoryView.data?.directoryFiles.files ??
    [];
  const breadcrumbItems = getBreadcrumbs(
    directoryView.data?.breadcrumbs,
    access,
  );

  const hasItems = directories.length > 0 || files.length > 0;
  // Skeletons show only when loading uncached data; cached data shows immediately
  const isExplorerLoading =
    (!resolvedDirId || directoryView.isLoading) && !hasItems;

  const openNewFolder = () => {
    openModal({ type: "newFolder", parentDirId: resolvedDirId });
  };

  const handleUploadFiles = () => {
    fileInputRef.current?.click();
  };

  const handleFilesSelected = (selectedFiles: File[]) => {
    if (!canCreate || selectedFiles.length === 0) return;
    enqueueFiles(selectedFiles, resolvedDirId);
  };

  if (directoryView.isError) {
    return (
      <div className="mx-auto max-w-md">
        <ErrorState
          title="Folder unavailable"
          message={getApiErrorMessage(
            directoryView.error,
            "This folder could not be found or you don't have permission to view it.",
          )}
          action={
            <Link
              to="/drive"
              className="inline-flex h-10 items-center rounded-md bg-brand px-4 text-sm font-medium text-white hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
            >
              Back to My Drive
            </Link>
          }
        />
      </div>
    );
  }

  const ExplorerView = viewMode === "grid" ? FileGrid : FileList;

  return (
    <div className="space-y-5 pb-16 md:pb-6">
      <DriveToolbar
        breadcrumbItems={breadcrumbItems}
        access={access}
        isBreadcrumbLoading={
          !resolvedDirId || (directoryView.isLoading && !directoryView.data)
        }
        canCreate={canCreate}
        onNewFolder={openNewFolder}
        onUploadFiles={handleUploadFiles}
      />

      <ExplorerView
        directories={directories}
        files={files}
        currentDirId={resolvedDirId}
        access={access}
        isLoading={isExplorerLoading}
        canCreate={canCreate}
        onCreateFolder={openNewFolder}
        onDownloadFile={(file) => downloadFileMutation.mutate(file._id)}
      />

      {(childDirsQuery.hasNextPage || filesQuery.hasNextPage) && (
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {childDirsQuery.hasNextPage && (
            <Button
              type="button"
              variant="outline"
              onClick={() => void childDirsQuery.fetchNextPage()}
              disabled={childDirsQuery.isFetchingNextPage}
              className="h-9 rounded-md border-border-default bg-canvas text-xs font-medium text-text-primary shadow-none hover:bg-subtle"
            >
              {childDirsQuery.isFetchingNextPage && (
                <Loader2
                  className="mr-1.5 h-3.5 w-3.5 animate-spin"
                  aria-hidden="true"
                />
              )}
              Load more folders
            </Button>
          )}
          {filesQuery.hasNextPage && (
            <Button
              type="button"
              variant="outline"
              onClick={() => void filesQuery.fetchNextPage()}
              disabled={filesQuery.isFetchingNextPage}
              className="h-9 rounded-md border-border-default bg-canvas text-xs font-medium text-text-primary shadow-none hover:bg-subtle"
            >
              {filesQuery.isFetchingNextPage && (
                <Loader2
                  className="mr-1.5 h-3.5 w-3.5 animate-spin"
                  aria-hidden="true"
                />
              )}
              Load more files
            </Button>
          )}
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          const selected = Array.from(e.target.files ?? []);
          handleFilesSelected(selected);
          e.target.value = "";
        }}
      />

      <DropzoneOverlay
        disabled={!canCreate}
        onFilesDropped={handleFilesSelected}
      />
    </div>
  );
}