export function AuthBrand() {
  return (
    <div className="flex items-center gap-2.5 text-text-primary">
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-white shadow-sm">
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="h-5 w-5 fill-none"
        >
          <path
            d="M7 3.75h6.25L18 8.5v11.75H7A1.75 1.75 0 0 1 5.25 18.5v-13A1.75 1.75 0 0 1 7 3.75Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M13 3.75V8.5h5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M8.5 13h6.75M8.5 16h4.5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </div>

      <span className="text-lg font-semibold tracking-tight">Cloud Drive</span>
    </div>
  );
}