import { Folder, MoreVertical } from "lucide-react";
import { Link } from "react-router";
import {
  getFileIcon,
  type ExplorerViewProps,
} from "@/components/drive/drive.types";
import { EmptyFolderState } from "@/components/drive/EmptyFolderState";
import {
  DirectoryMenuItems,
  FileMenuItems,
} from "@/components/drive/ItemActionMenu";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatBytes, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/stores/useUIStore";

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";

const TRIGGER_CLASS =
  "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-text-muted hover:bg-canvas hover:text-text-primary md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100";

const MENU_CONTENT_CLASS =
  "w-44 rounded-lg border-border-default bg-canvas shadow-popover";

export function FileGrid({
  directories,
  files,
  currentDirId,
  access = "owner",
  isLoading = false,
  canCreate = true,
  onCreateFolder,
  onDownloadFile,
}: ExplorerViewProps) {
  const openModal = useUIStore((s) => s.openModal);
  const hasDirActions = access === "owner" || access === "editor";

  if (isLoading) {
    return (
      <div
        aria-label="Loading folders and files"
        className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-[repeat(auto-fill,minmax(200px,1fr))]"
      >
        {Array.from({ length: 8 }).map((_, index) => (
          <div
            key={index}
            className="rounded-lg border border-border-default bg-canvas p-3 shadow-none"
          >
            <div className="h-5 w-5 animate-pulse rounded bg-subtle" />
            <div className="mt-3 h-4 w-3/4 animate-pulse rounded bg-subtle" />
            <div className="mt-2 h-3 w-1/2 animate-pulse rounded bg-subtle" />
          </div>
        ))}
      </div>
    );
  }

  if (directories.length === 0 && files.length === 0) {
    return (
      <EmptyFolderState canCreate={canCreate} onCreateFolder={onCreateFolder} />
    );
  }

  return (
    <div className="space-y-6">
      {directories.length > 0 && (
        <section aria-label="Folders" className="space-y-3">
          <h2 className="text-base leading-6 font-semibold text-text-primary">
            Folders
          </h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-[repeat(auto-fill,minmax(200px,1fr))]">
            {directories.map((dir) => (
              <ContextMenu key={dir._id}>
                <ContextMenuTrigger>
                  <div className="group flex items-center justify-between gap-2 rounded-lg border border-border-default bg-canvas p-3 shadow-none transition-colors hover:bg-subtle">
                    <Link
                      to={`/drive/folder/${dir._id}`}
                      className={cn(
                        "flex min-w-0 flex-1 items-center gap-2.5 rounded-md",
                        FOCUS_RING,
                      )}
                    >
                      <Folder
                        className="h-5 w-5 shrink-0 text-file-folder"
                        aria-hidden="true"
                      />
                      <span className="truncate text-sm font-medium text-text-primary">
                        {dir.name}
                      </span>
                    </Link>

                    {hasDirActions && (
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          aria-label={`More actions for ${dir.name}`}
                          className={cn(TRIGGER_CLASS, FOCUS_RING)}
                        >
                          <MoreVertical className="h-4 w-4" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="end"
                          className={MENU_CONTENT_CLASS}
                        >
                          <DirectoryMenuItems
                            variant="dropdown"
                            dir={dir}
                            access={access}
                            currentDirId={currentDirId}
                          />
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>
                </ContextMenuTrigger>

                {hasDirActions && (
                  <ContextMenuContent className={MENU_CONTENT_CLASS}>
                    <DirectoryMenuItems
                      variant="context"
                      dir={dir}
                      access={access}
                      currentDirId={currentDirId}
                    />
                  </ContextMenuContent>
                )}
              </ContextMenu>
            ))}
          </div>
        </section>
      )}

      {files.length > 0 && (
        <section aria-label="Files" className="space-y-3">
          <h2 className="text-base leading-6 font-semibold text-text-primary">
            Files
          </h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-[repeat(auto-fill,minmax(200px,1fr))]">
            {files.map((file) => {
              const { Icon, className: iconClass } = getFileIcon(file.extension);

              return (
                <ContextMenu key={file._id}>
                  <ContextMenuTrigger>
                    <div className="group flex flex-col justify-between rounded-lg border border-border-default bg-canvas p-3 shadow-none transition-colors hover:bg-subtle">
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            openModal({
                              type: "preview",
                              fileId: file._id,
                              name: file.name,
                              extension: file.extension,
                            })
                          }
                          className={cn(
                            "flex min-w-0 flex-1 items-center gap-2 rounded-md text-left",
                            FOCUS_RING,
                          )}
                        >
                          <Icon
                            className={cn("h-5 w-5 shrink-0", iconClass)}
                            aria-hidden="true"
                          />
                          <span className="truncate text-sm font-medium text-text-primary">
                            {file.name}
                          </span>
                        </button>

                        <DropdownMenu>
                          <DropdownMenuTrigger
                            aria-label={`More actions for ${file.name}`}
                            className={cn(TRIGGER_CLASS, FOCUS_RING)}
                          >
                            <MoreVertical className="h-4 w-4" />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align="end"
                            className={MENU_CONTENT_CLASS}
                          >
                            <FileMenuItems
                              variant="dropdown"
                              file={file}
                              access={access}
                              currentDirId={currentDirId}
                              onDownload={onDownloadFile}
                            />
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2 text-xs text-text-muted tabular-nums">
                        <span>{formatBytes(file.size)}</span>
                        <span className="truncate">
                          {formatDate(file.updatedAt)}
                        </span>
                      </div>
                    </div>
                  </ContextMenuTrigger>

                  <ContextMenuContent className={MENU_CONTENT_CLASS}>
                    <FileMenuItems
                      variant="context"
                      file={file}
                      access={access}
                      currentDirId={currentDirId}
                      onDownload={onDownloadFile}
                    />
                  </ContextMenuContent>
                </ContextMenu>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}