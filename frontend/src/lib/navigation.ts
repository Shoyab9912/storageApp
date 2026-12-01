type NavigateFn = (to: string, options?: { replace?: boolean }) => void | Promise<void>;

let navigateFn: NavigateFn | null = null;

export function setNavigate(fn: NavigateFn) {
  navigateFn = fn;
}

export function navigateTo(to: string, options?: { replace?: boolean }) {
  if (navigateFn) {
    return navigateFn(to, options);
  }
}