import { Check, Copy, Link2, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { ShareResourceType } from "@/api/share.api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useShareLink, useShareMutations } from "@/hooks/useShares";
import { formatRelativeDate } from "@/lib/format";
import { cn } from "@/lib/utils";

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";

const EXPIRY_OPTIONS = [
  { label: "1 day", value: 1 },
  { label: "7 days", value: 7 },
  { label: "30 days", value: 30 },
] as const;

interface SharePublicLinkTabProps {
  resourceType: ShareResourceType;
  resourceId: string;
}

export function SharePublicLinkTab({
  resourceType,
  resourceId,
}: SharePublicLinkTabProps) {
  const [expiresIn, setExpiresIn] = useState<number>(7);
  const [copied, setCopied] = useState(false);

  const shareLinkQuery = useShareLink(resourceType, resourceId);
  const { createLinkMutation, revokeLinkMutation } = useShareMutations(
    resourceType,
    resourceId,
  );

  const activeLink = shareLinkQuery.data;

  const handleCopy = async (link: string) => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      toast.success("Link copied to clipboard");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy link");
    }
  };

  if (shareLinkQuery.isLoading) {
    return (
      <div className="flex items-center justify-center py-10 text-text-muted">
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-text-secondary">
        Anyone with this link can view this{" "}
        {resourceType === "directory" ? "folder and its contents" : "file"}{" "}
        without signing in.
      </p>

      {activeLink ? (
        <div className="space-y-3 rounded-lg border border-border-default bg-shell p-3.5">
          <div className="flex items-center gap-2">
            <Input
              readOnly
              value={activeLink.link}
              aria-label="Public share link"
              className="h-9 flex-1 border-border-default bg-canvas font-mono text-xs text-text-primary shadow-none"
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => void handleCopy(activeLink.link)}
              className="h-9 shrink-0 rounded-md border-border-default bg-canvas px-3 text-xs font-medium text-text-primary shadow-none hover:bg-subtle"
            >
              {copied ? (
                <>
                  <Check className="mr-1.5 h-3.5 w-3.5 text-success" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="mr-1.5 h-3.5 w-3.5" />
                  Copy
                </>
              )}
            </Button>
          </div>

          <div className="flex items-center justify-between gap-2 text-xs text-text-muted">
            <span>
              Expires{" "}
              {activeLink.expiresAt
                ? formatRelativeDate(activeLink.expiresAt)
                : "soon"}
            </span>
            <Button
              type="button"
              variant="ghost"
              disabled={revokeLinkMutation.isPending}
              onClick={() => revokeLinkMutation.mutate()}
              className="h-8 rounded-md px-2.5 text-xs font-medium text-danger hover:bg-danger-tint hover:text-danger"
            >
              {revokeLinkMutation.isPending && (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              )}
              Revoke link
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3 rounded-lg border border-border-default bg-shell p-4">
          <div className="flex items-center justify-between gap-3">
            <label
              htmlFor="share-link-expiry"
              className="text-xs font-medium text-text-primary"
            >
              Link expiration
            </label>
            <select
              id="share-link-expiry"
              value={expiresIn}
              disabled={createLinkMutation.isPending}
              onChange={(e) => setExpiresIn(Number(e.target.value))}
              className={cn(
                "h-9 rounded-md border border-border-default bg-canvas px-3 text-xs text-text-primary",
                FOCUS_RING,
              )}
            >
              {EXPIRY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <Button
            type="button"
            disabled={createLinkMutation.isPending}
            onClick={() => createLinkMutation.mutate(expiresIn)}
            className="h-10 w-full rounded-md bg-brand text-sm font-medium text-white shadow-none hover:bg-brand-hover"
          >
            {createLinkMutation.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Link2 className="mr-2 h-4 w-4" aria-hidden="true" />
            )}
            Create public link
          </Button>
        </div>
      )}
    </div>
  );
}