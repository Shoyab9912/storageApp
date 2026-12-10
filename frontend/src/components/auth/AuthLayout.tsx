import type { ReactNode } from "react";
import { ArrowLeft, WifiOff } from "lucide-react";
import { Link } from "react-router";
import { AuthBrand } from "@/components/auth-brand";
import { useIsOnline } from "@/hooks/useIsOnline";

interface AuthLayoutProps {
  title: string;
  description?: ReactNode;
  backTo?: string;
  backLabel?: string;
  errorMessage?: string | null;
  statusMessage?: string | null;
  footer?: ReactNode;
  legal?: ReactNode;
  children: ReactNode;
}

export function AuthLayout({
  title,
  description,
  backTo,
  backLabel,
  errorMessage,
  statusMessage,
  footer,
  legal,
  children,
}: AuthLayoutProps) {
  const isOnline = useIsOnline();

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="flex h-16 shrink-0 items-center px-6 sm:px-8">
        <Link to="/login" className="w-fit">
          <AuthBrand />
        </Link>
      </header>

      <main className="mx-auto flex w-full max-w-[360px] flex-1 flex-col justify-center px-6 pb-16">
        {backTo && backLabel && (
          <Link
            to={backTo}
            className="mb-5 inline-flex w-fit items-center gap-1.5 text-xs font-medium text-text-secondary hover:text-text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {backLabel}
          </Link>
        )}

        <div className="mb-6 space-y-1">
          <h1 className="text-[22px] leading-7 font-semibold tracking-tight text-text-primary">
            {title}
          </h1>
          {description && (
            <p className="text-sm leading-5 text-text-secondary">
              {description}
            </p>
          )}
        </div>

        <div className="space-y-4">
          {!isOnline && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-border-default bg-subtle px-3.5 py-2.5 text-xs font-medium text-text-secondary"
            >
              <WifiOff className="h-3.5 w-3.5 shrink-0" />
              No internet connection
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="rounded-lg border border-danger/30 bg-danger-tint px-3.5 py-2.5 text-xs font-medium text-danger"
            >
              {errorMessage}
            </div>
          )}

          {statusMessage && !errorMessage && (
            <div
              role="status"
              className="rounded-lg border border-success/30 bg-success-tint px-3.5 py-2.5 text-xs font-medium text-success"
            >
              {statusMessage}
            </div>
          )}

          {children}
        </div>

        {footer && (
          <div className="mt-6 border-t border-border-default pt-5 text-center">
            {footer}
          </div>
        )}

        {legal && (
          <p className="mt-4 text-center text-[11px] leading-4 text-text-muted">
            {legal}
          </p>
        )}
      </main>
    </div>
  );
}