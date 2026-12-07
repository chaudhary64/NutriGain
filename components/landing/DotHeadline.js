/**
 * Dot-matrix headline.
 *
 * Every character is the glyph plus three stacked dot states — a 3x3 grid, two
 * dots, three dots — and a dot-masked copy of the glyph drawn by a CSS
 * pseudo-element (`.lp2-char::after`). GSAP (in LandingMotion) walks each
 * character through them in order, staggered by step, so the words assemble
 * like a plotter drawing them, once.
 *
 * The dot copy is a pseudo-element rather than a second text node: a real
 * duplicate would be selected and copied with the sentence, so the heading
 * would paste as "KKnnooww". Its opacity comes from the `--shape` number GSAP
 * writes on the character.
 *
 * Nothing here is hidden by JavaScript: the glyph's hidden start and the dot
 * layers' resting opacity are both stylesheet rules, so no frame paints the
 * finished heading and then snaps it back. Without JS, the <noscript> rule in
 * page.js and the reduced-motion block in landing.css both show the glyphs.
 *
 * The sentence reaches assistive tech through the heading's `aria-label` rather
 * than a second, sr-only copy of the text. One copy means the heading selects
 * and copies as one sentence, which a sr-only duplicate used to double.
 *
 * `immediate` marks the hero: it plots as soon as the page has hands, instead
 * of waiting for a ScrollTrigger.
 */
export default function DotHeadline({
  text,
  as: Tag = "h2",
  className = "",
  delay = 0,
  step = 45,
  id,
  immediate = false,
}) {
  const words = text.split(" ");

  return (
    <Tag
      id={id}
      aria-label={text}
      data-dot-delay={delay}
      data-dot-step={step}
      data-dot-immediate={immediate ? "" : undefined}
      className={`lp2-dot ${className}`}
    >
      <span aria-hidden="true">
        {words.map((word, wi) => (
          <span key={`${word}-${wi}`}>
            <span className="lp2-word">
              {Array.from(word).map((char, ci) => (
                <span
                  key={`${char}-${ci}`}
                  className="lp2-char"
                  data-char={char}
                >
                  <span className="lp2-glyph">{char}</span>
                  <span className="lp2-dots">
                    <i className="lp2-dot-grid" />
                    <i className="lp2-dot-two" />
                    <i className="lp2-dot-three" />
                  </span>
                </span>
              ))}
            </span>
            {wi < words.length - 1 ? " " : null}
          </span>
        ))}
      </span>
    </Tag>
  );
}
