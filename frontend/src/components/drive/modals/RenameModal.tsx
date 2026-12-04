import { Loader2 } from "lucide-react";
import { useState, type SubmitEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useDirectoryMutations } from "@/hooks/useDirectory";
import { useFileMutations } from "@/hooks/useFiles";
import { getApiErrorMessage } from "@/lib/queryClient";
import { useUIStore } from "@/stores/useUIStore";

interface RenameModalProps {
  currentDirId?: string;
}

interface RenameFormProps {
  resourceType: "file" | "directory";
  id: string;
  currentName: string;
  currentDirId?: string;
  onClose: () => void;
}

function RenameForm({
  resourceType,
  id,
  currentName,
  currentDirId,
  onClose,
}: RenameFormProps) {
  const [name, setName] = useState(currentName);
  const [validationError, setValidationError] = useState<string | null>(null);

  const { renameDirectoryMutation } = useDirectoryMutations(currentDirId);
  const { renameFileMutation } = useFileMutations(currentDirId);

  const isPending =
    renameDirectoryMutation.isPending || renameFileMutation.isPending;

  const activeError =
    resourceType === "directory"
      ? renameDirectoryMutation.error
      : renameFileMutation.error;

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmed = name.trim();
    if (!trimmed) {
      setValidationError("Name is required");
      return;
    }

    if (trimmed === currentName) {
      onClose();
      return;
    }

    setValidationError(null);

    if (resourceType === "directory") {
      renameDirectoryMutation.mutate(
        { dirId: id, newDirName: trimmed },
        { onSuccess: onClose },
      );
    } else {
      renameFileMutation.mutate(
        { fileId: id, newFilename: trimmed },
        { onSuccess: onClose },
      );
    }
  };

  const errorMessage =
    validationError ??
    (activeError
      ? getApiErrorMessage(activeError, "Could not rename item")
      : null);

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <label
          htmlFor="rename-item-input"
          className="text-xs font-medium text-text-secondary"
        >
          Name
        </label>
        <Input
          id="rename-item-input"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (validationError) setValidationError(null);
          }}
          autoFocus
          disabled={isPending}
          className="h-10 rounded-md border-border-default bg-canvas text-sm text-text-primary focus-visible:ring-2 focus-visible:ring-brand "
        />
        {errorMessage && (
          <p role="alert" className="text-xs font-medium text-danger">
            {errorMessage}
          </p>
        )}
      </div>

      <DialogFooter className="gap-2 sm:gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={isPending}
          className="h-10 rounded-md border-border-default bg-canvas text-sm font-medium text-text-primary shadow-none hover:bg-subtle"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isPending}
          className="h-10 rounded-md bg-brand text-sm font-medium text-white shadow-none hover:bg-brand-hover"
        >
          {isPending && (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
          )}
          Save
        </Button>
      </DialogFooter>
    </form>
  );
}

export function RenameModal({ currentDirId }: RenameModalProps) {
  const activeModal = useUIStore((s) => s.activeModal);
  const closeModal = useUIStore((s) => s.closeModal);
  const isOpen = activeModal?.type === "rename";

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
            Rename{" "}
            {isOpen && activeModal.resourceType === "directory"
              ? "folder"
              : "file"}
          </DialogTitle>
          <DialogDescription className="text-xs text-text-secondary">
            Enter a new name for this item.
          </DialogDescription>
        </DialogHeader>

        {isOpen && (
          <RenameForm
            key={activeModal.id}
            resourceType={activeModal.resourceType}
            id={activeModal.id}
            currentName={activeModal.currentName}
            currentDirId={currentDirId}
            onClose={closeModal}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}