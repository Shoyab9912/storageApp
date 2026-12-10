interface RazorpayFailureResponse {
  error?: {
    code?: string;
    description?: string;
    reason?: string;
  };
}

interface RazorpayCheckoutOptions {
  key: string;
  subscription_id: string;
  name: string;
  description: string;
  theme?: { color?: string };
  handler?: () => void;
  modal?: { ondismiss?: () => void };
}

interface RazorpayInstance {
  open: () => void;
  on: (
    event: "payment.failed",
    callback: (response: RazorpayFailureResponse) => void,
  ) => void;
}

type RazorpayConstructor = new (
  options: RazorpayCheckoutOptions,
) => RazorpayInstance;

function getRazorpayConstructor(): RazorpayConstructor | undefined {
  const win = window as unknown as { Razorpay?: RazorpayConstructor };
  return win.Razorpay;
}

let scriptPromise: Promise<boolean> | null = null;

export function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (getRazorpayConstructor()) return Promise.resolve(true);
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise<boolean>((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => {
      scriptPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });

  return scriptPromise;
}

export async function openSubscriptionCheckout(params: {
  subscriptionId: string;
  tier: string;
  interval: string;
  onSuccess?: () => void;
  onFailure?: (message: string) => void;
  onDismiss?: () => void;
}): Promise<boolean> {
  const loaded = await loadRazorpayScript();
  const RazorpayCtor = getRazorpayConstructor();
  const key = import.meta.env.VITE_RAZORPAY_KEY_ID;

  if (!loaded || !RazorpayCtor || !key) {
    return false;
  }

  const checkout = new RazorpayCtor({
    key,
    subscription_id: params.subscriptionId,
    name: "CloudDrive",
    description: `${params.tier.toUpperCase()} Plan (${params.interval})`,
    theme: { color: "#1A56DB" },
    handler: () => {
      params.onSuccess?.();
    },
    modal: {
      ondismiss: () => {
        params.onDismiss?.();
      },
    },
  });

  checkout.on("payment.failed", (res) => {
    const message =
      res.error?.description ??
      "Payment or mandate authentication failed. Please try again.";
    params.onFailure?.(message);
  });

  checkout.open();
  return true;
}