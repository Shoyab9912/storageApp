import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { FormField } from "@/components/auth/FormField";
import { OAuthButtons } from "@/components/auth/OAuthButtons";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthMutations } from "@/hooks/useAuth";
import { getApiErrorMessage } from "@/lib/queryClient";
import {
  registerSchema,
  type RegisterFormValues,
} from "@/validators/auth.validator";

export function RegisterPage() {
  const navigate = useNavigate();
  const [oauthError, setOauthError] = useState<string | null>(null);
  const { registerMutation, googleLoginMutation } = useAuthMutations();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const isBusy = registerMutation.isPending || googleLoginMutation.isPending;

  const errorMessage =
    oauthError ??
    (registerMutation.error
      ? getApiErrorMessage(
          registerMutation.error,
          "Unable to create your account. Please try again.",
        )
      : googleLoginMutation.error
        ? getApiErrorMessage(
            googleLoginMutation.error,
            "Unable to sign in with Google.",
          )
        : null);

  const onSubmit = ({ confirmPassword, ...payload }: RegisterFormValues) => {
    void confirmPassword;
    setOauthError(null);
    registerMutation.mutate(payload, {
      onSuccess: () => {
        navigate("/verify-otp", { state: { email: payload.email } });
      },
    });
  };

  return (
    <AuthLayout
      title="Create an account"
      description="Start with 3 GB of free cloud storage."
      errorMessage={errorMessage}
      footer={
        <p className="text-xs text-text-secondary">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-medium text-brand hover:text-brand-hover hover:underline"
          >
            Sign in
          </Link>
        </p>
      }
      legal={
        <>
          By continuing, you agree to the{" "}
          <Link
            to="/terms"
            className="font-medium text-brand hover:text-brand-hover hover:underline"
          >
            Terms of Service
          </Link>{" "}
          and{" "}
          <Link
            to="/privacy"
            className="font-medium text-brand hover:text-brand-hover hover:underline"
          >
            Privacy Policy
          </Link>
          .
        </>
      }
    >
      <OAuthButtons
        disabled={isBusy}
        onGoogleCredential={(idToken) => {
          setOauthError(null);
          googleLoginMutation.mutate({ idToken });
        }}
        onGoogleError={setOauthError}
      />

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <FormField
          id="register-name"
          label="Full name"
          error={errors.name?.message}
        >
          <Input
            id="register-name"
            type="text"
            autoComplete="name"
            autoFocus
            placeholder="Alex Morgan"
            disabled={isBusy}
            aria-invalid={Boolean(errors.name)}
            className="h-10 rounded-md bg-canvas text-sm"
            {...register("name")}
          />
        </FormField>

        <FormField
          id="register-email"
          label="Email"
          error={errors.email?.message}
        >
          <Input
            id="register-email"
            type="email"
            autoComplete="email"
            placeholder="name@example.com"
            disabled={isBusy}
            aria-invalid={Boolean(errors.email)}
            className="h-10 rounded-md bg-canvas text-sm"
            {...register("email")}
          />
        </FormField>

        <FormField
          id="register-password"
          label="Password"
          error={errors.password?.message}
        >
          <PasswordInput
            id="register-password"
            autoComplete="new-password"
            placeholder="Min. 8 chars, Aa, 0-9, symbol"
            disabled={isBusy}
            aria-invalid={Boolean(errors.password)}
            {...register("password")}
          />
        </FormField>

        <FormField
          id="register-confirm-password"
          label="Confirm password"
          error={errors.confirmPassword?.message}
        >
          <PasswordInput
            id="register-confirm-password"
            autoComplete="new-password"
            placeholder="Re-enter your password"
            disabled={isBusy}
            aria-invalid={Boolean(errors.confirmPassword)}
            {...register("confirmPassword")}
          />
        </FormField>

        <Button
          type="submit"
          disabled={isBusy}
          className="h-10 w-full rounded-md bg-brand text-sm font-medium text-white hover:bg-brand-hover"
        >
          {registerMutation.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Creating account…
            </>
          ) : (
            "Create account"
          )}
        </Button>
      </form>
    </AuthLayout>
  );
}
