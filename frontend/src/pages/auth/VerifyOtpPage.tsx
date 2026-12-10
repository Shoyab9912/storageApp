import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { Link, useLocation } from "react-router";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { FormField } from "@/components/auth/FormField";
import { OtpInput, type OtpStatus } from "@/components/auth/OtpInput";
import { ResendOtpButton } from "@/components/auth/ResendOtpButton";
import { Input } from "@/components/ui/input";
import { useAuthMutations } from "@/hooks/useAuth";
import { getApiErrorMessage } from "@/lib/queryClient";
import {
  verifyOtpSchema,
  type VerifyOtpFormValues,
} from "@/validators/auth.validator";

interface LocationState {
  email?: string;
}

export function VerifyOtpPage() {
  const location = useLocation();
  const stateEmail = (location.state as LocationState | null)?.email ?? "";

  const { verifyOtpMutation, resendOtpMutation } = useAuthMutations();

  const {
    control,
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

  const otpStatus: OtpStatus = verifyOtpMutation.isPending
    ? "checking"
    : verifyOtpMutation.isSuccess
      ? "verified"
      : verifyOtpMutation.isError || Boolean(errors.otp)
        ? "error"
        : "idle";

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

  const handleOtpComplete = () => {
    void handleSubmit(onSubmit)();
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
    resendOtpMutation.mutate(
      { email: targetEmail },
      { onSuccess: startCooldown },
    );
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
              disabled={isBusy || verifyOtpMutation.isSuccess}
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
          <Controller
            control={control}
            name="otp"
            render={({ field }) => (
              <OtpInput
                id="verify-otp"
                value={field.value}
                onChange={(next) => {
                  if (verifyOtpMutation.isError) verifyOtpMutation.reset();
                  field.onChange(next);
                }}
                onBlur={field.onBlur}
                onComplete={handleOtpComplete}
                status={otpStatus}
                disabled={resendOtpMutation.isPending}
                invalid={Boolean(errors.otp)}
                autoFocus={Boolean(stateEmail)}
              />
            )}
          />
        </FormField>

        {/* Allows Enter in the email field to submit when landing without stateEmail */}
        <button type="submit" className="sr-only">
          Verify email
        </button>
      </form>

      <div className="flex items-center justify-between gap-3 border-t border-border-default pt-4 text-xs">
        <span className="text-text-muted">Didn&apos;t receive a code?</span>
        <ResendOtpButton
          disabled={verifyOtpMutation.isPending || verifyOtpMutation.isSuccess}
          isSending={resendOtpMutation.isPending}
          onResend={handleResend}
        />
      </div>
    </AuthLayout>
  );
}