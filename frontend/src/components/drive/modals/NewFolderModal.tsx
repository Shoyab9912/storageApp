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
import { getApiErrorMessage } from "@/lib/queryClient";
import { useUIStore } from "@/stores/useUIStore";

interface NewFolderModalProps {
  currentDirId?: string;
}

export function NewFolderModal({ currentDirId }: NewFolderModalProps) {
  const activeModal = useUIStore((s) => s.activeModal);
  const closeModal = useUIStore((s) => s.closeModal);
  const isOpen = activeModal?.type === "newFolder";
  const parentDirId = isOpen ? (activeModal.parentDirId ?? currentDirId) : undefined;

  const [name, setName] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const { createDirectoryMutation } = useDirectoryMutations(currentDirId);

  const handleOpenChange = (open: boolean) => {
    if (!open && !createDirectoryMutation.isPending) {
      setName("");
      setValidationError(null);
      createDirectoryMutation.reset();
      closeModal();
    }
  };

 const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = name.trim();

    if (!trimmed) {
      setValidationError("Folder name is required");
      return;
    }

    setValidationError(null);
    createDirectoryMutation.mutate(
      { name: trimmed, parentDirId },
      {
        onSuccess: () => {
          setName("");
          closeModal();
        },
      },
    );
  };

  const errorMessage =
    validationError ??
    (createDirectoryMutation.error
      ? getApiErrorMessage(createDirectoryMutation.error, "Could not create folder")
      : null);

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="rounded-xl border-border-default bg-canvas shadow-modal sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold text-text-primary">
            New folder
          </DialogTitle>
          <DialogDescription className="text-xs text-text-secondary">
            Create a folder in the current directory.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="new-folder-name"
              className="text-xs font-medium text-text-secondary"
            >
              Folder name
            </label>
            <Input
              id="new-folder-name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (validationError) setValidationError(null);
              }}
              placeholder="Untitled folder"
              autoFocus
              disabled={createDirectoryMutation.isPending}
              className="h-10 rounded-md border-border-default bg-canvas text-sm text-text-primary "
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
              onClick={() => handleOpenChange(false)}
              disabled={createDirectoryMutation.isPending}
              className="h-10 rounded-md border-border-default bg-canvas text-sm font-medium text-text-primary shadow-none hover:bg-subtle"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createDirectoryMutation.isPending}
              className="h-10 rounded-md bg-brand text-sm font-medium text-white shadow-none hover:bg-brand-hover"
            >
              {createDirectoryMutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              Create
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}