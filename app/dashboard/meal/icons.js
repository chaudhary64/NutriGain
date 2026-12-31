import { Icon as DashboardIcon, ICONS as shared } from "../Icon";

export function Icon(props) {
  return <DashboardIcon {...props} strokeWidth={1.8} />;
}

export const ICONS = {
  ...shared,
  flame: (
    <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
  ),
  drumstick: (
    <>
      <path d="M9 15c-2.6-2.6-1.3-5.1.5-8A6.3 6.3 0 1 1 17 14.5c-2.9 1.8-5.4 3.1-8 .5Z" fill="currentColor" fillOpacity=".16" />
      <path d="m8 13-3 3a2 2 0 1 0-.8 3.8A2 2 0 1 0 8 19l3-3M13 7.5Q14 6 15.8 6" />
    </>
  ),
  bread: (
    <>
      <path d="M5 11.5C.5 10 1 3.5 12 3.5S23.5 10 19 11.5V19a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19Z" fill="currentColor" fillOpacity=".16" />
      <path d="M7.5 8.5Q9 7 12 7M9 14h.1m4.9-2h.1m-1.6 4.5h.1" />
    </>
  ),
  avocado: (
    <g transform="rotate(25 12 12)">
      <path d="M12 2c4.5 0 5.1 4.8 7.1 9.6a7.7 7.7 0 1 1-14.2 0C6.9 6.8 7.5 2 12 2Z" fill="currentColor" fillOpacity=".16" />
      <circle cx="12" cy="14.5" r="3.3" fill="currentColor" />
    </g>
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
