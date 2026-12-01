"use client";

import { useEffect, useRef } from "react";

/**
 * The liquid field: a rounded frame holding eight radial bands over a dark
 * gradient. The bands parallax with the pointer and drift on a slow loop.
 *
 * Pointer movement only writes two CSS variables, so nothing re-renders.
 */
export default function PaintPanel({
  children,
  tone = "ember",
  className = "",
}) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!window.matchMedia("(hover: hover)").matches) return;

    let frame = 0;
    const move = (event) => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const rect = el.getBoundingClientRect();
        el.style.setProperty(
          "--mx",
          ((event.clientX - rect.left) / rect.width - 0.5) * 2,
        );
        el.style.setProperty(
          "--my",
          ((event.clientY - rect.top) / rect.height - 0.5) * 2,
        );
      });
    };
    const leave = () => {
      el.style.setProperty("--mx", "0");
      el.style.setProperty("--my", "0");
    };

    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={ref} className={`lp2-paint lp2-paint-${tone} ${className}`}>
      <div className="lp2-liquid" aria-hidden="true">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((band) => (
          <span key={band} className={`lp2-band lp2-band-${band}`} />
        ))}
      </div>
      <div className="lp2-paint-body">{children}</div>
    </div>
  );
}
