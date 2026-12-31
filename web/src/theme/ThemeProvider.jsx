import React, { createContext, useCallback, useEffect, useMemo, useState } from "react";
import { THEMES, THEME_IDS } from "./themes";
import { getTimeSegment } from "./timePhase";

const THEME_STORAGE_KEY = "theme-id";
const THEME_MODE_KEY = "theme-mode";

const ThemeContext = createContext(null);

const getThemeIdForSegment = (segment) => THEMES[segment]?.id || THEMES[0].id;

export function ThemeProvider({ children }) {
  const [mode, setMode] = useState(() => {
    if (typeof window === "undefined") return "auto";
    const stored = window.localStorage.getItem(THEME_MODE_KEY);
    return stored === "manual" ? "manual" : "auto";
  });

  const [themeId, setThemeId] = useState(() => {
    if (typeof window === "undefined") return THEMES[0].id;
    const storedId = window.localStorage.getItem(THEME_STORAGE_KEY);
    const storedMode = window.localStorage.getItem(THEME_MODE_KEY);
    if (storedMode === "manual" && THEME_IDS.includes(storedId)) {
      return storedId;
    }
    return getThemeIdForSegment(getTimeSegment());
  });

  useEffect(() => {
    if (mode !== "auto") return;
    const updateTheme = () => {
      const nextTheme = getThemeIdForSegment(getTimeSegment());
      setThemeId((prev) => (prev === nextTheme ? prev : nextTheme));
    };
    updateTheme();
    const interval = window.setInterval(updateTheme, 60 * 1000);
    return () => window.clearInterval(interval);
  }, [mode]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(THEME_MODE_KEY, mode);
  }, [mode]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(THEME_STORAGE_KEY, themeId);
  }, [themeId]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    const themeClasses = THEMES.map((theme) => `theme-${theme.id}`);
    root.classList.remove(...themeClasses);
    root.classList.add(`theme-${themeId}`);
  }, [themeId]);

  const setThemeByIndex = useCallback((index) => {
    const next = THEMES[index]?.id || THEMES[0].id;
    setMode("manual");
    setThemeId(next);
  }, []);

  const resetAuto = useCallback(() => {
    setMode("auto");
    setThemeId(getThemeIdForSegment(getTimeSegment()));
  }, []);

  const segmentIndex = useMemo(
    () => Math.max(0, THEMES.findIndex((theme) => theme.id === themeId)),
    [themeId]
  );

  const value = useMemo(
    () => ({
      themeId,
      mode,
      segmentIndex,
      themes: THEMES,
      autoEnabled: mode === "auto",
      setThemeByIndex,
      resetAuto,
    }),
    [themeId, mode, segmentIndex, setThemeByIndex, resetAuto]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => {
  const context = React.useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return context;
};
