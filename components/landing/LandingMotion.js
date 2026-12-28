"use client";

import { useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const motion = "(prefers-reduced-motion: no-preference)";
const small = "(max-width: 830px)";
const ease = "power3.out";
const fade = {
  opacity: 0,
  duration: 0.55,
  ease: "power2.out",
  clearProps: "transform,opacity",
};
const draw = "power2.inOut";
const wipe = "inset(0% 100% 0% 0%)";
const visible = (el) => el.getBoundingClientRect().top < window.innerHeight;

// A fast jump past a section should leave its contents fully painted.
function arrive(trigger, start = 88) {
  const timeline = gsap.timeline({
    defaults: { ease },
    scrollTrigger: {
      trigger,
      start: "top " + start + "%",
      end: "bottom top",
      once: true,
      // fastScrollEnd also rewinds on a quick upward scroll.
      onLeave: (self) => self.animation.progress(1),
    },
  });
  if (matchMedia(small).matches) timeline.timeScale(1.3);
  return timeline;
}

function chart(timeline, panel, at = 0) {
  const find = gsap.utils.selector(panel);
  if (panel.matches(".ng-nutrition")) {
    timeline
      .from(
        find("circle:last-child"),
        {
          strokeDashoffset: 100,
          duration: 0.85,
          clearProps: "strokeDashoffset",
        },
        at,
      )
      .from(
        find(".ng-meter i"),
        {
          scaleX: 0,
          duration: 0.6,
          stagger: 0.05,
          clearProps: "transform",
        },
        at + 0.04,
      );
  } else if (panel.matches(".ng-training")) {
    timeline.from(
      find(".ng-bars i"),
      {
        scaleY: 0,
        duration: 0.65,
        stagger: 0.045,
        clearProps: "transform",
      },
      at,
    );
  } else if (panel.matches(".ng-list")) {
    timeline.from(
      find(".ng-list > div"),
      {
        y: 5,
        opacity: 0.55,
        duration: 0.4,
        stagger: 0.05,
        clearProps: "transform,opacity",
      },
      at,
    );
  } else if (panel.matches(".ng-heat")) {
    timeline.from(
      find("[role=img]"),
      { clipPath: wipe, duration: 0.65, clearProps: "clipPath" },
      at,
    );
  }
}

function entry(root) {
  const find = gsap.utils.selector(root);
  const mobile = matchMedia(small).matches;
  const distance = mobile ? 0.5 : 1;
  const intro = gsap.timeline({ paused: true, defaults: { ease } });
  const arrow = find(".ng-swoop path")[0];
  const length = arrow.getTotalLength();
  const panels = find(".ng-grid > *").filter(visible);
  const demo = find(".ng-example")[0];

  // Match the first-paint CSS so hydration doesn't flash the finished hero.
  intro
    .addLabel("hero", 0)
    .from(
      find(".ng-hero h1, .ng-hero p, .ng-actions"),
      { ...fade, y: 12 * distance, stagger: 0.1 },
      "hero",
    )
    .from(
      find(".ng-bowl, .ng-gym"),
      {
        x: (i) => (i ? 24 : -24) * distance,
        opacity: 0,
        clearProps: "opacity",
        rotation: (i) => (i ? 6 + 4 * distance : -10 - 4 * distance),
        duration: 0.85,
        ease: "power2.out",
        stagger: 0.04,
      },
      0.1,
    )
    .from(
      find(".ng-hero h1 svg"),
      { clipPath: wipe, duration: 0.46, ease: draw, clearProps: "clipPath" },
      0.24,
    )
    .from(
      find(".ng-art .ng-spot, .ng-star, .ng-rays"),
      {
        scale: 0.9,
        opacity: 0,
        duration: 0.48,
        stagger: 0.05,
        clearProps: "opacity",
      },
      0.3,
    )
    .fromTo(
      arrow,
      { strokeDasharray: length, strokeDashoffset: length },
      {
        strokeDashoffset: 0,
        duration: 0.55,
        ease: draw,
        clearProps: "strokeDasharray,strokeDashoffset",
      },
      0.42,
    );

  if (visible(demo)) {
    intro
      .addLabel("preview", 0.32)
      .from(
        demo,
        {
          y: 10 * distance,
          opacity: 0,
          duration: 0.62,
          clearProps: "transform,opacity",
        },
        "preview",
      );
    // Compress just the visible chart sequence to finish with the frame.
    const charts = gsap.timeline({ defaults: { ease } });
    panels.forEach((panel, i) => chart(charts, panel, i * 0.04));
    if (charts.duration()) intro.add(charts.duration(0.62), "preview");
  }
  // Start on a fresh frame. Hydration, image decoding and a slow first
  // paint must never count as time spent moving the hero.
  root.setAttribute("data-animating", "");
  const speed = mobile ? 1.3 : 1;
  const duration = intro.duration();
  let frame, previous, timeout;
  let samples = 0;
  let steady = 0;
  let stopped = false;
  let afterEntry;
  function stop() {
    stopped = true;
    clearTimeout(timeout);
    cancelAnimationFrame(frame);
    root.removeAttribute("data-animating");
  }
  function finish() {
    if (stopped) return;
    intro.progress(1);
    stop();
    afterEntry?.();
  }
  function tick(now) {
    // Give the browser two steady presentation intervals to upload the
    // first layers. Never keep waiting on low-refresh displays.
    if (previous !== undefined && steady < 2 && samples < 5) {
      steady = now - previous < 35 ? steady + 1 : 0;
      samples++;
    } else if (previous !== undefined) {
      // Limit catch-up to one 40 Hz step, local to this timeline only.
      const step = (Math.min(25, now - previous) * speed) / 1000;
      if (intro.time() + step >= duration) return finish();
      intro.time(intro.time() + step);
    }
    previous = now;
    frame = requestAnimationFrame(tick);
  }
  function start() {
    if (stopped || frame !== undefined) return;
    clearTimeout(timeout);
    frame = requestAnimationFrame(tick);
  }
  // Keep the wait bounded on slow connections. Links stay live throughout.
  timeout = setTimeout(start, 160);
  Promise.allSettled([
    document.fonts.ready,
    ...find(".ng-art img").map((image) => image.decode()),
  ]).then(start);
  return {
    finish,
    stop,
    onFinish(callback) {
      afterEntry = callback;
    },
  };
}

function sections(root) {
  const find = gsap.utils.selector(root);
  const distance = matchMedia(small).matches ? 0.5 : 1;
  function lift(selector, stagger = 0, start = 90) {
    const block = find(selector)[0];
    const targets = stagger ? block.children : block;
    return arrive(block, start).from(targets, {
      ...fade,
      // Buttons already own their hover transform.
      y: (_, el) => (el.matches(".ng-button") ? 0 : 12 * distance),
      stagger,
    });
  }

  lift(".ng-features h2");
  for (const art of find(".ng-feature-art")) {
    const card = gsap.utils.selector(art);
    const reveal = arrive(art, 90)
      .from(art, { ...fade, y: 12 * distance })
      .from(
        card(".ng-spot"),
        {
          translate: -12 * distance + "px 6px",
          opacity: 0,
          duration: 0.55,
          clearProps: "translate,opacity",
        },
        0.08,
      )
      .from(
        card("div")[0],
        {
          ...fade,
          x: 8 * distance,
        },
        0.16,
      );
    const copy = art.parentElement.querySelectorAll("h3, p");
    arrive(copy[0], 92).from(
      copy,
      { ...fade, y: 12 * distance, stagger: 0.1 },
    );
    if (art.matches(".ng-record")) {
      const path = card("path")[0];
      const length = path.getTotalLength();
      reveal
        .fromTo(
          path,
          { strokeDasharray: length, strokeDashoffset: length },
          { strokeDashoffset: 0, duration: 0.51, ease: draw },
          0.24,
        )
        .from(card("circle"), { opacity: 0, duration: 0.1 }, 0.65);
    } else {
      reveal.from(
        card(".ng-composition"),
        { scaleX: 0, transformOrigin: "left", duration: 0.51 },
        0.24,
      );
    }
  }

  lift(".ng-guide > div h2");
  lift(".ng-guide ol", 0.1);
  lift(".ng-guide .ng-textlink");
  lift(".ng-guide aside").from(
    find(".ng-guide aside li"),
    {
      ...fade,
      y: 6 * distance,
      duration: 0.35,
      stagger: 0.065,
    },
    0.1,
  );
  lift(".ng-questions > div:first-child", 0.1);
  lift(".ng-questions > div:last-child", 0.065);
  lift(".ng-last", 0.1);
  lift("footer .ng-wrap", 0.1, 98);
}

export default function LandingMotion({ children }) {
  const root = useRef(null);
  const fallbackStarted = useRef(false);
  useGSAP(
    () => {
      const home = root.current;
      const demo = home.querySelector(".ng-example");
      const media = gsap.matchMedia();
      // Don't hide the hero again if CSS already started revealing it.
      fallbackStarted.current ||=
        getComputedStyle(home.querySelector(".ng-hero h1")).opacity !== "0";
      home.removeAttribute("data-enter");
      let initial = !fallbackStarted.current && matchMedia(motion).matches;
      media.add(motion, (context) => {
        let intro;
        if (initial && !window.scrollY && !location.hash) intro = entry(home);
        initial = false;
        gsap.to(home.querySelector(".ng-bar"), {
          "--nav-depth": 1,
          ease: "none",
          scrollTrigger: { start: 0, end: 64, scrub: 0.2 },
        });
        if (!visible(demo)) {
          arrive(demo).from(demo, {
            ...fade,
            y: 10,
            duration: 0.62,
          });
        }
        // Keep below-fold measurements out of the entry frame. An early
        // scroll starts setup immediately, inside the same cleanup context.
        let pending;
        const prepareSections = () => {
          clearTimeout(pending);
          intro?.onFinish(null);
          window.removeEventListener("scroll", prepareSections);
          context.add(() => sections(home));
        };
        if (intro && !visible(home.querySelector(".ng-features"))) {
          intro.onFinish(() => {
            pending = setTimeout(prepareSections, 80);
          });
          window.addEventListener("scroll", prepareSections, { passive: true });
        } else {
          prepareSections();
        }
        const finish = () => intro?.finish();
        // Enable native smoothing only during a local anchor's default action.
        // A permanent html rule gets cached by ScrollTrigger across routes.
        let anchorFrame;
        const followAnchor = (event) => {
          if (!event.target.closest('a[href^="#"]') || event.defaultPrevented)
            return;
          home.setAttribute("data-anchor", "");
          cancelAnimationFrame(anchorFrame);
          anchorFrame = requestAnimationFrame(() =>
            home.removeAttribute("data-anchor"),
          );
        };
        home.addEventListener("click", followAnchor);
        home.addEventListener("focusin", finish);
        demo.addEventListener("pointerdown", finish);

        // Only refresh after layout changes settle, including native FAQ expansion.
        let timer;
        let height;
        const observer = new ResizeObserver(([record]) => {
          const next = record.contentRect.height;
          const changed = height !== undefined && height !== next;
          height = next;
          if (!changed) return;
          clearTimeout(timer);
          timer = setTimeout(() => ScrollTrigger.refresh(), 100);
        });
        observer.observe(home);
        return () => {
          intro?.stop();
          clearTimeout(timer);
          observer.disconnect();
          clearTimeout(pending);
          window.removeEventListener("scroll", prepareSections);
          home.removeEventListener("click", followAnchor);
          cancelAnimationFrame(anchorFrame);
          home.removeAttribute("data-anchor");
          home.removeEventListener("focusin", finish);
          demo.removeEventListener("pointerdown", finish);
        };
      });
      media.add(motion + " and (min-width: 831px)", () => {
        // Keep the scroll transform independent from the entry's x and rotation.
        gsap.to(home.querySelector(".ng-art"), {
          "--drift": 1,
          ease: "none",
          scrollTrigger: {
            trigger: home.querySelector(".ng-hero"),
            start: "top top",
            end: "bottom top",
            scrub: 0.25,
          },
        });
      });
      return () => {
        media.revert();
        home.setAttribute("data-enter", "");
      };
    },
    { scope: root },
  );
  return (
    <div className="ng-home" ref={root} data-enter="" data-native-scroll="">
      {children}
    </div>
  );
}

export function useLogMotion(view) {
  const grid = useRef(null);
  const previous = useRef(view);
  useGSAP(
    () => {
      const node = grid.current;
      const tabs = ["Today", "Meals", "Workouts", "Progress"];
      const direction = Math.sign(
        tabs.indexOf(view) - tabs.indexOf(previous.current),
      );
      previous.current = view;
      const media = gsap.matchMedia();
      media.add(motion, () => {
        if (direction) {
          gsap.from(node, {
            x: direction * (matchMedia(small).matches ? 5 : 10),
            opacity: 0.35,
            ease,
            duration: 0.25,
            clearProps: "transform,opacity",
          });
        }
        for (const panel of node.children) {
          // The page timeline owns the initially visible preview.
          if (!direction && visible(panel)) continue;
          chart(arrive(panel), panel);
        }
      });
      return () => media.revert();
    },
    { scope: grid, dependencies: [view], revertOnUpdate: true },
  );
  return grid;
}

export function useTrendMotion(index) {
  const chart = useRef(null);
  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add(motion, () => {
        arrive(chart.current).from(chart.current, {
          clipPath: wipe,
          duration: 0.7,
          ease: draw,
          clearProps: "clipPath",
        });
      });
      return () => media.revert();
    },
    { scope: chart, dependencies: [index], revertOnUpdate: true },
  );
  return chart;
}
