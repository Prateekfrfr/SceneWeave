// edges/RelationEdge.jsx
import { BaseEdge, EdgeLabelRenderer, getBezierPath } from "reactflow";

export default function RelationEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  label,
  style = {},
}) {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  return (
    <>
      <BaseEdge id={id} path={edgePath} style={style} markerEnd="url(#arrow)" />
      <EdgeLabelRenderer>
        <div
          style={{
            position: "absolute",
            transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
            background: "#fff",
            color: "#111827",
            padding: "2px 4px",
            borderRadius: "4px",
            fontSize: 10,
            pointerEvents: "all",
            boxShadow: "0 1px 2px rgba(0,0,0,0.1)",
          }}
          className="nodrag nopan"
        >
          {label}
        </div>
      </EdgeLabelRenderer>
    </>
  );
}