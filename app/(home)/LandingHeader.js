"use client";

import { useEffect, useRef, useState } from "react";
import Logo from "@/components/Logo";
import AccountLinks from "./AccountLinks";
import { PathLogo } from "./icons";

export default function LandingHeader() {
  const [open, setOpen] = useState(false);
  const toggle = useRef(null);
  const header = useRef(null);

  useEffect(() => {
    const close = (event) => {
      if (!header.current?.contains(event.target)) setOpen(false);
    };
    const escape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    if (!open) return;
    document.addEventListener("keydown", escape);
    document.addEventListener("pointerdown", close);
    document.addEventListener("focusin", close);
    return () => {
      document.removeEventListener("keydown", escape);
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("focusin", close);
    };
  }, [open]);

  return (
    <header className="ng-bar" ref={header}>
      <div className="ng-wrap">
        <a className="ng-brand" href="#main" onClick={() => setOpen(false)}>
          <Logo size={40} />
          NutriGain
        </a>
        <div className="ng-account" onClick={() => setOpen(false)}>
          <AccountLinks header />
        </div>
        <button
          ref={toggle}
          aria-controls="ng-links"
          aria-expanded={open}
          className="ng-toggle"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen(!open)}
        >
          <PathLogo open={open} />
        </button>
        <nav
          data-lenis-prevent=""
          id="ng-links"
          className={open ? "is-open" : ""}
          aria-label="Main"
          onClick={() => setOpen(false)}
        >
          <a href="#features">Features</a>
          <a href="#how">How it works</a>
          <a href="#pricing">Pricing</a>
          <a href="#faq">FAQ</a>
          <div className="ng-mobile-account">
            <AccountLinks header />
          </div>
        </nav>
      </div>
    </header>
  );
}
