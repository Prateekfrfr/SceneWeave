// nodes/LocationNode.jsx
import { Handle, Position } from "reactflow";

export default function LocationNode({ data }) {
  return (
    <div className="rounded-full bg-green-50 border-2 border-green-200 shadow-sm w-24 h-24 flex flex-col items-center justify-center text-center cursor-pointer hover:shadow-md transition-shadow p-2 relative">
      <Handle type="target" position={Position.Left} className="w-2 h-2 bg-green-400 border-none" />
      <div className="font-semibold text-green-800 text-xs overflow-hidden text-ellipsis px-1 leading-tight">{data.label}</div>
      <div className="text-[9px] text-green-400 font-bold uppercase tracking-tighter mt-1">Location</div>
      <Handle type="source" position={Position.Right} className="w-2 h-2 bg-green-400 border-none" />
    </div>
  );
}