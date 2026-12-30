import { Icon as DashboardIcon, ICONS as shared } from "../Icon";

export function Icon(props) {
  return <DashboardIcon {...props} strokeWidth={1.8} />;
}

export const ICONS = {
  ...shared,
  flame: (
    <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
  ),
  /* Food-source macro glyphs, drawn to match the system stroke style. A meat
     leg for protein and a grain ear for carbs: the two pictures people read as
     those nutrients, where the earlier drumstick's detached knuckles read as a
     magnifying glass and stacked chevrons read as an arrow. */
  drumstick: (
    <>
      <path d="M16.2 3.4c3 0 4.9 2.4 4.9 4.9 0 1.5-.6 2.8-1.6 3.8l-4.6 4.6a2.9 2.9 0 0 1-4.1 0l-1.9-1.9a2.9 2.9 0 0 1 0-4.1l4.6-4.6c1-1 2.1-1.7 2.7-2.7z" />
      <circle cx="7.4" cy="18.4" r="2.2" />
      <path d="M11.4 14.4 9 16.8" />
    </>
  ),
  wheat: (
    <>
      <path d="M12 21.5v-6" />
      <path d="M12 15.5c-2.6 0-4-1.6-4-4.2 2.6 0 4 1.6 4 4.2z" />
      <path d="M12 15.5c2.6 0 4-1.6 4-4.2-2.6 0-4 1.6-4 4.2z" />
      <path d="M12 11.3c-2.6 0-4-1.6-4-4.2 2.6 0 4 1.6 4 4.2z" />
      <path d="M12 11.3c2.6 0 4-1.6 4-4.2-2.6 0-4 1.6-4 4.2z" />
      <path d="M12 7.1V2.5" />
    </>
  ),
  avocado: (
    <>
      <path d="M12 3c3.2 3.2 6.5 7 6.5 11.2a6.5 6.5 0 0 1-13 0C5.5 10 8.8 6.2 12 3z" />
      <circle cx="12" cy="14.2" r="2.8" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M8 3v4M16 3v4M3 10h18" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8h.01M11 12h1v4h1" />
    </>
  ),
  chevL: <path d="m15 18-6-6 6-6" />,
  chevR: <path d="m9 18 6-6-6-6" />,
  chevD: <path d="m6 9 6 6 6-6" />,
  pencil: (
    <>
      <path d="M4 20h4l10.4-10.4a2.1 2.1 0 0 0-3-3L5 17v3z" />
      <path d="m13.4 6.6 4 4" />
    </>
  ),
  zap: <path d="M13 2 4 14h6l-1 8 9-12h-6l1-8z" />,
};
