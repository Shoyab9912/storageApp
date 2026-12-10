import { AlertTriangle, Loader2, Trash2 } from "lucide-react";
import { useState } from "react";
import { BinList } from "@/components/bin/BinList";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/hooks/useAuth";
import { useBinFiles, useBinMutations } from "@/hooks/useBin";
import type { BinFileItem } from "@/types/api";

type BinConfirmState =
  | { kind: "single"; file: BinFileItem }
  | { kind: "empty" }
  | null;

export function BinPage() {
  const { user } = useAuth();
  const [confirmState, setConfirmState] = useState<BinConfirmState>(null);

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useBinFiles();

  const { restoreFileMutation, permanentDeleteMutation, emptyBinMutation } =
    useBinMutations();

  const files: BinFileItem[] = data?.pages.flatMap((page) => page.files) ?? [];
  const isKnownEmpty = user?.binStorageInBytes === 0;
  const showSkeleton = isLoading && !isKnownEmpty;

  const isConfirmPending =
    permanentDeleteMutation.isPending || emptyBinMutation.isPending;

  const handleConfirmDelete = () => {
    if (!confirmState) return;

    if (confirmState.kind === "empty") {
      emptyBinMutation.mutate(undefined, {
        onSuccess: () => setConfirmState(null),
      });
      return;
    }

    permanentDeleteMutation.mutate(confirmState.file._id, {
      onSuccess: () => setConfirmState(null),
    });
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] leading-7 font-semibold text-text-primary">
            Bin
          </h1>
          <p className="mt-0.5 text-xs text-text-muted">
            Items in Bin count toward your storage quota and are permanently
            deleted after 30 days.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          disabled={files.length === 0 || emptyBinMutation.isPending}
          onClick={() => setConfirmState({ kind: "empty" })}
          className="h-9 rounded-md border-danger/30 bg-canvas px-3.5 text-xs font-medium text-danger shadow-none hover:bg-danger-tint hover:text-danger disabled:opacity-50"
        >
          <Trash2 className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
          Empty Bin
        </Button>
      </div>

      <BinList
        files={files}
        showSkeleton={showSkeleton}
        isError={isError}
        error={error}
        restoringFileId={
          restoreFileMutation.isPending
            ? (restoreFileMutation.variables ?? null)
            : null
        }
        onRetry={() => void refetch()}
        onRestore={(fileId) => restoreFileMutation.mutate(fileId)}
        onRequestDelete={(file) => setConfirmState({ kind: "single", file })}
      />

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

      <Dialog
        open={Boolean(confirmState)}
        onOpenChange={(open) => {
          if (!open && !isConfirmPending) setConfirmState(null);
        }}
      >
        <DialogContent className="rounded-xl border-border-default bg-canvas p-5 shadow-modal sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-danger-tint text-danger">
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              </div>
              <DialogTitle className="text-base font-semibold text-text-primary">
                {confirmState?.kind === "empty"
                  ? "Empty Bin permanently?"
                  : "Delete file forever?"}
              </DialogTitle>
            </div>
            <DialogDescription className="pt-2 text-xs leading-relaxed text-text-secondary">
              {confirmState?.kind === "empty"
                ? "All files in your Bin will be permanently deleted and cannot be recovered. Storage quota will be freed immediately."
                : confirmState?.kind === "single"
                  ? `"${confirmState.file.name}" will be permanently deleted and cannot be recovered.`
                  : ""}
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="mt-2 gap-2 sm:justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={isConfirmPending}
              onClick={() => setConfirmState(null)}
              className="h-9 rounded-md border-border-default bg-canvas px-3.5 text-xs font-medium text-text-primary shadow-none hover:bg-subtle"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={isConfirmPending}
              onClick={handleConfirmDelete}
              className="h-9 rounded-md bg-danger px-3.5 text-xs font-medium text-white shadow-none hover:bg-danger/90"
            >
              {isConfirmPending && (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              )}
              {confirmState?.kind === "empty" ? "Empty Bin" : "Delete forever"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}