import { useQuery } from "@tanstack/react-query";
import { Download, ExternalLink, FileText, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import axios from "axios"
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

type PreviewKind = "image" | "pdf" | "video" | "audio" | "text" | "unsupported";

const TEXT_EXTENSIONS = new Set([
  "md",
  "markdown",
  "txt",
  "json",
  "csv",
  "xml",
  "yaml",
  "yml",
  "log",
  "js",
  "jsx",
  "ts",
  "tsx",
  "html",
  "css",
  "py",
  "sql",
  "sh",
]);

function getPreviewKind(extension: string): PreviewKind {
  const ext = extension.toLowerCase().replace(/^\./, "");

  if (["png", "jpg", "jpeg", "gif", "webp", "svg", "avif"].includes(ext)) {
    return "image";
  }
  if (ext === "pdf") {
    return "pdf";
  }
  if (["mp4", "webm", "mov", "ogg"].includes(ext)) {
    return "video";
  }
  if (["mp3", "wav", "m4a", "flac", "aac"].includes(ext)) {
    return "audio";
  }
  if (TEXT_EXTENSIONS.has(ext)) {
    return "text";
  }
  return "unsupported";
}

function TextPreview({
  url,
  onDownload,
  isDownloading,
}: {
  url: string;
  onDownload: () => void;
  isDownloading: boolean;
}) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["text-preview", url],
    queryFn: async ({ signal }) => {
      const response = await axios.get<string>(url, {
        responseType: "text",
        withCredentials: false,
        signal,
      });
      return response.data;
    },
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="flex flex-col items-center gap-2 text-text-muted">
        <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
        <span className="text-xs">Loading text…</span>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="max-w-sm rounded-xl border border-border-default bg-canvas p-6 text-center shadow-none">
        <FileText
          className="mx-auto h-8 w-8 text-file-doc"
          aria-hidden="true"
        />
        <p className="mt-3 text-sm font-semibold text-text-primary">
          Inline text preview unavailable
        </p>
        <p className="mt-1 text-xs text-text-muted">
          Open in a new tab or download this file to view it.
        </p>
        <Button
          type="button"
          onClick={onDownload}
          disabled={isDownloading}
          className="mt-4 h-10 rounded-md bg-brand px-4 text-sm font-medium text-white shadow-none hover:bg-brand-hover"
        >
          <Download className="mr-2 h-4 w-4" aria-hidden="true" />
          Download file
        </Button>
      </div>
    );
  }

  return (
    <pre className="max-h-[72vh] w-full overflow-auto rounded-lg border border-border-default bg-canvas p-5 font-mono text-xs leading-relaxed whitespace-pre-wrap break-words text-text-primary">
      {data}
    </pre>
  );
}

interface FilePreviewModalProps {
  currentDirId?: string;
}

export function FilePreviewModal({ currentDirId }: FilePreviewModalProps) {
  const activeModal = useUIStore((s) => s.activeModal);
  const closeModal = useUIStore((s) => s.closeModal);

  const isOpen = activeModal?.type === "preview";
  const fileId = isOpen ? activeModal.fileId : null;
  const fileName = isOpen ? activeModal.name : "";
  const extension = isOpen ? activeModal.extension : "";

  const { data, isLoading, error } = useFilePreview(fileId);
  const { downloadFileMutation } = useFileMutations(currentDirId);

  const previewKind = getPreviewKind(data?.extension ?? extension);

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
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden rounded-xl border-border-default bg-canvas p-0 shadow-modal sm:max-w-4xl">
        <DialogHeader className="flex flex-row items-center justify-between gap-3 border-b border-border-default bg-shell px-5 py-3.5 pr-12">
          <div className="min-w-0">
            <DialogTitle className="truncate text-sm font-semibold text-text-primary">
              {data?.name ?? fileName}
            </DialogTitle>
            <DialogDescription className="text-xs text-text-muted">
              File preview
            </DialogDescription>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {data?.url && (
              <a
                href={data.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border-default bg-canvas px-3 text-xs font-medium text-text-primary transition-colors hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Open</span>
              </a>
            )}
            <Button
              type="button"
              onClick={handleDownload}
              disabled={!fileId || downloadFileMutation.isPending}
              className="h-9 rounded-md bg-brand px-3 text-xs font-medium text-white shadow-none hover:bg-brand-hover"
            >
              {downloadFileMutation.isPending ? (
                <Loader2
                  className="mr-1.5 h-3.5 w-3.5 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Download className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              )}
              Download
            </Button>
          </div>
        </DialogHeader>

        <div className="flex min-h-80 flex-1 items-center justify-center overflow-auto bg-subtle/40 p-4">
          {isLoading ? (
            <div className="flex flex-col items-center gap-2 text-text-muted">
              <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
              <span className="text-xs">Loading preview…</span>
            </div>
          ) : error ? (
            <div className="max-w-sm text-center">
              <p role="alert" className="text-sm font-medium text-danger">
                {getApiErrorMessage(error, "Could not load file preview")}
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={handleDownload}
                className="mt-4 h-9 rounded-md border-border-default bg-canvas text-xs font-medium text-text-primary shadow-none hover:bg-subtle"
              >
                Download instead
              </Button>
            </div>
          ) : data?.url ? (
            <>
              {previewKind === "image" && (
                <img
                  src={data.url}
                  alt={data.name}
                  className="max-h-[70vh] max-w-full rounded-lg border border-border-default bg-canvas object-contain"
                />
              )}

              {previewKind === "pdf" && (
                <iframe
                  src={data.url}
                  title={data.name}
                  className="h-[72vh] w-full rounded-lg border border-border-default bg-canvas"
                />
              )}

              {previewKind === "video" && (
                <video
                  src={data.url}
                  controls
                  className="max-h-[70vh] max-w-full rounded-lg border border-border-default bg-black"
                />
              )}

              {previewKind === "audio" && (
                <div className="w-full max-w-md rounded-xl border border-border-default bg-canvas p-6 text-center shadow-none">
                  <FileText
                    className="mx-auto h-8 w-8 text-file-audio"
                    aria-hidden="true"
                  />
                  <p className="mt-2 truncate text-sm font-medium text-text-primary">
                    {data.name}
                  </p>
                  <audio src={data.url} controls className="mt-4 w-full" />
                </div>
              )}

              {previewKind === "text" && (
                <TextPreview
                  url={data.url}
                  onDownload={handleDownload}
                  isDownloading={downloadFileMutation.isPending}
                />
              )}

              {previewKind === "unsupported" && (
                <div className="max-w-sm rounded-xl border border-border-default bg-canvas p-6 text-center shadow-none">
                  <FileText
                    className="mx-auto h-8 w-8 text-file-other"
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
                    onClick={handleDownload}
                    disabled={downloadFileMutation.isPending}
                    className="mt-4 h-10 rounded-md bg-brand px-4 text-sm font-medium text-white shadow-none hover:bg-brand-hover"
                  >
                    <Download className="mr-2 h-4 w-4" aria-hidden="true" />
                    Download file
                  </Button>
                </div>
              )}
            </>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
