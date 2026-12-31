export default function SidePanel({ node, onUpdate }) {
  if (!node) return null;

  const { source } = node.data;

  return (
    <div className="absolute right-3 top-16 bottom-3 w-80 overflow-y-auto z-10">
      <div className="gv-panel rounded-2xl p-4">
      <h3 className="font-bold text-lg text-[var(--gv-text)]">{node.data.label}</h3>

      <h4 className="mt-3 text-sm font-semibold text-[var(--gv-text)]">Attributes</h4>
      {Object.entries(node.data.attributes).map(([k, v]) => (
        <div key={k} className="mb-2">
          <label className="text-xs text-[var(--gv-muted)]">{k}</label>
          <input
            className="w-full text-sm p-2 rounded-lg border border-[var(--gv-input-border)] bg-[var(--gv-input-bg)] text-[var(--gv-input-text)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gv-ring)] transition"
            value={v}
            onChange={(e) =>
              onUpdate({
                ...node,
                data: {
                  ...node.data,
                  attributes: {
                    ...node.data.attributes,
                    [k]: e.target.value,
                  },
                },
              })
            }
          />
        </div>
      ))}

      {/* SOURCE / PROVENANCE */}
      <h4 className="mt-4 text-sm font-semibold text-[var(--gv-text)]">Source</h4>
      <div className="text-xs p-3 rounded-xl border border-[var(--gv-border)] bg-[rgba(148,163,184,0.10)]">
        <p><strong>Chapter:</strong> {source?.chapter}</p>
        <p><strong>Module:</strong> {source?.module}</p>
        {source?.confidence && (
          <p><strong>Confidence:</strong> {(source.confidence * 100).toFixed(1)}%</p>
        )}
      </div>
      </div>
    </div>
  );
}
