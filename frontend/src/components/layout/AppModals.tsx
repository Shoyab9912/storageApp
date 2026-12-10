import { useParams } from "react-router";
import { ConfirmDeleteModal } from "@/components/drive/modals/ConfirmDeleteModal";
import { FilePreviewModal } from "@/components/drive/modals/FilePreviewModal";
import { MoveFileModal } from "@/components/drive/modals/MoveFileModal";
import { NewFolderModal } from "@/components/drive/modals/NewFolderModal";
import { RenameModal } from "@/components/drive/modals/RenameModal";
import { ShareModal } from "@/components/share/ShareModal";
import { useUIStore } from "@/stores/useUIStore";

export function AppModals() {
  const activeModal = useUIStore((s) => s.activeModal);
  const { dirId } = useParams<{ dirId?: string }>();

  if (!activeModal) return null;

  switch (activeModal.type) {
    case "newFolder":
      return <NewFolderModal />;
    case "rename":
      return <RenameModal currentDirId={dirId} />;
    case "move":
      return <MoveFileModal currentDirId={dirId} />;
    case "confirmDelete":
      return <ConfirmDeleteModal currentDirId={dirId} />;
    case "preview":
      return <FilePreviewModal currentDirId={dirId} />;
    case "share":
      return <ShareModal />;
  }
}