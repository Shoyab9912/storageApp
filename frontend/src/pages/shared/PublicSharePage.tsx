import { Download, HardDrive, Link2, Loader2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link, useParams } from "react-router";
import { isPublicShareFile } from "@/api/share.api";
import { PublicShareContentSkeleton } from "@/components/common/RouteFallbacks";
import { PublicFileViewer } from "@/components/share/PublicFileViewer";
import { PublicFolderViewer } from "@/components/share/PublicFolderViewer";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  usePublicDirectory,
  usePublicNestedFile,
  usePublicShare,
  usePublicShareDownloads,
} from "@/hooks/useShares";
import { getApiErrorMessage } from "@/lib/queryClient";
import type {
  FileItem,
  PublicShareDirectoryResponse,
  PublicShareResponse,
} from "@/types/api";

function isPublicShareDirectory(
  page: PublicShareResponse,
): page is PublicShareDirectoryResponse {
  return !isPublicShareFile(page);
}

function PublicShareLayout({
  downloadButton,
  children,
}: {
  downloadButton?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-shell">
      <div className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-border-default bg-canvas px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand text-white">
            <HardDrive className="h-4 w-4" aria-hidden="true" />
          </div>
          <span className="text-sm font-semibold text-text-primary">
            CloudDrive
          </span>
          <span className="hidden items-center gap-1 rounded-full bg-subtle px-2.5 py-0.5 text-[11px] font-semibold text-text-secondary sm:inline-flex">
            <Link2 className="h-3 w-3" aria-hidden="true" />
            Shared via link
          </span>
        </div>

        <div className="flex items-center gap-2">
          {downloadButton}
          <Link
            to="/login"
            className="inline-flex h-9 items-center rounded-md border border-border-default bg-canvas px-3 text-xs font-medium text-text-primary transition-colors hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
          >
            Sign in
          </Link>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col p-4 sm:p-6">
        {children}
      </div>
    </div>
  );
}

function PublicShareErrorCard({ error }: { error?: unknown }) {
  return (
    <div className="m-auto max-w-md rounded-xl border border-border-default bg-canvas p-8 text-center">
      <Link2 className="mx-auto h-8 w-8 text-text-muted" aria-hidden="true" />
      <h1 className="mt-3 text-base font-semibold text-text-primary">
        This link has expired or been revoked
      </h1>
      <p className="mt-1.5 text-xs text-text-muted">
        {getApiErrorMessage(
          error,
          "Ask the owner to generate a new share link.",
        )}
      </p>
      <Link
        to="/login"
        className="mt-5 inline-flex h-9 items-center rounded-md bg-brand px-4 text-xs font-medium text-white transition-colors hover:bg-brand-hover"
      >
        Go to CloudDrive
      </Link>
    </div>
  );
}

function PublicNestedPreviewDialog({
  token,
  file,
  isDownloading,
  onDownload,
  onClose,
}: {
  token: string;
  file: FileItem | null;
  isDownloading: boolean;
  onDownload: (fileId: string) => void;
  onClose: () => void;
}) {
  const { data, isLoading, isError, error } = usePublicNestedFile(
    token,
    file?._id ?? null,
  );

  return (
    <Dialog open={Boolean(file)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl border-border-default bg-canvas p-4 sm:p-6">
        <DialogHeader className="sr-only">
          <DialogTitle>{file?.name ?? "File preview"}</DialogTitle>
        </DialogHeader>

        {isLoading && (
          <div
            role="status"
            aria-label="Loading file preview"
            className="space-y-4"
          >
            <div className="h-5 w-48 animate-pulse rounded bg-subtle" />
            <div className="h-80 w-full animate-pulse rounded-lg bg-subtle" />
          </div>
        )}

        {isError && (
          <div className="py-10 text-center">
            <p className="text-sm font-medium text-text-primary">
              Could not load preview
            </p>
            <p className="mt-1 text-xs text-text-muted">
              {getApiErrorMessage(error, "Try downloading the file instead.")}
            </p>
            {file && (
              <Button
                type="button"
                variant="outline"
                disabled={isDownloading}
                onClick={() => onDownload(file._id)}
                className="mt-4 h-9 rounded-md border-border-default bg-canvas px-4 text-xs font-medium text-text-primary shadow-none hover:bg-subtle"
              >
                <Download className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                Download
              </Button>
            )}
          </div>
        )}

        {data && (
          <PublicFileViewer
            file={data.file}
            url={data.url}
            isDownloading={isDownloading}
            onDownload={() => onDownload(data.file._id)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function PublicRootShare({ token }: { token: string }) {
  const [previewFile, setPreviewFile] = useState<FileItem | null>(null);

  const {
    data,
    isLoading,
    isError,
    error,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = usePublicShare(token);

  const { downloadRootFileMutation, downloadNestedFileMutation } =
    usePublicShareDownloads(token);

  if (isLoading) {
    return (
      <PublicShareLayout>
        <PublicShareContentSkeleton />
      </PublicShareLayout>
    );
  }

  if (isError || !data) {
    return (
      <PublicShareLayout>
        <PublicShareErrorCard error={error} />
      </PublicShareLayout>
    );
  }

  const firstPage = data.pages[0];

  if (firstPage && isPublicShareFile(firstPage)) {
    const downloadButton = (
      <Button
        type="button"
        disabled={downloadRootFileMutation.isPending}
        onClick={() => downloadRootFileMutation.mutate()}
        className="h-9 rounded-md bg-brand px-3.5 text-xs font-medium text-white shadow-none hover:bg-brand-hover"
      >
        {downloadRootFileMutation.isPending ? (
          <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
        ) : (
          <Download className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
        )}
        Download
      </Button>
    );

    return (
      <PublicShareLayout downloadButton={downloadButton}>
        <PublicFileViewer
          file={firstPage.file}
          url={firstPage.url}
          isDownloading={downloadRootFileMutation.isPending}
          onDownload={() => downloadRootFileMutation.mutate()}
        />
      </PublicShareLayout>
    );
  }

  const folderPages = data.pages.filter(isPublicShareDirectory);
  const rootFolder = folderPages[0];
  const allFiles = folderPages.flatMap((page) => page.files);
  const downloadingFileId = downloadNestedFileMutation.isPending
    ? (downloadNestedFileMutation.variables ?? null)
    : null;

  return (
    <PublicShareLayout>
      <PublicFolderViewer
        token={token}
        directory={rootFolder?.directory}
        childDirectories={rootFolder?.directories ?? []}
        files={allFiles}
        downloadingFileId={downloadingFileId}
        onPreviewFile={setPreviewFile}
        onDownloadFile={(fileId) => downloadNestedFileMutation.mutate(fileId)}
        hasNextPage={Boolean(hasNextPage)}
        isFetchingNextPage={isFetchingNextPage}
        onLoadMore={() => void fetchNextPage()}
      />

      <PublicNestedPreviewDialog
        token={token}
        file={previewFile}
        isDownloading={
          Boolean(previewFile) && downloadingFileId === previewFile?._id
        }
        onDownload={(fileId) => downloadNestedFileMutation.mutate(fileId)}
        onClose={() => setPreviewFile(null)}
      />
    </PublicShareLayout>
  );
}

function PublicNestedFolder({
  token,
  dirId,
}: {
  token: string;
  dirId: string;
}) {
  const [previewFile, setPreviewFile] = useState<FileItem | null>(null);

  const {
    data,
    isLoading,
    isError,
    error,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = usePublicDirectory(token, dirId);

  const { downloadNestedFileMutation } = usePublicShareDownloads(token);

  if (isLoading) {
    return (
      <PublicShareLayout>
        <PublicShareContentSkeleton />
      </PublicShareLayout>
    );
  }

  if (isError || !data) {
    return (
      <PublicShareLayout>
        <PublicShareErrorCard error={error} />
      </PublicShareLayout>
    );
  }

  const currentFolder = data.pages[0];
  const allFiles = data.pages.flatMap((page) => page.files);
  const downloadingFileId = downloadNestedFileMutation.isPending
    ? (downloadNestedFileMutation.variables ?? null)
    : null;

  return (
    <PublicShareLayout>
      <PublicFolderViewer
        token={token}
        dirId={dirId}
        directory={currentFolder?.directory}
        childDirectories={currentFolder?.directories ?? []}
        files={allFiles}
        downloadingFileId={downloadingFileId}
        onPreviewFile={setPreviewFile}
        onDownloadFile={(fileId) => downloadNestedFileMutation.mutate(fileId)}
        hasNextPage={Boolean(hasNextPage)}
        isFetchingNextPage={isFetchingNextPage}
        onLoadMore={() => void fetchNextPage()}
      />

      <PublicNestedPreviewDialog
        token={token}
        file={previewFile}
        isDownloading={
          Boolean(previewFile) && downloadingFileId === previewFile?._id
        }
        onDownload={(fileId) => downloadNestedFileMutation.mutate(fileId)}
        onClose={() => setPreviewFile(null)}
      />
    </PublicShareLayout>
  );
}

export function PublicSharePage() {
  const { token, dirId } = useParams<{ token: string; dirId?: string }>();

  if (!token) {
    return (
      <PublicShareLayout>
        <PublicShareErrorCard />
      </PublicShareLayout>
    );
  }

  if (dirId) {
    return <PublicNestedFolder token={token} dirId={dirId} />;
  }

  return <PublicRootShare token={token} />;
}