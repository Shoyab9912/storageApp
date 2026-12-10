import {
  FolderOpen,
  Loader2,
  LogOut,
  type LucideIcon,
  RotateCcw,
  Shield,
  ShieldOff,
} from "lucide-react";
import type { AdminUser } from "@/api/admin.api";
import { Button } from "@/components/ui/button";
import { useAdminMutations } from "@/hooks/useAdmin";
import { daysRemaining } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/api";

const RESTORE_WINDOW_DAYS = 29;

const ROLE_BADGE_STYLES: Record<UserRole, string> = {
  Owner: "bg-brand-tint text-brand",
  Admin: "bg-amber-50 text-amber-700",
  User: "bg-subtle text-text-secondary",
};

const ROLE_ACTION_CONFIG = {
  Admin: {
    nextRole: "User" as const,
    label: "Revoke Admin",
    icon: ShieldOff,
  },
  User: {
    nextRole: "Admin" as const,
    label: "Make Admin",
    icon: Shield,
  },
};

interface AdminUserRowProps {
  target: AdminUser;
  currentUserId: string;
  currentUserRole: UserRole;
  onInspectResources: (user: AdminUser) => void;
}

function canLogoutUser(
  target: AdminUser,
  currentUserId: string,
  currentUserRole: UserRole,
): boolean {
  if (!target.isLoggedIn) return false;
  if (target.isDeleted) return false;
  if (target.id === currentUserId) return false;
  if (target.role === "Owner") return false;
  if (currentUserRole === "Admin" && target.role === "Admin") return false;
  return true;
}

function canChangeUserRole(
  target: AdminUser,
  currentUserId: string,
  currentUserRole: UserRole,
): boolean {
  if (currentUserRole !== "Owner") return false;
  if (target.isDeleted) return false;
  if (target.id === currentUserId) return false;
  if (target.role === "Owner") return false;
  return true;
}

function UserAvatar({
  name,
  picture,
}: {
  name: string;
  picture?: string | null;
}) {
  if (picture) {
    return (
      <img
        src={picture}
        alt={name}
        className="h-8 w-8 shrink-0 rounded-full border border-border-default object-cover"
      />
    );
  }

  const initial = name.trim().charAt(0).toUpperCase() || "?";

  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-tint text-xs font-semibold text-brand">
      {initial}
    </span>
  );
}

function UserStatusBadge({ user }: { user: AdminUser }) {
  if (user.isDeleted) {
    const daysLeft = daysRemaining(user.deletedAt, RESTORE_WINDOW_DAYS);
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center rounded-full bg-danger-tint px-2.5 py-0.5 text-[11px] font-semibold text-danger">
          Deleted
        </span>
        {user.canRestore && (
          <span className="font-mono text-[11px] text-text-muted tabular-nums">
            {daysLeft}d left
          </span>
        )}
      </div>
    );
  }

  if (user.isLoggedIn) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
        <span className="h-2 w-2 rounded-full bg-emerald-600" />
        Active
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-text-muted">
      <span className="h-2 w-2 rounded-full bg-border-default" />
      Offline
    </span>
  );
}

interface RowActionButtonProps {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  isPending?: boolean;
  disabled?: boolean;
  className?: string;
}

function RowActionButton({
  icon: Icon,
  label,
  onClick,
  isPending = false,
  disabled = false,
  className,
}: RowActionButtonProps) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={disabled}
      onClick={onClick}
      className={cn("h-8 gap-1.5 text-xs text-text-secondary", className)}
    >
      {isPending ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
      ) : (
        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      {label}
    </Button>
  );
}

export function AdminUserRow({
  target,
  currentUserId,
  currentUserRole,
  onInspectResources,
}: AdminUserRowProps) {
  const { logoutUserMutation, restoreUserMutation, changeRoleMutation } =
    useAdminMutations();

  const isSelf = target.id === currentUserId;
  const allowLogout = canLogoutUser(target, currentUserId, currentUserRole);
  const allowRoleChange = canChangeUserRole(
    target,
    currentUserId,
    currentUserRole,
  );
  const roleAction =
    allowRoleChange && target.role !== "Owner"
      ? ROLE_ACTION_CONFIG[target.role]
      : null;

  const isBusy =
    logoutUserMutation.isPending ||
    restoreUserMutation.isPending ||
    changeRoleMutation.isPending;

  return (
    <tr className="border-b border-border-default last:border-b-0 hover:bg-subtle/50">
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <UserAvatar name={target.name} picture={target.picture} />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-text-primary">
              {target.name}
              {isSelf && (
                <span className="ml-1.5 text-[11px] font-normal text-text-muted">
                  (You)
                </span>
              )}
            </p>
            <p className="truncate text-xs text-text-muted">{target.email}</p>
          </div>
        </div>
      </td>

      <td className="px-4 py-3">
        <span
          className={cn(
            "inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wider uppercase",
            ROLE_BADGE_STYLES[target.role],
          )}
        >
          {target.role}
        </span>
      </td>

      <td className="px-4 py-3">
        <UserStatusBadge user={target} />
      </td>

      <td className="px-4 py-3">
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          <RowActionButton
            icon={FolderOpen}
            label="Storage"
            onClick={() => onInspectResources(target)}
          />

          {roleAction && (
            <RowActionButton
              icon={roleAction.icon}
              label={roleAction.label}
              isPending={changeRoleMutation.isPending}
              disabled={isBusy}
              onClick={() =>
                changeRoleMutation.mutate({
                  userId: target.id,
                  role: roleAction.nextRole,
                })
              }
            />
          )}

          {target.canRestore && (
            <RowActionButton
              icon={RotateCcw}
              label="Restore"
              isPending={restoreUserMutation.isPending}
              disabled={isBusy}
              className="text-emerald-700"
              onClick={() => restoreUserMutation.mutate(target.id)}
            />
          )}

          {allowLogout && (
            <RowActionButton
              icon={LogOut}
              label="Logout"
              isPending={logoutUserMutation.isPending}
              disabled={isBusy}
              className="text-danger hover:bg-danger-tint"
              onClick={() => logoutUserMutation.mutate(target.id)}
            />
          )}
        </div>
      </td>
    </tr>
  );
}