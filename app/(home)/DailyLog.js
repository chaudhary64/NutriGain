"use client";

import { useEffect, useRef, useState } from "react";
import { useLogMotion } from "./LandingMotion";
import Logo from "@/components/Logo";
import ProgressMock from "./ProgressMock";
import {
  IconToday,
  IconGym,
  IconMeal,
  IconProgress,
  IconTrophy,
  IconAccount,
} from "./icons";

const views = [
  ["Today", IconToday],
  ["Meals", IconMeal],
  ["Workouts", IconGym],
  ["Progress", IconProgress],
];
const foods = [
  { name: "Oats, whey & banana", kcal: 520, macros: [34, 69, 12], art: "oats" },
  {
    name: "Chicken & avocado bowl",
    kcal: 670,
    macros: [54, 65, 22],
    art: "chicken",
  },
  {
    name: "Strawberries & yogurt",
    kcal: 210,
    macros: [22, 26, 2],
    art: "berry",
  },
  { name: "Banana", kcal: 105, macros: [1, 27, 0], art: "banana" },
  { name: "Rice & paneer", kcal: 475, macros: [23, 53, 19], art: "chicken" },
];
const startingMeals = foods.slice(0, 3);
const startingSets = [
  { name: "Bench press", weight: 82.5, reps: 3 },
  { name: "Incline DB press", weight: 26, reps: 10 },
  { name: "Overhead press", weight: 40, reps: 8 },
];
const lifts = [
  ...startingSets.map((s) => s.name),
  "Squat",
  "Barbell row",
  "Deadlift",
];
const macros = [
  ["Protein", 160],
  ["Carbs", 260],
  ["Fat", 80],
];
const number = (n) => n.toLocaleString("en-US");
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
/* The Progress card's windows, counted over the same grid: 7 days, 30 days and
   the 90 it shows by default, so its figures cannot drift from the heatmap. */
const TRAINED_WINDOWS = [7, 30, 90].map(
  (days) => HEAT_CELLS.slice(-days).filter((level) => level !== "0").length,
);

function Flame() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#f58039"
        d="M12 1C15 5 15 8 14 10c2-1 3-2 3-4 3 3 5 7 4 10a9 9 0 0 1-18-2c0-3 2-6 4-8 0 2 0 3 1 4 3-3 3-6 4-9Z"
      />
      <path fill="#ffca65" d="M12 12c1 3 4 4 4 7a4 4 0 0 1-8 0c0-2 2-4 4-7Z" />
    </svg>
  );
}

function Nutrition({ meals }) {
  const total = meals.reduce((sum, m) => sum + m.kcal, 0);
  const left = 2600 - total;
  return (
    <section
      className="ng-panel ng-nutrition"
      aria-label="Sample nutrition totals"
    >
      <h3>
        Nutrition <small>{number(total)} / 2,600 kcal</small>
      </h3>
      <div className="ng-numbers">
        <div className="ng-dial">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle
              cx="60"
              cy="60"
              r="53"
              fill="none"
              stroke="#f1efe9"
              strokeWidth="10"
            />
            <circle
              cx="60"
              cy="60"
              r="53"
              fill="none"
              stroke="#f77b38"
              strokeWidth="10"
              strokeLinecap="round"
              pathLength="100"
              strokeDasharray="100"
              strokeDashoffset={Math.max(0, 100 - total / 26)}
              transform="rotate(-90 60 60)"
            />
          </svg>
          <Flame />
          <strong>{number(Math.abs(left))}</strong>
          <span>kcal {left < 0 ? "over" : "left"}</span>
        </div>
        <div className="ng-macros">
          {macros.map(([name, target], i) => {
            const grams = meals.reduce((sum, f) => sum + f.macros[i], 0);
            return (
              <div key={name}>
                <div>
                  {name}
                  <span>
                    <b>{grams}</b> / {target} g
                  </span>
                </div>
                <div className="ng-meter">
                  <i
                    style={{
                      width: Math.min((grams / target) * 100, 100) + "%",
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Training({ sets }) {
  const volume = sets.reduce((sum, s) => sum + s.weight * s.reps, 0);
  const data = [2460, 3850, 1850, 4300, 3250, 5500, volume];
  return (
    <section className="ng-panel ng-training">
      <h3>
        Training volume <small>Last 7 days</small>
      </h3>
      <strong>
        {number(data.reduce((a, b) => a + b, 0))} <small>kg</small>
      </strong>
      <div className="ng-bars">
        {data.map((kg, i) => (
          <div key={i} title={number(kg) + " kg"}>
            <i
              style={{
                height: Math.max(4, (kg / Math.max(...data)) * 82) + "%",
              }}
            />
            <span>{"MTWTFSS"[i]}</span>
            <span className="ng-hidden">{number(kg)} kg</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function Heatmap() {
  return (
    <section className="ng-panel ng-heat">
      <h3>
        Training history <small>{HEAT_DAYS} days trained</small>
      </h3>
      <div aria-label="A year of training volume" role="img">
        {HEAT_CELLS.map((v, i) => (
          <i key={i} data-volume={v} />
        ))}
      </div>
    </section>
  );
}

function Plus() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        d="M2 8h12M8 2v12"
      />
    </svg>
  );
}

export default function DailyLog() {
  const [view, setView] = useState("Today");
  const [meals, setMeals] = useState(startingMeals);
  const [sets, setSets] = useState(startingSets);
  const [entry, setEntry] = useState(null);
  const [notice, setNotice] = useState("");
  const dialog = useRef(null);
  const grid = useLogMotion(view);
  const overview = view === "Today";
  const showMeals = overview || view === "Meals";
  const showSets = overview || view === "Workouts";
  const isMeal = entry === "meal";

  useEffect(() => {
    if (entry) dialog.current.showModal();
  }, [entry]);
  function save(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (isMeal) {
      const item = foods[Number(data.get("food"))];
      setMeals([...meals, item]);
      setNotice(item.name + " added · " + item.kcal + " kcal");
    } else {
      const item = {
        name: data.get("lift"),
        weight: Number(data.get("weight")),
        reps: Number(data.get("reps")),
      };
      setSets([...sets, item]);
      setNotice(item.name + " added · " + item.weight + " kg × " + item.reps);
    }
    dialog.current.close();
  }
  function reset() {
    setSets(startingSets);
    setMeals(startingMeals);
    setView("Today");
    setNotice("Sample day restored");
  }
  return (
    <section
      className="ng-example"
      id="demo"
      aria-label="Interactive NutriGain demo"
    >
      <div className="ng-workspace">
        <aside>
          <div className="ng-brand">
            <Logo size={25} />
            NutriGain
          </div>
          <nav aria-label="Demo screens">
            {views.map(([name, Icon]) => (
              <button
                key={name}
                aria-pressed={view === name}
                onClick={() => {
                  setView(name);
                  setNotice("");
                }}
              >
                <Icon />
                {name}
              </button>
            ))}
          </nav>
          <div className="ng-user">
            <IconAccount />
            <div>
              Sample account<button onClick={reset}>Reset demo</button>
            </div>
          </div>
        </aside>
        <div className="ng-desk">
          <div className="ng-deskbar">
            <h2>{view}</h2>
            <span className="ng-streak">
              <Flame />
              12-day streak
            </span>
            {view === "Progress" ? (
              <button className="ng-add" onClick={() => setView("Today")}>
                Back to today
              </button>
            ) : (
              <button
                className="ng-add"
                onClick={() => setEntry(showMeals ? "meal" : "set")}
              >
                <Plus />
                Log {showMeals ? "meal" : "set"}
              </button>
            )}
          </div>
          <p role="status" className="ng-notice">
            {notice}
          </p>
          <div
            ref={grid}
            className={"ng-grid" + (overview ? "" : " ng-single")}
          >
            {showMeals && <Nutrition meals={meals} />}
            {showSets && <Training sets={sets} />}
            {showMeals && (
              <section className="ng-panel ng-list">
                <h3>
                  Meals{" "}
                  <button onClick={() => setEntry("meal")}>
                    <Plus />
                    Add meal
                  </button>
                </h3>
                {meals.map(({ name, kcal, art }, i) => (
                  <div key={i}>
                    <i aria-hidden="true" className={"ng-spot ng-" + art} />
                    {name}
                    <small>{kcal} kcal</small>
                  </div>
                ))}
              </section>
            )}
            {showSets && (
              <section className="ng-panel ng-list">
                <h3>
                  Workout log{" "}
                  <button onClick={() => setEntry("set")}>
                    <Plus />
                    Log set
                  </button>
                </h3>
                {sets.map(({ name, weight, reps }, i) => (
                  <div key={i}>
                    <IconGym />
                    {name}
                    {i === 0 && (
                      <span className="ng-pr" title="Personal record">
                        <IconTrophy />
                      </span>
                    )}
                    <small>
                      {weight} kg × {reps}
                    </small>
                  </div>
                ))}
              </section>
            )}
            {view === "Progress" && (
              <>
                <ProgressMock trained={TRAINED_WINDOWS} />
                <Heatmap />
              </>
            )}
          </div>
          <div className="ng-demo-note">
            Interactive sample · Changes stay in this preview.
            <button onClick={reset}>Reset demo</button>
          </div>
        </div>
      </div>
      <dialog
        ref={dialog}
        onClose={() => setEntry(null)}
        className="ng-dialog"
        data-lenis-prevent=""
        aria-labelledby="entry-title"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <form key={entry} onSubmit={save}>
          <h2 id="entry-title">{isMeal ? "Log a meal" : "Log a set"}</h2>
          <p>This entry only updates the sample day.</p>
          {isMeal ? (
            <label>
              Food per serving
              <select name="food" defaultValue="3">
                {foods.map((f, i) => (
                  <option key={f.name} value={i}>
                    {f.name} · {f.kcal} kcal
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <>
              <label>
                Exercise
                <select name="lift">
                  {lifts.map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
              <div>
                <label>
                  Weight (kg)
                  <input
                    type="number"
                    name="weight"
                    defaultValue="70"
                    step="0.1"
                    min="0.1"
                    max="999"
                    required
                  />
                </label>
                <label>
                  Reps
                  <input
                    type="number"
                    name="reps"
                    min="1"
                    max="999"
                    defaultValue="8"
                    required
                  />
                </label>
              </div>
            </>
          )}
          <div>
            <button
              className="ng-button ng-secondary"
              type="button"
              onClick={() => dialog.current.close()}
            >
              Cancel
            </button>
            <button type="submit" className="ng-button">
              Add {entry}
            </button>
          </div>
        </form>
      </dialog>
    </section>
  );
}
