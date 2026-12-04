import {
  Download,
  Eye,
  FolderInput,
  Pencil,
  Share2,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  ContextMenuItem,
  ContextMenuSeparator,
} from "@/components/ui/context-menu";
import {
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useFileMutations } from "@/hooks/useFiles";
import { useUIStore } from "@/stores/useUIStore";
import type { AccessLevel, DirectoryItem, FileItem } from "@/types/api";

interface DirectoryMenuItemsProps {
  variant: "dropdown" | "context";
  dir: DirectoryItem;
  access: AccessLevel;
  currentDirId?: string;
}

interface FileMenuItemsProps {
  variant: "dropdown" | "context";
  file: FileItem;
  access: AccessLevel;
  currentDirId?: string;
  onDownload: (file: FileItem) => void;
}

const ITEM_CLASS =
  "cursor-pointer rounded-md text-sm text-text-secondary focus:bg-subtle focus:text-text-primary";
const DANGER_CLASS =
  "cursor-pointer rounded-md text-sm text-danger focus:bg-danger-tint focus:text-danger";

export function DirectoryMenuItems({
  variant,
  dir,
  access,
  currentDirId,
}: DirectoryMenuItemsProps) {
  const Item = variant === "dropdown" ? DropdownMenuItem : ContextMenuItem;
  const Separator =
    variant === "dropdown" ? DropdownMenuSeparator : ContextMenuSeparator;

  const openModal = useUIStore((s) => s.openModal);
  const canEdit = access === "owner" || access === "editor";
  const isOwner = access === "owner";

  return (
    <>
      {canEdit && (
        <Item
          onClick={() =>
            openModal({
              type: "rename",
              resourceType: "directory",
              id: dir._id,
              currentName: dir.name,
            })
          }
          className={ITEM_CLASS}
        >
          <Pencil className="mr-2 h-4 w-4" aria-hidden="true" />
          <span>Rename</span>
        </Item>
      )}
      {isOwner && (
        <>
          <Item
            onClick={() =>
              openModal({
                type: "share",
                resourceType: "directory",
                id: dir._id,
                name: dir.name,
              })
            }
            className={ITEM_CLASS}
          >
            <Share2 className="mr-2 h-4 w-4" aria-hidden="true" />
            <span>Share</span>
          </Item>
          <Separator className="bg-border-default" />
          <Item
            onClick={() =>
              openModal({
                type: "confirmDelete",
                resourceType: "directory",
                id: dir._id,
                name: dir.name,
                parentDirId: currentDirId,
              })
            }
            className={DANGER_CLASS}
          >
            <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
            <span>Delete</span>
          </Item>
        </>
      )}
    </>
  );
}

export function FileMenuItems({
  variant,
  file,
  access,
  currentDirId,
  onDownload,
}: FileMenuItemsProps) {
  const Item = variant === "dropdown" ? DropdownMenuItem : ContextMenuItem;
  const Separator =
    variant === "dropdown" ? DropdownMenuSeparator : ContextMenuSeparator;

  const openModal = useUIStore((s) => s.openModal);
  const { softDeleteFileMutation } = useFileMutations(currentDirId);

  const canEdit = access === "owner" || access === "editor";
  const isOwner = access === "owner";

  const handleMoveToBin = () => {
    softDeleteFileMutation.mutate(file._id, {
      onSuccess: () => {
        toast.success(`Moved "${file.name}" to Bin — recoverable for 30 days`);
      },
    });
  };

  return (
    <>
      <Item
        onClick={() =>
          openModal({
            type: "preview",
            fileId: file._id,
            name: file.name,
            extension: file.extension,
          })
        }
        className={ITEM_CLASS}
      >
        <Eye className="mr-2 h-4 w-4" aria-hidden="true" />
        <span>Preview</span>
      </Item>
      <Item onClick={() => onDownload(file)} className={ITEM_CLASS}>
        <Download className="mr-2 h-4 w-4" aria-hidden="true" />
        <span>Download</span>
      </Item>
      {canEdit && (
        <Item
          onClick={() =>
            openModal({
              type: "rename",
              resourceType: "file",
              id: file._id,
              currentName: file.name,
              extension: file.extension,
            })
          }
          className={ITEM_CLASS}
        >
          <Pencil className="mr-2 h-4 w-4" aria-hidden="true" />
          <span>Rename</span>
        </Item>
      )}
      {isOwner && (
        <>
          <Item
            onClick={() =>
              openModal({
                type: "move",
                fileId: file._id,
                currentName: file.name,
                currentDirId: file.parentDirId || currentDirId || "",
              })
            }
            className={ITEM_CLASS}
          >
            <FolderInput className="mr-2 h-4 w-4" aria-hidden="true" />
            <span>Move</span>
          </Item>
          <Item
            onClick={() =>
              openModal({
                type: "share",
                resourceType: "file",
                id: file._id,
                name: file.name,
              })
            }
            className={ITEM_CLASS}
          >
            <Share2 className="mr-2 h-4 w-4" aria-hidden="true" />
            <span>Share</span>
          </Item>
          <Separator className="bg-border-default" />
          <Item
            onClick={handleMoveToBin}
            disabled={softDeleteFileMutation.isPending}
            className={DANGER_CLASS}
          >
            <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
            <span>Move to Bin</span>
          </Item>
        </>
      )}
    </>
  );
}