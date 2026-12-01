import Image from "next/image";

/**
 * The NutriGain mark — the same artwork as the favicon set, so the browser
 * tab, the nav lockup and the landing illustrations show one logo.
 *
 * `size` is the rendered edge in CSS pixels. public/logo.png is 96px, which
 * keeps it crisp on 3x displays; next/image serves that one source at the
 * exact size each lockup asks for instead of shipping 96px to a 24px box.
 * The mark is decorative everywhere it is used: the nav lockup carries the
 * wordmark beside it, and the landing illustration sits in an aria-hidden rail.
 */
export default function Logo({ size = 24, className = "" }) {
  return (
    <Image
      src="/logo.png"
      alt=""
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
      sizes={`${size}px`}
    />
  );
}
