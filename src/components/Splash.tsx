export default function Splash({ label }: { label?: string }) {
  return (
    <div className="splash">
      <div className="splash-mark" aria-hidden>
        <svg viewBox="0 0 64 64" width="34" height="34">
          <path
            d="M14 20c0-2.6 2.1-4.7 4.7-4.7h26.6c2.6 0 4.7 2.1 4.7 4.7v15.3c0 2.6-2.1 4.7-4.7 4.7H30.5L22 46.8V40h-3.3c-2.6 0-4.7-2.1-4.7-4.7V20Z"
            fill="white"
          />
        </svg>
      </div>
      <div className="splash-text">BuddyGram</div>
      <div className="spinner" />
      {label ? <div className="splash-sub">{label}</div> : null}
    </div>
  );
}
