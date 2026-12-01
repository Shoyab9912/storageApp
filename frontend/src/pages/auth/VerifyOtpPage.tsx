import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link, useLocation } from "react-router";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { FormField } from "@/components/auth/FormField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthMutations } from "@/hooks/useAuth";
import { getApiErrorMessage } from "@/lib/queryClient";
import {
  verifyOtpSchema,
  type VerifyOtpFormValues,
} from "@/validators/auth.validator";

const RESEND_COOLDOWN_SECONDS = 60;

interface LocationState {
  email?: string;
}

function ResendTimer({
  disabled,
  isSending,
  onResend,
}: {
  disabled: boolean;
  isSending: boolean;
  onResend: (startCooldown: () => void) => void;
}) {
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (secondsLeft <= 0) return;

    const timerId = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [secondsLeft]);

  const isCoolingDown = secondsLeft > 0;

  return (
    <button
      type="button"
      disabled={disabled || isSending || isCoolingDown}
      onClick={() => onResend(() => setSecondsLeft(RESEND_COOLDOWN_SECONDS))}
      className="shrink-0 font-medium text-brand hover:text-brand-hover hover:underline disabled:cursor-not-allowed disabled:text-text-muted disabled:no-underline tabular-nums"
    >
      {isSending
        ? "Sending…"
        : isCoolingDown
          ? `Resend in ${secondsLeft}s`
          : "Resend code"}
    </button>
  );
}

export function VerifyOtpPage() {
  const location = useLocation();
  const stateEmail = (location.state as LocationState | null)?.email ?? "";

  const { verifyOtpMutation, resendOtpMutation } = useAuthMutations();

  const {
    register,
    handleSubmit,
    getValues,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<VerifyOtpFormValues>({
    resolver: zodResolver(verifyOtpSchema),
    defaultValues: {
      email: stateEmail,
      otp: "",
    },
  });

  const isBusy = verifyOtpMutation.isPending || resendOtpMutation.isPending;

  const errorMessage = verifyOtpMutation.error
    ? getApiErrorMessage(
        verifyOtpMutation.error,
        "Invalid or expired verification code.",
      )
    : resendOtpMutation.error
      ? getApiErrorMessage(
          resendOtpMutation.error,
          "Unable to resend verification code.",
        )
      : null;

  const statusMessage =
    resendOtpMutation.isSuccess && !resendOtpMutation.error
      ? "If an unverified account exists, a new verification code has been sent."
      : null;

  const onSubmit = (values: VerifyOtpFormValues) => {
    verifyOtpMutation.mutate({
      email: values.email,
      otp: values.otp,
    });
  };

  const handleResend = (startCooldown: () => void) => {
    const targetEmail = (getValues("email") || stateEmail).trim().toLowerCase();
    if (!targetEmail) {
      setError("email", {
        type: "manual",
        message: "Please enter your email address first",
      });
      return;
    }

    clearErrors("email");
    resendOtpMutation.mutate({ email: targetEmail }, { onSuccess: startCooldown });
  };

  return (
    <AuthLayout
      title="Verify your email"
      description={
        stateEmail ? (
          <>
            Enter the 6-digit code sent to{" "}
            <span className="font-medium text-text-primary">{stateEmail}</span>.
          </>
        ) : (
          "Enter your email and the 6-digit verification code."
        )
      }
      backTo="/register"
      backLabel="Back to registration"
      errorMessage={errorMessage}
      statusMessage={statusMessage}
      footer={
        <p className="text-xs text-text-secondary">
          Already verified?{" "}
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
        {!stateEmail && (
          <FormField
            id="verify-email"
            label="Email"
            error={errors.email?.message}
          >
            <Input
              id="verify-email"
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              disabled={isBusy}
              aria-invalid={Boolean(errors.email)}
              className="h-10 rounded-md bg-canvas text-sm"
              {...register("email")}
            />
          </FormField>
        )}

        <FormField
          id="verify-otp"
          label="Verification code"
          error={errors.otp?.message}
        >
          <Input
            id="verify-otp"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            maxLength={6}
            placeholder="000000"
            disabled={isBusy}
            aria-invalid={Boolean(errors.otp)}
            className="h-11 rounded-md bg-canvas text-center font-mono text-base tracking-[0.35em] tabular-nums"
            {...register("otp")}
          />
        </FormField>

        <Button
          type="submit"
          disabled={isBusy}
          className="h-10 w-full rounded-md bg-brand text-sm font-medium text-white hover:bg-brand-hover"
        >
          {verifyOtpMutation.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Verifying…
            </>
          ) : (
            "Verify email"
          )}
        </Button>
      </form>

      <div className="flex items-center justify-between gap-3 border-t border-border-default pt-4 text-xs">
        <span className="text-text-muted">Didn&apos;t receive a code?</span>
        <ResendTimer
          disabled={verifyOtpMutation.isPending}
          isSending={resendOtpMutation.isPending}
          onResend={handleResend}
        />
      </div>
    </AuthLayout>
  );
}