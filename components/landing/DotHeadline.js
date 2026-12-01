"use client";

import { useEffect, useRef } from "react";

/**
 * Dot-matrix headline.
 *
 * Every character is three stacked spans — the glyph, a 3x3 dot cluster and a
 * dot-masked copy of itself — swapping over 0.28s step-end, staggered by --i.
 * The words assemble like a plotter drawing them, once.
 *
 * The readable string is rendered sr-only and the animated copy is aria-hidden,
 * so assistive tech gets the sentence, not the letters.
 */
export default function DotHeadline({
  text,
  as: Tag = "h2",
  className = "",
  delay = 0,
  step = 45,
  id,
}) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // `run` is not React state: it flips once, and its only job is to set an
    // attribute the CSS reads. Writing it straight to the node keeps the effect
    // to the thing effects are for — updating an external system — instead of
    // scheduling a second render (react-hooks/set-state-in-effect).
    const start = () => el.setAttribute("data-dot-run", "");

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      start();
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          start();
          io.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -10% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const words = text.split(" ");
  let index = 0;

  return (
    <Tag
      id={id}
      ref={ref}
      className={`lp2-dot ${className}`}
      style={{
        "--dot-delay": `${delay}ms`,
        "--dot-step": `${step}ms`,
      }}
    >
      <span className="lp2-sr">{text}</span>
      <span aria-hidden="true">
        {words.map((word, wi) => (
          <span key={`${word}-${wi}`}>
            <span className="lp2-word">
              {Array.from(word).map((char, ci) => {
                const i = index++;
                return (
                  <span
                    key={`${char}-${ci}`}
                    className="lp2-char"
                    data-char={char}
                    style={{ "--i": i }}
                  >
                    <span className="lp2-glyph">{char}</span>
                    <span className="lp2-cluster" />
                  </span>
                );
              })}
            </span>
            {wi < words.length - 1 ? " " : null}
          </span>
        ))}
      </span>
    </Tag>
  );
}
