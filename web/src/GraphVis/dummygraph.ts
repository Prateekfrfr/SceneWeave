// dummyGraph.ts
import { MarkerType } from "reactflow";

export const initialNodes = [
  // ===== CHARACTERS =====
  {
    id: "char_sarah",
    type: "character",
    position: { x: 100, y: 150 },
    data: {
      label: "Sarah",
      attributes: {
        eye_color: "green",
        status: "alive",
        role: "journalist",
      },
      source: {
        chapter: "Chapter 1",
        module: "NLP",
        confidence: 0.92,
      },
    },
  },
  {
    id: "char_marcus",
    type: "character",
    position: { x: 400, y: 150 },
    data: {
      label: "Marcus",
      attributes: {
        role: "detective",
        status: "alive",
      },
      source: {
        chapter: "Chapter 2",
        module: "USER_EDIT",
      },
    },
  },
  {
    id: "char_lena",
    type: "character",
    position: { x: 250, y: 50 },
    data: {
      label: "Lena",
      attributes: {
        role: "informant",
        status: "alive",
      },
      source: {
        chapter: "Chapter 3",
        module: "NLP",
        confidence: 0.81,
      },
    },
  },

  // ===== OBJECTS =====
  {
    id: "obj_gun",
    type: "object",
    position: { x: 400, y: 300 },
    data: {
      label: "Gun",
      attributes: {
        loaded: "yes",
      },
      source: {
        chapter: "Chapter 2",
        module: "NLP",
        confidence: 0.9,
      },
    },
  },
  {
    id: "obj_flashdrive",
    type: "object",
    position: { x: 250, y: 300 },
    data: {
      label: "Flash Drive",
      attributes: {
        encrypted: "true",
      },
      source: {
        chapter: "Chapter 4",
        module: "NLP",
        confidence: 0.86,
      },
    },
  },

  // ===== LOCATIONS =====
  {
    id: "loc_cafe",
    type: "location",
    position: { x: 100, y: 300 },
    data: {
      label: "Old Cafe",
      attributes: {
        city: "Berlin",
      },
      source: {
        chapter: "Chapter 1",
        module: "USER_EDIT",
      },
    },
  },

  // ===== EVENTS =====
  {
    id: "evt_meeting",
    type: "event",
    position: { x: 250, y: 180 },
    data: {
      label: "Secret Meeting",
      attributes: {
        time: "night",
      },
      source: {
        chapter: "Chapter 1",
        module: "NLP",
        confidence: 0.84,
      },
    },
  },
  {
    id: "evt_shooting",
    type: "event",
    position: { x: 500, y: 300 },
    data: {
      label: "Warehouse Shooting",
      attributes: {
        injured: "yes",
      },
      source: {
        chapter: "Chapter 5",
        module: "INFERRED",
        confidence: 0.72,
      },
    },
  },
];

export const initialEdges = [
  // ===== RELATIONSHIPS =====
  {
    id: "e1",
    source: "char_sarah",
    target: "char_marcus",
    type: "relation",
    label: "KNOWS",
    markerEnd: { type: MarkerType.ArrowClosed },
    data: {
      source: {
        chapter: "Chapter 2",
        module: "NLP",
        confidence: 0.88,
      },
    },
  },
  {
    id: "e2",
    source: "char_marcus",
    target: "obj_gun",
    type: "relation",
    label: "POSSESSES",
    markerEnd: { type: MarkerType.ArrowClosed },
    data: {
      source: {
        chapter: "Chapter 2",
        module: "NLP",
        confidence: 0.9,
      },
    },
  },
  {
    id: "e3",
    source: "char_sarah",
    target: "obj_flashdrive",
    type: "relation",
    label: "POSSESSES",
    markerEnd: { type: MarkerType.ArrowClosed },
    data: {
      source: {
        chapter: "Chapter 4",
        module: "NLP",
        confidence: 0.86,
      },
    },
  },
  {
    id: "e4",
    source: "char_lena",
    target: "char_sarah",
    type: "relation",
    label: "INFORMS",
    markerEnd: { type: MarkerType.ArrowClosed },
    data: {
      source: {
        chapter: "Chapter 3",
        module: "NLP",
        confidence: 0.82,
      },
    },
  },
  {
    id: "e5",
    source: "evt_meeting",
    target: "loc_cafe",
    type: "relation",
    label: "OCCURS_AT",
    markerEnd: { type: MarkerType.ArrowClosed },
    data: {
      source: {
        chapter: "Chapter 1",
        module: "NLP",
        confidence: 0.84,
      },
    },
  },
  {
    id: "e6",
    source: "char_sarah",
    target: "evt_meeting",
    type: "relation",
    label: "PARTICIPATES_IN",
    markerEnd: { type: MarkerType.ArrowClosed },
    data: {
      source: {
        chapter: "Chapter 1",
        module: "NLP",
        confidence: 0.83,
      },
    },
  },
  {
    id: "e7",
    source: "evt_meeting",
    target: "evt_shooting",
    type: "relation",
    label: "CAUSES",
    markerEnd: { type: MarkerType.ArrowClosed },
    data: {
      source: {
        chapter: "Chapter 5",
        module: "INFERRED",
        confidence: 0.7,
      },
    },
  },
  {
    id: "e8",
    source: "char_marcus",
    target: "evt_shooting",
    type: "relation",
    label: "INVOLVED_IN",
    markerEnd: { type: MarkerType.ArrowClosed },
    data: {
      source: {
        chapter: "Chapter 5",
        module: "NLP",
        confidence: 0.75,
      },
    },
  },
];
