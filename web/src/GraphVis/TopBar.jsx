// components/TopBar.jsx
import {
  Minimize2,
} from "lucide-react";
export default function TopBar({
  projectName,
  minimise,
  onClose,
  onFit,
  onExport,
  theme,
  onToggleTheme,
  onToggleControls,
  controlsOpen = false,
}) {
  return (
    <div className="absolute top-0 left-0 right-0 h-14 px-4 z-20">
      <div className="gv-panel mt-3 h-11 rounded-xl flex items-center px-3">
        <div className="min-w-0">
          <div className="font-semibold text-[var(--gv-text)] truncate">
            {projectName || "Story Graph"}
          </div>
          <div className="text-[11px] text-[var(--gv-muted)] -mt-0.5">
            Explore entities, events, and relationships
          </div>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={onToggleControls}
            className={`gv-btn rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
              controlsOpen ? "ring-2 ring-[color:var(--gv-ring)]" : ""
            }`}
            aria-label="Graph controls"
            title="Graph controls"
          >
            Controls
          </button>
          <button
            onClick={onFit}
            className="gv-btn rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors"
          >
            Fit
          </button>
          <button
            onClick={onExport}
            className="gv-btn rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors"
          >
            Export
          </button>
          <button
            onClick={minimise}
            className="gv-btn rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors"
            aria-label="Minimise"
            title="Minimise"
          >
            {/* <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg> */}  <Minimize2 size={16} />
          </button>
          <button
            onClick={onClose || minimise}
            className="gv-btn rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors"
            aria-label="Close"
            title="Close"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M6 6l12 12M18 6l-12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>

          <div className="h-6 w-px bg-[var(--gv-border)] mx-1" />

          <button
            onClick={onToggleTheme}
            className="gv-btn rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors flex items-center gap-2"
            aria-label="Toggle theme"
            title={theme === "dark" ? "Switch to light" : "Switch to dark"}
          >
            {theme === "dark" ? (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M12 18a6 6 0 1 1 0-12 6 6 0 0 1 0 12Z" stroke="currentColor" strokeWidth="2" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M21 13.2A8.5 8.5 0 1 1 10.8 3a6.5 6.5 0 1 0 10.2 10.2Z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
              </svg>
            )}
            <span>{theme === "dark" ? "Light" : "Dark"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
