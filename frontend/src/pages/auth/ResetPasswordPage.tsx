import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link, useSearchParams } from "react-router";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { FormField } from "@/components/auth/FormField";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { Button } from "@/components/ui/button";
import { useAuthMutations } from "@/hooks/useAuth";
import { getApiErrorMessage } from "@/lib/queryClient";
import {
  resetPasswordSchema,
  type ResetPasswordFormValues,
} from "@/validators/auth.validator";

const TOKEN_PATTERN = /^[a-f0-9]{64}$/;

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token")?.trim() ?? "";
  const hasValidToken = TOKEN_PATTERN.test(token);

  const { resetPasswordMutation } = useAuthMutations();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      newPassword: "",
      confirmPassword: "",
    },
  });

  if (!hasValidToken) {
    return (
      <AuthLayout
        title="Invalid reset link"
        description="This password reset link is missing or invalid. Request a new one to continue."
        backTo="/login"
        backLabel="Back to sign in"
      >
        <Link
          to="/forgot-password"
          className="inline-flex h-10 w-full items-center justify-center rounded-md bg-brand text-sm font-medium text-white hover:bg-brand-hover"
        >
          Request new reset link
        </Link>
      </AuthLayout>
    );
  }

  const isPending = resetPasswordMutation.isPending;

  const errorMessage = resetPasswordMutation.error
    ? getApiErrorMessage(
        resetPasswordMutation.error,
        "This reset link has expired or was already used.",
      )
    : null;

  const onSubmit = ({ newPassword }: ResetPasswordFormValues) => {
    resetPasswordMutation.mutate({ token, newPassword });
  };

  return (
    <AuthLayout
      title="Set a new password"
      description="Choose a strong password. All other active sessions will be signed out."
      backTo="/login"
      backLabel="Back to sign in"
      errorMessage={errorMessage}
      footer={
        <p className="text-xs text-text-secondary">
          Link expired?{" "}
          <Link
            to="/forgot-password"
            className="font-medium text-brand hover:text-brand-hover hover:underline"
          >
            Request a new one
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <FormField
          id="new-password"
          label="New password"
          error={errors.newPassword?.message}
        >
          <PasswordInput
            id="new-password"
            autoComplete="new-password"
            autoFocus
            placeholder="Min. 8 chars, Aa, 0-9, symbol"
            disabled={isPending}
            aria-invalid={Boolean(errors.newPassword)}
            {...register("newPassword")}
          />
        </FormField>

        <FormField
          id="confirm-new-password"
          label="Confirm new password"
          error={errors.confirmPassword?.message}
        >
          <PasswordInput
            id="confirm-new-password"
            autoComplete="new-password"
            placeholder="Re-enter your new password"
            disabled={isPending}
            aria-invalid={Boolean(errors.confirmPassword)}
            {...register("confirmPassword")}
          />
        </FormField>

        <Button
          type="submit"
          disabled={isPending}
          className="h-10 w-full rounded-md bg-brand text-sm font-medium text-white hover:bg-brand-hover"
        >
          {isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Updating password…
            </>
          ) : (
            "Reset password"
          )}
        </Button>
      </form>
    </AuthLayout>
  );
}
