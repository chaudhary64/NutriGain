"use client";

import { useEffect } from "react";
import AdminConsoleSkeleton from "./AdminSkeleton";
import "./admin.css";

function AdminIcon({ size, children }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export const icons = {
  pencil: (
    <AdminIcon size={15}>
      <path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
      <path d="m15 5 4 4" />
    </AdminIcon>
  ),
  trash: (
    <AdminIcon size={15}>
      <path d="M3 6h18" />
      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
      <line x1="10" x2="10" y1="11" y2="17" />
      <line x1="14" x2="14" y1="11" y2="17" />
    </AdminIcon>
  ),
  x: (
    <AdminIcon size={18}>
      <path d="M6 18L18 6M6 6l12 12" />
    </AdminIcon>
  ),
  calendar: (
    <AdminIcon size={16}>
      <path d="M8 2v4" />
      <path d="M16 2v4" />
      <rect width="18" height="18" x="3" y="4" rx="2" />
      <path d="M3 10h18" />
    </AdminIcon>
  ),
  search: (
    <AdminIcon size={15}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.2-3.2" />
    </AdminIcon>
  ),
};

export function scrollToEditor(target) {
  target?.scrollIntoView({
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "instant"
      : "smooth",
    block: "center",
  });
}

export function AdminSearch({ value, onChange, placeholder, label }) {
  return (
    <div className="adm-search">
      {icons.search}
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label}
      />
      {value && (
        <button
          type="button"
          className="adm-search-x"
          onClick={() => onChange("")}
          aria-label="Clear search"
        >
          {icons.x}
        </button>
      )}
    </div>
  );
}

export default function AdminSection({
  title,
  blurb,
  loading,
  notice,
  setNotice,
  children,
}) {
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [notice, setNotice]);

  if (loading) {
    return <AdminConsoleSkeleton />;
  }

  return (
    <div className="adm brand-page ng-container py-8">
      {/* Page header */}
      <div className="adm-head">
        <p className="adm-crumb">Admin</p>
        <h1 className="adm-h1">{title}</h1>
        <p className="adm-sub">{blurb}</p>
      </div>

      {notice && (
        <div className={`adm-notice ${notice.tone}`} role="status">
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="adm-icon"
            aria-label="Dismiss message"
          >
            {icons.x}
          </button>
        </div>
      )}

      {children}
    </div>
  );
}
