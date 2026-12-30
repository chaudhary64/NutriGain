"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/providers/AuthContext";
import AdminUserLoading from "./loading";
import { useRouter, useParams } from "next/navigation";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend,
} from "recharts";
import "./member.css";

/* stroke icons */
const I = {
  calendar: (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M8 2v4" />
      <path d="M16 2v4" />
      <rect width="18" height="18" x="3" y="4" rx="2" />
      <path d="M3 10h18" />
    </svg>
  ),
  flame: (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
    </svg>
  ),
  note: (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
      <path d="M14 2v4a2 2 0 0 0 2 2h4" />
    </svg>
  ),
};

/* theme-aware chart chrome (resolved client-side only) */
const useChartChrome = () => {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const update = () =>
      setDark(document.documentElement.dataset.theme === "dark");
    update();
    const mo = new MutationObserver(update);
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => mo.disconnect();
  }, []);
  return {
    grid: dark ? "#37483d" : "#dfe2d7",
    axis: dark ? "#37483d" : "#dfe2d7",
    tick: dark ? "#becabd" : "#535e53",
    tooltipBg: dark ? "#19271f" : "#fffef9",
    tooltipBorder: dark ? "#37483d" : "#dfe2d7",
    tooltipText: dark ? "#faf7ec" : "#172c22",
    cal: dark ? "#b8e5b6" : "#133d2d",
    pro: dark ? "#a3d9aa" : "#28623e",
    car: "#f88a38",
    fat: dark ? "#c7d975" : "#869c42",
  };
};

export default function UserDetailPage() {
  const { user: authUser } = useAuth();
  const router = useRouter();
  const params = useParams();
  const userId = params.id;
  const chrome = useChartChrome();

  const [userData, setUserData] = useState(null);
  const [dailyLogs, setDailyLogs] = useState([]);
  const [stats, setStats] = useState(null);
  const [activeSplit, setActiveSplit] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedLog, setSelectedLog] = useState(null);

  const fetchUserData = useCallback(async () => {
    try {
      const res = await fetch(`/api/users/${userId}`);
      const data = await res.json();

      if (res.ok) {
        setUserData(data.user);
        setDailyLogs(data.dailyLogs);
        setStats(data.stats);
        setActiveSplit(data.activeSplit);
      } else {
        alert("Failed to fetch user data");
        router.push("/admin");
      }
    } catch (error) {
      console.error("Error fetching user data:", error);
      alert("Failed to fetch user data");
      router.push("/admin");
    } finally {
      setLoading(false);
    }
  }, [userId, router]);

  useEffect(() => {
    if (authUser && authUser.isAdmin && userId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchUserData();
    }
  }, [authUser, userId, fetchUserData]);

  const getChartData = () => {
    return dailyLogs
      .slice(0, 30)
      .reverse()
      .map((log) => ({
        date: new Date(log.date).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
        calories: log.totalMacros?.calories || 0,
        protein: log.totalMacros?.protein || 0,
        carbs: log.totalMacros?.carbs || 0,
        fats: log.totalMacros?.fats || 0,
      }));
  };

  if (loading) {
    return <AdminUserLoading />;
  }

  if (!userData) {
    return null;
  }

  return (
    <div className="admin-member">
      <div className="member-page">
        <header>
          <div className="member-id">
            <div className="adm-ava" aria-hidden="true">
              {userData.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <h1>{userData.name}</h1>
              <p className="adm-sub">{userData.email}</p>
              <p className="adm-log-sub">
                Member since {new Date(userData.createdAt).toLocaleDateString()}
              </p>
            </div>
          </div>
          <div className="member-activity">
            <div className="adm-stat">
              <div className="adm-stat-lbl">{I.calendar} Days logged</div>
              <b>{stats.totalDaysLogged}</b>
            </div>
            <div className="adm-stat">
              <div className="adm-stat-lbl">{I.flame} Current streak</div>
              <b>{stats.currentStreak}</b>
              <small>Longest: {stats.longestStreak} days</small>
            </div>
          </div>
        </header>

        <section className="member-panel">
          <h2>
            Average daily <em>macros</em>
          </h2>
          <div className="adm-m4">
            <div className="adm-metric">
              <span>Calories</span>
              <b className="cal">{stats.averageCalories}</b>
            </div>
            <div className="adm-metric">
              <span>Protein</span>
              <b className="pro">{stats.averageProtein}g</b>
            </div>
            <div className="adm-metric">
              <span>Carbs</span>
              <b className="car">{stats.averageCarbs}g</b>
            </div>
            <div className="adm-metric">
              <span>Fats</span>
              <b className="fat">{stats.averageFats}g</b>
            </div>
          </div>
        </section>

        <section className="member-panel">
          <h2>Training split &amp; goals</h2>
          <div className="adm-m4">
            <div className="adm-metric">
              <span>Active split</span>
              <b>
                {activeSplit?.sourceTemplateName ||
                  (activeSplit ? "Custom" : "None selected")}
              </b>
            </div>
            <div className="adm-metric">
              <span>Calorie goal</span>
              <b className="cal">{userData.macroGoals?.calories ?? "—"}</b>
            </div>
            <div className="adm-metric">
              <span>Protein goal</span>
              <b className="pro">
                {userData.macroGoals?.protein != null
                  ? `${userData.macroGoals.protein}g`
                  : "—"}
              </b>
            </div>
            <div className="adm-metric">
              <span>Target weight</span>
              <b>
                {userData.targetWeight != null
                  ? `${userData.targetWeight} kg`
                  : "—"}
              </b>
            </div>
          </div>
          {activeSplit && (
            <ul className="member-week">
              {Object.entries(activeSplit.days).map(([day, groups]) => (
                <li key={day}>
                  <strong>{day}</strong>
                  {groups.length === 1 && groups[0] === "Rest Day"
                    ? "Rest"
                    : groups.join(" / ")}
                </li>
              ))}
            </ul>
          )}
        </section>

        {dailyLogs.length > 0 && (
          <div className="member-charts">
            {/* Calories chart */}
            <div className="member-panel">
              <h2>
                Calorie trend <small>30 days</small>
              </h2>
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={getChartData()}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={chrome.grid}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: chrome.tick }}
                    stroke={chrome.axis}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: chrome.tick }}
                    stroke={chrome.axis}
                    tickLine={false}
                    axisLine={false}
                    width={40}
                  />
                  <Tooltip
                    cursor={{
                      stroke: chrome.grid,
                      fill: chrome.grid,
                      fillOpacity: 0.45,
                    }}
                    itemStyle={{ color: chrome.tooltipText }}
                    contentStyle={{
                      backgroundColor: chrome.tooltipBg,
                      borderColor: chrome.tooltipBorder,
                      color: chrome.tooltipText,
                      borderRadius: 12,
                      fontSize: 12,
                      fontWeight: 400,
                    }}
                  />
                  <Line
                    isAnimationActive={false}
                    type="monotone"
                    dataKey="calories"
                    stroke={chrome.cal}
                    strokeWidth={2}
                    dot={{ fill: chrome.cal, strokeWidth: 0, r: 3 }}
                    activeDot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Macros chart */}
            <div className="member-panel">
              <h2>
                Macro distribution <small>30 days</small>
              </h2>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={getChartData()} barGap={0} barCategoryGap="14%">
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={chrome.grid}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: chrome.tick }}
                    stroke={chrome.axis}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: chrome.tick }}
                    stroke={chrome.axis}
                    tickLine={false}
                    axisLine={false}
                    width={40}
                  />
                  <Tooltip
                    cursor={{
                      stroke: chrome.grid,
                      fill: chrome.grid,
                      fillOpacity: 0.45,
                    }}
                    itemStyle={{ color: chrome.tooltipText }}
                    contentStyle={{
                      backgroundColor: chrome.tooltipBg,
                      borderColor: chrome.tooltipBorder,
                      color: chrome.tooltipText,
                      borderRadius: 12,
                      fontSize: 12,
                      fontWeight: 400,
                    }}
                  />
                  <Legend
                    iconType="circle"
                    iconSize={9}
                    wrapperStyle={{ paddingTop: 14, fontSize: 12 }}
                  />
                  <Bar
                    isAnimationActive={false}
                    dataKey="protein"
                    fill={chrome.pro}
                    radius={[2, 2, 0, 0]}
                  />
                  <Bar
                    isAnimationActive={false}
                    dataKey="carbs"
                    fill={chrome.car}
                    radius={[2, 2, 0, 0]}
                  />
                  <Bar
                    isAnimationActive={false}
                    dataKey="fats"
                    fill={chrome.fat}
                    radius={[2, 2, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Daily logs history */}
        <div className="member-panel">
          <h2>Daily logs</h2>

          {dailyLogs.length === 0 ? (
            <div className="adm-empty">{I.note} No logs yet for this user.</div>
          ) : (
            <div className="adm-logs">
              {dailyLogs.map((log) => (
                <div
                  key={log._id}
                  className="adm-log"
                  onClick={() =>
                    setSelectedLog(selectedLog?._id === log._id ? null : log)
                  }
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedLog(selectedLog?._id === log._id ? null : log);
                    }
                  }}
                  aria-expanded={selectedLog?._id === log._id}
                >
                  <div className="member-summary">
                    <div>
                      <p className="adm-log-date">
                        {new Date(log.date).toLocaleDateString("en-US", {
                          weekday: "long",
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })}
                      </p>
                      <p className="adm-log-sub">
                        {log.meals.length}{" "}
                        {log.meals.length === 1 ? "meal" : "meals"} logged
                      </p>
                    </div>
                    <div className="adm-log-grid">
                      <div>
                        <span>Calories</span>
                        <b className="cal">{log.totalMacros?.calories || 0}</b>
                      </div>
                      <div>
                        <span>Protein</span>
                        <b className="pro">{log.totalMacros?.protein || 0}g</b>
                      </div>
                      <div>
                        <span>Carbs</span>
                        <b className="car">{log.totalMacros?.carbs || 0}g</b>
                      </div>
                      <div>
                        <span>Fats</span>
                        <b className="fat">{log.totalMacros?.fats || 0}g</b>
                      </div>
                    </div>
                  </div>

                  {/* Expanded meal details */}
                  {selectedLog?._id === log._id && (
                    <div className="member-breakdown">
                      <h3>Meal breakdown</h3>
                      <div>
                        {log.meals.map((mealEntry, idx) => (
                          <div key={idx} className="adm-meal">
                            <div>
                              <b>
                                {mealEntry.mealName || mealEntry.meal?.name}
                              </b>
                              <p>
                                {mealEntry.mealType.charAt(0).toUpperCase() +
                                  mealEntry.mealType.slice(1)}{" "}
                                • Quantity: {mealEntry.quantity}
                              </p>
                            </div>
                            <div className="adm-meal-v">
                              <span className="cal">
                                {mealEntry.macros?.calories || 0} cal
                              </span>
                              <span className="pro">
                                {mealEntry.macros?.protein || 0}g P
                              </span>
                              <span className="car">
                                {mealEntry.macros?.carbs || 0}g C
                              </span>
                              <span className="fat">
                                {mealEntry.macros?.fats || 0}g F
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
