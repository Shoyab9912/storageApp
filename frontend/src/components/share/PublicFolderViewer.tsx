import {
  ArrowLeft,
  Download,
  Eye,
  FileText,
  Folder,
  Loader2,
} from "lucide-react";
import { useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { formatBytes, formatDate } from "@/lib/format";
import type { DirectoryItem, FileItem } from "@/types/api";

interface PublicFolderViewerProps {
  token: string;
  dirId?: string;
  directory?: DirectoryItem;
  childDirectories: DirectoryItem[];
  files: FileItem[];
  downloadingFileId: string | null;
  onPreviewFile: (file: FileItem) => void;
  onDownloadFile: (fileId: string) => void;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  onLoadMore: () => void;
}

export function PublicFolderViewer({
  token,
  dirId,
  directory,
  childDirectories,
  files,
  downloadingFileId,
  onPreviewFile,
  onDownloadFile,
  hasNextPage,
  isFetchingNextPage,
  onLoadMore,
}: PublicFolderViewerProps) {
  const navigate = useNavigate();
  const isEmpty = childDirectories.length === 0 && files.length === 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          {dirId && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => navigate(`/shares/${token}`)}
              aria-label="Back to shared folder root"
              className="h-8 w-8 shrink-0 rounded-md border-border-default bg-canvas shadow-none hover:bg-subtle"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Button>
          )}
          <h1 className="truncate text-[22px] leading-7 font-semibold text-text-primary">
            {directory?.name ?? "Shared folder"}
          </h1>
        </div>

        <span className="rounded-full bg-subtle px-2.5 py-0.5 text-[11px] font-semibold text-text-secondary">
          View only
        </span>
      </div>

      {isEmpty ? (
        <div className="rounded-xl border border-dashed border-border-default bg-canvas px-6 py-14 text-center">
          <Folder
            className="mx-auto h-8 w-8 text-text-muted"
            aria-hidden="true"
          />
          <p className="mt-3 text-sm font-semibold text-text-primary">
            This shared folder has no files
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-border-default bg-canvas">
          <ul className="divide-y divide-border-default">
            {childDirectories.map((folder) => (
              <li
                key={folder._id}
                className="flex items-center justify-between gap-3 px-4 py-2 transition-colors hover:bg-subtle/70"
              >
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() =>
                    navigate(`/shares/${token}/folder/${folder._id}`)
                  }
                  className="h-auto min-w-0 flex-1 justify-start gap-3 px-0 py-1 font-normal hover:bg-transparent"
                >
                  <Folder
                    className="h-4 w-4 shrink-0 text-file-folder"
                    aria-hidden="true"
                  />
                  <span className="truncate text-sm font-medium text-text-primary">
                    {folder.name}
                  </span>
                </Button>
                <span className="shrink-0 text-xs text-text-muted tabular-nums">
                  {formatDate(folder.updatedAt)}
                </span>
              </li>
            ))}

            {files.map((file) => {
              const isDownloading = downloadingFileId === file._id;

              return (
                <li
                  key={file._id}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 transition-colors hover:bg-subtle/70"
                >
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => onPreviewFile(file)}
                    className="h-auto min-w-0 flex-1 justify-start gap-3 px-0 py-0.5 text-left font-normal hover:bg-transparent"
                  >
                    <FileText
                      className="h-4 w-4 shrink-0 text-file-doc"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-text-primary">
                        {file.name}
                      </p>
                      <p className="text-xs text-text-muted tabular-nums">
                        {formatBytes(file.size)}
                      </p>
                    </div>
                  </Button>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => onPreviewFile(file)}
                      aria-label={`Preview ${file.name}`}
                      className="h-8 w-8 rounded-md text-text-secondary hover:bg-subtle hover:text-text-primary"
                    >
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      disabled={isDownloading}
                      onClick={() => onDownloadFile(file._id)}
                      className="h-8 rounded-md border-border-default bg-canvas px-3 text-xs font-medium text-text-primary shadow-none hover:bg-subtle"
                    >
                      {isDownloading ? (
                        <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Download
                          className="mr-1.5 h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                      )}
                      Download
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {hasNextPage && (
        <div className="flex justify-center pt-2">
          <Button
            type="button"
            variant="outline"
            disabled={isFetchingNextPage}
            onClick={onLoadMore}
            className="h-9 rounded-md border-border-default bg-canvas px-4 text-xs font-medium text-text-primary shadow-none hover:bg-subtle"
          >
            {isFetchingNextPage && (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            )}
            Load more
          </Button>
        </div>
      )}
    </div>
  );
}