/**
 * The NutriGain mark, from the supplied artwork.
 *
 * Two changes were needed to use it at UI sizes:
 *
 * 1. The viewBox is cropped to the tile (100 124 824 824) instead of the
 *    1024 square. The drawing sits inside a 1:1:0.8 margin band, so an
 *    uncropped box left the mark floating at ~80% of whatever size a lockup
 *    asked for — the nav, the footer and the favicon all rendered smaller than
 *    their `size` and the optical weight changed per placement.
 * 2. The flat #F2F1ED plate behind the tile is gone. It painted a square
 *    lighter than the page paper, so the mark showed a visible box edge on the
 *    nav and on auth. The tile carries its own shape.
 *
 * `variant="night"` swaps the two fills for dark surfaces (the footer): light
 * tile, ink N, same silhouette.
 */
const TILE =
  "M512 124C732 124 810 124 867 181C924 238 924 316 924 536C924 756 924 834 867 891C810 948 732 948 512 948C292 948 214 948 157 891C100 834 100 756 100 536C100 316 100 238 157 181C214 124 292 124 512 124Z";

// The supplied polygon, left untouched. Weight is reduced by stroking it with the
// tile colour at 30 units: half of that stroke falls inside the glyph and eats
// 15 units off every edge, the other half paints over the tile in its own
// colour, so the erosion is invisible. One number controls the weight and both
// stems thin equally — earlier attempts subtracted an offset polygon, which
// overshot at the two acute corners and left the stems 10 units apart.
const ERODE = 46;

const GLYPH =
  "276,298 378,298 648,602 648,365 752,272 752,678 644,776 386,490 386,776 276,678";

export default function Logo({ size = 24, className = "", variant = "solid" }) {
  const night = variant === "night";

  return (
    <svg
      width={size}
      height={size}
      viewBox="100 124 824 824"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path d={TILE} fill={night ? "#f2f1ed" : "#181512"} />
      <polygon
        points={GLYPH}
        fill={night ? "#181512" : "#f3f2ee"}
        stroke={night ? "#f2f1ed" : "#181512"}
        strokeWidth={ERODE}
        strokeLinejoin="miter"
      />
    </svg>
  );
}
