"use client";

import { useTrendMotion } from "./LandingMotion";
import { useState } from "react";

/* Thirteen weekly weigh-ins, oldest first. One series feeds all three windows,
   so the figure, the delta and the line can never disagree with each other. */
const ANCHORS = [
  81.8, 81.4, 81.6, 81.0, 80.6, 80.9, 80.2, 79.8, 80.0, 79.4, 79.0, 78.9, 78.8,
  78.4,
];

/* Day resolution between the anchors: a week of trend drawn from two points is
   a straight line, and that reads as a placeholder. */
const DAILY = Array.from({ length: 91 }, (_, i) => {
  const at = (i / 90) * (ANCHORS.length - 1);
  const low = Math.floor(at);
  const high = Math.min(ANCHORS.length - 1, low + 1);
  const value = ANCHORS[low] + (ANCHORS[high] - ANCHORS[low]) * (at - low);
  const variation = [0, 0.12, -0.1, 0.06, 0.15, -0.09, 0.04][i % 7];
  return Number((value + (i === 90 ? 0 : variation)).toFixed(2));
});

const RANGES = [
  { days: 7, label: "7 days", phrase: "this week" },
  { days: 30, label: "30 days", phrase: "this month" },
  { days: 90, label: "90 days", phrase: "in 90 days" },
];

/* The vertical scale holds a minimum span of 1.2kg so a week's movement is
   visible, and no more than that: the week's line is shallower than the
   quarter's because the week moved less, which is the honest picture. */
const MIN_SPAN = 1.2;
const BOX = { w: 100, h: 26, pad: 2, gutter: 1.6, floor: 26 };

function shape(points) {
  const min = Math.min(...points);
  const max = Math.max(...points);
  const pad = Math.max(MIN_SPAN - (max - min), 0) / 2;
  const low = min - pad;
  const high = max + pad;

  /* The first and last points sit a hair inside the box so the end dot and the
     line start are not flushed against the card's padding. */
  const x = (i) =>
    BOX.gutter +
    (i / Math.max(1, points.length - 1)) * (BOX.w - BOX.gutter * 2);
  const y = (v) =>
    BOX.h - BOX.pad - ((v - low) / (high - low)) * (BOX.h - BOX.pad * 2);

  const line = points
    .map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(2)} ${y(v).toFixed(2)}`)
    .join(" ");

  return {
    line,
    area: `${line} L${BOX.w - BOX.gutter} ${BOX.floor} L${BOX.gutter} ${BOX.floor} Z`,
    end: [x(points.length - 1), y(points[points.length - 1])],
  };
}

/**
 * Weight chart for the sample log.
 *
 * Three windows over one weight series. Every figure on the card is derived
 * from the selected window, including the days-trained count, which the page
 * passes in from the same heatmap data it draws elsewhere.
 */
export default function ProgressMock({ trained = [7, 21, 57] }) {
  const [index, setIndex] = useState(RANGES.length - 1);
  const chart = useTrendMotion(index);
  const range = RANGES[index];
  const points = DAILY.slice(-(range.days + 1));
  const latest = points[points.length - 1];
  const delta = Number((latest - points[0]).toFixed(1));
  const { line, area, end } = shape(points);

  return (
    <div className="lp2-mk lp2-pm" role="group" aria-label="Weight trend">
      <div className="lp2-mk-head">
        <span className="lp2-mk-title">Weight trend</span>
        <span className="lp2-mk-meta">
          <span className="lp2-badge">{range.label}</span>
        </span>
      </div>

      <p className="lp2-pm-readout" aria-live="polite">
        <span key={range.days} className="lp2-pm-value lp2-pm-in">
          {latest.toFixed(1)}
        </span>
        <span key={`note-${range.days}`} className="lp2-pm-note lp2-pm-in">
          kg · {delta > 0 ? "+" : "−"}
          {Math.abs(delta).toFixed(1)} {range.phrase}
        </span>
      </p>

      <div ref={chart} className="ng-weight-chart">
        <svg
          className="lp2-pm-chart"
          viewBox={`0 0 ${BOX.w} ${BOX.h}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <g key={range.days}>
            <path d={area} className="lp2-pm-area" />
            <path d={line} className="lp2-pm-line" />
          </g>
        </svg>
        <i
          className="lp2-pm-dot"
          aria-hidden="true"
          style={{
            left: (end[0] / BOX.w) * 100 + "%",
            top: (end[1] / BOX.h) * 100 + "%",
          }}
        />
      </div>

      <div className="lp2-pm-ranges" role="group" aria-label="Trend window">
        {RANGES.map((item, i) => (
          <button
            key={item.days}
            type="button"
            className="lp2-pm-range"
            aria-pressed={i === index}
            onClick={() => setIndex(i)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="lp2-mk-foot" aria-live="polite">
        <span>
          <b>12-day</b> streak
        </span>
        <span key={`days-${range.days}`} className="lp2-pm-in">
          {trained[index]} days trained
        </span>
      </div>
    </div>
  );
}
