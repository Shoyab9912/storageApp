import { GoogleLogin, type CredentialResponse } from "@react-oauth/google";
import { Button } from "@/components/ui/button";

const GITHUB_AUTH_URL = `${import.meta.env.VITE_API_URL}/auth/github`;

function GithubIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className="h-[18px] w-[18px] shrink-0"
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"
      />
    </svg>
  );
}

interface OAuthButtonsProps {
  disabled?: boolean;
  onGoogleCredential: (idToken: string) => void;
  onGoogleError: (message: string) => void;
}

export function OAuthButtons({
  disabled = false,
  onGoogleCredential,
  onGoogleError,
}: OAuthButtonsProps) {
  const handleGoogleSuccess = (response: CredentialResponse) => {
    if (!response.credential) {
      onGoogleError("Google did not return a valid credential.");
      return;
    }
    onGoogleCredential(response.credential);
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2.5">
        <div className="flex justify-center ">
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() => onGoogleError("Google sign-in failed. Try again.")}
            size="large"
            theme="outline"
            shape="rectangular"
            text="continue_with"
            width="312"
          />
        </div>

        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          onClick={() => {
            window.location.href = GITHUB_AUTH_URL;
          }}
          className="mx-auto flex h-10 w-[312px] max-w-full items-center justify-center gap-2.5 rounded-[4px] border-[#dadce0] bg-white text-sm font-medium text-[#3c4043] shadow-none hover:bg-[#f8f9fa]"
        >
          <GithubIcon />
          Continue with GitHub
        </Button>
      </div>

      <div className="relative py-1">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-border-default" />
        </div>
        <div className="relative flex justify-center text-xs">
          <span className="bg-canvas px-2.5 text-text-muted">or</span>
        </div>
      </div>
    </div>
  );
}