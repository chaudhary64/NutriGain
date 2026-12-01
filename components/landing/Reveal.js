"use client";

import { useEffect, useRef } from "react";

/**
 * Scroll reveal: settles 20px up and fades in once, when it enters view.
 *
 * Initial styles live in CSS, not JS, so a no-JS visitor gets the finished
 * state: the hidden start only applies once data-reveal-run is present, which
 * this component sets after mount.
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
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    el.setAttribute("data-reveal-run", "");
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          el.setAttribute("data-inview", "");
          io.disconnect();
        }
      },
      { threshold: 0.2, rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      data-reveal=""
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
