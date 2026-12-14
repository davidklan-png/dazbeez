export function Wordmark() {
  return (
    <span className="inline-flex items-center gap-2 text-[1.75rem] leading-none font-[760] tracking-[-0.065em]">
      <svg
        width="39"
        height="38"
        viewBox="0 0 42 40"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.7"
        strokeLinejoin="round"
      >
        <path d="M21 16C7 20 -1 10 5 5S19 6 21 16ZM21 16C35 20 43 10 37 5S23 6 21 16Z" />
        <path d="M21 14c16 0 14 17 0 23C7 31 5 14 21 14Z" fill="#ffbf18" />
        <path d="M11 22h20m-18 6h16" strokeWidth="3.4" />
      </svg>
      Dazbeez
    </span>
  );
}

export function Arrow({ direction = "up" }: { direction?: "up" | "right" | "down" }) {
  return (
    <svg
      aria-hidden="true"
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        transform={`rotate(${direction === "up" ? -45 : direction === "down" ? 90 : 0} 12 12)`}
        d="M3 12h18m-8-8 8 8-8 8"
      />
    </svg>
  );
}
