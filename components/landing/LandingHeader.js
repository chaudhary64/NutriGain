"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import Logo from "@/components/ui/Logo";
import { PathLogo } from "@/components/landing/icons";

const SECTIONS = [
  { label: "Features", href: "#features" },
  { label: "How it works", href: "#how" },
  { label: "Pricing", href: "#pricing" },
  { label: "FAQ", href: "#faq" },
];

/**
 * The landing page's own bar.
 *
 * Fixed, 64px, one glass pill on the right holding the section links and the
 * account end. The narrative moves between paper and ink chapters, so the bar
 * reads which ground it is over and swaps to the dark glass — the same
 * data-header-theme contract the sections carry.
 */
export default function LandingHeader() {
  const { user } = useAuth();
  const [dark, setDark] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const probe = 96;
      const sections = Array.from(
        document.querySelectorAll("[data-lp2-theme]"),
      );
      const active = sections.find((el) => {
        const rect = el.getBoundingClientRect();
        return rect.top <= probe && rect.bottom > probe;
      });
      setDark(active?.getAttribute("data-lp2-theme") === "dark");
    };
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const initials =
    (user?.name || "·")
      .split(" ")
      .filter(Boolean)
      .map((word) => word[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "·";

  return (
    <header className={"lp2-bar" + (dark ? " on-night" : "")}>
      <div className="lp2-bar-inner">
        <Link href="/" className="lp2-brand" aria-label="NutriGain home">
          <Logo size={28} className="lp2-brand-mark" />
          <span className="lp2-brand-word">
            NUTRIGAIN<span className="lp2-brand-dot">.</span>
          </span>
        </Link>

        <div className="lp2-bar-pill">
          <nav className="lp2-bar-nav" aria-label="Sections">
            {SECTIONS.map((item) => (
              <a key={item.href} href={item.href} className="lp2-bar-link">
                {item.label}
              </a>
            ))}
          </nav>

          <span className="lp2-bar-sep" aria-hidden="true" />

          {user ? (
            <>
              <Link href="/dashboard" className="lp2-bar-link lp2-bar-dash">
                Dashboard
              </Link>
              <span className="lp2-bar-user" title={user.name}>
                <span className="lp2-avatar" aria-hidden="true">
                  {initials}
                </span>
                <span className="lp2-bar-name">{user.name}</span>
              </span>
            </>
          ) : (
            <>
              <Link href="/login" className="lp2-bar-link lp2-bar-signin">
                Sign in
              </Link>
              <Link href="/register" className="lp2-btn lp2-btn-ink">
                Get started free
              </Link>
            </>
          )}

          <button
            type="button"
            className="lp2-bar-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            <PathLogo open={open} />
          </button>
        </div>
      </div>

      {open && (
        <div
          className="lp2-sheet"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
        >
          <div className="lp2-sheet-head">
            <Link href="/" className="lp2-brand" onClick={() => setOpen(false)}>
              <Logo size={28} className="lp2-brand-mark" />
              <span className="lp2-brand-word">
                NUTRIGAIN<span className="lp2-brand-dot">.</span>
              </span>
            </Link>
            <button
              type="button"
              className="lp2-sheet-close"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
            >
              <span aria-hidden="true">Close</span>
            </button>
          </div>

          <nav className="lp2-sheet-nav" aria-label="Mobile">
            {SECTIONS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="lp2-sheet-row"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="lp2-sheet-foot">
            {user ? (
              <Link
                href="/dashboard"
                className="lp2-btn lp2-btn-ink lp2-btn-lg"
              >
                Open dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/register"
                  className="lp2-btn lp2-btn-ink lp2-btn-lg"
                >
                  Get started free
                </Link>
                <Link
                  href="/login"
                  className="lp2-btn lp2-btn-ghost lp2-btn-lg"
                >
                  Sign in
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
