/**
 * The landing page's three timing curves, solved rather than approximated.
 *
 * A CSS `cubic-bezier(x1, y1, x2, y2)` is a cubic Bézier from (0,0) to (1,1)
 * through those two control points, with x = time and y = progress: the browser
 * solves x for t by Newton-Raphson and reads off y. This does the same, so the
 * tweens follow the exact curves the stylesheet was tuned to.
 *
 * Neither substitute is good enough: the nearest named GSAP eases are different
 * curves (`expo.out` is cubic-bezier(.19,1,.22,1) against this page's
 * (.16,1,.3,1)), and CustomEase's path sampling drifts up to .08 off a single
 * cubic segment — visible on a 0.9s entrance.
 *
 * Its own module so more than one component can animate on the same curve. The
 * registration runs on import; registering an ease touches no DOM, so it is
 * safe in a client component that is also server-rendered.
 */
import gsap from "gsap";

export const cssEase = (x1, y1, x2, y2) => {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const atX = (t) => ((ax * t + bx) * t + cx) * t;
  const atY = (t) => ((ay * t + by) * t + cy) * t;
  const slopeX = (t) => (3 * ax * t + 2 * bx) * t + cx;

  return (progress) => {
    const x = progress < 0 ? 0 : progress > 1 ? 1 : progress;
    let t = x;
    for (let i = 0; i < 8; i += 1) {
      const error = atX(t) - x;
      const slope = slopeX(t);
      if (Math.abs(error) < 1e-6 || Math.abs(slope) < 1e-6) break;
      t -= error / slope;
    }
    return atY(t);
  };
};

gsap.registerEase("lp2Expo", cssEase(0.16, 1, 0.3, 1)); // --ease-expo
gsap.registerEase("lp2Ease", cssEase(0.22, 1, 0.36, 1)); // --ease
gsap.registerEase("lp2InOut", cssEase(0.42, 0, 0.58, 1)); // ease-in-out

export const EASE_INTRO = "lp2Expo";
export const EASE_REVEAL = "lp2Ease";
export const EASE_LOOP = "lp2InOut";
