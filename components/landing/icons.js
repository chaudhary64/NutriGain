/**
 * Landing page marks. Inline stroke SVGs in Lucide geometry, so the page ships
 * no icon font and no third-party icon dependency.
 */

const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": "true",
  focusable: "false",
};

export function PathLogo({ open }) {
  return open ? (
    <svg {...base} strokeWidth={1.75} className="lp2-ico">
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  ) : (
    <svg {...base} strokeWidth={1.75} className="lp2-ico">
      <path d="M4 7h16" />
      <path d="M4 12h16" />
      <path d="M9 17h11" />
    </svg>
  );
}

export function IconToday({ className = "lp2-ico" }) {
  return (
    <svg {...base} className={className}>
      <rect width="7" height="7" x="3" y="3" rx="1" />
      <rect width="7" height="7" x="14" y="3" rx="1" />
      <rect width="7" height="7" x="14" y="14" rx="1" />
      <rect width="7" height="7" x="3" y="14" rx="1" />
    </svg>
  );
}

export function IconMeal({ className = "lp2-ico" }) {
  return (
    <svg {...base} className={className}>
      <path d="M3 11h18" />
      <path d="M5 11a7 7 0 0 1 14 0" />
      <path d="M4 15h16" />
      <path d="M7 19h10" />
    </svg>
  );
}

export function IconGym({ className = "lp2-ico" }) {
  return (
    <svg {...base} className={className}>
      <path d="M6.5 6.5v11" />
      <path d="M17.5 6.5v11" />
      <path d="M3 9v6" />
      <path d="M21 9v6" />
      <path d="M6.5 12h11" />
    </svg>
  );
}

export function IconProgress({ className = "lp2-ico" }) {
  return (
    <svg {...base} className={className}>
      <path d="M3 3v18h18" />
      <path d="m7 14 4-4 3 3 5-6" />
    </svg>
  );
}

export function IconAccount({ className = "lp2-ico" }) {
  return (
    <svg {...base} className={className}>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
    </svg>
  );
}

export function IconSearch({ className = "lp2-ico" }) {
  return (
    <svg {...base} className={className}>
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

export function IconChevron({ className = "lp2-ico" }) {
  return (
    <svg {...base} strokeWidth={1.75} className={className}>
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}

export function IconCheck({ className = "lp2-ico" }) {
  return (
    <svg {...base} strokeWidth={2.2} className={className}>
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

export function IconArrow({ className = "lp2-ico" }) {
  return (
    <svg {...base} strokeWidth={1.75} className={className}>
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  );
}

export function IconTrophy({ className = "lp2-ico" }) {
  return (
    <svg {...base} className={className}>
      <path d="M7 4h10v5a5 5 0 0 1-10 0Z" />
      <path d="M7 5H4v2a3 3 0 0 0 3 3" />
      <path d="M17 5h3v2a3 3 0 0 1-3 3" />
      <path d="M12 14v3" />
      <path d="M9 20h6" />
    </svg>
  );
}

export function IconFlame({ className = "lp2-ico" }) {
  return (
    <svg {...base} className={className}>
      <path d="M12 3c1.5 3.5 0 5-1.5 6.5S8 12 8 14a4 4 0 0 0 8 0c0-1.5-.5-2.5-1.5-3.5" />
      <path d="M12 21a7 7 0 0 0 7-7c0-4-3-6.5-4.5-9" />
    </svg>
  );
}
