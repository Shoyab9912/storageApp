import { Link2, Users } from "lucide-react";
import { useState } from "react";
import { SharePeopleTab } from "@/components/share/SharePeopleTab";
import { SharePublicLinkTab } from "@/components/share/SharePublicLinkTab";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/stores/useUIStore";

export function ShareModal() {
  const activeModal = useUIStore((s) => s.activeModal);
  const closeModal = useUIStore((s) => s.closeModal);
  const [activeTab, setActiveTab] = useState<"people" | "link">("people");

  const isOpen = activeModal?.type === "share";

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          closeModal();
          setActiveTab("people");
        }
      }}
    >
      <DialogContent className="rounded-xl border-border-default bg-canvas p-0 shadow-modal sm:max-w-lg">
        {isOpen && (
          <>
            <DialogHeader className="border-b border-border-default px-5 pt-5 pb-3.5">
              <DialogTitle className="truncate pr-6 text-base font-semibold text-text-primary">
                Share &ldquo;{activeModal.name}&rdquo;
              </DialogTitle>
              <DialogDescription className="text-xs text-text-muted">
                Invite specific people or create a view-only public link.
              </DialogDescription>

              <div
                role="tablist"
                aria-label="Sharing options"
                className="mt-3 grid grid-cols-2 gap-1 rounded-lg bg-subtle p-1"
              >
                <Button
                  type="button"
                  role="tab"
                  variant="ghost"
                  aria-selected={activeTab === "people"}
                  onClick={() => setActiveTab("people")}
                  className={cn(
                    "h-8 rounded-md text-xs font-medium",
                    activeTab === "people"
                      ? "bg-canvas text-text-primary shadow-xs hover:bg-canvas"
                      : "text-text-secondary hover:bg-transparent hover:text-text-primary",
                  )}
                >
                  <Users className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  People
                </Button>
                <Button
                  type="button"
                  role="tab"
                  variant="ghost"
                  aria-selected={activeTab === "link"}
                  onClick={() => setActiveTab("link")}
                  className={cn(
                    "h-8 rounded-md text-xs font-medium",
                    activeTab === "link"
                      ? "bg-canvas text-text-primary shadow-xs hover:bg-canvas"
                      : "text-text-secondary hover:bg-transparent hover:text-text-primary",
                  )}
                >
                  <Link2 className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  Public link
                </Button>
              </div>
            </DialogHeader>

            <div className="p-5">
              {activeTab === "people" ? (
                <SharePeopleTab
                  key={`people-${activeModal.id}`}
                  resourceType={activeModal.resourceType}
                  resourceId={activeModal.id}
                />
              ) : (
                <SharePublicLinkTab
                  key={`link-${activeModal.id}`}
                  resourceType={activeModal.resourceType}
                  resourceId={activeModal.id}
                />
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}