// components/LeftSidebar.jsx
import { useState } from "react";

export default function LeftSidebar({
  onViewModeChange,
  onFilterChange,
  onDepthChange,
  variant = "sidebar",
  viewMode = "full",
}) {
  // const [viewMode, setViewMode] = useState("full"); // Removed local state
  const [filters, setFilters] = useState({
    characters: true,
    events: true,
    objects: true,
    locations: true,
    inferred: true,
  });
  const [depth, setDepth] = useState(2);

  const handleViewMode = (mode) => {
    // setViewMode(mode); // Removed local state update
    onViewModeChange(mode);
  };

  const handleFilter = (key) => {
    const newFilters = { ...filters, [key]: !filters[key] };
    setFilters(newFilters);
    onFilterChange(newFilters);
  };

  const handleDepth = (e) => {
    const newDepth = parseInt(e.target.value);
    setDepth(newDepth);
    onDepthChange(newDepth);
  };

  const wrapperClass =
    variant === "dropdown"
      ? "absolute right-3 top-16 w-72 max-h-[70vh] overflow-y-auto z-30"
      : "absolute left-3 top-16 bottom-3 w-64 overflow-y-auto z-10";

  return (
    <div className={wrapperClass}>
      <div className="gv-panel rounded-2xl p-4">
      <h3 className="font-semibold text-sm text-[var(--gv-text)] mb-4">Graph Controls</h3>
      
      <div className="mb-6">
        <h4 className="text-xs font-medium text-[var(--gv-muted)] mb-2">View Mode</h4>
        <div className="space-y-1">
          <button
            className={`w-full text-left px-2.5 py-1.5 rounded-lg text-sm transition-colors ${viewMode === "character" ? "bg-[color:var(--gv-ring)]" : "hover:bg-[rgba(148,163,184,0.12)]"}`}
            onClick={() => handleViewMode("character")}
          >
            Character-Centric
          </button>
          <button
            className={`w-full text-left px-2.5 py-1.5 rounded-lg text-sm transition-colors ${viewMode === "timeline" ? "bg-[color:var(--gv-ring)]" : "hover:bg-[rgba(148,163,184,0.12)]"}`}
            onClick={() => handleViewMode("timeline")}
          >
            Timeline View
          </button>
          <button
            className={`w-full text-left px-2.5 py-1.5 rounded-lg text-sm transition-colors ${viewMode === "full" ? "bg-[color:var(--gv-ring)]" : "hover:bg-[rgba(148,163,184,0.12)]"}`}
            onClick={() => handleViewMode("full")}
          >
            Full Story Graph
          </button>
        </div>
      </div>
      
      <div className="mb-6">
        <h4 className="text-xs font-medium text-[var(--gv-muted)] mb-2">Filters</h4>
        <div className="space-y-1.5 text-sm text-[var(--gv-text)]">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={filters.characters} onChange={() => handleFilter("characters")} />
            Characters
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={filters.events} onChange={() => handleFilter("events")} />
            Events
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={filters.objects} onChange={() => handleFilter("objects")} />
            Objects
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={filters.locations} onChange={() => handleFilter("locations")} />
            Locations
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={filters.inferred} onChange={() => handleFilter("inferred")} />
            Inferred Relationships
          </label>
        </div>
      </div>
      
      <div>
        <h4 className="text-xs font-medium text-[var(--gv-muted)] mb-2">Depth</h4>
        <input
          type="range"
          min="1"
          max="5"
          value={depth}
          onChange={handleDepth}
          className="w-full"
        />
        <div className="text-xs text-center text-[var(--gv-muted)] mt-1">{depth} hops</div>
      </div>
      </div>
    </div>
  );
}
