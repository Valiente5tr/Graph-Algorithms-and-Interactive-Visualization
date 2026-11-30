interface BrandMarkProps {
  size?: number;
}

/** Gota de agua con un pequeño grafo: el símbolo de AQUANET. */
export default function BrandMark({ size = 28 }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden="true"
      focusable="false"
    >
      <path
        fill="var(--water)"
        d="M16 2.5C11.2 8.6 6.5 13.9 6.5 19.4a9.5 9.5 0 0 0 19 0C25.5 13.9 20.8 8.6 16 2.5z"
      />
      <path
        d="M11.8 18.6 19.6 16.4M11.8 18.6 15.6 24.2M19.6 16.4 15.6 24.2"
        stroke="#fff"
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="11.8" cy="18.6" r="2.1" fill="#fff" />
      <circle cx="19.6" cy="16.4" r="2.1" fill="#fff" />
      <circle cx="15.6" cy="24.2" r="2.1" fill="#fff" />
    </svg>
  );
}
