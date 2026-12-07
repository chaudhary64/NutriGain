/**
 * Scroll reveal: settles 20px up and fades in once, when it enters view.
 *
 * The hidden start is a stylesheet rule (`[data-reveal]` in landing.css), not
 * something an effect adds, so the first paint never shows the finished
 * element and then snap it back to opacity 0. `page.js` carries a <noscript>
 * rule that restores the finished state when JS never runs.
 *
 * No hooks and no client bundle: the delays ride along as data attributes and
 * `LandingMotion` builds the ScrollTrigger from them. `index` staggers
 * siblings that share a row, offsetting them 90ms apart.
 */
export function Reveal({
  children,
  className = "",
  delay = 0,
  index = 0,
  y = 20,
}) {
  return (
    <div
      data-reveal=""
      data-reveal-delay={delay}
      data-reveal-index={index}
      className={className}
      style={{ "--reveal-y": `${y}px` }}
    >
      {children}
    </div>
  );
}
