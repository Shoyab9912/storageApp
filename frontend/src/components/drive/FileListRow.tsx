import { Folder, MoreVertical } from "lucide-react";
import { Link } from "react-router";
import { getFileIcon } from "@/components/drive/drive.types";
import {
  DirectoryMenuItems,
  FileMenuItems,
} from "@/components/drive/ItemActionMenu";
import { Button } from "@/components/ui/button";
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
import type { AccessLevel, DirectoryItem, FileItem } from "@/types/api";

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";

const ROW_CLASS =
  "group flex min-h-11 items-center justify-between gap-2 px-3 py-2 transition-colors hover:bg-subtle md:grid md:h-11 md:grid-cols-[minmax(0,1fr)_96px_40px] md:py-0 lg:grid-cols-[minmax(0,1fr)_96px_120px_40px]";

const TRIGGER_CLASS =
  "inline-flex h-8 w-8 items-center justify-center rounded-md text-text-muted hover:bg-canvas hover:text-text-primary md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100";

const MENU_CONTENT_CLASS =
  "w-44 rounded-lg border-border-default bg-canvas shadow-popover";

interface DirectoryListRowProps {
  dir: DirectoryItem;
  access: AccessLevel;
  currentDirId?: string;
}

export function DirectoryListRow({
  dir,
  access,
  currentDirId,
}: DirectoryListRowProps) {
  const hasActions = access === "owner" || access === "editor";

  return (
    <li>
      <ContextMenu>
        <ContextMenuTrigger>
          <div className={ROW_CLASS}>
            <Link
              to={`/drive/folder/${dir._id}`}
              className={cn(
                "flex min-w-0 flex-1 items-center gap-2.5 rounded-md py-0.5",
                FOCUS_RING,
              )}
            >
              <Folder
                className="h-4 w-4 shrink-0 text-file-folder"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-text-primary">
                  {dir.name}
                </p>
                <p className="text-xs text-text-muted tabular-nums md:hidden">
                  {dir.size > 0 ? formatBytes(dir.size) : "Folder"}
                </p>
              </div>
            </Link>

            <span className="hidden text-right text-xs text-text-muted tabular-nums md:block">
              {dir.size > 0 ? formatBytes(dir.size) : "—"}
            </span>

            <span className="hidden text-right text-xs text-text-muted tabular-nums lg:block">
              {formatDate(dir.updatedAt)}
            </span>

            <div className="flex justify-end">
              {hasActions && (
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
          </div>
        </ContextMenuTrigger>

        {hasActions && (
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
    </li>
  );
}

interface FileListRowProps {
  file: FileItem;
  access: AccessLevel;
  currentDirId?: string;
  onDownload: (file: FileItem) => void;
}

export function FileListRow({
  file,
  access,
  currentDirId,
  onDownload,
}: FileListRowProps) {
  const openModal = useUIStore((s) => s.openModal);
  const { Icon, className: iconClass } = getFileIcon(file.extension);

  return (
    <li>
      <ContextMenu>
        <ContextMenuTrigger>
          <div className={ROW_CLASS}>
            <Button
              type="button"
              variant="ghost"
              onClick={() =>
                openModal({
                  type: "preview",
                  fileId: file._id,
                  name: file.name,
                  extension: file.extension,
                })
              }
              className="h-auto min-w-0 flex-1 justify-start gap-2.5 rounded-md px-0 py-0.5 text-left font-normal hover:bg-transparent"
            >
              <Icon
                className={cn("h-4 w-4 shrink-0", iconClass)}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-text-primary">
                  {file.name}
                </p>
                <p className="text-xs text-text-muted tabular-nums md:hidden">
                  {formatBytes(file.size)}
                </p>
              </div>
            </Button>

            <span className="hidden text-right text-xs text-text-muted tabular-nums md:block">
              {formatBytes(file.size)}
            </span>

            <span className="hidden text-right text-xs text-text-muted tabular-nums lg:block">
              {formatDate(file.updatedAt)}
            </span>

            <div className="flex justify-end">
              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label={`More actions for ${file.name}`}
                  className={cn(TRIGGER_CLASS, FOCUS_RING)}
                >
                  <MoreVertical className="h-4 w-4" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className={MENU_CONTENT_CLASS}>
                  <FileMenuItems
                    variant="dropdown"
                    file={file}
                    access={access}
                    currentDirId={currentDirId}
                    onDownload={onDownload}
                  />
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </ContextMenuTrigger>

        <ContextMenuContent className={MENU_CONTENT_CLASS}>
          <FileMenuItems
            variant="context"
            file={file}
            access={access}
            currentDirId={currentDirId}
            onDownload={onDownload}
          />
        </ContextMenuContent>
      </ContextMenu>
    </li>
  );
}