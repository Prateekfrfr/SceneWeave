// nodes/CharacterNode.jsx
import { Handle, Position } from "reactflow";

export default function CharacterNode({ data }) {
  return (
    <div className="rounded-full bg-blue-50 border-2 border-blue-200 shadow-sm w-24 h-24 flex flex-col items-center justify-center text-center cursor-pointer hover:shadow-md transition-shadow p-2 relative">
      <Handle type="target" position={Position.Left} className="w-2 h-2 bg-blue-400 border-none" />
      <div className="font-semibold text-blue-800 text-xs overflow-hidden text-ellipsis px-1 leading-tight">{data.label}</div>
      <div className="text-[9px] text-blue-400 font-bold uppercase tracking-tighter mt-1">Character</div>
      <Handle type="source" position={Position.Right} className="w-2 h-2 bg-blue-400 border-none" />
    </div>
  );
}