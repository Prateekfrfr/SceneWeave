import React, { useEffect, useMemo, useRef, useState } from "react";

const DEFAULT_CONFIG = {
  viewboxWidth: 560,
  viewboxHeight: 120,
  trackPath: "M 20 70 Q 140 20 280 55 T 540 70",
  knobSize: 32,
  trackWidth: 6,
  containerHeight: "h-20",
};

const COMPACT_CONFIG = {
  viewboxWidth: 240,
  viewboxHeight: 70,
  trackPath: "M 12 54 Q 120 10 228 54",
  knobSize: 18,
  trackWidth: 4,
  containerHeight: "h-12",
};

export default function ThemeSlider({
  segmentIndex,
  themes,
  autoEnabled,
  onChange,
  onReset,
  compact = false,
  className = "",
}) {
  const gradientId = useMemo(
    () => `theme-gradient-${Math.random().toString(36).slice(2)}`,
    []
  );
  const config = compact ? COMPACT_CONFIG : DEFAULT_CONFIG;
  const pathRef = useRef(null);
  const containerRef = useRef(null);
  const [points, setPoints] = useState([]);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const computePoints = () => {
      const path = pathRef.current;
      const container = containerRef.current;
      if (!path || !container) return;

      const length = path.getTotalLength();
      const step = length / (themes.length - 1);
      const rect = container.getBoundingClientRect();
      const scaleX = rect.width / config.viewboxWidth;
      const scaleY = rect.height / config.viewboxHeight;

      const nextPoints = themes.map((_, index) => {
        const pt = path.getPointAtLength(step * index);
        return {
          x: pt.x * scaleX,
          y: pt.y * scaleY,
        };
      });

      setPoints(nextPoints);
    };

    computePoints();
    window.addEventListener("resize", computePoints);
    return () => window.removeEventListener("resize", computePoints);
  }, [themes, config]);

  useEffect(() => {
    if (!dragging) return;

    const handleMove = (event) => {
      const container = containerRef.current;
      if (!container || points.length === 0) return;
      const rect = container.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;

      let bestIndex = 0;
      let bestDistance = Infinity;
      points.forEach((pt, index) => {
        const dx = pt.x - x;
        const dy = pt.y - y;
        const distance = dx * dx + dy * dy;
        if (distance < bestDistance) {
          bestDistance = distance;
          bestIndex = index;
        }
      });

      onChange(bestIndex);
    };

    const handleUp = () => setDragging(false);

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);

    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
    };
  }, [dragging, points, onChange]);

  const handlePointerDown = (event) => {
    event.preventDefault();
    setDragging(true);
    if (points.length === 0) return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    let bestIndex = 0;
    let bestDistance = Infinity;
    points.forEach((pt, index) => {
      const dx = pt.x - x;
      const dy = pt.y - y;
      const distance = dx * dx + dy * dy;
      if (distance < bestDistance) {
        bestDistance = distance;
        bestIndex = index;
      }
    });

    onChange(bestIndex);
  };

  const knobPoint = points[segmentIndex] || { x: 20, y: 50 };

  const label = useMemo(
    () => themes[segmentIndex]?.label || "Theme",
    [themes, segmentIndex]
  );

  return (
    <div
      className={`border border-black/5 rounded-2xl shadow-sm ${
        compact ? "bg-white/50 px-3 py-2" : "bg-white/70 px-4 py-3"
      } ${className}`}
    >
      {!compact && (
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-fg/70">Time Theme</div>
            <div className="text-sm font-bold text-fg">{label}</div>
          </div>
          <button
            onClick={onReset}
            disabled={autoEnabled}
            className="text-xs font-bold px-3 py-1 rounded-full border border-accent text-accent disabled:opacity-50"
          >
            Auto
          </button>
        </div>
      )}

      <div className={compact ? "flex items-center gap-3" : ""}>
        <div
          ref={containerRef}
          onPointerDown={handlePointerDown}
          className={`relative w-full cursor-pointer select-none ${
            compact ? config.containerHeight : `mt-3 ${config.containerHeight}`
          }`}
        >
          <svg
            width="100%"
            height="100%"
            viewBox={`0 0 ${config.viewboxWidth} ${config.viewboxHeight}`}
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#f59e0b" />
                <stop offset="35%" stopColor="#fde047" />
                <stop offset="65%" stopColor="#f97316" />
                <stop offset="100%" stopColor="#a855f7" />
              </linearGradient>
            </defs>
            <path
              d={config.trackPath}
              stroke="rgba(15, 23, 42, 0.2)"
              strokeWidth={config.trackWidth}
              fill="none"
              strokeLinecap="round"
            />
            <path
              ref={pathRef}
              d={config.trackPath}
              stroke={`url(#${gradientId})`}
              strokeWidth={Math.max(2, config.trackWidth - 2)}
              fill="none"
              strokeLinecap="round"
            />
          </svg>

          <div
            className="absolute rounded-full border-2 border-white bg-[color:var(--accent)] shadow-lg transition-[left,top] duration-300 ease-out"
            style={{
              width: `${config.knobSize}px`,
              height: `${config.knobSize}px`,
              left: `${knobPoint.x}px`,
              top: `${knobPoint.y}px`,
              transform: "translate(-50%, -50%)",
            }}
          />

          {!compact && (
            <div className="absolute left-0 right-0 -bottom-3 flex justify-between text-[10px] text-fg/60">
              {themes.map((theme) => (
                <span key={theme.id}>{theme.id.toUpperCase()}</span>
              ))}
            </div>
          )}
        </div>

        {compact && (
          <button
            onClick={onReset}
            disabled={autoEnabled}
            className="text-[10px] font-bold px-2 py-1 rounded-full border border-accent text-accent disabled:opacity-50"
            aria-label="Enable automatic theming"
          >
            Auto
          </button>
        )}
      </div>
    </div>
  );
}
