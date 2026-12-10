import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Trash2, UserPlus } from "lucide-react";
import { useForm } from "react-hook-form";
import type { SharePermission, ShareResourceType } from "@/api/share.api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSharedUsers, useShareMutations } from "@/hooks/useShares";
import { getApiErrorMessage } from "@/lib/queryClient";
import { cn } from "@/lib/utils";
import {
  shareInviteSchema,
  type ShareInviteFormValues,
} from "@/validators/share.validator";

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";

interface SharePeopleTabProps {
  resourceType: ShareResourceType;
  resourceId: string;
}

export function SharePeopleTab({
  resourceType,
  resourceId,
}: SharePeopleTabProps) {
  const sharedUsersQuery = useSharedUsers(resourceType, resourceId);
  const { inviteUserMutation, updatePermissionMutation, revokeUserMutation } =
    useShareMutations(resourceType, resourceId);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ShareInviteFormValues>({
    resolver: zodResolver(shareInviteSchema),
    defaultValues: { email: "", permission: "viewer" },
  });

  const onSubmit = (values: ShareInviteFormValues) => {
    inviteUserMutation.mutate(values, {
      onSuccess: () => reset({ email: "", permission: values.permission }),
    });
  };

  const sharedUsers = sharedUsersQuery.data ?? [];

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-2.5">
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            type="email"
            placeholder="Add people by email"
            aria-label="Recipient email"
            disabled={inviteUserMutation.isPending}
            className="h-10 flex-1 border-border-default bg-canvas text-sm text-text-primary shadow-none"
            {...register("email")}
          />

          <select
            aria-label="Permission level"
            disabled={inviteUserMutation.isPending}
            className={cn(
              "h-10 rounded-md border border-border-default bg-canvas px-3 text-sm text-text-primary",
              FOCUS_RING,
            )}
            {...register("permission")}
          >
            <option value="viewer">Viewer</option>
            <option value="editor">Editor</option>
          </select>

          <Button
            type="submit"
            disabled={inviteUserMutation.isPending}
            className="h-10 shrink-0 rounded-md bg-brand px-4 text-sm font-medium text-white shadow-none hover:bg-brand-hover"
          >
            {inviteUserMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <>
                <UserPlus className="mr-1.5 h-4 w-4" aria-hidden="true" />
                Invite
              </>
            )}
          </Button>
        </div>

        {errors.email && (
          <p role="alert" className="text-xs text-danger">
            {errors.email.message}
          </p>
        )}

        {inviteUserMutation.isError && (
          <p role="alert" className="text-xs text-danger">
            {getApiErrorMessage(
              inviteUserMutation.error,
              "Could not share with this user",
            )}
          </p>
        )}
      </form>

      <div className="border-t border-border-default pt-4">
        <p className="mb-2.5 text-xs font-semibold tracking-wide text-text-muted uppercase">
          People with access
        </p>

        {sharedUsersQuery.isLoading ? (
          <div className="flex items-center justify-center py-6 text-text-muted">
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
          </div>
        ) : sharedUsersQuery.isError ? (
          <p role="alert" className="py-4 text-center text-xs text-danger">
            {getApiErrorMessage(
              sharedUsersQuery.error,
              "Could not load shared users",
            )}
          </p>
        ) : sharedUsers.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border-default py-6 text-center text-xs text-text-muted">
            Not shared with anyone yet.
          </p>
        ) : (
          <ul className="max-h-56 divide-y divide-border-default overflow-y-auto rounded-lg border border-border-default">
            {sharedUsers.map((entry) => {
              const user = entry.userId;
              const isUpdating =
                updatePermissionMutation.isPending &&
                updatePermissionMutation.variables?.userId === user._id;
              const isRevoking =
                revokeUserMutation.isPending &&
                revokeUserMutation.variables === user._id;

              return (
                <li
                  key={entry._id}
                  className="flex items-center justify-between gap-3 px-3 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-text-primary">
                      {user.name}
                    </p>
                    <p className="truncate text-xs text-text-muted">
                      {user.email}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <select
                      aria-label={`Permission for ${user.email}`}
                      value={entry.permission}
                      disabled={isUpdating || isRevoking}
                      onChange={(e) =>
                        updatePermissionMutation.mutate({
                          userId: user._id,
                          permission: e.target.value as SharePermission,
                        })
                      }
                      className={cn(
                        "h-8 rounded-md border border-border-default bg-canvas px-2 text-xs text-text-primary",
                        FOCUS_RING,
                      )}
                    >
                      <option value="viewer">Viewer</option>
                      <option value="editor">Editor</option>
                    </select>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={isRevoking}
                      onClick={() => revokeUserMutation.mutate(user._id)}
                      aria-label={`Remove ${user.email}`}
                      className="h-8 w-8 rounded-md text-text-muted hover:bg-danger-tint hover:text-danger"
                    >
                      {isRevoking ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}