/**
 * The liquid field: a rounded frame holding eight radial bands over a dark
 * gradient. The bands parallax against a slow, self-running sway and drift on
 * their own loop, so the panel is alive without a pointer.
 *
 * The sway is a CSS animation of two registered custom properties (`--mx`,
 * `--my`), which the bands read as depth factors. No JS runs per frame.
 */
export default function PaintPanel({
  children,
  tone = "ember",
  className = "",
}) {
  return (
    <div className={`lp2-paint lp2-paint-${tone} ${className}`}>
      <div className="lp2-liquid" aria-hidden="true">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((band) => (
          <span key={band} className={`lp2-band lp2-band-${band}`} />
        ))}
      </div>
      <div className="lp2-paint-body">{children}</div>
    </div>
  );
}
