"use client";

import { useEffect, useRef } from "react";

/**
 * Scroll reveal: settles 20px up and fades in once, when it enters view.
 *
 * The hidden start is rendered on the server (`data-reveal-run` is in the
 * markup, not added after mount). Setting it from an effect meant the first
 * paint showed the finished element and the reveal then snapped it back to
 * opacity 0 — a visible-then-fade-away flash on every load. `page.js` carries
 * a <noscript> rule that restores the finished state when JS never runs.
 *
 * `threshold: 0` rather than a ratio: the hero panel is taller than a laptop
 * viewport, so a 0.2 ratio could never be satisfied and it revealed only once
 * the reader scrolled.
 */
export function Reveal({
  children,
  className = "",
  delay = 0,
  index = 0,
  y = 20,
}) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Reduced motion keeps the finished state; CSS already forces it.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          el.setAttribute("data-inview", "");
          io.disconnect();
        }
      },
      { threshold: 0, rootMargin: "0px 0px -8% 0px" },
    );

    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      data-reveal=""
      data-reveal-run=""
      className={className}
      style={{
        "--reveal-delay": `${delay}ms`,
        "--reveal-y": `${y}px`,
        "--i": index,
      }}
    >
      {children}
    </div>
  );
}
