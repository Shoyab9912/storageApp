import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, MailCheck } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link } from "react-router";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { FormField } from "@/components/auth/FormField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthMutations } from "@/hooks/useAuth";
import { getApiErrorMessage } from "@/lib/queryClient";
import {
  forgotPasswordSchema,
  type ForgotPasswordFormValues,
} from "@/validators/auth.validator";

export function ForgotPasswordPage() {
  const [sentEmail, setSentEmail] = useState<string | null>(null);
  const { forgotPasswordMutation } = useAuthMutations();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const isPending = forgotPasswordMutation.isPending;

  const errorMessage = forgotPasswordMutation.error
    ? getApiErrorMessage(
        forgotPasswordMutation.error,
        "Unable to process your request. Please try again.",
      )
    : null;

  const onSubmit = (values: ForgotPasswordFormValues) => {
    forgotPasswordMutation.mutate(values, {
      onSuccess: () => setSentEmail(values.email),
    });
  };

  if (sentEmail) {
    return (
      <AuthLayout
        title="Check your inbox"
        description={
          <>
            If an account exists for{" "}
            <span className="font-medium text-text-primary">{sentEmail}</span>,
            we sent a password reset link. It expires in 15 minutes.
          </>
        }
        backTo="/login"
        backLabel="Back to sign in"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-lg border border-border-default bg-shell p-4 text-xs leading-5 text-text-secondary">
            <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
            <span>
              Didn&apos;t see it? Check your spam folder or try a different
              email address.
            </span>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={() => {
              forgotPasswordMutation.reset();
              setSentEmail(null);
            }}
            className="h-10 w-full rounded-md border-border-default bg-canvas text-sm font-medium text-text-primary hover:bg-subtle"
          >
            Try another email
          </Button>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Forgot password?"
      description="Enter your email and we'll send you a one-time link to reset your password."
      backTo="/login"
      backLabel="Back to sign in"
      errorMessage={errorMessage}
      footer={
        <p className="text-xs text-text-secondary">
          Remembered your password?{" "}
          <Link
            to="/login"
            className="font-medium text-brand hover:text-brand-hover hover:underline"
          >
            Sign in
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <FormField
          id="forgot-email"
          label="Email"
          error={errors.email?.message}
        >
          <Input
            id="forgot-email"
            type="email"
            autoComplete="email"
            autoFocus
            placeholder="name@example.com"
            disabled={isPending}
            aria-invalid={Boolean(errors.email)}
            className="h-10 rounded-md bg-canvas text-sm"
            {...register("email")}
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
              Sending link…
            </>
          ) : (
            "Send reset link"
          )}
        </Button>
      </form>
    </AuthLayout>
  );
}