"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * Every animation on the landing page, in one client component.
 *
 * The page itself stays a server component: `Reveal` and `DotHeadline` render
 * plain markup carrying data attributes, and this controller reads them. That
 * keeps the motion in one place with one cleanup path (`useGSAP` reverts the
 * context, the matchMedia runs, the FAQ listeners are removed on unmount)
 * instead of twenty small clients each owning a piece of the page.
 *
 * Three rules hold the whole thing together:
 *
 *  1. No hidden state is added by JavaScript. Reveals, the hero intro and the
 *     plotter's glyphs ship their hidden start as CSS (`[data-reveal]`,
 *     `[data-motion="intro"]` and `.lp2-glyph` in landing.css), so nothing
 *     paints finished and then snaps back. GSAP animates *from* whatever the
 *     stylesheet already applied, and the <noscript> block in page.js restores
 *     the finished state without JS.
 *  2. Everything ends invisible-proof. Whatever a tween does, the resting
 *     state of the reader's page is readable text: glyphs end at full opacity,
 *     dot layers and the masked copy end at zero.
 *  3. Reduced motion is a first-class branch, not a 0.001ms override: the
 *     ambient loops are never built and every hidden element is settled into
 *     its finished state.
 */

/* The three curves the stylesheet used, solved rather than approximated.
 *
 * A CSS `cubic-bezier(x1, y1, x2, y2)` is a cubic Bézier from (0,0) to (1,1)
 * through those two control points, with x = time and y = progress: the browser
 * solves x for t by Newton-Raphson and reads off y. This does the same, so the
 * tweens follow the exact curve the page was tuned to.
 *
 * Neither substitute is good enough for an audit: the nearest named GSAP eases
 * are different curves (`expo.out` is cubic-bezier(.19,1,.22,1) against this
 * page's (.16,1,.3,1)), and CustomEase's path sampling drifts up to .08 off a
 * single cubic segment — enough to see on a 0.9s entrance. */
const cssEase = (x1, y1, x2, y2) => {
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

const EASE_INTRO = "lp2Expo";
const EASE_REVEAL = "lp2Ease";
const EASE_LOOP = "lp2InOut";

/* The liquid field, mirrored from the CSS keyframes it replaces: each leg
   takes a share of the loop (`p`), carrying x/y in percent of the band and a
   scale. `scale` is the resting value the band starts on. */
const DRIFT = {
  a: {
    scale: 1,
    legs: [
      [0.33, 9, 7, 1.12],
      [0.33, -6, 4, 0.94],
      [0.34, 0, 0, 1],
    ],
  },
  b: {
    scale: 1.06,
    legs: [
      [0.4, -10, -6, 0.96],
      [0.3, 5, 9, 1.14],
      [0.3, 0, 0, 1.06],
    ],
  },
  c: {
    scale: 0.98,
    legs: [
      [0.5, 12, -8, 1.1],
      [0.5, 0, 0, 0.98],
    ],
  },
};

/* One row per band, in DOM order: which drift it follows, how long its loop
   runs and how far into that loop it starts (the phases it used to get from
   negative CSS animation-delays). */
const BANDS = [
  { drift: "a", duration: 38, offset: 0 },
  { drift: "b", duration: 47, offset: 11 },
  { drift: "c", duration: 56, offset: 23 },
  { drift: "a", duration: 63, offset: 34 },
  { drift: "b", duration: 52, offset: 17 },
  { drift: "c", duration: 41, offset: 29 },
  { drift: "c", duration: 34, offset: 6 },
  { drift: "a", duration: 44, offset: 20 },
];

/* Sway phases per feature panel, so no two fields breathe in step. */
const SWAY = [
  [0, 0],
  [6.5, 9.5],
  [13, 19],
  [19.5, 28.5],
];

/* The window a single character takes to plot itself, and how it is divided
   across the three dot states. */
const CHAR_PLOT = 0.28;

export default function LandingMotion({ className = "", children }) {
  const root = useRef(null);

  useGSAP(
    () => {
      const scope = root.current;
      const cleanups = [];
      const mm = gsap.matchMedia();

      /* ------------------------------------------------------- the intro */
      const intro = () => {
        gsap.utils.toArray('[data-motion="intro"]', scope).forEach((el) => {
          gsap.to(el, {
            opacity: 1,
            y: 0,
            duration: 0.9,
            ease: EASE_INTRO,
            delay: Number(el.dataset.motionDelay || 0) / 1000,
          });
        });
      };

      /* ------------------------------------------------- dot headlines */
      /* The plotter, exactly as the stylesheet ran it: every character starts as
         a 3×3 dot grid — the whole sentence is dots before anything is
         readable — and each one then types itself out on its own delay.

         One character's window is four hard cuts over CHAR_PLOT. The CSS ran on
         `step-end`, so nothing eased: a state held until its moment and then
         snapped. A tweened fade would leave the text readable underneath the
         dots for the whole window, which is what the plotter must not do. */
      const plotHeadline = (el) => {
        const step = Number(el.dataset.dotStep || 45) / 1000;
        const stage = CHAR_PLOT / 4;
        const cut = 0.001;
        const grids = el.querySelectorAll(".lp2-dot-grid");
        const pairs = el.querySelectorAll(".lp2-dot-two");
        const triples = el.querySelectorAll(".lp2-dot-three");
        const chars = el.querySelectorAll(".lp2-char");
        const glyphs = el.querySelectorAll(".lp2-glyph");

        const tl = gsap.timeline({
          paused: true,
          delay: Number(el.dataset.dotDelay || 0) / 1000,
        });

        /* Quarter by quarter, per character: the grid goes and two dots arrive,
           then three, then the dot-masked glyph, then the glyph itself. Every
           position is offset by that character's share of the stagger. */
        tl.to(grids, { opacity: 0, duration: cut, stagger: step }, stage)
          .to(pairs, { opacity: 1, duration: cut, stagger: step }, stage)
          .to(pairs, { opacity: 0, duration: cut, stagger: step }, stage * 2)
          .to(triples, { opacity: 1, duration: cut, stagger: step }, stage * 2)
          .to(triples, { opacity: 0, duration: cut, stagger: step }, stage * 3)
          /* The masked copy of the glyph is a pseudo-element, so GSAP moves the
             number the stylesheet reads instead of animating a node. */
          .to(chars, { "--shape": 1, duration: cut, stagger: step }, stage * 3)
          .to(chars, { "--shape": 0, duration: cut, stagger: step }, CHAR_PLOT)
          /* The glyph only arrives on the last frame of the window. */
          .to(glyphs, { opacity: 1, duration: cut, stagger: step }, CHAR_PLOT);

        /* The dot field is what the reader sees the instant the plot starts, so
           it is not staggered: every character is a grid at once, and the
           stagger lives in the clearing, not in the appearing. */
        const showField = () => gsap.set(grids, { opacity: 1 });

        /* The hero heading plots itself as soon as the page has hands; every
           other one waits until it is a third of the way up the viewport. */
        if (el.dataset.dotImmediate) {
          showField();
          tl.play();
        } else {
          ScrollTrigger.create({
            trigger: el,
            start: "top 85%",
            once: true,
            animation: tl,
            toggleActions: "play none none none",
            onEnter: showField,
          });
        }
      };

      /* ------------------------------------------------------ the reveals */
      const reveal = () => {
        const items = gsap.utils.toArray("[data-reveal]", scope);

        items.forEach((el) => {
          /* Opacity and transform ran for *different* lengths in the stylesheet
             — 0.8s and 0.9s, sharing one delay — so they are two tweens on one
             timeline rather than a single 0.85s compromise. */
          const tl = gsap.timeline({
            delay:
              Number(el.dataset.revealDelay || 0) / 1000 +
              Number(el.dataset.revealIndex || 0) * 0.09,
            scrollTrigger: {
              trigger: el,
              start: "top 92%",
              once: true,
            },
          });
          tl.to(el, { opacity: 1, duration: 0.8, ease: EASE_REVEAL }, 0).to(
            el,
            { y: 0, duration: 0.9, ease: EASE_REVEAL },
            0,
          );
        });

        /* Safety net. The hidden start is stylesheet state, so a ScrollTrigger
           that never fires — a stale position after a late layout shift, a
           refresh that ran before the fonts landed — would leave that section
           invisible with no error anywhere. Once the page has settled, anything
           sitting inside the viewport and still hidden is settled into place,
           so no reader can end up with a section that simply isn't there. */
        const settleStragglers = () => {
          const bottom = window.innerHeight;
          items.forEach((el) => {
            if (el.getBoundingClientRect().top > bottom) return;
            if (Number(getComputedStyle(el).opacity) > 0.99) return;
            gsap.to(el, {
              opacity: 1,
              y: 0,
              duration: 0.5,
              ease: EASE_REVEAL,
              overwrite: true,
            });
          });
        };

        /* It runs once the page has settled and again whenever ScrollTrigger
           re-measures, which is exactly when a dead trigger would be found out.
           It is not a scroll listener: that would race the real reveals and rob
           everything below the fold of its stagger. */
        const timer = window.setTimeout(settleStragglers, 1800);
        window.addEventListener("load", settleStragglers);
        ScrollTrigger.addEventListener("refresh", settleStragglers);
        cleanups.push(() => {
          window.clearTimeout(timer);
          window.removeEventListener("load", settleStragglers);
          ScrollTrigger.removeEventListener("refresh", settleStragglers);
        });
      };

      /* ------------------------------------------------------ the marquee */
      const marquee = () => {
        const track = scope.querySelector(".lp2-track");
        if (!track) return;

        const rail = track.parentElement;
        const tween = gsap.to(track, {
          xPercent: -50,
          duration: 48,
          ease: "none",
          repeat: -1,
        });

        const pause = () => tween.pause();
        const resume = () => tween.play();
        rail.addEventListener("pointerenter", pause);
        rail.addEventListener("pointerleave", resume);
        cleanups.push(() => {
          rail.removeEventListener("pointerenter", pause);
          rail.removeEventListener("pointerleave", resume);
        });
      };

      /* ------------------------------------------- hero dot field drift */
      const heroDots = () => {
        const drift = scope.querySelector(".lp2-drift");
        if (!drift) return;

        /* The mask is walked through three stations on a 16s loop, at 33% and
           66% of it exactly as the keyframes were; landing.css turns the two
           numbers into a mask-position. */
        gsap
          .timeline({ repeat: -1 })
          .to(drift, {
            "--drift-x": 60,
            "--drift-y": -40,
            duration: 16 * 0.33,
            ease: EASE_LOOP,
          })
          .to(drift, {
            "--drift-x": 20,
            "--drift-y": 40,
            duration: 16 * 0.33,
            ease: EASE_LOOP,
          })
          .to(drift, {
            "--drift-x": 0,
            "--drift-y": 0,
            duration: 16 * 0.34,
            ease: EASE_LOOP,
          });
      };

      /* ------------------------------------------------ the liquid field */
      const paint = () => {
        gsap.utils.toArray(".lp2-paint", scope).forEach((panel, i) => {
          const [phaseX, phaseY] = SWAY[i % SWAY.length];

          /* Two loops of different lengths make a Lissajous path, so the field
             wanders instead of swinging on one axis. */
          const sway = (prop, amplitude, half, phase) => {
            const tl = gsap.timeline({ repeat: -1 });
            [amplitude, 0, -amplitude, 0].forEach((value) => {
              tl.to(panel, {
                [prop]: value,
                duration: half,
                ease: EASE_LOOP,
              });
            });
            tl.progress((phase / (half * 4)) % 1);
          };
          sway("--mx", 0.9, 6.5, phaseX);
          sway("--my", -0.75, 9.5, phaseY);

          gsap.utils.toArray(".lp2-band", panel).forEach((band, index) => {
            const { drift, duration, offset } = BANDS[index % BANDS.length];
            const shape = DRIFT[drift];

            gsap.set(band, { scale: shape.scale });
            const tl = gsap.timeline({ repeat: -1 });
            shape.legs.forEach(([share, x, y, scale]) => {
              tl.to(band, {
                xPercent: x,
                yPercent: y,
                scale,
                duration: share * duration,
                ease: EASE_LOOP,
              });
            });
            tl.progress((offset / duration) % 1);
          });
        });
      };

      /* ------------------------------------------------------ the FAQ */
      /* A `<details>` opens by flipping a display, so the stylesheet could only
         fade the answer in while the panel's height jumped. The tween owns the
         height now: the answer grows into place and the questions below slide
         down with it, and closing runs the same motion in reverse before the
         element is allowed to shut. */
      const faq = () => {
        gsap.utils.toArray(".lp2-faq-item", scope).forEach((item) => {
          const answer = item.querySelector(".lp2-faq-a");
          const summary = item.querySelector("summary");
          if (!answer || !summary) return;

          /* `height` is a border-box measure, so it can never fall below the
             answer's own padding — a height-only tween would stop 21.6px short
             and the last of the panel would jump away as <details> shut. The
             padding is part of the tween for that reason. */
          const expand = () => {
            gsap.killTweensOf(answer);
            item.open = true;
            gsap.set(answer, {
              clearProps: "height,paddingBottom,opacity,transform,overflow",
            });
            const padding =
              parseFloat(getComputedStyle(answer).paddingBottom) || 0;
            const height = answer.scrollHeight;
            gsap.fromTo(
              answer,
              {
                height: 0,
                paddingBottom: 0,
                opacity: 0,
                y: -4,
                overflow: "hidden",
              },
              {
                height,
                paddingBottom: padding,
                opacity: 1,
                y: 0,
                duration: 0.42,
                ease: EASE_REVEAL,
                onComplete: () =>
                  gsap.set(answer, {
                    height: "auto",
                    clearProps: "paddingBottom,overflow",
                  }),
              },
            );
          };

          const collapse = () => {
            gsap.killTweensOf(answer);
            gsap.to(answer, {
              height: 0,
              paddingBottom: 0,
              opacity: 0,
              y: -4,
              overflow: "hidden",
              duration: 0.3,
              ease: EASE_REVEAL,
              onComplete: () => {
                item.open = false;
                gsap.set(answer, {
                  clearProps: "height,paddingBottom,opacity,transform,overflow",
                });
              },
            });
          };

          /* The click is ours: the browser would flip the state instantly and
             we would have nothing left to animate. */
          const onClick = (event) => {
            event.preventDefault();
            if (item.open) collapse();
            else expand();
          };

          summary.addEventListener("click", onClick);
          cleanups.push(() => {
            summary.removeEventListener("click", onClick);
            gsap.killTweensOf(answer);
          });
        });
      };

      /* ------------------------------------------------------- the runs */

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        intro();
        reveal();
        marquee();
        heroDots();
        paint();
        faq();
        gsap.utils.toArray(".lp2-dot", scope).forEach(plotHeadline);

        /* Web fonts and the reach mockup both change layout after first paint;
           without this the reveal triggers are measured against a shorter
           page and fire late. */
        if (document.fonts?.ready) {
          document.fonts.ready
            .then(() => ScrollTrigger.refresh())
            .catch(() => {});
        }
      });

      /* Reduced motion: no loops, no entrance — every hidden element is put
         straight into its finished state, the plotter's glyphs included. */
      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set(
          gsap.utils.toArray(
            '[data-reveal], [data-motion="intro"], .lp2-glyph',
            scope,
          ),
          {
            opacity: 1,
            y: 0,
            clearProps: "transform",
          },
        );
      });

      return () => {
        cleanups.forEach((fn) => fn());
        mm.revert();
      };
    },
    { scope: root },
  );

  return (
    <div ref={root} className={className}>
      {children}
    </div>
  );
}
