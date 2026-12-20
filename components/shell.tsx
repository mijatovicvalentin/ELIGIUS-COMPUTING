"use client";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  BookOpen,
  ChartSpline,
  History,
  Settings2,
  PanelsTopLeft,
  Sun,
  Moon,
  CheckCircle2,
  X,
} from "lucide-react";
import { createContext, useState, useContext, useEffect, useCallback, useRef } from "react";
import { defaults, preferences, type Preferences } from "@/lib/types";
const Context = createContext<{
  settings: Preferences;
  update: (s: Partial<Preferences>) => void;
  toast: (msg: string) => void;
  ready: boolean;
}>({ settings: defaults, update: () => {}, toast: () => {}, ready: false });
export const useApp = () => useContext(Context);
const nav = [
  ["/", "Solver", PanelsTopLeft],
  ["/database", "Formula library", BookOpen],
  ["/history", "Archive", History],
  ["/lab", "Graph lab", ChartSpline],
  ["/settings", "Settings", Settings2],
] as const;
export function AppShell({ children }: { children: React.ReactNode }) {
  const [settings, set] = useState(defaults),
    [ready, readySet] = useState(false),
    [notice, show] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const path = usePathname();
  const toast = useCallback((msg: string) => {
    show(msg);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => show(""), 3800);
  }, []);
  useEffect(() => {
    queueMicrotask(() => {
      try {
        const parsed = preferences.safeParse(JSON.parse(localStorage.getItem("eligius") || "null"));
        if (parsed.success) set(parsed.data);
      } catch {}
      readySet(true);
    });
  }, []);
  useEffect(() => {
    if (ready) {
      document.documentElement.dataset.theme = settings.theme;
      try {
        localStorage.setItem("eligius", JSON.stringify(settings));
      } catch {}
    }
  }, [settings, ready]);
  function update(patch: Partial<Preferences>) {
    set((p) => ({ ...p, ...patch }));
  }
  const dark = settings.theme === "dark";
  return (
    <Context.Provider value={{ settings, update, toast, ready }}>
      <header className="top">
        <div className="container-main top-inner">
          <Link href="/" className="brand">
            <svg
              width="39"
              height="39"
              viewBox="0 0 42 42"
              fill="none"
              stroke="currentColor"
              strokeWidth="3.2"
              aria-hidden
            >
              <ellipse cx="21" cy="21" rx="8" ry="19" transform="rotate(42 21 21)" />
              <ellipse cx="21" cy="21" rx="8" ry="19" transform="rotate(-42 21 21)" />
              <circle cx="21" cy="21" r="3" fill="currentColor" stroke="none" />
            </svg>
            Eligius
          </Link>
          <nav>
            {nav.map(([url, label, Icon]) => (
              <Link
                className={path === url ? "active" : ""}
                aria-current={path === url ? "page" : undefined}
                href={url}
                key={url}
              >
                <Icon size={18} />
                {label}
              </Link>
            ))}
          </nav>
          <div className="top-utils">
            <span className="engine-status">
              <i />
              Local engine
            </span>
            <button
              aria-label={"Switch to " + (dark ? "light" : "dark") + " theme"}
              className="icon-btn"
              onClick={() => update({ theme: dark ? "light" : "dark" })}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
          </div>
        </div>
      </header>
      <main className="container-main">{children}</main>
      {notice && (
        <div role="status" className="notice">
          <CheckCircle2 size={17} />
          {notice}
          <button onClick={() => show("")} aria-label="Close notification">
            <X size={15} />
          </button>
        </div>
      )}
    </Context.Provider>
  );
}
