"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Logo from "@/components/ui/Logo";
import Loader from "@/components/ui/Loader";
import { AuthAlert, AuthSubmit } from "@/components/layout/AuthShell";
import { useAuth } from "@/context/AuthContext";
import {
  suggestMacroGoals,
  ACTIVITY_LEVELS,
  GOALS,
} from "@/lib/nutrition/tdee";

/* ------------------------------------------------------------------ */
/* Onboarding — the second half of sign-up. Same paper shell, mono      */
/* labels, hairline fields and ink CTA as /login and /register, so the  */
/* account flow reads as one thing. Styles live in app/auth.css.        */
/* ------------------------------------------------------------------ */

export default function OnboardingPage() {
  const { user, loading: authLoading, completeOnboarding } = useAuth();
  const router = useRouter();

  const [form, setForm] = useState({
    sex: "",
    age: "",
    heightCm: "",
    currentWeightKg: "",
    targetWeightKg: "",
    activityLevel: "",
    goal: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Already onboarded (or signed out)? The proxy enforces this too — these
  // are just client-side fallbacks for stale sessions.
  useEffect(() => {
    if (!authLoading && !user) router.replace("/login");
  }, [user, authLoading, router]);
  useEffect(() => {
    if (user && user.isAdmin) router.replace("/admin");
    else if (user && user.onboardedAt) router.replace("/dashboard");
  }, [user, router]);

  const set = (key) => (value) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  // Live suggestion — the exact same pure function the API recomputes.
  const suggestion = useMemo(
    () =>
      suggestMacroGoals({
        sex: form.sex,
        weightKg: parseFloat(form.currentWeightKg),
        heightCm: parseFloat(form.heightCm),
        age: parseInt(form.age, 10),
        activityLevel: form.activityLevel,
        goal: form.goal,
      }),
    [form],
  );

  const ready = Boolean(suggestion) && form.activityLevel && form.goal;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!ready) {
      setError("Fill in your details, activity level, and goal first.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "apply",
          sex: form.sex,
          age: parseInt(form.age, 10),
          heightCm: parseFloat(form.heightCm),
          currentWeightKg: form.currentWeightKg
            ? parseFloat(form.currentWeightKg)
            : undefined,
          targetWeight: form.targetWeightKg
            ? parseFloat(form.targetWeightKg)
            : undefined,
          activityLevel: form.activityLevel,
          goal: form.goal,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(
          data.error || "Could not save your profile. Please try again.",
        );
        setSaving(false);
        return;
      }

      completeOnboarding({
        onboardedAt: new Date().toISOString(),
        macroGoals: data.user?.macroGoals,
      });
      router.replace("/dashboard");
    } catch {
      setError("Network error. Please try again.");
      setSaving(false);
    }
  };

  const handleSkip = async () => {
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "skip" }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Could not skip onboarding. Please try again.");
        setSaving(false);
        return;
      }
      completeOnboarding({ onboardedAt: new Date().toISOString() });
      router.replace("/dashboard");
    } catch {
      setError("Network error. Please try again.");
      setSaving(false);
    }
  };

  // The gate: resolving the session, signed out, admin, or already onboarded.
  if (authLoading || !user || user.isAdmin || user.onboardedAt) {
    return (
      <div className="au">
        <main className="au-pane">
          <Loader />
        </main>
      </div>
    );
  }

  const firstName = (user.name || "").split(" ")[0] || "athlete";

  return (
    <div className="au">
      <header className="au-bar">
        <Link href="/" className="au-lock">
          <Logo size={24} className="au-logo" />
          <span className="au-name">
            NUTRIGAIN<span className="au-name-dot">.</span>
          </span>
        </Link>
      </header>

      <main className="au-pane">
        <div className="au-col au-col-wide">
          <p className="au-eyebrow">
            <i aria-hidden="true" />
            Step 2 · your numbers
          </p>
          <h1 className="au-h1">Set your targets, {firstName}.</h1>
          <p className="au-sub">
            Two minutes now, so every meter and chart starts meaningful. You can
            change all of this later in your account.
          </p>

          {error && <AuthAlert>{error}</AuthAlert>}

          <form
            className="au-form au-form-wide"
            onSubmit={handleSubmit}
            noValidate
          >
            <section className="au-section">
              <h2 className="au-sectitle">About you</h2>
              <div className="au-grid">
                <div className="au-field">
                  <label className="au-lbl" htmlFor="onb-sex">
                    Sex
                  </label>
                  <div className="au-selectwrap">
                    <select
                      id="onb-sex"
                      className="au-in au-select"
                      value={form.sex}
                      onChange={(e) => set("sex")(e.target.value)}
                    >
                      <option value="">Select…</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other / prefer not to say</option>
                    </select>
                  </div>
                </div>

                <div className="au-field">
                  <label className="au-lbl" htmlFor="onb-age">
                    Age
                  </label>
                  <input
                    id="onb-age"
                    type="number"
                    inputMode="numeric"
                    min="13"
                    max="100"
                    className="au-in"
                    placeholder="24"
                    value={form.age}
                    onChange={(e) => set("age")(e.target.value)}
                  />
                </div>

                <div className="au-field">
                  <label className="au-lbl" htmlFor="onb-height">
                    Height (cm)
                  </label>
                  <input
                    id="onb-height"
                    type="number"
                    inputMode="decimal"
                    min="100"
                    max="250"
                    step="0.5"
                    className="au-in"
                    placeholder="175"
                    value={form.heightCm}
                    onChange={(e) => set("heightCm")(e.target.value)}
                  />
                </div>

                <div className="au-field">
                  <label className="au-lbl" htmlFor="onb-weight">
                    Current weight (kg)
                  </label>
                  <input
                    id="onb-weight"
                    type="number"
                    inputMode="decimal"
                    min="20"
                    max="400"
                    step="0.1"
                    className="au-in"
                    placeholder="72.5"
                    value={form.currentWeightKg}
                    onChange={(e) => set("currentWeightKg")(e.target.value)}
                  />
                </div>

                <div className="au-field">
                  <label className="au-lbl" htmlFor="onb-target">
                    Target weight (kg) · optional
                  </label>
                  <input
                    id="onb-target"
                    type="number"
                    inputMode="decimal"
                    min="20"
                    max="400"
                    step="0.1"
                    className="au-in"
                    placeholder="78"
                    value={form.targetWeightKg}
                    onChange={(e) => set("targetWeightKg")(e.target.value)}
                  />
                </div>
              </div>
            </section>

            <section className="au-section">
              <h2 className="au-sectitle">Activity level</h2>
              <div
                className="au-opts"
                role="radiogroup"
                aria-label="Activity level"
              >
                {ACTIVITY_LEVELS.map((level) => (
                  <button
                    type="button"
                    key={level.value}
                    role="radio"
                    aria-checked={form.activityLevel === level.value}
                    className={`au-opt${form.activityLevel === level.value ? " on" : ""}`}
                    onClick={() => set("activityLevel")(level.value)}
                  >
                    <b>{level.label}</b>
                    <span>{level.hint}</span>
                  </button>
                ))}
              </div>
            </section>

            <section className="au-section">
              <h2 className="au-sectitle">Goal</h2>
              <div className="au-opts" role="radiogroup" aria-label="Goal">
                {GOALS.map((goal) => (
                  <button
                    type="button"
                    key={goal.value}
                    role="radio"
                    aria-checked={form.goal === goal.value}
                    className={`au-opt${form.goal === goal.value ? " on" : ""}`}
                    onClick={() => set("goal")(goal.value)}
                  >
                    <b>{goal.label}</b>
                    <span>{goal.hint}</span>
                  </button>
                ))}
              </div>
            </section>

            {suggestion && (
              <div className="au-stats" aria-live="polite">
                <div className="au-stat">
                  <b>{suggestion.calories.toLocaleString()}</b>
                  <span>kcal / day</span>
                </div>
                <div className="au-stat">
                  <b>{suggestion.protein} g</b>
                  <span>protein</span>
                </div>
                <div className="au-stat">
                  <b>{suggestion.carbs} g</b>
                  <span>carbs</span>
                </div>
                <div className="au-stat">
                  <b>{suggestion.fats} g</b>
                  <span>fats</span>
                </div>
                <p className="au-note">
                  Suggested from Mifflin-St Jeor (BMR{" "}
                  {suggestion.bmr.toLocaleString()} kcal · TDEE{" "}
                  {suggestion.tdee.toLocaleString()} kcal). Adjust anytime in
                  your account.
                </p>
              </div>
            )}

            <div className="au-actions">
              <AuthSubmit
                loading={saving}
                disabled={!ready}
                label="Start tracking"
                loadingLabel="Saving…"
              />
              <button
                type="button"
                className="au-skip"
                onClick={handleSkip}
                disabled={saving}
              >
                Skip for now
              </button>
            </div>
          </form>
        </div>
      </main>

      <footer className="au-foot">
        <span>Macros · Lifts · Weight</span>
        <span>Step 2 of 2</span>
      </footer>
    </div>
  );
}
