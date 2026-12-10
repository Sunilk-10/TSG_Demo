export default function Pending({ children = 'Awaiting school approval' }) {
  return (
    <span className="pending-badge">
      <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
        <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <path d="M8 4.5V8l2.2 1.6" fill="none" stroke="currentColor" strokeWidth="1.4" />
      </svg>
      {children}
    </span>
  );
}
