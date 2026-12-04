import { Loader2 } from "lucide-react";
import { Link, useParams } from "react-router";
import { useRef } from "react";
import { DropzoneOverlay } from "@/components/upload/DropZoneOverlay";
import { useUploadStore } from "@/stores/useUploadStore";
import { ConfirmDeleteModal } from "@/components/drive/modals/ConfirmDeleteModal";
import { DriveToolbar } from "@/components/drive/DriveToolbar";
import { FileGrid } from "@/components/drive/FileGrid";
import { FileList } from "@/components/drive/FileList";
import { FilePreviewModal } from "@/components/drive/modals/FilePreviewModal";
import { MoveFileModal } from "@/components/drive/modals/MoveFileModal";
import { NewFolderModal } from "@/components/drive/modals/NewFolderModal";
import { RenameModal } from "@/components/drive/modals/RenameModal";
import { Button } from "@/components/ui/button";
import {
  useBreadcrumb,
  useChildDirectories,
  useDirectory,
} from "@/hooks/useDirectory";
import { useDirectoryFiles, useFileMutations } from "@/hooks/useFiles";
import { getApiErrorMessage } from "@/lib/queryClient";
import { useUIStore } from "@/stores/useUIStore";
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
  const viewMode = useUIStore((s) => s.viewMode);
  const openModal = useUIStore((s) => s.openModal);

  const directoryQuery = useDirectory(dirId);
  const resolvedDirId = dirId ?? directoryQuery.data?._id;
  const access = directoryQuery.data?.access ?? "owner";
  const canCreate = access === "owner";

  const breadcrumbQuery = useBreadcrumb(resolvedDirId);
  const childDirsQuery = useChildDirectories(resolvedDirId);
  const filesQuery = useDirectoryFiles(resolvedDirId);
  const { downloadFileMutation } = useFileMutations(resolvedDirId);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const enqueueFiles = useUploadStore((s) => s.enqueueFiles);

  const directories =
    childDirsQuery.data?.pages.flatMap((page) => page.directories) ?? [];
  const files = filesQuery.data?.pages.flatMap((page) => page.files) ?? [];
  const breadcrumbItems = getBreadcrumbs(breadcrumbQuery.data, access);

  const isExplorerLoading =
    directoryQuery.isLoading ||
    childDirsQuery.isLoading ||
    filesQuery.isLoading;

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

  if (directoryQuery.isError) {
    return (
      <div className="mx-auto max-w-md rounded-xl border border-border-default bg-canvas p-8 text-center shadow-none">
        <p className="text-base font-semibold text-text-primary">
          Folder unavailable
        </p>
        <p className="mt-1.5 text-sm text-text-secondary">
          {getApiErrorMessage(
            directoryQuery.error,
            "This folder could not be found or you don't have permission to view it.",
          )}
        </p>
        <Link
          to="/drive"
          className="mt-5 inline-flex h-10 items-center rounded-md bg-brand px-4 text-sm font-medium text-white hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
        >
          Back to My Drive
        </Link>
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
          directoryQuery.isLoading || breadcrumbQuery.isLoading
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
              onClick={() => childDirsQuery.fetchNextPage()}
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
              onClick={() => filesQuery.fetchNextPage()}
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
      <NewFolderModal currentDirId={resolvedDirId} />
      <RenameModal currentDirId={resolvedDirId} />
      <MoveFileModal currentDirId={resolvedDirId} />
      <ConfirmDeleteModal currentDirId={resolvedDirId} />
      <FilePreviewModal currentDirId={resolvedDirId} />
    </div>
  );
}
