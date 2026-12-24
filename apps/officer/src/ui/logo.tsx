export const Balloon = ({ size = 28 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
    <path d="M16 2.500c6 0 9.500 4 9.500 9 0 4.500-4.500 8.500-6.300 11h-6.400C11 20 6.500 16 6.500 11.500c0-5 3.500-9 9.500-9Z" fill="var(--red)" stroke="currentColor" strokeWidth="1.500" />
    <path d="M16 2.500c-3 2.500-4 5.500-4 9s1.500 8 2.500 11M16 2.500c3 2.500 4 5.500 4 9s-1.500 8-2.500 11" fill="none" stroke="currentColor" strokeWidth="1.100" />
    <path d="M13 25h6l-.600 4.500h-4.800Z" fill="var(--sand)" stroke="currentColor" strokeWidth="1.500" strokeLinejoin="round" />
  </svg>
);

export const Wordmark = () => (
  <span className="wordmark"><Balloon /> Faint Signal</span>
);
