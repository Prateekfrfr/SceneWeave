// components/InspectorPanel.jsx
export default function InspectorPanel({ selectedItem, onUpdate }) {
  if (!selectedItem) return null;

  const isNode = !!selectedItem.data?.label;
  const { data } = selectedItem;
  const typeLabel = data?.type
    ? `${String(data.type)[0].toUpperCase()}${String(data.type).slice(1)}`
    : "Unknown";

  return (
    <div className="absolute right-3 top-16 bottom-3 w-96 overflow-y-auto z-10">
      <div className="gv-panel rounded-2xl p-5">
      {isNode ? (
        <>
          <h3 className="font-bold text-xl text-[var(--gv-text)] mb-2">{data.label}</h3>
          <span className={`inline-block px-2 py-1 text-xs font-medium rounded-full ${
            data.type === "character" ? "bg-blue-100 text-blue-800" :
            data.type === "event" ? "bg-purple-100 text-purple-800" :
            data.type === "object" ? "bg-orange-100 text-orange-800" :
            "bg-green-100 text-green-800"
          }`}>
            {typeLabel}
          </span>
          
          <h4 className="mt-5 text-sm font-semibold text-[var(--gv-text)]">Attributes</h4>
          {Object.entries(data.attributes || {}).map(([key, value]) => (
            <div key={key} className="mb-3">
              <label className="text-xs text-[var(--gv-muted)]">{key}</label>
              <input
                className="w-full text-sm p-2 rounded-lg border border-[var(--gv-input-border)] bg-[var(--gv-input-bg)] text-[var(--gv-input-text)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gv-ring)] transition"
                value={value}
                onChange={(e) =>
                  onUpdate({
                    ...selectedItem,
                    data: {
                      ...data,
                      attributes: {
                        ...data.attributes,
                        [key]: e.target.value,
                      },
                    },
                  })
                }
              />
            </div>
          ))}
          
          <h4 className="mt-5 text-sm font-semibold text-[var(--gv-text)]">Provenance</h4>
          <div className="text-xs p-3 rounded-xl border border-[var(--gv-border)] bg-[rgba(148,163,184,0.10)]">
            <p><strong>Chapter:</strong> {data.source?.chapter || "N/A"}</p>
            <p><strong>Module:</strong> {data.source?.module || "N/A"}</p>
            {data.source?.confidence && (
              <div className="mt-2">
                <strong>Confidence:</strong>
                <div className="w-full bg-[rgba(148,163,184,0.35)] rounded-full h-1.5 mt-1">
                  <div
                    className="bg-[var(--gv-accent)] h-1.5 rounded-full"
                    style={{ width: `${data.source.confidence * 100}%` }}
                  ></div>
                </div>
                <span className="text-xs">{(data.source.confidence * 100).toFixed(1)}%</span>
              </div>
            )}
          </div>
        </>
      ) : (
        <>
          <h3 className="font-bold text-xl text-[var(--gv-text)] mb-2">{data.label || "Relationship"}</h3>
          <p className="text-sm text-[var(--gv-muted)] mb-4">From {selectedItem.source} to {selectedItem.target}</p>
          
          <h4 className="text-sm font-semibold text-[var(--gv-text)]">Details</h4>
          <div className="text-xs mb-4 text-[var(--gv-text)]">
            <p><strong>Type:</strong> {data.label}</p>
            <p><strong>Direction:</strong> {selectedItem.source} → {selectedItem.target}</p>
          </div>
          
          <h4 className="text-sm font-semibold text-[var(--gv-text)]">Provenance</h4>
          <div className="text-xs p-3 rounded-xl border border-[var(--gv-border)] bg-[rgba(148,163,184,0.10)]">
            <p><strong>Chapter:</strong> {data.source?.chapter || "N/A"}</p>
            <p><strong>Module:</strong> {data.source?.module || "N/A"}</p>
            {data.source?.confidence && (
              <div className="mt-2">
                <strong>Confidence:</strong>
                <div className="w-full bg-[rgba(148,163,184,0.35)] rounded-full h-1.5 mt-1">
                  <div
                    className="bg-[var(--gv-accent)] h-1.5 rounded-full"
                    style={{ width: `${data.source.confidence * 100}%` }}
                  ></div>
                </div>
                <span className="text-xs">{(data.source.confidence * 100).toFixed(1)}%</span>
              </div>
            )}
          </div>
        </>
      )}
      </div>
    </div>
  );
}