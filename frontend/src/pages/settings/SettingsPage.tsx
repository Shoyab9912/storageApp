import { AlertTriangle, Loader2, LogOut, Shield, Trash2 } from "lucide-react";
import { useState } from "react";
import { DeleteAccountDialog } from "@/components/settings/DeleteAccountDialog";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";

function getInitials(name?: string): string {
  if (!name) return "U";
  return name.trim().charAt(0).toUpperCase() || "U";
}

export function SettingsPage() {
  const { user, logout, isLoggingOut } = useAuth();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 pb-12">
      <div>
        <h1 className="text-[22px] leading-7 font-semibold text-text-primary">
          Account Settings
        </h1>
        <p className="mt-1 text-xs text-text-secondary">
          View your profile details, manage your session, or deactivate your
          account.
        </p>
      </div>

      <section
        aria-label="Profile"
        className="rounded-xl border border-border-default bg-canvas p-5 shadow-none"
      >
        <h2 className="text-sm font-semibold text-text-primary">Profile</h2>

        <div className="mt-4 flex items-center gap-4">
          {user?.profile ? (
            <img
              src={user.profile}
              alt={user.name}
              className="h-12 w-12 rounded-full border border-border-default object-cover"
            />
          ) : (
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-tint text-base font-semibold text-brand">
              {getInitials(user?.name)}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate text-sm font-semibold text-text-primary">
                {user?.name ?? "User"}
              </p>
              {user?.role && (
                <span className="inline-flex items-center gap-1 rounded-full bg-subtle px-2 py-0.5 text-[10px] font-semibold tracking-wider text-text-secondary uppercase">
                  <Shield className="h-3 w-3" aria-hidden="true" />
                  {user.role}
                </span>
              )}
            </div>
            <p className="mt-0.5 truncate text-xs text-text-muted">
              {user?.email ?? ""}
            </p>
          </div>
        </div>
      </section>

      <section
        aria-label="Session"
        className="rounded-xl border border-border-default bg-canvas p-5 shadow-none"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-text-primary">Session</h2>
            <p className="mt-1 text-xs text-text-secondary">
              Sign out of your current browser session.
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isLoggingOut}
            onClick={() => logout()}
            className="h-9 gap-1.5 text-xs text-text-primary"
          >
            {isLoggingOut ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {isLoggingOut ? "Signing out…" : "Log out"}
          </Button>
        </div>
      </section>

      <section
        aria-label="Danger Zone"
        className="rounded-xl border border-danger/30 bg-danger-tint/40 p-5 shadow-none"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-md">
            <div className="flex items-center gap-1.5 text-danger">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <h2 className="text-sm font-semibold">Danger Zone</h2>
            </div>
            <p className="mt-1.5 text-xs leading-5 text-text-secondary">
              Deleting your account schedules it for permanent removal after a
              30-day recovery window, signs out all active sessions, and cancels
              any active Razorpay subscription.
            </p>
          </div>

          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={!user?.id}
            onClick={() => setDeleteDialogOpen(true)}
            className="h-9 gap-1.5 text-xs"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Delete Account
          </Button>
        </div>
      </section>

      {user?.id && (
        <DeleteAccountDialog
          open={deleteDialogOpen}
          userId={user.id}
          onOpenChange={setDeleteDialogOpen}
        />
      )}
    </div>
  );
}