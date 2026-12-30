"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import HeroArt, { Underline } from "@/components/HeroArt";
import Logo from "@/components/Logo";
import { useAuth } from "@/providers/AuthContext";
import "../landing.css";
import "./account-entry.css";
import "./auth.css";

/* ------------------------------------------------------------------ */
/* Pieces shared by both auth pages — one definition each, so /login   */
/* and /register cannot drift apart again.                             */
/* ------------------------------------------------------------------ */

/** Password reveal control. `aria-pressed` keeps it honest for screen readers. */
export function EyeToggler({ shown, onToggle, controls }) {
  return (
    <button
      type="button"
      className="au-eye"
      onClick={onToggle}
      aria-pressed={shown}
      aria-controls={controls}
      aria-label={shown ? "Hide password" : "Show password"}
      title={shown ? "Hide password" : "Show password"}
    >
      {shown ? (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M3 3l18 18" />
          <path d="M10.6 10.7a2 2 0 002.8 2.8" />
          <path d="M9.9 5.2A9.6 9.6 0 0112 5c5 0 9 4.5 9 7a11 11 0 01-3 4.3M6.3 6.9A12.4 12.4 0 003 12c0 2.5 4 7 9 7a9.4 9.4 0 004.2-1" />
        </svg>
      ) : (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M3 12c0-2.5 4-7 9-7s9 4.5 9 7-4 7-9 7-9-4.5-9-7z" />
          <circle cx="12" cy="12" r="2.6" />
        </svg>
      )}
    </button>
  );
}

/** Server-side failure surface — rate limits, bad credentials, offline. */
export function AuthAlert({ children }) {
  return (
    <div className="au-alert" role="alert">
      <svg
        viewBox="0 0 20 20"
        fill="currentColor"
        width="15"
        height="15"
        aria-hidden="true"
      >
        <path
          fillRule="evenodd"
          d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
          clipRule="evenodd"
        />
      </svg>
      <span>{children}</span>
    </div>
  );
}

/** The CTA: label on the left, arrow (or spinner) on the right. */
export function AuthSubmit({ loading, label, loadingLabel, disabled = false }) {
  return (
    <button type="submit" className="au-btn" disabled={loading || disabled}>
      <span>{loading ? loadingLabel : label}</span>
      {loading ? (
        <span className="au-spin" aria-hidden="true" />
      ) : (
        <svg
          className="au-arrow"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M4 12h15M13 6l6 6-6 6" />
        </svg>
      )}
    </button>
  );
}

export function AuthHeading({ children, accent }) {
  return (
    <h1 className="au-h1">
      {children}{" "}
      <em>
        {accent}
        <Underline />
      </em>
    </h1>
  );
}

export default function AuthShell({ next = "", variant, children }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  // Already signed in: skip the form entirely. `next` wins so a bounced
  // deep link still lands where the athlete was headed.
  useEffect(() => {
    if (loading || !user) return;
    const fallback = user.isAdmin
      ? "/admin"
      : user.onboardedAt
        ? "/dashboard"
        : "/onboarding";
    router.replace(next || fallback);
  }, [user, loading, next, router]);

  return <AccountFrame variant={variant}>{children}</AccountFrame>;
}

export function AccountFrame({ children, onboarding = false, variant }) {
  return (
    <div className={onboarding ? "au au-account au-setup" : "au au-account"}>
      <header className="au-bar">
        <Link href="/" className="au-lock">
          <Logo size={34} />
          NutriGain
        </Link>
        {onboarding ? (
          <span className="au-step">Step 2 of 2</span>
        ) : (
          <Link href="/" className="au-foot-link">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M20 12H4m7-7-7 7 7 7"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Back home
          </Link>
        )}
      </header>
      <main className="au-pane">
        <HeroArt variant={onboarding ? "onboarding" : variant} />
        <div className="au-col">{children}</div>
      </main>
    </div>
  );
}
