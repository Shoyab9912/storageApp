import { UploadCloud } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface DropzoneOverlayProps {
  disabled?: boolean;
  onFilesDropped: (files: File[]) => void;
}

export function DropzoneOverlay({
  disabled = false,
  onFilesDropped,
}: DropzoneOverlayProps) {
  const [isDragging, setIsDragging] = useState(false);
  const dragDepthRef = useRef(0);
  const onFilesDroppedRef = useRef(onFilesDropped);

  useEffect(() => {
    onFilesDroppedRef.current = onFilesDropped;
  }, [onFilesDropped]);

  useEffect(() => {
    if (disabled) return;

    const hasFiles = (event: DragEvent) =>
      Array.from(event.dataTransfer?.types ?? []).includes("Files");

    const handleDragEnter = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      dragDepthRef.current += 1;
      setIsDragging(true);
    };

    const handleDragOver = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = "copy";
      }
    };

    const handleDragLeave = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) {
        setIsDragging(false);
      }
    };

    const handleDrop = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      dragDepthRef.current = 0;
      setIsDragging(false);

      const droppedFiles = Array.from(event.dataTransfer?.files ?? []);
      if (droppedFiles.length > 0) {
        onFilesDroppedRef.current(droppedFiles);
      }
    };

    window.addEventListener("dragenter", handleDragEnter);
    window.addEventListener("dragover", handleDragOver);
    window.addEventListener("dragleave", handleDragLeave);
    window.addEventListener("drop", handleDrop);

    return () => {
      window.removeEventListener("dragenter", handleDragEnter);
      window.removeEventListener("dragover", handleDragOver);
      window.removeEventListener("dragleave", handleDragLeave);
      window.removeEventListener("drop", handleDrop);
      dragDepthRef.current = 0;
    };
  }, [disabled]);

  if (disabled || !isDragging) return null;

  return (
    <div
      role="region"
      aria-label="Drop files to upload"
      className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-brand-tint/85 p-6 backdrop-blur-[1px]"
    >
      <div className="flex max-w-md flex-col items-center rounded-xl border-2 border-dashed border-brand bg-canvas px-10 py-12 text-center shadow-modal">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-tint text-brand">
          <UploadCloud className="h-6 w-6" aria-hidden="true" />
        </span>
        <p className="mt-4 text-base font-semibold text-text-primary">
          Drop files to upload
        </p>
        <p className="mt-1 text-xs text-text-secondary">
          Files will be uploaded directly to the current folder.
        </p>
      </div>
    </div>
  );
}