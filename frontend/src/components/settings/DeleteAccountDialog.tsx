import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Loader2 } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { userApi } from "@/api/user.api";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { getApiErrorMessage } from "@/lib/queryClient";

interface DeleteAccountDialogProps {
  open: boolean;
  userId: string;
  onOpenChange: (open: boolean) => void;
}

const CONFIRM_TEXT = "DELETE";

export function DeleteAccountDialog({
  open,
  userId,
  onOpenChange,
}: DeleteAccountDialogProps) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [confirmation, setConfirmation] = useState("");

  const deleteMutation = useMutation({
    meta: { silentError: true },
    mutationFn: () => userApi.deleteAccount(userId),
    onSuccess: () => {
      toast.success("Account scheduled for deletion after 30 days.");
      queryClient.clear();
      onOpenChange(false);
      navigate("/login", { replace: true });
    },
    onError: (err: unknown) => {
      toast.error(getApiErrorMessage(err, "Failed to delete account"));
    },
  });

  const isConfirmed = confirmation.trim() === CONFIRM_TEXT;

  const handleOpenChange = (nextOpen: boolean) => {
    if (deleteMutation.isPending) return;
    if (!nextOpen) setConfirmation("");
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="rounded-xl border border-border-default bg-canvas sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 text-danger">
            <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <DialogTitle className="text-base font-semibold text-text-primary">
              Delete account
            </DialogTitle>
          </div>
          <DialogDescription className="pt-1 text-xs leading-5 text-text-secondary">
            Your account will be deactivated immediately and permanently removed
            after 30 days. All active sessions will be signed out and any active
            subscription will be cancelled.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2 py-2">
          <label
            htmlFor="delete-account-confirm"
            className="block text-xs font-medium text-text-primary"
          >
            Type <span className="font-mono font-semibold">{CONFIRM_TEXT}</span>{" "}
            to confirm
          </label>
          <Input
            id="delete-account-confirm"
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
            placeholder={CONFIRM_TEXT}
            disabled={deleteMutation.isPending}
            autoComplete="off"
            className="h-9 rounded-md bg-canvas font-mono text-sm"
          />
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={deleteMutation.isPending}
            onClick={() => handleOpenChange(false)}
            className="h-9 text-xs"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={!isConfirmed || deleteMutation.isPending}
            onClick={() => deleteMutation.mutate()}
            className="h-9 gap-1.5 text-xs"
          >
            {deleteMutation.isPending && (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            )}
            Delete account
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}