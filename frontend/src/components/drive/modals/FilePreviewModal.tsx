import { Download, ExternalLink, FileText, Loader2 } from "lucide-react";
import { ErrorState } from "@/components/common/ErrorState";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useFileMutations, useFilePreview } from "@/hooks/useFiles";
import { getApiErrorMessage } from "@/lib/queryClient";
import { useUIStore } from "@/stores/useUIStore";

type PreviewKind = "image" | "pdf" | "video" | "audio" | "unsupported";

function getPreviewKind(extension: string): PreviewKind {
  const ext = extension.toLowerCase().replace(/^\./, "");
  if (["png", "jpg", "jpeg", "gif", "webp", "svg", "avif"].includes(ext)) {
    return "image";
  }
  if (ext === "pdf") return "pdf";
  if (["mp4", "webm", "mov", "ogg"].includes(ext)) return "video";
  if (["mp3", "wav", "m4a", "flac", "aac"].includes(ext)) return "audio";
  return "unsupported";
}

interface FilePreviewBodyProps {
  fileName: string;
  extension: string;
  url?: string;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  isDownloading: boolean;
  onRetry: () => void;
  onDownload: () => void;
}

function FilePreviewBody({
  fileName,
  extension,
  url,
  isLoading,
  isError,
  error,
  isDownloading,
  onRetry,
  onDownload,
}: FilePreviewBodyProps) {
  if (isLoading) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-2 text-text-muted">
        <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
        <span className="text-xs">Loading preview…</span>
      </div>
    );
  }

  if (isError || !url) {
    return (
      <ErrorState
        message={getApiErrorMessage(error, "Could not load file")}
        onRetry={onRetry}
      />
    );
  }

  const kind = getPreviewKind(extension);

  if (kind === "image") {
    return (
      <img
        src={url}
        alt={fileName}
        className="max-h-[70vh] w-auto max-w-full rounded-lg object-contain"
      />
    );
  }

  if (kind === "video") {
    return (
      <video
        src={url}
        controls
        className="aspect-video w-full max-w-3xl rounded-lg bg-black"
      />
    );
  }

  if (kind === "audio") {
    return <audio src={url} controls className="w-full max-w-md" />;
  }

  if (kind === "pdf") {
    return (
      <div className="max-w-sm py-8 text-center">
        <FileText
          className="mx-auto h-9 w-9 text-file-doc"
          aria-hidden="true"
        />
        <p className="mt-3 text-sm font-semibold text-text-primary">
          PDF Document
        </p>
        <p className="mt-1 text-xs text-text-muted">
          Open in your browser&apos;s native PDF viewer or download a copy.
        </p>
        <div className="mt-4 flex items-center justify-center gap-2">
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center rounded-md border border-border-default bg-canvas px-3.5 text-xs font-medium text-text-primary transition-colors hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
          >
            <ExternalLink className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Open PDF
          </a>
          <Button
            type="button"
            disabled={isDownloading}
            onClick={onDownload}
            className="h-9 rounded-md bg-brand px-3.5 text-xs font-medium text-white shadow-none hover:bg-brand-hover"
          >
            <Download className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Download
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-sm py-8 text-center">
      <FileText
        className="mx-auto h-9 w-9 text-file-other"
        aria-hidden="true"
      />
      <p className="mt-3 text-sm font-semibold text-text-primary">
        Preview not available
      </p>
      <p className="mt-1 text-xs text-text-muted">
        Download this file to view it on your device.
      </p>
      <Button
        type="button"
        disabled={isDownloading}
        onClick={onDownload}
        className="mt-4 h-9 rounded-md bg-brand px-3.5 text-xs font-medium text-white shadow-none hover:bg-brand-hover"
      >
        <Download className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
        Download file
      </Button>
    </div>
  );
}

interface FilePreviewModalProps {
  currentDirId?: string;
}

export function FilePreviewModal({ currentDirId }: FilePreviewModalProps) {
  const activeModal = useUIStore((s) => s.activeModal);
  const closeModal = useUIStore((s) => s.closeModal);
  const { downloadFileMutation } = useFileMutations(currentDirId);

  const isOpen = activeModal?.type === "preview";
  const fileId = isOpen ? activeModal.fileId : null;
  const fileName = isOpen ? activeModal.name : "";
  const extension = isOpen ? activeModal.extension : "";

  const previewQuery = useFilePreview(fileId);

  const handleDownload = () => {
    if (!fileId) return;
    downloadFileMutation.mutate(fileId);
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) closeModal();
      }}
    >
      <DialogContent className="rounded-xl border-border-default bg-canvas p-0 shadow-modal sm:max-w-3xl">
        {isOpen && (
          <>
            <DialogHeader className="flex-row items-center justify-between gap-3 border-b border-border-default px-5 py-3.5 pr-12">
              <div className="min-w-0">
                <DialogTitle className="truncate text-sm font-semibold text-text-primary">
                  {fileName}
                </DialogTitle>
                <DialogDescription className="sr-only">
                  File preview and download options
                </DialogDescription>
              </div>

              <Button
                type="button"
                variant="outline"
                disabled={downloadFileMutation.isPending}
                onClick={handleDownload}
                className="h-8 shrink-0 rounded-md border-border-default bg-canvas px-3 text-xs font-medium text-text-primary shadow-none hover:bg-subtle"
              >
                {downloadFileMutation.isPending ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download
                    className="mr-1.5 h-3.5 w-3.5"
                    aria-hidden="true"
                  />
                )}
                Download
              </Button>
            </DialogHeader>

            <div className="flex min-h-[280px] items-center justify-center bg-shell p-4">
              <FilePreviewBody
                fileName={fileName}
                extension={extension}
                url={previewQuery.data?.url}
                isLoading={previewQuery.isLoading}
                isError={previewQuery.isError}
                error={previewQuery.error}
                isDownloading={downloadFileMutation.isPending}
                onRetry={() => void previewQuery.refetch()}
                onDownload={handleDownload}
              />
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}