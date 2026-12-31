// Graphvis.jsx
import React, { useEffect, useMemo, useState, useCallback, useRef } from "react";
import ReactFlow, {
  addEdge,
  useNodesState,
  useEdgesState,
  Background,
  MarkerType,
  ReactFlowProvider,
} from "reactflow";
import "reactflow/dist/style.css";

import "./graphvis.css";

import { initialNodes, initialEdges } from "./dummygraph";
import CharacterNode from "./CharacterNode";
import EventNode from "./EventNode";
import ObjectNode from "./ObjectNode";
import LocationNode from "./LocationNode";
import RelationalEdge from "./RelationalEdge";
import LeftSidebar from "./LeftSidebar";
import InspectorPanel from "./InspectorPanel";
import TopBar from "./TopBar";

const nodeTypes = {
  character: CharacterNode,
  event: EventNode,
  object: ObjectNode,
  location: LocationNode,
};

const edgeTypes = {
  relation: RelationalEdge,
};

const moduleStyles = {
  NLP: { stroke: "#2563eb", strokeWidth: 2 },
  USER_EDIT: { stroke: "#16a34a", strokeWidth: 2 },
  INFERRED: { strokeDasharray: "5,5", stroke: "#6b7280", strokeWidth: 2 },
};

export default function Graphvis({ 
  embedded = false, 
  onMinimise, 
  onClose, 
  nodes: propNodes, 
  edges: propEdges,
  viewMode: propsViewMode,
  onViewModeChange: onViewModeChangeProp,
  onRefreshGraph
}) {
  const [controlsOpen, setControlsOpen] = useState(false);
  const layoutKey = "gv-layout-v1";
  
  // Use propNodes if available and not empty, otherwise initialNodes from dummygraph
  // Ensure edges follow the same logic to avoid mixing real nodes with dummy edges
  const hasRealData = propNodes && propNodes.length > 0;
  const sourceNodes = hasRealData ? propNodes : initialNodes;
  const sourceEdges = hasRealData ? (propEdges || []) : initialEdges;

  const [savedLayout, setSavedLayout] = useState(() => {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem(layoutKey);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [theme, setTheme] = useState(() => {
    if (typeof window === "undefined") return "light";
    const stored = window.localStorage.getItem("gv-theme");
    if (stored === "light" || stored === "dark") return stored;
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  });

  useEffect(() => {
    try {
      window.localStorage.setItem("gv-theme", theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Auto-adjust zoom based on container size
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const updateSize = () => {
      if (reactFlowWrapper.current) {
        const rect = reactFlowWrapper.current.getBoundingClientRect();
        setContainerSize({ width: rect.width, height: rect.height });
      }
    };

    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  // Calculate adaptive zoom and spacing based on container size
  // Smaller container (minimized) = more zoom (higher value) + less spacing
  // Larger container (maximized) = less zoom (lower value) + more spacing
  const { adaptiveZoom, nodeSpacing } = useMemo(() => {
    const minDimension = Math.min(containerSize.width || 1000, containerSize.height || 800);
    
    if (minDimension < 600) {
      // Minimized: more zoom, less spacing
      return { adaptiveZoom: 0.7, nodeSpacing: 1.5 };
    }
    if (minDimension < 900) {
      // Medium: medium zoom, medium spacing
      return { adaptiveZoom: 0.8, nodeSpacing: 3.0 };
    }
    // Maximized: less zoom, more spacing
    return { adaptiveZoom: 1.1, nodeSpacing: 6.0 };
  }, [containerSize]);

  const spacedInitialNodes = useMemo(() => {
    const positions = sourceNodes
      .map((n) => n?.position)
      .filter((p) => typeof p?.x === "number" && typeof p?.y === "number");

    if (positions.length === 0) return sourceNodes;

    const center = positions.reduce(
      (acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }),
      { x: 0, y: 0 }
    );
    const cx = center.x / positions.length;
    const cy = center.y / positions.length;

    return sourceNodes.map((node) => {
      const x = node?.position?.x;
      const y = node?.position?.y;
      if (typeof x !== "number" || typeof y !== "number") return node;
      return {
        ...node,
        position: {
          x: cx + (x - cx) * nodeSpacing,
          y: cy + (y - cy) * nodeSpacing,
        },
      };
    });
  }, [nodeSpacing, sourceNodes]);

  const initialNodesWithLayout = useMemo(() => {
    if (!savedLayout) return spacedInitialNodes;
    return spacedInitialNodes.map((node) => {
      const saved = savedLayout[node.id];
      if (!saved || typeof saved.x !== "number" || typeof saved.y !== "number") return node;
      return {
        ...node,
        position: { x: saved.x, y: saved.y },
      };
    });
  }, [spacedInitialNodes, savedLayout]);

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodesWithLayout);
  const [edges, setEdges, onEdgesChange] = useEdgesState(sourceEdges);
  const [selectedItem, setSelectedItem] = useState(null);
  
  // Internal state for viewMode if not controlled externally
  const [internalViewMode, setInternalViewMode] = useState("full");
  const isControlled = typeof propsViewMode !== "undefined";
  const viewMode = isControlled ? propsViewMode : internalViewMode;

  const [filters, setFilters] = useState({
    characters: true,
    events: true,
    objects: true,
    locations: true,
    inferred: true,
  });
  const [depth, setDepth] = useState(2);
  const reactFlowWrapper = useRef(null);
  const reactFlowInstance = useRef(null);

  const toggleTheme = useCallback(() => {
    setTheme((t) => (t === "dark" ? "light" : "dark"));
  }, []);
  
  const setZoomKeepingCenter = useCallback((instance, nextZoom, duration = 0) => {
    if (!instance?.getViewport || !instance?.setViewport) return;
    const rect = reactFlowWrapper.current?.getBoundingClientRect?.();
    if (!rect?.width || !rect?.height) {
      const viewport = instance.getViewport();
      instance.setViewport({ ...viewport, zoom: nextZoom }, { duration });
      return;
    }

    const viewport = instance.getViewport();
    const centerFlowX = (rect.width / 2 - viewport.x) / viewport.zoom;
    const centerFlowY = (rect.height / 2 - viewport.y) / viewport.zoom;
    const x = rect.width / 2 - centerFlowX * nextZoom;
    const y = rect.height / 2 - centerFlowY * nextZoom;
    instance.setViewport({ x, y, zoom: nextZoom }, { duration });
  }, []);

  const onConnect = useCallback(
    (params) =>
      setEdges((eds) =>
        addEdge(
          {
            ...params,
            type: "relation",
            label: "RELATES_TO",
            markerEnd: { type: MarkerType.ArrowClosed, color: "#555" },
            data: {
              source: {
                chapter: "Chapter X",
                module: "USER_EDIT",
              },
            },
          },
          eds
        )
      ),
    []
  );

  const onNodeClick = useCallback((_, node) => {
    setSelectedItem(node);
  }, []);

  const onEdgeClick = useCallback((_, edge) => {
    setSelectedItem(edge);
  }, []);

  const persistLayout = useCallback(
    (nextNodes) => {
      if (typeof window === "undefined") return;
      const layout = {};
      nextNodes.forEach((node) => {
        if (typeof node?.position?.x === "number" && typeof node?.position?.y === "number") {
          layout[node.id] = { x: node.position.x, y: node.position.y };
        }
      });
      try {
        window.localStorage.setItem(layoutKey, JSON.stringify(layout));
        setSavedLayout(layout);
      } catch {
        // ignore
      }
    },
    [layoutKey]
  );

  const onNodeDragStop = useCallback(
    (_, __, nextNodes) => {
      const currentNodes = Array.isArray(nextNodes) ? nextNodes : nodes;
      persistLayout(currentNodes);
    },
    [nodes, persistLayout]
  );

  const updateItem = (updatedItem) => {
    if (updatedItem.data?.label) {
      // Node
      setNodes((nds) =>
        nds.map((n) => (n.id === updatedItem.id ? updatedItem : n))
      );
    } else {
      // Edge
      setEdges((eds) =>
        eds.map((e) => (e.id === updatedItem.id ? updatedItem : e))
      );
    }
    setSelectedItem(updatedItem);
  };

  const onViewModeChange = (mode) => {
    if (onViewModeChangeProp) {
      onViewModeChangeProp(mode);
    }
    if (!isControlled) {
      setInternalViewMode(mode);
    }
    // TODO: Implement logic to filter/rearrange nodes based on mode (e.g., timeline layout)
  };

  const onFilterChange = (newFilters) => {
    setFilters(newFilters);
    // TODO: Implement filtering logic to show/hide nodes/edges
  };

  const onDepthChange = (newDepth) => {
    setDepth(newDepth);
    // TODO: Implement depth limiting from selected node
  };

 const minimise = () => {
  if (onMinimise) onMinimise();
};
  const onFit = () => {
    if (reactFlowInstance.current) {
      reactFlowInstance.current.fitView({ padding: 0.35, duration: 250 });
    }
  };

  const onExport = () => {
    // TODO: Export graph as image/PDF
    console.log("Exporting snapshot...");
  };

  const styledEdges = edges.map((edge) => {
    const module = edge.data?.source?.module || "NLP";
    return {
      ...edge,
      style: moduleStyles[module] || moduleStyles.NLP,
    };
  });

  const backgroundColor = useMemo(
    () => (theme === "dark" ? "rgba(148, 163, 184, 0.22)" : "#e5e7eb"),
    [theme]
  );

  return (
    <ReactFlowProvider>
      <div
        className="gv-theme h-full w-full transition-colors duration-200"
        data-theme={theme}
        ref={reactFlowWrapper}
      >
        {!embedded && (
          <TopBar
            projectName="Story Intelligence Graph"
            minimise={minimise}
            onClose={onClose}
            onFit={onFit}
            onExport={onExport}
            theme={theme}
            onToggleTheme={toggleTheme}
            onToggleControls={() => {
              setControlsOpen((open) => !open);
              if (onRefreshGraph) onRefreshGraph();
            }}
            controlsOpen={controlsOpen}
          />
        )}

        {!embedded && controlsOpen && (
          <LeftSidebar
            variant="dropdown"
            viewMode={viewMode}
            onViewModeChange={onViewModeChange}
            onFilterChange={onFilterChange}
            onDepthChange={onDepthChange}
          />
        )}


        <ReactFlow
          onInit={(instance) => {
            reactFlowInstance.current = instance;
            instance.fitView({ padding: 0.35 });
            // Apply adaptive zoom after initial fit
            setTimeout(() => {
              const viewport = instance.getViewport();
              instance.setViewport({ ...viewport, zoom: adaptiveZoom }, { duration: 0 });
            }, 100);
          }}
          nodes={nodes}
          edges={styledEdges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeDragStop={onNodeDragStop}
          onConnect={onConnect}
          onNodeClick={onNodeClick}
          onEdgeClick={onEdgeClick}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          fitView
          minZoom={0.1}
          maxZoom={4}
          className="bg-[var(--gv-bg)]"
        >
          <Background color={backgroundColor} gap={16} />
        </ReactFlow>

        <InspectorPanel selectedItem={selectedItem} onUpdate={updateItem} />
      </div>
    </ReactFlowProvider>
  );
}
