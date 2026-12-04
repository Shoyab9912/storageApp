import { Folder } from "lucide-react";
import { Button } from "@/components/ui/button";

interface EmptyFolderStateProps {
  canCreate?: boolean;
  onCreateFolder?: () => void;
}

export function EmptyFolderState({
  canCreate = true,
  onCreateFolder,
}: EmptyFolderStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border-default bg-canvas px-6 py-16 text-center shadow-none">
      <Folder className="h-8 w-8 text-file-folder" aria-hidden="true" />
      <p className="mt-3 text-sm font-semibold text-text-primary">
        This folder is empty
      </p>
      {canCreate && (
        <p className="mt-1 max-w-sm text-xs text-text-muted">
          Drop files here or click + New
        </p>
      )}
      {canCreate && onCreateFolder && (
        <Button
          type="button"
          onClick={onCreateFolder}
          className="mt-4 h-10 rounded-md bg-brand px-4 text-sm font-medium text-white shadow-none hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
        >
          New folder
        </Button>
      )}
    </div>
  );
}