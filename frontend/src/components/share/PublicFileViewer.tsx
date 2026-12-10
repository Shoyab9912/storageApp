import { Download, ExternalLink, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatBytes } from "@/lib/format";
import type { FileItem } from "@/types/api";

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

interface PublicFileViewerProps {
  file: FileItem;
  url: string;
  isDownloading: boolean;
  onDownload: () => void;
}

export function PublicFileViewer({
  file,
  url,
  isDownloading,
  onDownload,
}: PublicFileViewerProps) {
  const kind = getPreviewKind(file.extension);

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="min-w-0">
        <h1 className="truncate text-base font-semibold text-text-primary">
          {file.name}
        </h1>
        <p className="text-xs text-text-muted tabular-nums">
          {formatBytes(file.size)} · View only
        </p>
      </div>

      <div className="flex flex-1 items-center justify-center rounded-xl border border-border-default bg-canvas p-4">
        {kind === "image" && (
          <img
            src={url}
            alt={file.name}
            className="max-h-[72vh] w-auto max-w-full rounded-lg object-contain"
          />
        )}

        {kind === "video" && (
          <video
            src={url}
            controls
            className="aspect-video w-full max-w-4xl rounded-lg bg-black"
          />
        )}

        {kind === "audio" && (
          <audio src={url} controls className="w-full max-w-md" />
        )}

        {kind === "pdf" && (
          <div className="max-w-sm py-10 text-center">
            <FileText
              className="mx-auto h-9 w-9 text-file-pdf"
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
                className="inline-flex h-10 items-center rounded-md border border-border-default bg-canvas px-4 text-sm font-medium text-text-primary transition-colors hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
              >
                <ExternalLink className="mr-2 h-4 w-4" aria-hidden="true" />
                Open PDF
              </a>
              <Button
                type="button"
                disabled={isDownloading}
                onClick={onDownload}
                className="h-10 rounded-md bg-brand px-4 text-sm font-medium text-white shadow-none hover:bg-brand-hover"
              >
                <Download className="mr-2 h-4 w-4" aria-hidden="true" />
                Download
              </Button>
            </div>
          </div>
        )}

        {kind === "unsupported" && (
          <div className="max-w-sm py-10 text-center">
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
              className="mt-4 h-10 rounded-md bg-brand px-4 text-sm font-medium text-white shadow-none hover:bg-brand-hover"
            >
              <Download className="mr-2 h-4 w-4" aria-hidden="true" />
              Download file
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}