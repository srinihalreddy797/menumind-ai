"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { NO_PREFERENCES, parsePreferences, type Preferences } from "@/lib/preferences";

const KEY = "menumind:preferences";

type Ctx = { prefs: Preferences; ready: boolean; setPrefs: (next: Preferences) => void };

const PreferencesContext = createContext<Ctx>({ prefs: NO_PREFERENCES, ready: false, setPrefs: () => {} });

/** The guest's own dietary needs, saved in this browser only (no account, nothing sent anywhere). */
export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [prefs, setState] = useState<Preferences>(NO_PREFERENCES);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      setState(parsePreferences(JSON.parse(localStorage.getItem(KEY) ?? "null")));
    } catch {
      // Unreadable storage: start with no needs set.
    }
    setReady(true);
    // Keep other tabs in step.
    const onStorage = (event: StorageEvent) => {
      if (event.key !== KEY) return;
      try {
        setState(parsePreferences(JSON.parse(event.newValue ?? "null")));
      } catch {}
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const setPrefs = useCallback((next: Preferences) => {
    setState(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {}
  }, []);

  const value = useMemo(() => ({ prefs, ready, setPrefs }), [prefs, ready, setPrefs]);
  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export const usePreferences = () => useContext(PreferencesContext);
