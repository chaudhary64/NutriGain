"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/providers/AuthContext";
import { useTheme } from "@/providers/ThemeContext";
import NavIcon from "@/components/NavIcon";
import { Underline } from "@/components/HeroArt";
import Logo from "@/components/Logo";

// The browser keeps focus in the menu and restores it on dismissal.
function showMenu(dialog) {
  dialog.showModal();
  return () => dialog.close();
}

/**
 * Shared application shell.
 *
 * Two chromes, one source of truth:
 *
 *  - "dashboard" / "admin" — a fixed left sidebar: brand at the top, the
 *    vertical nav, and identity + appearance + logout pinned to
 *    the foot. The content column scrolls beside it. Below 1024px the
 *    sidebar collapses into a sticky top bar plus a full-screen menu, so no
 *    destination is lost on small screens.
 *
 * The sidebar is a real <aside> landmark and its rows carry aria-current,
 * so keyboard and screen-reader users get the same map as sighted ones.
 * Theme-aware via the --shell-* tokens in globals.css.
 */
export default function AppShell({ variant = "dashboard", navSlot, children }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme, setTheme } = useTheme();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isAdmin = variant === "admin";

  // Lock body scroll and close on Escape while the full-screen menu is open.
  useEffect(() => {
    if (!mobileMenuOpen) return;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = () => {
      if (desktop.matches) setMobileMenuOpen(false);
    };
    desktop.addEventListener("change", closeOnDesktop);
    document.addEventListener("keydown", onKey);
    return () => {
      desktop.removeEventListener("change", closeOnDesktop);
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
    };
  }, [mobileMenuOpen]);

  // One nav model feeds both the sidebar and the mobile menu.
  const navItems = useMemo(() => {
    if (isAdmin) {
      return [
        {
          label: "Overview",
          href: "/admin",
          icon: "overview",
          strict: true,
        },
        { label: "Meals", href: "/admin/meals", icon: "meal" },
        { label: "Gym", href: "/admin/gym", icon: "gym" },
        {
          label: "Users",
          href: "/admin/users",
          icon: "users",
          // The member record is part of the directory, so it keeps Users lit.
          match: "/admin/user",
        },
      ];
    }
    const items = [
      { label: "Today", href: "/dashboard", icon: "feed", strict: true },
      { label: "Meals", href: "/dashboard/meal", icon: "meal" },
      { label: "Gym", href: "/dashboard/gym", icon: "gym" },
      { label: "Progress", href: "/dashboard/stats", icon: "progress" },
    ];
    // Admins are users too — the console is one extra row, never a second app.
    if (user?.isAdmin)
      items.push({ label: "Admin", href: "/admin", icon: "overview" });
    return items;
  }, [isAdmin, user?.isAdmin]);

  const isActive = (item) => {
    if (item.match) {
      return (
        pathname === item.href ||
        pathname.startsWith(item.href + "/") ||
        pathname === item.match ||
        pathname.startsWith(item.match + "/")
      );
    }
    return item.strict
      ? pathname === item.href
      : pathname === item.href || pathname.startsWith(item.href + "/");
  };

  const initials =
    (user?.name || "")
      .split(" ")
      .filter(Boolean)
      .map((w) => w[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "·";

  const homeHref = isAdmin ? "/admin" : "/dashboard";

  const brand = (
    <Link
      href={homeHref}
      className="sb-brand"
      onClick={mobileMenuOpen ? () => setMobileMenuOpen(false) : undefined}
    >
      <Logo size={34} variant={theme === "dark" ? "night" : "solid"} />
      NutriGain
    </Link>
  );

  const section = isAdmin ? "Admin" : "Daily log";

  /* Both glyphs are drawn so the icon can morph between them rather than snap.
     The visible one is the action, not the state: a sun in dark mode, a moon in
     light mode — the page already tells you which mode you are in.

     A button whose name is the action it performs, not a switch: APG requires a
     switch's label to stay the same as its state flips, and this one is named
     for what pressing it will do. */
  const themeToggle = (showLabel = false) => (
    <button
      type="button"
      onClick={toggleTheme}
      className="sb-icon"
      aria-label={
        theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
      }
      title={theme === "dark" ? "Light mode" : "Dark mode"}
    >
      <span
        className={"sb-theme-glyph" + (theme === "light" ? " is-moon" : "")}
        aria-hidden="true"
      >
        <NavIcon name="sun" className="sb-theme-sun" />
        <NavIcon name="moon" className="sb-theme-moon" />
      </span>
      {showLabel && (theme === "dark" ? "Light mode" : "Dark mode")}
    </button>
  );

  const logoutButton = (
    <button
      onClick={logout}
      className="sb-icon sb-icon-danger"
      aria-label="Log out"
      title="Log out"
    >
      <NavIcon name="logout" />
      {isAdmin && "Log out"}
    </button>
  );

  // Nav rows — icon + label, accent-tinted when current.
  const navList = (items, onPick) => (
    <ul className="sb-list">
      {items.map((item, index) => {
        const active = isActive(item);
        return (
          <li key={item.href} style={{ "--sb-index": index }}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              onClick={onPick}
              className={"sb-row" + (active ? " on" : "")}
            >
              <span className="sb-ico" aria-hidden="true">
                <NavIcon name={item.icon} />
              </span>
              <span>{item.label}</span>
              {active && (
                <svg className="sb-star" viewBox="0 0 42 46" aria-hidden="true">
                  <path d="M20 0Q24 20 42 22Q22 25 20 46Q17 25 0 24Q17 21 20 0Z" />
                </svg>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );

  // ------------------------------------------------------------------
  // Sidebar — dashboard + admin chrome
  // ------------------------------------------------------------------
  const identity = (
    <div className="sb-user">
      <span className="sb-ava" aria-hidden="true">
        {initials}
      </span>
      <span className="sb-user-txt">
        <b title={user?.name}>{user?.name || "Guest"}</b>
        <span>{isAdmin ? "Admin" : "Signed in"}</span>
      </span>
    </div>
  );

  const memberFooter = (
    <div className="sb-member">
      <Link
        className="sb-user"
        href="/dashboard/account"
        aria-current={
          isActive({ href: "/dashboard/account" }) ? "page" : undefined
        }
        onClick={() => setMobileMenuOpen(false)}
      >
        <span className="sb-ava" aria-hidden="true">
          {initials}
        </span>
        <span className="sb-user-txt">
          <b title={user?.name}>{user?.name || "Guest"}</b>
          <span>Account settings</span>
        </span>
        <NavIcon name="arrow" />
      </Link>
      <div className="sb-tools">
        <div role="group" aria-label="Appearance" className="sb-modes">
          {["light", "dark"].map((mode) => (
            <button
              key={mode}
              type="button"
              aria-pressed={theme === mode}
              onClick={() => setTheme(mode)}
            >
              <NavIcon name={mode === "light" ? "sun" : "moon"} />
              {mode === "light" ? "Light" : "Dark"}
            </button>
          ))}
        </div>
        {logoutButton}
      </div>
    </div>
  );

  const sidebar = (
    <aside className="sb" aria-label="Primary">
      <div className="sb-head">{brand}</div>

      <nav className="sb-nav" aria-label="Sections">
        <p className="sb-section">
          {section}
          {!isAdmin && <Underline />}
        </p>
        {navList(navItems)}
      </nav>

      {isAdmin ? (
        <div className="sb-foot">
          {identity}
          <div className="sb-acts">
            {themeToggle(true)}
            {logoutButton}
          </div>
        </div>
      ) : (
        memberFooter
      )}
    </aside>
  );

  // ------------------------------------------------------------------
  // Mobile chrome — sticky top bar + full-screen menu
  // ------------------------------------------------------------------
  const mobileBar = (
    <div className="sb-mbar">
      {brand}
      <div className="flex items-center gap-1">
        {themeToggle()}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="sb-icon sb-menu-toggle"
          aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-menu"
        >
          <NavIcon name={mobileMenuOpen ? "close" : "menu"} />
        </button>
      </div>
    </div>
  );

  // ------------------------------------------------------------------
  // Render
  // ------------------------------------------------------------------

  return (
    <div
      data-shell={variant}
      className="app-shell min-h-screen bg-[var(--shell-bg)] text-[var(--shell-ink)] font-sans selection:bg-[var(--shell-accent)] selection:text-[var(--shell-on-accent)]"
    >
      {/* Bypass block: the sidebar repeats on every page, so keyboard and
          screen-reader users get to skip it. */}
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <div className="sb-wrap">{sidebar}</div>

      {/* Mobile bar */}
      <div className="sb-mwrap">{mobileBar}</div>

      {/* Content column — offset by the sidebar on desktop. */}
      <div className="sb-main" id="main">
        {navSlot && (
          <div className="sb-context">
            <div className="ng-container">{navSlot}</div>
          </div>
        )}
        {children}
      </div>

      {/* Full-screen mobile menu — outside the bar so backdrop-filter can't
          become its containing block and clip it. */}
      {mobileMenuOpen && (
        <dialog
          ref={showMenu}
          onCancel={() => setMobileMenuOpen(false)}
          onClick={(event) => {
            if (
              event.target === event.currentTarget &&
              event.clientX < event.currentTarget.getBoundingClientRect().left
            ) {
              setMobileMenuOpen(false);
            }
          }}
          id="mobile-menu"
          className="sb-menu"
          aria-label="Menu"
        >
          <div className="sb-menu-head ng-container">
            {brand}
            <div className="flex items-center gap-1">
              {isAdmin && themeToggle()}
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="sb-icon sb-menu-toggle"
                aria-label="Close menu"
              >
                <NavIcon name="close" />
              </button>
            </div>
          </div>

          <nav className="sb-menu-body ng-container" aria-label="Mobile">
            <p className="sb-section">
              {section}
              <Underline />
            </p>
            {navList(navItems, () => setMobileMenuOpen(false))}
          </nav>

          {isAdmin ? (
            <div className="sb-menu-foot ng-container">
              {identity}
              {logoutButton}
            </div>
          ) : (
            memberFooter
          )}
        </dialog>
      )}
    </div>
  );
}
