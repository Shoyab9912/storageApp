import { ArrowLeft, ChevronRight, Folder, Home, Loader2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useChildDirectories, useDirectory } from "@/hooks/useDirectory";
import { useFileMutations } from "@/hooks/useFiles";
import { getApiErrorMessage } from "@/lib/queryClient";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/stores/useUIStore";

interface MoveFileModalProps {
  currentDirId?: string;
}

interface FolderStep {
  id: string;
  name: string;
}

interface MoveFilePickerProps {
  fileId: string;
  currentFileDirId: string;
  rootDirId: string;
  currentDirId?: string;
  onClose: () => void;
}

function MoveFilePicker({
  fileId,
  currentFileDirId,
  rootDirId,
  currentDirId,
  onClose,
}: MoveFilePickerProps) {
  const [pathStack, setPathStack] = useState<FolderStep[]>([
    { id: rootDirId, name: "My Drive" },
  ]);

  const { moveFileMutation } = useFileMutations(currentDirId);

  const currentFolder = pathStack[pathStack.length - 1];
  const browseDirId = currentFolder?.id;

  const {
    data: childPages,
    isLoading: childrenLoading,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useChildDirectories(browseDirId, 20);

  const folders =
    childPages?.pages.flatMap((page) => page.directories) ?? [];

  const isSameAsCurrentLocation =
    Boolean(browseDirId) && browseDirId === currentFileDirId;

  const handleMoveHere = () => {
    if (!browseDirId || isSameAsCurrentLocation) return;

    moveFileMutation.mutate(
      { fileId, targetDirId: browseDirId },
      { onSuccess: onClose },
    );
  };

  return (
    <>
      <div className="flex items-center gap-2 rounded-lg border border-border-default bg-subtle/60 px-2.5 py-2">
        {pathStack.length > 1 ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setPathStack((prev) => prev.slice(0, -1))}
            aria-label="Go to parent folder"
            className="h-7 w-7 text-text-secondary hover:bg-canvas hover:text-text-primary"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
        ) : (
          <Home
            className="ml-1 h-4 w-4 shrink-0 text-text-muted"
            aria-hidden="true"
          />
        )}
        <span className="truncate text-sm font-medium text-text-primary">
          {currentFolder?.name ?? "My Drive"}
        </span>
      </div>

      <div className="max-h-60 overflow-y-auto rounded-lg border border-border-default bg-canvas">
        {childrenLoading ? (
          <div className="space-y-1 p-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-9 animate-pulse rounded-md bg-subtle"
              />
            ))}
          </div>
        ) : folders.length === 0 ? (
          <p className="px-4 py-8 text-center text-xs text-text-muted">
            No subfolders here
          </p>
        ) : (
          <ul className="divide-y divide-border-default">
            {folders.map((folder) => (
              <li key={folder._id}>
                <button
                  type="button"
                  onClick={() =>
                    setPathStack((prev) => [
                      ...prev,
                      { id: folder._id, name: folder.name },
                    ])
                  }
                  className={cn(
                    "flex h-10 w-full items-center justify-between gap-2 px-3 text-left text-sm text-text-primary transition-colors hover:bg-subtle",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-inset",
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Folder
                      className="h-4 w-4 shrink-0 text-file-folder"
                      aria-hidden="true"
                    />
                    <span className="truncate font-medium">{folder.name}</span>
                  </span>
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-text-muted"
                    aria-hidden="true"
                  />
                </button>
              </li>
            ))}
          </ul>
        )}

        {hasNextPage && (
          <div className="border-t border-border-default p-2 text-center">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => fetchNextPage()}
              disabled={isFetchingNextPage}
              className="h-8 text-xs text-text-secondary hover:bg-subtle"
            >
              {isFetchingNextPage ? "Loading…" : "Load more folders"}
            </Button>
          </div>
        )}
      </div>

      {moveFileMutation.error && (
        <p role="alert" className="text-xs font-medium text-danger">
          {getApiErrorMessage(moveFileMutation.error, "Could not move file")}
        </p>
      )}

      <DialogFooter className="gap-2 sm:gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={moveFileMutation.isPending}
          className="h-10 rounded-md border-border-default bg-canvas text-sm font-medium text-text-primary shadow-none hover:bg-subtle"
        >
          Cancel
        </Button>
        <Button
          type="button"
          onClick={handleMoveHere}
          disabled={
            !browseDirId ||
            isSameAsCurrentLocation ||
            moveFileMutation.isPending
          }
          className="h-10 rounded-md bg-brand text-sm font-medium text-white shadow-none hover:bg-brand-hover"
        >
          {moveFileMutation.isPending && (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
          )}
          Move here
        </Button>
      </DialogFooter>
    </>
  );
}

export function MoveFileModal({ currentDirId }: MoveFileModalProps) {
  const activeModal = useUIStore((s) => s.activeModal);
  const closeModal = useUIStore((s) => s.closeModal);
  const isOpen = activeModal?.type === "move";

  const { data: rootDir, isLoading: rootLoading } = useDirectory(undefined);

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) closeModal();
      }}
    >
      <DialogContent className="rounded-xl border-border-default bg-canvas shadow-modal sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold text-text-primary">
            Move file
          </DialogTitle>
          <DialogDescription className="truncate text-xs text-text-secondary">
            {isOpen
              ? `Choose a destination for "${activeModal.currentName}".`
              : ""}
          </DialogDescription>
        </DialogHeader>

        {isOpen && rootLoading && (
          <div className="space-y-2 py-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-9 animate-pulse rounded-md bg-subtle"
              />
            ))}
          </div>
        )}

        {isOpen && rootDir && (
          <MoveFilePicker
            key={`${activeModal.fileId}-${rootDir._id}`}
            fileId={activeModal.fileId}
            currentFileDirId={activeModal.currentDirId}
            rootDirId={rootDir._id}
            currentDirId={currentDirId}
            onClose={closeModal}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}