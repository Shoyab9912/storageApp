import { Loader2, Search, Users, X } from "lucide-react";
import { useState } from "react";
import type { AdminUser, AdminUserStatus } from "@/api/admin.api";
import { AdminUserRow } from "@/components/admin/AdminUserRow";
import { UserResourcesDialog } from "@/components/admin/UserResourcesDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAdminUsers } from "@/hooks/useAdmin";
import { useAuth } from "@/hooks/useAuth";
import { useDebounce } from "@/hooks/useDebounce";
import { cn } from "@/lib/utils";
import type { UserProfile } from "@/types/api";

const PAGE_LIMIT = 20;

const STATUS_TABS: { label: string; value: AdminUserStatus }[] = [
  { label: "All", value: "all" },
  { label: "Active", value: "active" },
  { label: "Deleted", value: "deleted" },
];

const EMPTY_MESSAGE_BY_STATUS: Record<AdminUserStatus, string> = {
  all: "No users found on this page.",
  active: "No active users found.",
  deleted: "No deleted users found.",
};

function getEmptyMessage(search: string, status: AdminUserStatus): string {
  if (search) return `No users matching "${search}".`;
  return EMPTY_MESSAGE_BY_STATUS[status];
}

function AdminStatusTabs({
  status,
  onChange,
}: {
  status: AdminUserStatus;
  onChange: (nextStatus: AdminUserStatus) => void;
}) {
  return (
    <div className="inline-flex rounded-lg border border-border-default bg-subtle/70 p-0.5">
      {STATUS_TABS.map((tab) => {
        const isActive = status === tab.value;
        return (
          <Button
            key={tab.value}
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onChange(tab.value)}
            className={cn(
              "h-8 rounded-md px-3 text-xs font-medium",
              isActive
                ? "bg-canvas text-text-primary shadow-none"
                : "text-text-muted hover:text-text-primary",
            )}
          >
            {tab.label}
          </Button>
        );
      })}
    </div>
  );
}

function AdminSearchInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (nextValue: string) => void;
}) {
  return (
    <div className="relative w-full sm:w-64">
      <Search
        className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-muted"
        aria-hidden="true"
      />
      <Input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search by name or email..."
        aria-label="Search users"
        className="h-9 rounded-md border-border-default bg-canvas pr-9 pl-9 text-xs"
      />
      {value && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute top-1/2 right-1 h-7 w-7 -translate-y-1/2 rounded text-text-muted hover:bg-transparent hover:text-text-primary"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      )}
    </div>
  );
}

interface AdminUsersTableBodyProps {
  isLoading: boolean;
  users: AdminUser[];
  currentUser: UserProfile | null | undefined;
  emptyMessage: string;
  onInspectResources: (user: AdminUser) => void;
}

function AdminUsersTableBody({
  isLoading,
  users,
  currentUser,
  emptyMessage,
  onInspectResources,
}: AdminUsersTableBodyProps) {
  if (isLoading) {
    return (
      <>
        {Array.from({ length: 5 }).map((_, index) => (
          <tr
            key={index}
            aria-hidden="true"
            className="border-b border-border-default/60"
          >
            <td className="px-4 py-3.5">
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 animate-pulse rounded-full bg-subtle" />
                <div className="space-y-1.5">
                  <div className="h-3.5 w-28 animate-pulse rounded bg-subtle" />
                  <div className="h-2.5 w-40 animate-pulse rounded bg-subtle" />
                </div>
              </div>
            </td>
            <td className="px-4 py-3.5">
              <div className="h-5 w-14 animate-pulse rounded-full bg-subtle" />
            </td>
            <td className="px-4 py-3.5">
              <div className="h-5 w-16 animate-pulse rounded-full bg-subtle" />
            </td>
            <td className="px-4 py-3.5 text-right">
              <div className="ml-auto h-8 w-20 animate-pulse rounded-md bg-subtle" />
            </td>
          </tr>
        ))}
      </>
    );
  }

  if (users.length === 0) {
    return (
      <tr>
        <td colSpan={4} className="py-12 text-center">
          <Users
            className="mx-auto h-6 w-6 text-text-muted"
            aria-hidden="true"
          />
          <p className="mt-2 text-xs text-text-muted">{emptyMessage}</p>
        </td>
      </tr>
    );
  }

  if (!currentUser) return null;

  return (
    <>
      {users.map((target) => (
        <AdminUserRow
          key={target.id}
          target={target}
          currentUserId={currentUser.id}
          currentUserRole={currentUser.role}
          onInspectResources={onInspectResources}
        />
      ))}
    </>
  );
}

export function AdminPage() {
  const { user: currentUser } = useAuth();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<AdminUserStatus>("all");
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);

  const debouncedSearch = useDebounce(search.trim(), 300);
  const { data, isLoading, isFetching } = useAdminUsers(
    page,
    PAGE_LIMIT,
    debouncedSearch,
    status,
  );

  const users = data?.users ?? [];
  const hasMore = data?.hasMore ?? false;
  const isRefreshing = isFetching && !isLoading;
  const emptyMessage = getEmptyMessage(debouncedSearch, status);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleStatusChange = (nextStatus: AdminUserStatus) => {
    setStatus(nextStatus);
    setPage(1);
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] leading-7 font-semibold text-text-primary">
            Admin Panel
          </h1>
          <p className="mt-1 text-xs text-text-secondary">
            Manage users, active sessions, roles, and restore deleted accounts.
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          {isRefreshing && (
            <Loader2
              className="h-4 w-4 shrink-0 animate-spin text-text-muted"
              aria-label="Refreshing users"
            />
          )}

          <AdminStatusTabs status={status} onChange={handleStatusChange} />
          <AdminSearchInput value={search} onChange={handleSearchChange} />
        </div>
      </div>

      <section
        aria-label="Users"
        className="overflow-hidden rounded-xl border border-border-default bg-canvas shadow-none"
      >
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-border-default bg-shell text-[11px] font-semibold tracking-wider text-text-muted uppercase">
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              <AdminUsersTableBody
                isLoading={isLoading}
                users={users}
                currentUser={currentUser}
                emptyMessage={emptyMessage}
                onInspectResources={setSelectedUser}
              />
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-border-default bg-shell px-4 py-3">
          <span className="text-xs text-text-muted tabular-nums">
            Page {page}
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page <= 1 || isFetching}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-8 text-xs"
            >
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!hasMore || isFetching}
              onClick={() => setPage((p) => p + 1)}
              className="h-8 text-xs"
            >
              Next
            </Button>
          </div>
        </div>
      </section>

      <UserResourcesDialog
        user={selectedUser}
        onClose={() => setSelectedUser(null)}
      />
    </div>
  );
}