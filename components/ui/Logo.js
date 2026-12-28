export default function Logo({ size = 24, className = "", variant = "solid" }) {
  const night = variant === "night";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M10 82V33a21 21 0 0 1 42 0v34a20 20 0 0 0 40 0V52H77"
        fill="none"
        stroke={night ? "#fcf9f0" : "#133d2d"}
        strokeWidth="16"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="83" cy="23" r="11" fill={night ? "#ff9650" : "#ef752c"} />
    </svg>
  );
}
