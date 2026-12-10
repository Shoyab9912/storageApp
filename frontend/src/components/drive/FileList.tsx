import { ListSkeleton } from "@/components/common/ListSkeleton";
import type { ExplorerViewProps } from "@/components/drive/drive.types";
import { EmptyFolderState } from "@/components/drive/EmptyFolderState";
import {
  DirectoryListRow,
  FileListRow,
} from "@/components/drive/FileListRow";

export function FileList({
  directories,
  files,
  currentDirId,
  access = "owner",
  isLoading = false,
  canCreate = true,
  onCreateFolder,
  onDownloadFile,
}: ExplorerViewProps) {
  if (isLoading) {
    return <ListSkeleton rows={6} label="Loading items list" />;
  }

  if (directories.length === 0 && files.length === 0) {
    return (
      <EmptyFolderState canCreate={canCreate} onCreateFolder={onCreateFolder} />
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-border-default bg-canvas shadow-none">
      <div className="hidden items-center border-b border-border-default bg-subtle/60 px-3 py-2 text-xs font-medium text-text-secondary md:grid md:grid-cols-[minmax(0,1fr)_96px_40px] lg:grid-cols-[minmax(0,1fr)_96px_120px_40px]">
        <span>Name</span>
        <span className="text-right">Size</span>
        <span className="hidden text-right lg:block">Modified</span>
        <span className="sr-only">Actions</span>
      </div>

      <ul className="divide-y divide-border-default">
        {directories.map((dir) => (
          <DirectoryListRow
            key={dir._id}
            dir={dir}
            access={access}
            currentDirId={currentDirId}
          />
        ))}

        {files.map((file) => (
          <FileListRow
            key={file._id}
            file={file}
            access={access}
            currentDirId={currentDirId}
            onDownload={onDownloadFile}
          />
        ))}
      </ul>
    </div>
  );
}