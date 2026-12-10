import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { FormField } from "@/components/auth/FormField";
import { OAuthButtons } from "@/components/auth/OAuthButtons";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthMutations } from "@/hooks/useAuth";
import { getApiErrorMessage } from "@/lib/queryClient";
import { type LoginFormValues, loginSchema } from "@/validators/auth.validator";

export function LoginPage() {
  const [oauthError, setOauthError] = useState<string | null>(null);
  const { loginMutation, googleLoginMutation } = useAuthMutations();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const isBusy = loginMutation.isPending || googleLoginMutation.isPending;

  const errorMessage =
    oauthError ??
    (loginMutation.error
      ? getApiErrorMessage(
          loginMutation.error,
          "Unable to sign in. Check your credentials.",
        )
      : googleLoginMutation.error
        ? getApiErrorMessage(
            googleLoginMutation.error,
            "Unable to sign in with Google.",
          )
        : null);

  const onSubmit = (values: LoginFormValues) => {
    setOauthError(null);
    loginMutation.mutate(values);
  };

  return (
    <AuthLayout
      title="Sign in"
      description="Access your files, folders, and shared items."
      errorMessage={errorMessage}
      footer={
        <p className="text-xs text-text-secondary">
          Don&apos;t have an account?{" "}
          <Link
            to="/register"
            className="font-medium text-brand hover:text-brand-hover hover:underline"
          >
            Create account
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

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="space-y-4"
      >
        <FormField id="login-email" label="Email" error={errors.email?.message}>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            autoFocus
            placeholder="name@example.com"
            disabled={isBusy}
            aria-invalid={Boolean(errors.email)}
            className="h-10 rounded-md bg-canvas text-sm"
            {...register("email")}
          />
        </FormField>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="login-password"
              className="block text-xs font-medium text-text-primary"
            >
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-xs font-medium text-brand hover:text-brand-hover hover:underline"
            >
              Forgot password?
            </Link>
          </div>

          <PasswordInput
            id="login-password"
            autoComplete="current-password"
            placeholder="Enter your password"
            disabled={isBusy}
            aria-invalid={Boolean(errors.password)}
            {...register("password")}
          />

          {errors.password && (
            <p className="text-xs text-danger">{errors.password.message}</p>
          )}
        </div>

        <Button
          type="submit"
          disabled={isBusy}
          className="h-10 w-full rounded-md bg-brand text-sm font-medium text-white hover:bg-brand-hover"
        >
          {loginMutation.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Signing in…
            </>
          ) : (
            "Sign in"
          )}
        </Button>
      </form>
    </AuthLayout>
  );
}