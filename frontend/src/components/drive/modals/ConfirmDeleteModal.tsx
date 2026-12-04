import { AlertTriangle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useDirectoryMutations } from "@/hooks/useDirectory";
import { useFileMutations } from "@/hooks/useFiles";
import { useUIStore } from "@/stores/useUIStore";

interface ConfirmDeleteModalProps {
  currentDirId?: string;
}

export function ConfirmDeleteModal({ currentDirId }: ConfirmDeleteModalProps) {
  const activeModal = useUIStore((s) => s.activeModal);
  const closeModal = useUIStore((s) => s.closeModal);
  const isOpen = activeModal?.type === "confirmDelete";

  const { deleteDirectoryMutation } = useDirectoryMutations(currentDirId);
  const { softDeleteFileMutation } = useFileMutations(currentDirId);

  const isPending =
    deleteDirectoryMutation.isPending || softDeleteFileMutation.isPending;

  const isDirectory = isOpen && activeModal.resourceType === "directory";

  const handleOpenChange = (open: boolean) => {
    if (!open && !isPending) {
      closeModal();
    }
  };

  const handleConfirm = () => {
    if (!isOpen) return;

    if (activeModal.resourceType === "directory") {
      deleteDirectoryMutation.mutate(activeModal.id, {
        onSuccess: () => closeModal(),
      });
    } else {
      softDeleteFileMutation.mutate(activeModal.id, {
        onSuccess: () => closeModal(),
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="rounded-xl border-border-default bg-canvas shadow-modal sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-danger-tint text-danger">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            </span>
            <DialogTitle className="text-base font-semibold text-text-primary">
              {isDirectory ? "Delete folder permanently?" : "Move file to Bin?"}
            </DialogTitle>
          </div>
          <DialogDescription className="pt-1 text-xs leading-5 text-text-secondary">
            {isOpen && isDirectory
              ? `"${activeModal.name}" and all files and subfolders inside it will be permanently deleted. This action cannot be undone.`
              : isOpen
                ? `"${activeModal.name}" will be moved to Bin and can be restored within 30 days.`
                : ""}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={isPending}
            className="h-10 rounded-md border-border-default bg-canvas text-sm font-medium text-text-primary shadow-none hover:bg-subtle"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleConfirm}
            disabled={isPending}
            className="h-10 rounded-md bg-danger text-sm font-medium text-white shadow-none hover:bg-danger/90"
          >
            {isPending && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            {isDirectory ? "Delete permanently" : "Move to Bin"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}