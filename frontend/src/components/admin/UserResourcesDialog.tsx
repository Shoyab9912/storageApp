import { FileText, Folder, Loader2 } from "lucide-react";
import { useState } from "react";
import type { AdminUser } from "@/api/admin.api";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAdminUserDirectories, useAdminUserFiles } from "@/hooks/useAdmin";
import { formatBytes, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

interface UserResourcesDialogProps {
  user: AdminUser | null;
  onClose: () => void;
}

type ResourceTab = "files" | "directories";
const PAGE_LIMIT = 20;

export function UserResourcesDialog({
  user,
  onClose,
}: UserResourcesDialogProps) {
  const [tab, setTab] = useState<ResourceTab>("files");
  const [filesPage, setFilesPage] = useState(1);
  const [dirsPage, setDirsPage] = useState(1);

  const open = Boolean(user);
  const userId = user?.id ?? null;

  const { data: filesData, isLoading: filesLoading } = useAdminUserFiles(
    userId,
    filesPage,
    open && tab === "files",
    PAGE_LIMIT,
  );

  const { data: dirsData, isLoading: dirsLoading } = useAdminUserDirectories(
    userId,
    dirsPage,
    open && tab === "directories",
    PAGE_LIMIT,
  );

  const files = filesData?.files ?? [];
  const directories = dirsData?.directories ?? [];
  const isLoading = tab === "files" ? filesLoading : dirsLoading;
  const currentPage = tab === "files" ? filesPage : dirsPage;
  const currentCount = tab === "files" ? files.length : directories.length;

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setTab("files");
      setFilesPage(1);
      setDirsPage(1);
      onClose();
    }
  };

  const handlePrevious = () => {
    if (tab === "files") {
      setFilesPage((p) => Math.max(1, p - 1));
    } else {
      setDirsPage((p) => Math.max(1, p - 1));
    }
  };

  const handleNext = () => {
    if (tab === "files") {
      setFilesPage((p) => p + 1);
    } else {
      setDirsPage((p) => p + 1);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="flex max-h-[80vh] flex-col rounded-xl border border-border-default bg-canvas sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold text-text-primary">
            {user?.name ?? "User"}&rsquo;s Storage
          </DialogTitle>
          <DialogDescription className="text-xs text-text-muted">
            {user?.email}
          </DialogDescription>
        </DialogHeader>

        <div className="inline-flex w-fit rounded-lg border border-border-default bg-subtle/70 p-0.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setTab("files")}
            className={cn(
              "h-7 gap-1.5 rounded-md px-3 text-xs font-medium",
              tab === "files"
                ? "bg-canvas text-text-primary shadow-none"
                : "text-text-muted hover:text-text-primary",
            )}
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            Files
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setTab("directories")}
            className={cn(
              "h-7 gap-1.5 rounded-md px-3 text-xs font-medium",
              tab === "directories"
                ? "bg-canvas text-text-primary shadow-none"
                : "text-text-muted hover:text-text-primary",
            )}
          >
            <Folder className="h-3.5 w-3.5" aria-hidden="true" />
            Directories
          </Button>
        </div>

        <div className="min-h-60 flex-1 overflow-y-auto rounded-lg border border-border-default">
          {isLoading && (
            <div className="flex h-48 items-center justify-center text-text-muted">
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
            </div>
          )}

          {!isLoading && tab === "files" && files.length === 0 && (
            <p className="py-12 text-center text-xs text-text-muted">
              No files found on this page.
            </p>
          )}

          {!isLoading && tab === "directories" && directories.length === 0 && (
            <p className="py-12 text-center text-xs text-text-muted">
              No directories found on this page.
            </p>
          )}

          {!isLoading && tab === "files" && files.length > 0 && (
            <div className="divide-y divide-border-default">
              {files.map((file) => (
                <div
                  key={file._id}
                  className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <FileText
                      className="h-4 w-4 shrink-0 text-file-other"
                      aria-hidden="true"
                    />
                    <span className="truncate font-medium text-text-primary">
                      {file.name}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-4 text-xs text-text-muted tabular-nums">
                    <span className="font-mono">{formatBytes(file.size)}</span>
                    <span className="hidden sm:inline">
                      {formatDate(file.createdAt)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {!isLoading && tab === "directories" && directories.length > 0 && (
            <div className="divide-y divide-border-default">
              {directories.map((dir) => (
                <div
                  key={dir._id}
                  className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Folder
                      className="h-4 w-4 shrink-0 text-file-folder"
                      aria-hidden="true"
                    />
                    <span className="truncate font-medium text-text-primary">
                      {dir.name}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-4 text-xs text-text-muted tabular-nums">
                    <span className="font-mono">{formatBytes(dir.size)}</span>
                    <span className="hidden sm:inline">
                      {formatDate(dir.createdAt)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between pt-1">
          <span className="text-xs text-text-muted tabular-nums">
            Page {currentPage}
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={currentPage <= 1 || isLoading}
              onClick={handlePrevious}
              className="h-8 text-xs"
            >
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={currentCount < PAGE_LIMIT || isLoading}
              onClick={handleNext}
              className="h-8 text-xs"
            >
              Next
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}