import {
  FileAudio,
  FileCode,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideo,
} from "lucide-react";
import type { AccessLevel, DirectoryItem, FileItem } from "@/types/api";

export interface ExplorerViewProps {
  directories: DirectoryItem[];
  files: FileItem[];
  currentDirId?: string;
  access?: AccessLevel;
  isLoading?: boolean;
  canCreate?: boolean;
  onCreateFolder?: () => void;
  onDownloadFile: (file: FileItem) => void;
}

export function getFileIcon(extension: string) {
  const ext = extension.toLowerCase().replace(/^\./, "");

  if (["png", "jpg", "jpeg", "gif", "webp", "svg", "avif"].includes(ext)) {
    return { Icon: FileImage, className: "text-file-image" };
  }
  if (["mp4", "webm", "mov", "avi", "mkv"].includes(ext)) {
    return { Icon: FileVideo, className: "text-file-video" };
  }
  if (["mp3", "wav", "ogg", "m4a", "flac"].includes(ext)) {
    return { Icon: FileAudio, className: "text-file-audio" };
  }
  if (["pdf", "doc", "docx", "txt", "md", "rtf"].includes(ext)) {
    return { Icon: FileText, className: "text-file-doc" };
  }
  if (["xls", "xlsx", "csv"].includes(ext)) {
    return { Icon: FileSpreadsheet, className: "text-file-doc" };
  }
  if (
    ["js", "ts", "tsx", "jsx", "json", "html", "css", "py", "sql"].includes(ext)
  ) {
    return { Icon: FileCode, className: "text-file-other" };
  }
  return { Icon: FileText, className: "text-file-other" };
}