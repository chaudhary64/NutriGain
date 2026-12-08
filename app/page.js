import Link from "next/link";
import Logo from "@/components/ui/Logo";
import DotHeadline from "@/components/landing/DotHeadline";
import PaintPanel from "@/components/landing/PaintPanel";
import { Reveal } from "@/components/landing/Reveal";
import LandingHeader from "@/components/landing/LandingHeader";
import LandingMotion from "@/components/landing/LandingMotion";
import {
  IconAccount,
  IconArrow,
  IconCheck,
  IconGym,
  IconMeal,
  IconProgress,
  IconSearch,
  IconToday,
  IconTrophy,
} from "@/components/landing/icons";
import "./landing.css";

const DESCRIPTION =
  "NutriGain counts meals against your macro targets and records every set as weight x reps, so calories, protein and training live in one daily log.";
const TITLE = "NutriGain | Meals, macros and lifts in one log";

export const metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  ),
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: "website",
    images: [
      { url: "/og.png", width: 1200, height: 630, alt: "NutriGain dashboard" },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/og.png"],
  },
};

/* --------------------------------------------------------------- content */

const TARGET_KCAL = 2600;
const LOGGED_KCAL = 520 + 670 + 210;

const MACROS = [
  {
    name: "Protein",
    left: 50,
    logged: 110,
    target: 160,
    pct: 69,
    color: "var(--protein)",
  },
  {
    name: "Carbs",
    left: 100,
    logged: 160,
    target: 260,
    pct: 62,
    color: "var(--carbs)",
  },
  {
    name: "Fat",
    left: 44,
    logged: 36,
    target: 80,
    pct: 45,
    color: "var(--fat)",
  },
];

const SLOTS = [
  {
    time: "07:20",
    name: "Oats, whey, banana",
    note: "Breakfast · 3 entries",
    kcal: "520",
  },
  {
    time: "13:05",
    name: "Paneer, rice, dal",
    note: "Lunch · 4 entries",
    kcal: "670",
  },
  {
    time: "16:40",
    name: "Curd, almonds",
    note: "Snacks · 2 entries",
    kcal: "210",
  },
  {
    time: "19:30",
    name: "Dinner",
    note: "No entries yet",
    kcal: null,
    open: true,
  },
];

const SETS = [
  { lift: "Bench press", set: "82.5 kg × 3", pr: true },
  { lift: "Barbell row", set: "60 kg × 8", pr: false },
  { lift: "Overhead press", set: "40 kg × 8", pr: false },
  { lift: "Incline DB press", set: "26 kg × 10", pr: false },
];

const UNITS = [
  { value: "kcal", label: "budget left" },
  { value: "protein", label: "grams" },
  { value: "carbs", label: "grams" },
  { value: "fat", label: "grams" },
  { value: "kg × reps", label: "per set" },
  { value: "PR", label: "top set" },
  { value: "volume", label: "kg lifted" },
  { value: "streak", label: "days" },
];

/* A year of training as the heatmap reads it: one seven-character week per
   column, oldest first. Authored, so the server and the client draw the same
   picture, and the last twelve days are trained so the streak holds. */
const HEAT_WEEKS = [
  "0200010",
  "0204000",
  "0400040",
  "1102000",
  "0201010",
  "1000014",
  "2010000",
  "0000421",
  "1204000",
  "0100410",
  "2100040",
  "0201000",
  "0201000",
  "0104010",
  "0202010",
  "0102020",
  "0014020",
  "1000000",
  "1204000",
  "2020020",
  "2400100",
  "2101000",
  "2202010",
  "2200024",
  "0101200",
  "0440220",
  "1402000",
  "0202200",
  "2200202",
  "2000011",
  "2040210",
  "1220020",
  "2102200",
  "1410200",
  "2100120",
  "1210020",
  "1022040",
  "2101010",
  "0200000",
  "2210020",
  "2102010",
  "1100044",
  "4202010",
  "2222000",
  "1101410",
  "2101420",
  "4410010",
  "2100102",
  "0412010",
  "1102010",
  "0011111",
  "2212112",
];
const HEAT_CELLS = HEAT_WEEKS.join("").split("");
const HEAT_DAYS = HEAT_CELLS.filter((level) => level !== "0").length;
/* The Progress card quotes the 90-day range its chips have selected. */
const HEAT_DAYS_90 = HEAT_CELLS.slice(-90).filter(
  (level) => level !== "0",
).length;

const COMPOSITION = [
  { month: "May", kg: 70 },
  { month: "Jun", kg: 72.5 },
  { month: "Jul", kg: 75 },
  { month: "Aug", kg: 75 },
  { month: "Sep", kg: 80 },
  { month: "Oct", kg: 82.5 },
];

const FAQ = [
  {
    q: "Is it really free?",
    a: "Yes. There is one plan and it costs nothing. There is no card field anywhere in the app. The source is public, so you can run it yourself against your own MongoDB database.",
  },
  {
    q: "Do I need a calorie target to start?",
    a: "No. Onboarding can estimate one from your age, height, weight and activity level, and you can set your own numbers instead. Targets are editable at any time and every past day is kept as it was logged.",
  },
  {
    q: "Can I use it only for lifting?",
    a: "Meals and training are separate screens. Log a session and skip the food, or log food and ignore the gym — the day still adds up, and nothing in the app assumes you do both.",
  },
  {
    q: "Where does my data live?",
    a: "Your account's records live in MongoDB, behind a signed session cookie. Nothing is sold. There is no ad tracking and no third-party analytics on the app.",
  },
  {
    q: "Does it work on a phone?",
    a: "Every screen works on a phone. Logging a meal or a set is two taps, and the dashboard keeps its single-column layout down to a 320px screen.",
  },
];

const STEPS = [
  {
    n: "01",
    title: "Set your targets",
    copy: "Onboarding estimates a starting budget from your age, height, weight and activity, or you type your own. Nothing is locked in — and every past day keeps the numbers it was logged with.",
  },
  {
    n: "02",
    title: "Log meals and sets",
    copy: "Search the meal database and add an entry to a slot, or type a set as kg × reps between lifts. The dashboard only ever shows what is left of the day.",
  },
  {
    n: "03",
    title: "Read the trend",
    copy: "Weight, top sets, weekly volume and streaks over 7, 30 or 90 days. The charts are drawn from your entries, so they can only say what you did.",
  },
];

const SURFACES = [
  {
    kind: "meals",
    title: "Meals",
    body: "A searchable database with per-serving macros, four meters counting down, and a slot for every part of the day.",
    caption: "meals / macros",
    tone: "ember",
  },
  {
    kind: "training",
    title: "Training",
    body: "Numeric set logging with merge-upsert per day, automatic PR detection, and a session that adds up as you lift.",
    caption: "sets / PRs",
    tone: "moss",
  },
  {
    kind: "progress",
    title: "Progress",
    body: "A year heatmap fed by real volume, a weight trend against your target, and streaks that make a good week visible.",
    caption: "records / trends",
    tone: "indigo",
  },
];

/* --------------------------------------------------- surface mini screens */

/* Small copies of the real screens, one per surface. They carry the same day as
   the hero mock — the same three meals, the same push session, the same weight —
   so the row reads as one log rather than three unrelated pictures. */

const MINI_MEALS = [
  { tone: "breakfast", name: "Oats, whey, banana", kcal: "520" },
  { tone: "lunch", name: "Paneer, rice, dal", kcal: "670" },
  { tone: "snacks", name: "Curd, almonds", kcal: "210" },
];

const MINI_SETS = [
  { name: "Bench press", done: 3, of: 3, value: "82.5 × 3", pr: true },
  { name: "Squat", done: 3, of: 3, value: "100 × 5" },
  { name: "Barbell row", done: 2, of: 3, value: "70 × 8" },
];

const MINI_HEAT = [1, 2, 3, 2, 4, 1, 2, 3, 4, 3, 4, 2, 3, 4];

function MiniHead({ label, meta }) {
  return (
    <div className="lp2-sf-head">
      <span className="lp2-sf-dots">
        <i />
        <i />
        <i />
      </span>
      <b>{label}</b>
      <span className="lp2-sf-meta">{meta}</span>
    </div>
  );
}

function MealsScreen() {
  return (
    <>
      <MiniHead label="Today" meta="1,400 / 2,600 kcal" />
      <div className="lp2-sf-meter">
        <i style={{ width: "54%" }} />
      </div>
      <div className="lp2-sf-rows">
        {MINI_MEALS.map((meal) => (
          <div key={meal.name}>
            <span className={"lp2-sf-dot " + meal.tone} />
            <span className="lp2-sf-name">{meal.name}</span>
            <b className="lp2-sf-val">{meal.kcal}</b>
          </div>
        ))}
      </div>
      <div className="lp2-sf-macros">
        <span>
          <em>P</em>61 g
        </span>
        <span>
          <em>C</em>148 g
        </span>
        <span>
          <em>F</em>44 g
        </span>
      </div>
    </>
  );
}

function TrainingScreen() {
  return (
    <>
      <MiniHead label="Push" meta="12 / 18 sets" />
      <div className="lp2-sf-rows">
        {MINI_SETS.map((set) => (
          <div key={set.name}>
            <span className="lp2-sf-name">{set.name}</span>
            <span className="lp2-sf-pips">
              {Array.from({ length: set.of }, (_, i) => (
                <i key={i} className={i < set.done ? "on" : undefined} />
              ))}
            </span>
            <b className="lp2-sf-val">{set.value}</b>
            {set.pr ? <span className="lp2-sf-tag">PR</span> : null}
          </div>
        ))}
      </div>
      <div className="lp2-sf-macros">
        <span>
          <em>Volume</em>7,850 kg
        </span>
        <span>
          <em>PR</em>1
        </span>
      </div>
    </>
  );
}

function ProgressScreen() {
  return (
    <>
      <MiniHead label="Weight" meta="last 90 days" />
      <svg
        className="lp2-sf-spark"
        viewBox="0 0 100 24"
        preserveAspectRatio="none"
      >
        <polyline points="0,19 12,16 24,17 36,13 48,14 60,10 72,11 84,7 100,5" />
        <circle cx="100" cy="5" r="1.7" />
      </svg>
      <div className="lp2-sf-rows">
        <div>
          <span className="lp2-sf-name">Today</span>
          <b className="lp2-sf-val">78.4 kg</b>
        </div>
        <div>
          <span className="lp2-sf-name">This month</span>
          <b className="lp2-sf-val">−1.2 kg</b>
        </div>
      </div>
      <div className="lp2-sf-macros lp2-sf-heat">
        <span className="lp2-sf-heatgrid">
          {MINI_HEAT.map((level, i) => (
            <i key={i} data-level={level} />
          ))}
        </span>
        <span>
          <em>Streak</em>12 days
        </span>
      </div>
    </>
  );
}

const FOOTER_COLS = [
  {
    heading: "Product",
    links: [
      { label: "Features", href: "#features" },
      { label: "How it works", href: "#how" },
      { label: "Pricing", href: "#pricing" },
      { label: "FAQ", href: "#faq" },
    ],
  },
  {
    heading: "Account",
    links: [
      { label: "Get started free", href: "/register" },
      { label: "Sign in", href: "/login" },
      { label: "Dashboard", href: "/dashboard" },
    ],
  },
  {
    heading: "Project",
    links: [
      {
        label: "Source code",
        href: "https://github.com/chaudhary64/NutriGain",
      },
      {
        label: "Issues",
        href: "https://github.com/chaudhary64/NutriGain/issues",
      },
    ],
  },
];

/* ------------------------------------------------------------- fragments */

function MacroMeters() {
  return (
    <div className="lp2-macros">
      {MACROS.map((macro) => (
        <div key={macro.name} className="lp2-meter">
          <div className="lp2-meter-top">
            <span className="lp2-meter-name">{macro.name}</span>
            <span className="lp2-meter-left lp2-num">
              {macro.left}
              <i>g</i>
            </span>
          </div>
          <span className="lp2-meter-track">
            <span
              className="lp2-meter-fill"
              style={{ width: `${macro.pct}%`, background: macro.color }}
            />
          </span>
          {/* Without the target the bar has no denominator: 50 grams of what? */}
          <span className="lp2-meter-goal">left of {macro.target} g</span>
        </div>
      ))}
    </div>
  );
}

function SlotList() {
  return (
    <div className="lp2-slots">
      {SLOTS.map((slot) => (
        <div
          key={slot.time}
          className={"lp2-slot" + (slot.open ? " open" : "")}
        >
          <span className="lp2-slot-time">{slot.time}</span>
          <span className="lp2-slot-name">
            {slot.name}
            <i>{slot.note}</i>
          </span>
          <span className="lp2-slot-kcal lp2-num">
            {slot.kcal ? `${slot.kcal} kcal` : "—"}
          </span>
        </div>
      ))}
    </div>
  );
}

function WeightSpark({ tone = "ink" }) {
  const stroke =
    tone === "ink" ? "rgba(26,22,18,.55)" : "rgba(255,255,255,.75)";
  const fill = tone === "ink" ? "rgba(26,22,18,.06)" : "rgba(255,255,255,.08)";
  return (
    <svg
      viewBox="0 0 180 48"
      preserveAspectRatio="none"
      className="lp2-spark"
      aria-hidden="true"
    >
      <path
        d="M2 14 L26 16 L50 12 L74 20 L98 18 L122 26 L146 24 L170 30 L178 29 L178 48 L2 48 Z"
        fill={fill}
      />
      <path
        d="M2 14 L26 16 L50 12 L74 20 L98 18 L122 26 L146 24 L170 30 L178 29"
        fill="none"
        stroke={stroke}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <circle cx="178" cy="29" r="2.2" fill={stroke} />
    </svg>
  );
}

function PRSpark() {
  const min = 65;
  const max = 85;
  const points = COMPOSITION.map((entry, i) => {
    const x = 4 + (i * 172) / (COMPOSITION.length - 1);
    const y = 44 - ((entry.kg - min) / (max - min)) * 34;
    return [x, y];
  });
  const d = points
    .map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`)
    .join(" ");
  return (
    <svg viewBox="0 0 180 48" className="lp2-spark" aria-hidden="true">
      <path d={`${d} L176 48 L4 48 Z`} fill="rgba(255,255,255,.07)" />
      <path
        d={d}
        fill="none"
        stroke="rgba(255,255,255,.8)"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {points.map(([x, y], i) => (
        <circle
          key={i}
          cx={x}
          cy={y}
          r={i === points.length - 1 ? 2.4 : 1.4}
          fill="rgba(255,255,255,.85)"
        />
      ))}
    </svg>
  );
}

/* ------------------------------------------------------------ the mockups */

function Workspace() {
  return (
    <div
      role="img"
      aria-label="The NutriGain Today screen: 1,200 calories left of a 2,600 budget, protein, carbs and fat meters, four meal slots with the first three logged, and today's push session at twelve of eighteen sets."
    >
      <div className="lp2-ws-frame">
        <div className="lp2-ws-surface">
          <aside className="lp2-ws-side">
            <div className="lp2-ws-org">
              <span className="lp2-ws-orgmark">
                <Logo size={20} />
              </span>
              <span className="lp2-ws-orgtxt">
                <b>NutriGain</b>
                <i>daily log</i>
              </span>
            </div>

            <div className="lp2-ws-nav">
              <span className="lp2-ws-row on">
                <IconToday />
                Today
                <span>1,200</span>
              </span>
              <span className="lp2-ws-row">
                <IconMeal />
                Meal
              </span>
              <span className="lp2-ws-row">
                <IconGym />
                Gym
              </span>
              <span className="lp2-ws-row">
                <IconProgress />
                Progress
              </span>
              <span className="lp2-ws-row">
                <IconAccount />
                Account
              </span>
            </div>

            <span className="lp2-ws-label">Today&apos;s split</span>
            <div className="lp2-ws-nav">
              <span className="lp2-ws-row">
                Push
                <span>next</span>
              </span>
              <span className="lp2-ws-row">Pull</span>
              <span className="lp2-ws-row">Legs</span>
            </div>

            <div className="lp2-ws-user">
              <span className="lp2-ws-ava">SA</span>
              <span className="lp2-ws-orgtxt">
                <b>Sample day</b>
                <i>not your data</i>
              </span>
            </div>
          </aside>

          <div className="lp2-ws-main">
            <div className="lp2-ws-top">
              <span className="lp2-ws-crumb">
                <span>Daily log</span>
                <span>/</span>
                <span>Wednesday</span>
              </span>
              <span className="lp2-ws-ask">
                <IconSearch />
                Add a meal or log a set…
                <em aria-hidden="true">
                  <IconArrow className="lp2-ico" />
                </em>
              </span>
            </div>

            <div className="lp2-ws-body">
              <div className="lp2-ws-head">
                <div>
                  <span className="lp2-chip lp2-chip-live">
                    <span
                      style={{
                        width: 5,
                        height: 5,
                        borderRadius: 999,
                        background: "currentColor",
                      }}
                    />
                    Wednesday, 12 November
                  </span>
                  <div className="lp2-ws-kcal">
                    <b>1,200</b>
                    <span>
                      kcal left of {TARGET_KCAL.toLocaleString("en-US")}
                    </span>
                  </div>
                </div>
                <span className="lp2-ws-date">
                  {LOGGED_KCAL.toLocaleString("en-US")} logged · 18 sets planned
                </span>
              </div>

              <MacroMeters />

              <div className="lp2-ws-cols">
                <SlotList />

                <div className="lp2-ws-aside">
                  <div className="lp2-panel">
                    <div className="lp2-panel-head">
                      <span>Push day</span>
                      <span className="lp2-mono" style={{ fontSize: 9 }}>
                        12 of 18 sets
                      </span>
                    </div>
                    {SETS.slice(0, 3).map((set) => (
                      <div key={set.lift} className="lp2-setline">
                        <span
                          style={{
                            flex: 1,
                            minWidth: 0,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {set.lift}
                        </span>
                        <b>{set.set}</b>
                        {set.pr ? (
                          <span className="lp2-chip lp2-chip-pr">PR</span>
                        ) : null}
                      </div>
                    ))}
                  </div>

                  <div className="lp2-panel lp2-ws-weight">
                    <div className="lp2-panel-head">
                      <span>Weight</span>
                      <span
                        className="lp2-num"
                        style={{ fontSize: 11, color: "var(--ink-subtle)" }}
                      >
                        78.4 kg
                      </span>
                    </div>
                    <WeightSpark />
                    <div className="lp2-ws-scale">
                      <span>last 90 days</span>
                      <span className="lp2-num">−3.4 kg</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MealMock() {
  return (
    <div className="lp2-mk">
      <div className="lp2-mk-head">
        <span className="lp2-mk-title">Daily log</span>
        <span className="lp2-mk-meta">Wed 12 Nov</span>
      </div>
      {SLOTS.map((slot) => (
        <div key={slot.time} className="lp2-mk-row">
          <b>{slot.time}</b>
          <span
            style={{
              minWidth: 0,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {slot.name}
          </span>
          <strong>{slot.kcal ? `${slot.kcal}` : "—"}</strong>
        </div>
      ))}
      <div className="lp2-mk-foot">
        <span>
          <b>1,400</b> kcal logged
        </span>
        <span>
          <b>1,200</b> left
        </span>
      </div>
    </div>
  );
}

function SetMock() {
  return (
    <div className="lp2-mk">
      <div className="lp2-mk-head">
        <span className="lp2-mk-title">Push day · Bench press</span>
        <span className="lp2-mk-meta">18 sets</span>
      </div>
      {SETS.map((set) => (
        <div key={set.lift} className="lp2-mk-row">
          <span
            style={{
              minWidth: 0,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {set.lift}
          </span>
          <b style={{ marginLeft: "auto" }}>{set.set}</b>
          {set.pr ? (
            <span className="lp2-badge">
              <IconTrophy className="lp2-ico" />
              PR
            </span>
          ) : null}
        </div>
      ))}
      <div className="lp2-mk-foot">
        <span>
          <b>7,850 kg</b> volume
        </span>
        <span>merged into today</span>
      </div>
    </div>
  );
}

function ProgressMock() {
  return (
    <div className="lp2-mk">
      <div className="lp2-mk-head">
        <span className="lp2-mk-title">Progress</span>
        <span className="lp2-mk-meta">
          <span className="lp2-badge">90 days</span>
        </span>
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          gap: "0.5rem",
          paddingBlock: "0.6rem",
        }}
      >
        <span
          style={{
            fontSize: 22,
            lineHeight: 1,
            color: "#fff",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          78.4
        </span>
        <span style={{ fontSize: 10.5, color: "rgba(255,255,255,.55)" }}>
          kg · −1.2 this month
        </span>
      </div>
      <PRSpark />
      <div style={{ display: "flex", gap: "0.35rem", marginTop: "0.75rem" }}>
        {["7 days", "30 days", "90 days"].map((label, i) => (
          <span
            key={label}
            style={{
              padding: "0.2rem 0.45rem",
              borderRadius: 5,
              border: "1px solid rgba(255,255,255,.14)",
              background: i === 2 ? "rgba(255,255,255,.14)" : "transparent",
              fontFamily: "var(--mono)",
              fontSize: 9,
              letterSpacing: "0.05em",
              textTransform: "uppercase",
              color: i === 2 ? "rgba(255,255,255,.9)" : "rgba(255,255,255,.45)",
            }}
          >
            {label}
          </span>
        ))}
      </div>
      <div className="lp2-mk-foot">
        <span>
          <b>12-day</b> streak
        </span>
        <span>{HEAT_DAYS_90} days trained</span>
      </div>
    </div>
  );
}

function DayMock() {
  return (
    <div className="lp2-mk">
      <div className="lp2-mk-head">
        <span className="lp2-mk-title">Wednesday</span>
        <span className="lp2-mk-meta">one day</span>
      </div>
      {[
        { label: "Breakfast", value: "520 kcal", done: true },
        { label: "Lunch", value: "670 kcal", done: true },
        { label: "Snacks", value: "210 kcal", done: true },
        { label: "Dinner", value: "—", done: false },
        { label: "Push · 18 sets", value: "7,850 kg", done: true },
      ].map((row) => (
        <div key={row.label} className="lp2-mk-row">
          <span
            style={{
              width: 12,
              height: 12,
              borderRadius: 999,
              border:
                "1px solid " +
                (row.done ? "rgba(185,204,90,.6)" : "rgba(255,255,255,.25)"),
              background: row.done ? "rgba(185,204,90,.35)" : "transparent",
              flex: "none",
            }}
          />
          <span
            style={{
              minWidth: 0,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {row.label}
          </span>
          <strong>{row.value}</strong>
        </div>
      ))}
      <div className="lp2-mk-foot">
        <span>
          <b>1,400</b> kcal
        </span>
        <span>
          <b>1,200</b> left
        </span>
      </div>
    </div>
  );
}

const FEATURES = [
  {
    title: "Meals, priced in macros.",
    body: (
      <>
        Pick from a searchable database, add an entry to breakfast, lunch,
        snacks or dinner, and watch the four <strong>meters count down</strong>.
        The day&apos;s numbers move as you type, not after a save.
      </>
    ),
    tone: "ember",
    visual: <MealMock />,
  },
  {
    title: "Every set as weight × reps.",
    body: (
      <>
        Record <strong>82.5 kg × 3</strong>, not &ldquo;three sets, hard&rdquo;.
        A heavier top set updates your PR on its own, and the session merges
        into the day as you train.
      </>
    ),
    tone: "moss",
    visual: <SetMock />,
  },
  {
    title: "Consistency, shaded by volume.",
    body: (
      <>
        A year of training in one grid, shaded by the{" "}
        <strong>volume you actually lifted</strong> — not a check-in you
        remembered to press. Weight, top sets and streaks sit beside it.
      </>
    ),
    tone: "indigo",
    visual: <ProgressMock />,
  },
  {
    title: "The day, tied together.",
    body: (
      <>
        Meals and training share one <strong>daily log</strong>, so a Wednesday
        reads as one day: what you ate, what you lifted, and what is still open
        before bed.
      </>
    ),
    tone: "ember",
    visual: <DayMock />,
  },
];

/* ------------------------------------------------------------------ page */

export default function LandingPage() {
  return (
    /* LandingMotion is the page's whole motion path: it reads the data
       attributes the sections below carry and runs every GSAP timeline and
       ScrollTrigger from one scoped context. The sections stay server
       components. */
    <LandingMotion className="lp2 lp2-pad">
      {/* Reveal and hero-intro targets ship their hidden start in the
          stylesheet, so nothing flashes visible before GSAP takes over.
          Without JS that start would never be replaced — this restores the
          finished state. */}
      <noscript>
        <style>{`.lp2 [data-reveal],.lp2 [data-motion="intro"]{opacity:1;transform:none}.lp2-glyph{opacity:1}.lp2 .lp2-dots i{opacity:0!important}`}</style>
      </noscript>

      <LandingHeader />

      <main id="main">
        {/* ------------------------------------------------------------ hero */}
        <section data-lp2-theme="light" className="lp2-hero">
          <div className="lp2-hero-dots" aria-hidden="true">
            <div className="lp2-halftone" />
            <div className="lp2-drift" />
          </div>

          <div className="lp2-wrap">
            <div className="lp2-hero-inner">
              <DotHeadline
                immediate
                as="h1"
                delay={160}
                text="Know what's left. Not what you spent."
                className="lp2-h1"
              />
              <div
                className="lp2-hero-lede"
                data-motion="intro"
                data-motion-delay="420"
              >
                <p className="lp2-lede">
                  NutriGain is a daily tracker for one athlete. Meals, macros
                  and sets in one log — with the calories and protein, carbs and
                  fat still ahead of you on every screen.
                </p>
              </div>
              <div
                className="lp2-hero-actions"
                data-motion="intro"
                data-motion-delay="520"
              >
                <Link
                  href="/register"
                  className="lp2-btn lp2-btn-ink lp2-btn-lg"
                >
                  Get started free
                </Link>
                <Link
                  href="/login"
                  className="lp2-btn lp2-btn-ghost lp2-btn-lg"
                >
                  Sign in
                </Link>
              </div>
            </div>
          </div>

          <div className="lp2-ws">
            <Reveal delay={240}>
              <Workspace />
            </Reveal>
          </div>
        </section>

        {/* --------------------------------------------------------- units */}
        <section
          data-lp2-theme="light"
          className="lp2-units"
          aria-label="What the log keeps"
        >
          <div className="lp2-wrap lp2-units-inner">
            <p className="lp2-units-cap">
              Every number the app keeps, in one log
            </p>
            <div className="lp2-marquee">
              <div className="lp2-track">
                {[...UNITS, ...UNITS].map((unit, i) => (
                  <span key={`${unit.value}-${i}`} className="lp2-unit">
                    <b>{unit.value}</b>
                    <i>{unit.label}</i>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------ features */}
        <section id="features" data-lp2-theme="dark" className="lp2-dark">
          <div className="lp2-wrap lp2-features">
            <DotHeadline
              as="h2"
              text="Breakfast and the bench press belong in the same record."
              className="lp2-h2"
              step={30}
            />

            <ol className="lp2-feature-list">
              {FEATURES.map((feature, i) => {
                const flip = i % 2 === 1;
                const card = (
                  <div className="lp2-ncard">
                    <div>
                      <h3 className="lp2-h3 lp2-h3-night">{feature.title}</h3>
                      <p>{feature.body}</p>
                    </div>
                  </div>
                );
                const visual = (
                  <PaintPanel tone={feature.tone}>{feature.visual}</PaintPanel>
                );
                return (
                  <li
                    key={feature.title}
                    className={"lp2-row" + (flip ? " flip" : "")}
                  >
                    {flip ? (
                      <>
                        <Reveal delay={120}>{visual}</Reveal>
                        <Reveal>{card}</Reveal>
                      </>
                    ) : (
                      <>
                        <Reveal>{card}</Reveal>
                        <Reveal delay={120}>{visual}</Reveal>
                      </>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* ------------------------------------------------------ cta band */}
        <section data-lp2-theme="light" className="lp2-band-cta">
          <div className="lp2-wrap lp2-band-cta-inner">
            <DotHeadline
              as="h2"
              text="See a full day in NutriGain."
              className="lp2-h2"
            />
            <Reveal delay={120}>
              <Link
                href="/register"
                className="lp2-btn lp2-btn-ghost lp2-btn-lg"
              >
                Create a free account
              </Link>
            </Reveal>
          </div>
        </section>

        {/* ---------------------------------------------------------- how */}
        <section id="how" data-lp2-theme="light" className="lp2-how">
          <div className="lp2-wrap lp2-how-inner">
            <div
              style={{ display: "flex", flexDirection: "column", gap: "1rem" }}
            >
              <DotHeadline
                as="h2"
                text="Three steps, and the second one repeats."
                className="lp2-h2"
              />
              <Reveal delay={80}>
                <p className="lp2-sub">
                  Set the targets once, then log what you actually ate and
                  lifted. The reading is the easy part — it is drawn from the
                  log.
                </p>
              </Reveal>
            </div>

            <ol className="lp2-steps">
              {STEPS.map((step, i) => (
                <Reveal key={step.n} delay={i * 90} index={i}>
                  <li className="lp2-step">
                    <span className="lp2-step-n">Step {step.n}</span>
                    <h3>{step.title}</h3>
                    <p>{step.copy}</p>
                  </li>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>

        {/* ------------------------------------------------------ pricing */}
        <section id="pricing" data-lp2-theme="light" className="lp2-price">
          <div className="lp2-wrap lp2-price-inner">
            <div className="lp2-price-left">
              <DotHeadline
                as="h2"
                text="One plan. $0."
                className="lp2-h2 lp2-h2-sm"
              />
              <p className="lp2-price-figure">
                0<i>usd / forever</i>
              </p>
              <p className="lp2-sub">
                No trial, no tier, no card field anywhere in the app. The source
                is public, so the self-host path is real too.
              </p>
            </div>

            <Reveal delay={120}>
              <div className="lp2-price-card">
                <span className="lp2-mono">Included</span>
                <ul className="lp2-price-list">
                  {[
                    "Unlimited meals against the curated database",
                    "Unlimited sets, sessions and PR history",
                    "Activity heatmap fed by real training volume",
                    "Weight trend, streaks and 7 / 30 / 90-day windows",
                    "Weekly split planner and a day-level daily log",
                    "Admin panel for the meal and exercise databases",
                  ].map((item) => (
                    <li key={item}>
                      <IconCheck className="lp2-ico" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  href="/register"
                  className="lp2-btn lp2-btn-ink lp2-btn-lg"
                >
                  Get started free
                </Link>
                <p className="lp2-price-note">
                  Prefer your own database? Clone the repository and point{" "}
                  <code style={{ fontFamily: "var(--mono)", fontSize: 12 }}>
                    MONGODB_URI
                  </code>{" "}
                  at it.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* --------------------------------------------------------- heat */}
        <section data-lp2-theme="light" className="lp2-sky">
          <div className="lp2-wrap lp2-sky-inner">
            <div className="lp2-sky-head">
              <DotHeadline
                as="h2"
                text="A year, in cells."
                className="lp2-h2 lp2-h2-sm"
              />
              <div className="lp2-sky-copy">
                <p>
                  Each square is a day you trained, shaded by the volume you
                  lifted. It is built from the same sessions the gym page
                  writes, so the picture cannot flatter you.
                </p>
                <Link href="/register" className="lp2-sky-link">
                  Start your own grid
                  <IconArrow className="lp2-ico" />
                </Link>
              </div>
            </div>

            <Reveal delay={80}>
              <div className="lp2-heat-panel">
                <div className="lp2-heat-head">
                  <span className="lp2-heat-title">
                    Training, last 52 weeks
                  </span>
                  <span className="lp2-heat-stats">
                    <span className="lp2-heat-stat">
                      <b>{HEAT_DAYS}</b>
                      <i>days trained</i>
                    </span>
                    <span className="lp2-heat-stat">
                      {/* A week is three sessions, not one: the push day in
                          the row above lifts 7,850 kg on its own. */}
                      <b>24,600</b>
                      <i>kg this week</i>
                    </span>
                  </span>
                </div>

                <div className="lp2-heat-scroll">
                  <div className="lp2-heat-grid" aria-hidden="true">
                    {HEAT_CELLS.map((level, i) => (
                      <span key={i} className="lp2-cell" data-level={level} />
                    ))}
                  </div>
                </div>

                <div className="lp2-heat-foot">
                  <span className="lp2-heat-cap">Volume per day</span>
                  <span className="lp2-heat-key">
                    <span>Less</span>
                    <span className="lp2-scale">
                      {["0", "1", "2", "4"].map((level) => (
                        <span
                          key={level}
                          data-level={level}
                          className="lp2-cell"
                          style={{ width: 10, height: 10 }}
                        />
                      ))}
                    </span>
                    <span>More</span>
                  </span>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ----------------------------------------------------- surfaces */}
        <section data-lp2-theme="light" className="lp2-surfaces">
          <div className="lp2-wrap lp2-surfaces-inner">
            <div
              style={{ display: "flex", flexDirection: "column", gap: "1rem" }}
            >
              <DotHeadline
                as="h2"
                text="Three screens, one athlete."
                className="lp2-h2"
              />
              <Reveal delay={80}>
                <p className="lp2-sub">
                  Each screen does one job and hands the result to the next:
                  meals and sets feed the day, the day feeds the record.
                </p>
              </Reveal>
            </div>

            <div className="lp2-surface-grid">
              {SURFACES.map((surface, i) => (
                <Reveal key={surface.title} delay={i * 90} index={i}>
                  <article className="lp2-surface">
                    <div className="lp2-surface-frame">
                      <div className={"lp2-surface-bg " + surface.tone} />
                      <div className="lp2-surface-ui" aria-hidden="true">
                        {surface.kind === "meals" ? <MealsScreen /> : null}
                        {surface.kind === "training" ? (
                          <TrainingScreen />
                        ) : null}
                        {surface.kind === "progress" ? (
                          <ProgressScreen />
                        ) : null}
                        <span className="lp2-surface-cap">
                          {surface.caption}
                        </span>
                      </div>
                    </div>
                    <h3>{surface.title}</h3>
                    <p>{surface.body}</p>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ---------------------------------------------------- statement */}
        <section data-lp2-theme="light" className="lp2-statement">
          <div className="lp2-wrap lp2-statement-inner">
            <Reveal>
              <p>
                You do not need a better guess. You need one honest log, kept
                long enough to read.
              </p>
              <small>NutriGain — built for athletes</small>
            </Reveal>
          </div>
        </section>

        {/* ------------------------------------------------------ final cta */}
        <section data-lp2-theme="dark" className="lp2-final">
          <div className="lp2-wrap lp2-final-inner">
            <DotHeadline
              as="h2"
              text="Start with breakfast."
              className="lp2-h2"
            />
            <Reveal delay={80}>
              <p>
                Set a target in the morning, log the first meal before the day
                gets away from you, and read the trend in a month. That is the
                whole product.
              </p>
            </Reveal>
            <Reveal delay={140}>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "center",
                  gap: "0.6rem",
                }}
              >
                <Link
                  href="/register"
                  className="lp2-btn lp2-btn-invert lp2-btn-lg"
                >
                  Get started free
                </Link>
                <Link
                  href="/login"
                  className="lp2-btn lp2-btn-lg"
                  style={{
                    color: "var(--night-ink)",
                    boxShadow: "inset 0 0 0 1px var(--night-line)",
                  }}
                >
                  Sign in
                </Link>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ----------------------------------------------------------- faq */}
        <section id="faq" data-lp2-theme="dark" className="lp2-faq">
          <div className="lp2-wrap lp2-faq-grid">
            <div className="lp2-faq-intro">
              <DotHeadline
                as="h2"
                text="Questions before you start."
                className="lp2-h2 lp2-h2-sm"
              />
              <p className="lp2-sub">
                The five things people ask before making an account. If one is
                missing, the issue tracker is open.
              </p>
              <a
                href="https://github.com/chaudhary64/NutriGain/issues"
                rel="noreferrer"
                className="lp2-sky-link"
                style={{ color: "var(--night-ink)" }}
              >
                Ask on GitHub
                <IconArrow className="lp2-ico" />
              </a>
            </div>

            <div className="lp2-faq-list">
              {FAQ.map((item, i) => (
                <details key={item.q} className="lp2-faq-item">
                  <summary>
                    <span className="lp2-faq-n">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="lp2-faq-q">{item.q}</span>
                    <span className="lp2-faq-toggle" aria-hidden="true">
                      +
                    </span>
                  </summary>
                  <div className="lp2-faq-a">
                    <p>{item.a}</p>
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* ------------------------------------------------------------ footer */}
      <footer data-lp2-theme="dark" className="lp2-foot">
        <div className="lp2-wrap lp2-foot-inner">
          <div className="lp2-foot-grid">
            <div className="lp2-foot-brand">
              <span className="lp2-foot-lockup">
                <Logo size={28} variant="night" />
                NUTRIGAIN<span style={{ color: "var(--ember)" }}>.</span>
              </span>
              <p>
                A daily tracker for one athlete. Meals, macros and sets in one
                log, on one page, for as long as you want to use it.
              </p>
              <span className="lp2-foot-status">
                Open source · self-hostable
              </span>
            </div>

            <nav className="lp2-foot-cols" aria-label="Footer">
              {FOOTER_COLS.map((col) => (
                <div key={col.heading} className="lp2-foot-col">
                  <h3>{col.heading}</h3>
                  <ul>
                    {col.links.map((link) => (
                      <li key={link.label}>
                        {link.href.startsWith("http") ? (
                          <a href={link.href} rel="noreferrer">
                            {link.label}
                          </a>
                        ) : link.href.startsWith("#") ? (
                          <a href={link.href}>{link.label}</a>
                        ) : (
                          <Link href={link.href}>{link.label}</Link>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </nav>
          </div>

          <div className="lp2-foot-base">
            <span>© {new Date().getFullYear()} NutriGain</span>
            <span>Free to use, open source</span>
            <span>Your data stays in your database</span>
          </div>
        </div>
      </footer>
    </LandingMotion>
  );
}
