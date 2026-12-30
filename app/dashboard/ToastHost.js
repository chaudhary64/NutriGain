"use client";

import { useEffect, useRef, useState } from "react";
import { Icon, ICONS } from "./Icon";

export function useToasts(duration = 4000) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(0);
  const timers = useRef(new Map());

  useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.forEach(clearTimeout);
      pending.clear();
    };
  }, []);

  function dismissToast(id) {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }

  function pushToast(message, tone = "success", action) {
    const id = ++nextId.current;
    setToasts((prev) => [...prev, { id, message, tone, ...action }]);
    timers.current.set(
      id,
      setTimeout(() => dismissToast(id), duration),
    );
  }

  return { toasts, pushToast, dismissToast };
}

export default function ToastHost({
  toasts,
  onDismiss,
  gym = false,
  strokeWidth,
}) {
  const prefix = gym ? "gym" : "mrd";
  return (
    <div
      className={gym ? "gym gym-toast" : "mrd mrd-toast"}
      aria-live="polite"
      role="status"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`${prefix}-toast-item ${t.tone === "error" ? "err" : ""}`}
        >
          <span className={`${prefix}-toast-dot`}></span>
          <p>{t.message}</p>
          {t.actionLabel && (
            <button
              onClick={() => {
                t.onAction?.();
                onDismiss(t.id);
              }}
              className="mrd-toast-act"
            >
              {t.actionLabel}
            </button>
          )}
          <button
            onClick={() => onDismiss(t.id)}
            aria-label="Dismiss notification"
            className={`${prefix}-toast-x`}
          >
            <Icon
              strokeWidth={strokeWidth}
              d={ICONS.x}
              className="w-3.5 h-3.5"
            />
          </button>
        </div>
      ))}
    </div>
  );
}
