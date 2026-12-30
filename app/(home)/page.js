import LandingMotion from "./LandingMotion";
import Art, { Underline } from "@/components/HeroArt";
import Logo from "@/components/Logo";
import AccountLinks from "./AccountLinks";
import LandingHeader from "./LandingHeader";
import DailyLog from "./DailyLog";
import { IconCheck, IconArrow } from "./icons";

import "../landing.css";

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

const repo = "https://github.com/chaudhary64/NutriGain";
const FAQ = [
  [
    "Is NutriGain really free?",
    "Yes. The full app is free, including meal tracking, workout logs and progress charts. You can also use the source code to host your own copy.",
  ],
  [
    "Do I need to know my calorie target?",
    "You can enter your own targets or let NutriGain estimate a starting point during onboarding. Changing your targets later keeps previous days intact.",
  ],
  [
    "Can I log workouts without tracking food?",
    "Yes. Meals and workouts have separate logs. Use either one on its own or see them together in your daily summary.",
  ],
  [
    "Can I use NutriGain on my phone?",
    "Yes. Open NutriGain in your mobile browser and sign in to the same account you use on your computer.",
  ],
  [
    "Where does my data live?",
    "Your entries are stored in MongoDB and linked to your account. The sample log on this page only uses temporary data and resets when you refresh.",
  ],
];

export default function Landing() {
  return (
    <LandingMotion>
      <link rel="preload" as="image" href="/nutrigain/spots.webp" />
      <a href="#main" className="ng-skip">
        Skip to content
      </a>
      <LandingHeader />
      <main id="main">
        <section className="ng-hero" aria-labelledby="ng-title">
          <Art />
          <h1 id="ng-title">
            Fuel your body.
            <br />
            Track your{" "}
            <em>
              gains.
              <Underline />
            </em>
          </h1>
          <p>
            Log your meals, hit your macros, and track every lift in one free
            fitness tracker.
          </p>
          <div className="ng-actions">
            <AccountLinks />
          </div>
        </section>
        <DailyLog />
        <section className="ng-features" id="features">
          <div className="ng-wrap">
            <h2>
              From breakfast to <em>bench press.</em>
            </h2>
            <div className="ng-pair">
              <article>
                <div className="ng-feature-art">
                  <i className="ng-spot ng-oats" aria-hidden="true" />
                  <div>
                    <b>Oats, whey &amp; banana</b>
                    <span>Breakfast · 520 kcal</span>
                    <div className="ng-composition">
                      <i />
                      <i />
                      <i />
                    </div>
                    <small>34 g protein · 69 g carbs · 12 g fat</small>
                  </div>
                </div>
                <h3>See what’s left for dinner.</h3>
                <p>
                  Search foods by serving and log them as you go. Your calorie
                  and macro totals update with each meal.
                </p>
              </article>
              <article>
                <div className="ng-feature-art ng-record">
                  <i className="ng-spot ng-trophy" aria-hidden="true" />
                  <div>
                    <b>Bench press</b>
                    <span>82.5 kg × 3 reps</span>
                    <svg viewBox="0 0 200 38" aria-hidden="true">
                      <path
                        d="M1 36 26 32 43 32 60 25 80 26 108 19 136 20 155 13 173 12 194 4"
                        stroke="#29865a"
                        fill="none"
                        strokeWidth="2.4"
                        strokeLinejoin="round"
                      />
                      <circle cx="194" cy="4" r="4" fill="#29865a" />
                    </svg>
                    <small>New personal record</small>
                  </div>
                </div>
                <h3>Remember your best set.</h3>
                <p>
                  Record the weight and reps for every lift. NutriGain flags
                  personal records and charts your top sets over time.
                </p>
              </article>
            </div>
          </div>
        </section>
        <section className="ng-guide ng-wrap" id="how">
          <div>
            <h2>
              How it <em>works.</em>
            </h2>
            <ol>
              <li>
                <b>Choose your targets</b>
                <p>
                  Set calorie and macro goals, then plan your training week.
                </p>
              </li>
              <li>
                <b>Log a meal or a lift</b>
                <p>
                  Add a serving at lunch or a set between exercises. Both appear
                  in your daily log.
                </p>
              </li>
              <li>
                <b>Check your progress</b>
                <p>
                  Review your weight trend, training volume and streaks over 7,
                  30 or 90 days.
                </p>
              </li>
            </ol>
            <a className="ng-textlink" href="#demo">
              Explore a sample day <IconArrow />
            </a>
          </div>
          <aside id="pricing">
            <h2>
              One plan. <em>$0.</em>
            </h2>
            <p>Everything is included. No credit card required.</p>
            <ul>
              {[
                "Unlimited meals and macro tracking",
                "Workout logs and personal records",
                "Weekly workout planner",
                "Activity heatmap and progress charts",
              ].map((item) => (
                <li key={item}>
                  <IconCheck />
                  {item}
                </li>
              ))}
            </ul>
            <AccountLinks />
          </aside>
        </section>
        <section className="ng-questions ng-wrap" id="faq">
          <div>
            <h2>Questions?</h2>
            <a href={repo + "/issues"} className="ng-textlink">
              Ask on GitHub <IconArrow />
            </a>
          </div>
          <div>
            {FAQ.map(([question, answer]) => (
              <details key={question}>
                <summary>
                  {question}
                  <svg
                    viewBox="0 0 20 20"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    aria-hidden="true"
                  >
                    <path d="M2 10h16" />
                    <path d="M10 2v16" />
                  </svg>
                </summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>
        <section className="ng-last">
          <i className="ng-spot ng-oats" aria-hidden="true" />
          <h2>
            Start with <em>breakfast.</em>
          </h2>
          <AccountLinks />
        </section>
      </main>
      <footer>
        <div className="ng-wrap">
          <a href="#main" className="ng-brand">
            <Logo variant="night" size={30} />
            NutriGain
          </a>
          <nav aria-label="Footer">
            <a href="#features">Features</a>
            <a href="#how">How it works</a>
            <a href="#pricing">Pricing</a>
            <a href="#faq">FAQ</a>
            <a href={repo}>Source code</a>
          </nav>
        </div>
      </footer>
    </LandingMotion>
  );
}
