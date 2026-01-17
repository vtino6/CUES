import React, {
  useEffect,
  useMemo,
  useState,
  useRef,
  useCallback,
} from "react";
import {
  getStageLayoutsForProduction,
  updateStageLayout,
  getScriptsByPlay,
  selectScriptForProduction,
  getStageMapping,
  saveStageMapping,
  getScriptLines,
  rematchScriptCharacters,
  getCharactersForScene,
  getAllCharacterScenesForPlay,
  assignCharacterToScene,
  removeCharacterFromScene,
  syncCharacterScenesForPlay,
  getAssignments,
} from "../API/api";
import { useAuth } from "../context/AuthContext";
import { useProduction } from "../context/ProductionContext";
import "./StagePage.css";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  MouseSensor,
  useDroppable,
  useDraggable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { HexColorPicker } from "react-colorful";

const NINE_ZONE_ORDER = [
  "UP_LEFT",
  "UP_CENTER",
  "UP_RIGHT",
  "MID_LEFT",
  "MID_CENTER",
  "MID_RIGHT",
  "DOWN_LEFT",
  "DOWN_CENTER",
  "DOWN_RIGHT",
];

const THRUST_ZONES = ["THRUST_LEFT", "THRUST_CENTER", "THRUST_RIGHT"];
const WING_ZONES = ["WING_LEFT", "WING_RIGHT"];
const ADDITIONAL_ZONES = ["THRUST_CENTER", ...WING_ZONES];

const STAGE_ZONE_OPTIONS = [...NINE_ZONE_ORDER, ...ADDITIONAL_ZONES];

const EDGE_POSITIONS = ["LEFT", "RIGHT", "TOP", "BOTTOM"];

const EDGE_LABELS = {
  LEFT: "Stage Left",
  RIGHT: "Stage Right",
  TOP: "Upstage",
  BOTTOM: "Downstage",
};

const ENTRANCE_ARROW_BY_EDGE = {
  LEFT: "→",
  RIGHT: "←",
  TOP: "↓",
  BOTTOM: "↑",
};

const EXIT_ARROW_BY_EDGE = {
  LEFT: "←",
  RIGHT: "→",
  TOP: "↑",
  BOTTOM: "↓",
};

const TOOLKIT_ITEMS = [
  { id: "tool-position", icon: "×", type: "HOLD", label: "Position Marker" },
  {
    id: "tool-arrow-up",
    icon: "↑",
    type: "ENTRANCE",
    label: "Entrance Up",
    edge: "TOP",
  },
  {
    id: "tool-arrow-down",
    icon: "↓",
    type: "ENTRANCE",
    label: "Entrance Down",
    edge: "BOTTOM",
  },
  {
    id: "tool-arrow-left",
    icon: "←",
    type: "ENTRANCE",
    label: "Entrance Left",
    edge: "LEFT",
  },
  {
    id: "tool-arrow-right",
    icon: "→",
    type: "ENTRANCE",
    label: "Entrance Right",
    edge: "RIGHT",
  },
  { id: "tool-note", icon: "✎", type: "NOTE", label: "Stage Note" },
];

const TYPE_COLORS = {
  ENTRANCE: "#3b82f6",
  EXIT: "#ef4444",
  MOVE: "#10b981",
  HOLD: "#f59e0b",
  PROP: "#8b5cf6",
  NOTE: "#94a3b8",
};

const TYPE_ICONS = {
  ENTRANCE: "⤴",
  EXIT: "⤵",
  MOVE: "➜",
  HOLD: "✦",
  PROP: "🎭",
  NOTE: "✎",
};

const FREE_ITEM_MIN_DISTANCE = 48;
const FREE_ITEM_STEP = 24;
const FREE_ITEM_MAX_RADIUS = 8;

const getEdgeArrow = (type, edge) => {
  if (!type || !edge) return "";
  if (type === "ENTRANCE") {
    return ENTRANCE_ARROW_BY_EDGE[edge] || "→";
  }
  if (type === "EXIT") {
    return EXIT_ARROW_BY_EDGE[edge] || "←";
  }
  return "";
};

const TYPE_LABELS = {
  ENTRANCE: "Entrance",
  EXIT: "Exit",
  MOVE: "Move",
  HOLD: "Hold",
  PROP: "Prop",
  NOTE: "Note",
};

const formatTypeLabel = (type) => {
  return TYPE_LABELS[type] || type;
};

const ensureNonOverlappingPosition = (x, y, items, excludeId = null) => {
  const isFree = (px, py) =>
    !items.some((item) => {
      if (excludeId && item.localId === excludeId) {
        return false;
      }
      if (item.offsetX == null || item.offsetY == null) {
        return false;
      }
      const dx = px - item.offsetX;
      const dy = py - item.offsetY;
      return Math.hypot(dx, dy) < FREE_ITEM_MIN_DISTANCE;
    });

  if (isFree(x, y)) {
    return { x, y };
  }

  for (let radius = 1; radius <= FREE_ITEM_MAX_RADIUS; radius++) {
    for (let dx = -radius; dx <= radius; dx++) {
      for (let dy = -radius; dy <= radius; dy++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) {
          continue;
        }
        const candidateX = x + dx * FREE_ITEM_STEP;
        const candidateY = y + dy * FREE_ITEM_STEP;
        if (isFree(candidateX, candidateY)) {
          return { x: candidateX, y: candidateY };
        }
      }
    }
  }

  return { x, y };
};

const ZONE_LABELS = {
  UP_LEFT: "Upstage Left",
  UP_CENTER: "Upstage Centre",
  UP_RIGHT: "Upstage Right",
  MID_LEFT: "Midstage Left",
  MID_CENTER: "Midstage Centre",
  MID_RIGHT: "Midstage Right",
  DOWN_LEFT: "Downstage Left",
  DOWN_CENTER: "Downstage Centre",
  DOWN_RIGHT: "Downstage Right",
  THRUST_LEFT: "Thrust Left",
  THRUST_CENTER: "Thrust Centre",
  THRUST_RIGHT: "Thrust Right",
  WING_LEFT: "Wing Left",
  WING_RIGHT: "Wing Right",
};

// Helper function to detect which zone a point (x, y) is in
// Coordinates are relative to the stage container (after padding)
const detectZoneForPoint = (x, y, stageContainer) => {
  if (!stageContainer) return null;

  // Get the actual grid element (shadow-stage-grid)
  const gridElement = stageContainer.querySelector(".shadow-stage-grid");
  if (!gridElement) return null;

  const gridRect = gridElement.getBoundingClientRect();
  const containerRect = stageContainer.getBoundingClientRect();

  // Convert coordinates to grid-relative
  const gridX = x - (gridRect.left - containerRect.left);
  const gridY = y - (gridRect.top - containerRect.top);

  // Check if point is within grid bounds
  if (
    gridX < 0 ||
    gridX > gridRect.width ||
    gridY < 0 ||
    gridY > gridRect.height
  ) {
    return null; // Point is outside the grid
  }

  // Grid is 3x3, so divide into thirds
  const thirdWidth = gridRect.width / 3;
  const thirdHeight = gridRect.height / 3;

  // Determine column (0, 1, or 2)
  const col = Math.floor(gridX / thirdWidth);
  // Determine row (0, 1, or 2)
  const row = Math.floor(gridY / thirdHeight);

  // Map to zone names
  const zoneMap = [
    ["UP_LEFT", "UP_CENTER", "UP_RIGHT"],
    ["MID_LEFT", "MID_CENTER", "MID_RIGHT"],
    ["DOWN_LEFT", "DOWN_CENTER", "DOWN_RIGHT"],
  ];

  if (row >= 0 && row < 3 && col >= 0 && col < 3) {
    return zoneMap[row][col];
  }

  return null;
};

const detectEdgeForPoint = (x, y, stageContainer) => {
  if (!stageContainer) return null;
  const rect = stageContainer.getBoundingClientRect();
  const padding = 0;
  const relativeX = x - padding;
  const relativeY = y - padding;
  const width = rect.width - padding * 2;
  const height = rect.height - padding * 2;
  const distanceToLeft = relativeX;
  const distanceToRight = width - relativeX;
  const distanceToTop = relativeY;
  const distanceToBottom = height - relativeY;
  const minDistance = Math.min(
    distanceToLeft,
    distanceToRight,
    distanceToTop,
    distanceToBottom
  );
  if (minDistance === distanceToLeft) return "LEFT";
  if (minDistance === distanceToRight) return "RIGHT";
  if (minDistance === distanceToTop) return "TOP";
  return "BOTTOM";
};

// Removed border anchors - using character drag-and-drop instead

/**
 * Normalize scene text to extract just the scene identifier
 * Pattern: "Scene I. Elsinore. A platform before the Castle." -> "Scene I"
 * Pattern: "Scene IX. A room in the Castle." -> "Scene IX"
 * Pattern: "Act 1, Scene 2" -> "Act 1, Scene 2"
 */
// Helper function to convert Roman numerals to numbers
const romanToNumber = (roman) => {
  const romanMap = {
    I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000
  };
  let result = 0;
  for (let i = 0; i < roman.length; i++) {
    const current = romanMap[roman[i]];
    const next = romanMap[roman[i + 1]];
    if (next && current < next) {
      result += next - current;
      i++;
    } else {
      result += current;
    }
  }
  return result;
};

// Helper function to normalize scene keys for comparison
const normalizeSceneKeyForComparison = (sceneText) => {
  if (!sceneText || !sceneText.trim()) {
    return null;
  }

  const trimmed = sceneText.trim();
  
  // Extract everything before the first period
  const firstPeriodIndex = trimmed.indexOf(".");
  const textToMatch = firstPeriodIndex > 0 ? trimmed.substring(0, firstPeriodIndex).trim() : trimmed;
  
  // Check if it matches "Scene [ROMAN_NUMERAL]" or "Scene [NUMBER]" pattern
  const scenePattern = /^(?:Scene|SCENE)\s+([IVX]+|\d+)$/i;
  const match = textToMatch.match(scenePattern);
  if (match) {
    const number = match[1];
    // Convert Roman numeral to number for consistent comparison
    if (/^[IVX]+$/i.test(number)) {
      return `Scene ${romanToNumber(number.toUpperCase())}`;
    }
    return `Scene ${number}`;
  }
  
  // Check if it matches "Act X, Scene Y" pattern
  const actScenePattern = /^(?:Act|ACT)\s+(\d+)[,\s]+(?:Scene|SCENE)\s+([IVX]+|\d+)$/i;
  const actMatch = textToMatch.match(actScenePattern);
  if (actMatch) {
    const sceneNumber = actMatch[2];
    // Convert Roman numeral to number for consistent comparison
    if (/^[IVX]+$/i.test(sceneNumber)) {
      return `Act ${actMatch[1]}, Scene ${romanToNumber(sceneNumber.toUpperCase())}`;
    }
    return `Act ${actMatch[1]}, Scene ${sceneNumber}`;
  }
  
  return null;
};

const normalizeSceneKey = (sceneText) => {
  if (!sceneText || !sceneText.trim()) {
    return sceneText;
  }

  // Extract everything before the first period
  const firstPeriodIndex = sceneText.indexOf(".");
  if (firstPeriodIndex > 0) {
    const beforePeriod = sceneText.substring(0, firstPeriodIndex).trim();
    // Check if it matches "Scene [ROMAN_NUMERAL]" or "Scene [NUMBER]" pattern
    const scenePattern = /^(?:Scene|SCENE)\s+([IVX]+|\d+)$/i;
    const match = beforePeriod.match(scenePattern);
    if (match) {
      return `Scene ${match[1]}`;
    }
    // Check if it matches "Act X, Scene Y" pattern
    const actScenePattern =
      /^(?:Act|ACT)\s+(\d+)[,\s]+(?:Scene|SCENE)\s+(\d+)$/i;
    const actMatch = beforePeriod.match(actScenePattern);
    if (actMatch) {
      return `Act ${actMatch[1]}, Scene ${actMatch[2]}`;
    }
  }

  // If no period, try to match the full text
  const scenePattern = /^(?:Scene|SCENE)\s+([IVX]+|\d+)$/i;
  const match = sceneText.trim().match(scenePattern);
  if (match) {
    return `Scene ${match[1]}`;
  }

  const actScenePattern = /^(?:Act|ACT)\s+(\d+)[,\s]+(?:Scene|SCENE)\s+(\d+)$/i;
  const actMatch = sceneText.trim().match(actScenePattern);
  if (actMatch) {
    return `Act ${actMatch[1]}, Scene ${actMatch[2]}`;
  }

  // Fallback: return original text
  return sceneText.trim();
};

const StagePage = ({
  selectedPlayId,
  onPlaySelect,
  onDataRefresh,
  productionParticipations,
  productions,
  characters = [],
}) => {
  const { hasRole, user } = useAuth();
  const { selectedProduction } = useProduction();
  const canEdit = hasRole("DIRECTOR") || hasRole("ADMIN");

  const [layouts, setLayouts] = useState([]);
  const [selectedSceneKey, setSelectedSceneKey] = useState(null);
  const [selectedLayout, setSelectedLayout] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const autoSyncedProductionsRef = useRef(new Set());
  const [showMenu, setShowMenu] = useState(false);
  const [showControls, setShowControls] = useState(false);
  const [showSceneSelector, setShowSceneSelector] = useState(false);
  const [mappingMeta, setMappingMeta] = useState(null);
  const [mappingItems, setMappingItems] = useState([]);
  const [mappingDirty, setMappingDirty] = useState(false);
  const [mappingLoading, setMappingLoading] = useState(false);
  const [mappingSaving, setMappingSaving] = useState(false);
  const [selectedMappingItem, setSelectedMappingItem] = useState(null);
  const [activeDragId, setActiveDragId] = useState(null);
  const [characterScenes, setCharacterScenes] = useState([]); // Manual + script-based character-scene assignments
  const [assignments, setAssignments] = useState([]); // User-character assignments
  const [sceneScriptLines, setSceneScriptLines] = useState([]);
  const [stageContainerRef, setStageContainerRef] = useState(null);
  const [dragCoordinates, setDragCoordinates] = useState({ x: 0, y: 0 });
  const [activeToolkitItem, setActiveToolkitItem] = useState(null);
  const [characterColors, setCharacterColors] = useState({}); // Map of characterId -> colorHex
  const [openColorPickerId, setOpenColorPickerId] = useState(null); // Which character's color picker is open
  const [colorPickerPosition, setColorPickerPosition] = useState(null);
  const [colorPickerAnchorGetter, setColorPickerAnchorGetter] = useState(null);
  const [selectedCharacterId, setSelectedCharacterId] = useState(null); // Currently selected character
  const [isDrawing, setIsDrawing] = useState(false); // Whether user is drawing an arrow
  const [drawStart, setDrawStart] = useState(null); // { x, y, zone } where drawing started
  const [drawCurrent, setDrawCurrent] = useState(null); // Current mouse position while drawing
  const [drawnArrows, setDrawnArrows] = useState([]); // Array of drawn arrows: { id, startX, startY, endX, endY, characterId, characterName, color, label }

  const closeColorPicker = useCallback(() => {
    setOpenColorPickerId(null);
    setColorPickerAnchorGetter(null);
    setColorPickerPosition(null);
  }, []);

  const handleCharacterColorChange = useCallback((characterId, newColor) => {
    setCharacterColors((prev) => ({
      ...prev,
      [characterId]: newColor,
    }));
  }, []);

  const updateColorPickerPosition = useCallback((rect) => {
    if (!rect) return;
    const sidebar = document.querySelector(".characters-sidebar");
    const sidebarRect = sidebar ? sidebar.getBoundingClientRect() : null;
    const pickerWidth = 200;
    const pickerHeight = 200;
    const sidebarRight = sidebarRect ? sidebarRect.right : rect.right;
    const stage = document.querySelector(".stage-main");
    const stageRect = stage ? stage.getBoundingClientRect() : null;
    const stageLeft = stageRect ? stageRect.left : sidebarRight + 400;
    let left = sidebarRight + 12;
    if (left + pickerWidth + 12 > stageLeft) {
      left = stageLeft - pickerWidth - 12;
    }
    const top = Math.max(
      80,
      Math.min(
        rect.top + rect.height / 2 - pickerHeight / 2,
        window.innerHeight - pickerHeight - 20
      )
    );
    setColorPickerPosition({
      left,
      top,
      width: pickerWidth,
      height: pickerHeight,
    });
  }, []);

  const handleColorPickerRequest = useCallback(
    (characterId, rect, getRect) => {
      if (!canEdit) return;
      if (openColorPickerId === characterId) {
        closeColorPicker();
        return;
      }
      if (rect) {
        updateColorPickerPosition(rect);
      }
      setOpenColorPickerId(characterId);
      setColorPickerAnchorGetter(() => getRect);
    },
    [canEdit, openColorPickerId, closeColorPicker, updateColorPickerPosition]
  );

  useEffect(() => {
    if (!openColorPickerId || !colorPickerAnchorGetter) return;
    const handle = () => {
      const rect = colorPickerAnchorGetter();
      if (rect) updateColorPickerPosition(rect);
    };
    window.addEventListener("scroll", handle, true);
    window.addEventListener("resize", handle);
    handle();
    return () => {
      window.removeEventListener("scroll", handle, true);
      window.removeEventListener("resize", handle);
    };
  }, [openColorPickerId, colorPickerAnchorGetter, updateColorPickerPosition]);


  // Load script lines for current scene
  useEffect(() => {
    const loadSceneLines = async () => {
      if (!selectedProduction?.selectedScript?.id || !selectedSceneKey) {
        setSceneScriptLines([]);
        return;
      }
      try {
        const response = await getScriptLines(
          selectedProduction.selectedScript.id,
          selectedSceneKey
        );
        setSceneScriptLines(response.data || []);
      } catch (error) {
        console.error("Error loading scene script lines:", error);
        setSceneScriptLines([]);
      }
    };
    loadSceneLines();
  }, [
    selectedProduction?.selectedScript?.id,
    selectedSceneKey,
    characters.length,
  ]); // Reload when characters change

  // Handle navigation from Cue (check sessionStorage)
  useEffect(() => {
    const navigateToScene = sessionStorage.getItem("navigateToScene");
    const highlightStageDirection = sessionStorage.getItem("highlightStageDirection");
    
    // Clear navigation items (session is handled by global selector)
    sessionStorage.removeItem("navigateToSessionId");
    
    // Set scene once session and layouts are available
    if (navigateToScene && selectedProduction && layouts.length > 0) {
      // Find the matching scene in layouts
      const targetScene = layouts.find((layout) => {
        // Try exact match
        if (layout.sceneKey === navigateToScene) return true;
        // Try normalized match
        const normalized = normalizeSceneKey(layout.sceneKey || layout.sceneLabel || "");
        return normalized === navigateToScene || normalized === normalizeSceneKey(navigateToScene);
      });
      
      if (targetScene) {
        setSelectedSceneKey(targetScene.sceneKey);
        // Clear the navigation flag only after successful navigation
        sessionStorage.removeItem("navigateToScene");
        if (highlightStageDirection) {
          // Store for highlighting after mapping loads
          sessionStorage.setItem("highlightStageDirection", highlightStageDirection);
        }
      } else {
        console.warn("Could not find scene:", navigateToScene, "in layouts:", layouts.map(l => l.sceneKey));
      }
    }
  }, [selectedProduction, layouts]);

  // Load character-scene assignments (manual + script-based)
  useEffect(() => {
    const loadCharacterScenes = async () => {
      if (!selectedPlayId) {
        console.log("=== Character Scene Loading Skipped ===");
        console.log("selectedPlayId:", selectedPlayId);
        setCharacterScenes([]);
        return;
      }

      // First, load ALL character-scene assignments for this play to see what's in the database
      try {
        console.log("=== Loading ALL Character Scenes for Play ===");
        console.log("Play ID:", selectedPlayId);
        const allScenesResponse = await getAllCharacterScenesForPlay(
          selectedPlayId
        );
        const allScenes = allScenesResponse.data || [];
        console.log(`=== ALL Character-Scene Assignments in Database ===`);
        console.log(`Total assignments: ${allScenes.length}`);
        allScenes.forEach((cs) => {
          console.log(`  - ID: ${cs.id}`);
          console.log(
            `    Character: ${cs.character?.name} (ID: ${cs.character?.id})`
          );
          console.log(
            `    Scene Key: "${cs.sceneKey}" (length: ${cs.sceneKey?.length})`
          );
          console.log(`    Scene Label: "${cs.sceneLabel}"`);
          console.log(`    Is Manual: ${cs.isManual}`);
        });

        // Group by scene key
        const sceneKeys = new Set(allScenes.map((cs) => cs.sceneKey));
        console.log(`=== Unique Scene Keys in Database ===`);
        Array.from(sceneKeys).forEach((key) => {
          console.log(`  - "${key}" (length: ${key?.length})`);
          const chars = allScenes.filter((cs) => cs.sceneKey === key);
          console.log(
            `    Characters: ${chars.map((c) => c.character?.name).join(", ")}`
          );
        });

        // If no assignments exist, try to auto-sync from script
        // First, ensure script is selected if available
        let shouldReloadAfterSync = false;
        if (allScenes.length === 0 && canEdit) {
          // Check if there's a parsed script available (even if not selected yet)
          let scriptToUse = selectedProduction?.selectedScript;
          
          if (!scriptToUse && selectedPlayId) {
            try {
              const scriptsRes = await getScriptsByPlay(selectedPlayId);
              const parsedScript = scriptsRes.data?.find((script) => script.isParsed) || null;
              
              if (parsedScript && selectedProduction?.id) {
                // Auto-select the parsed script for the session
                await selectScriptForProduction(selectedProduction.id, parsedScript.id);
                scriptToUse = parsedScript;
                console.log("=== Auto-selected script for session ===");
              }
            } catch (scriptError) {
              console.error("Error checking for available script:", scriptError);
            }
          }
          
          // If we have a script (either already selected or just auto-selected), sync
          if (scriptToUse?.id) {
            console.log(
              "=== No character-scene assignments found. Auto-syncing from script... ==="
            );
            try {
              await syncCharacterScenesForPlay(selectedPlayId);
              console.log("=== Auto-sync complete ===");
              shouldReloadAfterSync = true;
            } catch (syncError) {
              console.error("Error auto-syncing character scenes:", syncError);
              // Don't block the UI if sync fails
            }
          }
        }

        // If we synced, reload all assignments
        if (shouldReloadAfterSync) {
          const reloadedResponse = await getAllCharacterScenesForPlay(
            selectedPlayId
          );
          const reloadedScenes = reloadedResponse.data || [];
          console.log(
            `=== After Auto-Sync: ${reloadedScenes.length} character-scene assignments ===`
          );
          reloadedScenes.forEach((cs) => {
            console.log(
              `  - Character: ${cs.character?.name}, Scene: "${cs.sceneKey}"`
            );
          });
        }
      } catch (error) {
        console.error("Error loading all character scenes:", error);
      }

      // Compute normalized scene key from current scene label
      // Find current scene from layouts based on selectedSceneKey
      const currentLayout = layouts.find(
        (l) => l.sceneKey === selectedSceneKey
      );
      const sceneLabel = currentLayout?.sceneLabel || currentLayout?.sceneKey;

      if (!sceneLabel) {
        console.log("No scene label available, skipping filtered load");
        setCharacterScenes([]);
        return;
      }

      // Extract normalized key from the header text (e.g., "Scene I. Elsinore..." -> "Scene I")
      const normalizedKey = normalizeSceneKey(sceneLabel);

      if (!normalizedKey) {
        console.log(
          "No normalized scene key available, skipping filtered load"
        );
        setCharacterScenes([]);
        return;
      }

      try {
        console.log("=== Loading Character Scenes for Specific Scene ===");
        console.log("Play ID:", selectedPlayId);
        console.log("Scene Label (from header):", `"${sceneLabel}"`);
        console.log("Normalized Scene Key (extracted):", `"${normalizedKey}"`);
        console.log("Scene Key type:", typeof normalizedKey);
        console.log("Scene Key length:", normalizedKey?.length);

        const response = await getCharactersForScene(
          selectedPlayId,
          normalizedKey
        );
        const data = response.data || [];

        console.log(`=== Response Received ===`);
        console.log(`Response status: ${response.status}`);
        console.log(
          `Data type: ${Array.isArray(data) ? "Array" : typeof data}`
        );
        console.log(`Data length: ${data.length}`);
        console.log(`Full response data:`, JSON.stringify(data, null, 2));

        console.log(
          `Character-scene assignments loaded:`,
          data.map((cs) => ({
            id: cs.id,
            characterId: cs.character?.id,
            characterName: cs.character?.name,
            sceneKey: `"${cs.sceneKey}"`,
            sceneKeyLength: cs.sceneKey?.length,
            sceneLabel: cs.sceneLabel,
            isManual: cs.isManual,
          }))
        );

        setCharacterScenes(data);
      } catch (error) {
        console.error("=== Error Loading Character Scenes ===");
        console.error("Error:", error);
        console.error("Error message:", error.message);
        console.error("Error response:", error.response);
        console.error("Error response data:", error.response?.data);
        console.error("Error response status:", error.response?.status);
        setCharacterScenes([]);
      }
    };
    loadCharacterScenes();
  }, [
    selectedPlayId,
    selectedSceneKey,
    layouts,
    onDataRefresh,
    selectedProduction?.selectedScript?.id,
    canEdit,
  ]);

  // Load assignments to show which users are assigned to characters (filtered later per play)
  useEffect(() => {
    const loadAssignments = async () => {
      try {
        const response = await getAssignments();
        setAssignments(response.data || []);
      } catch (error) {
        console.error("Error loading assignments:", error);
        setAssignments([]);
      }
    };
    loadAssignments();
  }, [onDataRefresh]);

  // Extract unique character names from current scene's script lines
  // Prioritize scriptCharacterName (raw from script) for better matching with newly created characters
  const sceneCharacterNames = useMemo(() => {
    const names = new Set();
    sceneScriptLines.forEach((line) => {
      // Prioritize scriptCharacterName first (raw name from script), then linked character name
      const charName =
        line.scriptCharacterName || line.character?.name || line.characterName;

      if (charName) {
        // Normalize the name: trim, lowercase for comparison
        const normalized = charName.trim().toLowerCase();
        if (normalized) {
          names.add(normalized);
        }
      }
    });
    console.log(
      `Scene ${selectedSceneKey} - Found character names:`,
      Array.from(names)
    );
    console.log(
      `Scene ${selectedSceneKey} - Script lines count:`,
      sceneScriptLines.length
    );
    return names; // Return Set directly for better performance
  }, [sceneScriptLines, selectedSceneKey]);

  // Filter characters by selected play AND current scene
  // ONLY show characters explicitly assigned to the current scene
  // Uses normalized scene key extracted from the header text
  const filteredCharacters = useMemo(() => {
    // Compute normalized scene key from current scene label
    // Find current layout from layouts based on selectedSceneKey
    const currentLayout = layouts.find((l) => l.sceneKey === selectedSceneKey);
    const sceneLabel = currentLayout?.sceneLabel || currentLayout?.sceneKey;
    const normalizedKey = sceneLabel
      ? normalizeSceneKey(sceneLabel)
      : selectedSceneKey;

    console.log("=== Filtering Characters ===");
    console.log("selectedPlayId:", selectedPlayId);
    console.log("normalizedSceneKey:", `"${normalizedKey}"`);
    console.log("Scene label (from header):", `"${sceneLabel}"`);
    console.log("characters array length:", characters.length);
    console.log("characterScenes array length:", characterScenes.length);

    if (!selectedPlayId || !normalizedKey) {
      console.log(
        "Missing playId or normalizedSceneKey, returning empty array"
      );
      return [];
    }

    const selectedId = Number(selectedPlayId);
    console.log("Selected Play ID (numeric):", selectedId);

    // Get all play characters - filter by production's plays if production is selected
    let playCharacters = [];
    if (selectedProduction?.plays && selectedProduction.plays.length > 0) {
      // Filter characters to only those from plays in the selected production
      const productionPlayIds = selectedProduction.plays.map(p => Number(p.id));
      playCharacters = characters.filter((char) => {
        const charPlayId = char.play?.id ? Number(char.play.id) : null;
        return charPlayId && productionPlayIds.includes(charPlayId);
      });
      
      // If a specific play is selected, further filter to that play
      if (selectedId && productionPlayIds.includes(selectedId)) {
        playCharacters = playCharacters.filter((char) => {
          const charPlayId = char.play?.id ? Number(char.play.id) : null;
          return charPlayId === selectedId;
        });
      }
    } else {
      // Fallback: filter by selectedPlayId if no production is selected
      playCharacters = characters.filter((char) => {
        const charPlayId = char.play?.id ? Number(char.play.id) : null;
        return charPlayId === selectedId;
      });
    }

    console.log(
      `Total characters for play ${selectedId}:`,
      playCharacters.length
    );
    console.log(
      "Play characters:",
      playCharacters.map((c) => ({
        id: c.id,
        name: c.name,
        playId: c.play?.id,
      }))
    );

    // Get character IDs assigned to this scene (matching normalized scene key)
    const sceneCharacterIds = new Set(
      characterScenes
        .map((cs) => {
          const charId = cs.character?.id;
          console.log(`CharacterScene entry:`, {
            id: cs.id,
            characterId: charId,
            characterName: cs.character?.name,
            sceneKey: `"${cs.sceneKey}"`,
            normalizedSceneKey: `"${normalizedKey}"`,
            match: cs.sceneKey === normalizedKey,
          });
          return charId;
        })
        .filter((id) => id != null)
    );

    console.log(
      `Scene character IDs from assignments:`,
      Array.from(sceneCharacterIds)
    );
    console.log(`Scene key comparison:`);
    characterScenes.forEach((cs) => {
      const match = cs.sceneKey === normalizedKey;
      console.log(`  "${cs.sceneKey}" === "${normalizedKey}" ? ${match}`);
      if (!match) {
        console.log(
          `    Scene key lengths: ${cs.sceneKey?.length} vs ${normalizedKey?.length}`
        );
        console.log(`    Scene key char codes:`, {
          db: cs.sceneKey?.split("").map((c) => c.charCodeAt(0)),
          normalized: normalizedKey?.split("").map((c) => c.charCodeAt(0)),
        });
      }
    });

    // STRICT FILTERING: Only show characters explicitly assigned to this scene
    // If no assignments exist, show empty list (don't fallback to all characters)
    const filtered = playCharacters.filter((char) => {
      const isInSet = sceneCharacterIds.has(char.id);
      console.log(
        `Character ${char.name} (ID: ${char.id}): ${
          isInSet ? "INCLUDED" : "EXCLUDED"
        }`
      );
      return isInSet;
    });

    console.log(`=== Filtering Result ===`);
    console.log(
      `Scene "${normalizedKey}" (from label: "${sceneLabel}") - Character scene assignments:`,
      characterScenes.length
    );
    console.log(
      `Scene "${normalizedKey}" - Scene character IDs:`,
      Array.from(sceneCharacterIds)
    );
    console.log(
      `Scene "${normalizedKey}" - Showing ${filtered.length} characters (out of ${playCharacters.length} total play characters)`
    );
    console.log(
      `Filtered characters:`,
      filtered.map((c) => ({ id: c.id, name: c.name }))
    );
    console.log("=========================");

    return filtered;
  }, [characters, selectedPlayId, selectedSceneKey, layouts, characterScenes, selectedProduction?.plays]);

  const activeColorPickerCharacter = useMemo(() => {
    if (!openColorPickerId) return null;
    return (
      filteredCharacters.find((char) => char.id === openColorPickerId) || null
    );
  }, [filteredCharacters, openColorPickerId]);

  const activeColorPickerColor = useMemo(() => {
    if (!openColorPickerId) return "#000000";
    return characterColors[openColorPickerId] || "#000000";
  }, [openColorPickerId, characterColors]);

  // Memoized lookup for assignments per character for the currently selected play
  const assignmentsByCharacter = useMemo(() => {
    if (!selectedPlayId) return {};
    const map = {};
    const numericPlayId = Number(selectedPlayId);
    assignments
      .filter(
        (assignment) =>
          assignment.character?.play?.id &&
          Number(assignment.character.play.id) === numericPlayId
      )
      .forEach((assignment) => {
        const charId = assignment.character?.id;
        if (!charId) return;
        if (!map[charId]) {
          map[charId] = [];
        }
        map[charId].push(assignment);
      });
    return map;
  }, [assignments, selectedPlayId]);

  // Helper to check if a character appears in the current scene
  // Based on character-scene assignments
  const isCharacterInScene = useCallback(
    (character) => {
      if (!character.id) return false;
      return characterScenes.some((cs) => cs.character?.id === character.id);
    },
    [characterScenes]
  );

  // Toggle character assignment to scene
  const handleToggleCharacterScene = async (character) => {
    if (!selectedPlayId || !selectedSceneKey || !canEdit) return;

    const isInScene = isCharacterInScene(character);
    const currentScene = sceneList.find((s) => s.key === selectedSceneKey);

    try {
      if (isInScene) {
        // Remove from scene
        await removeCharacterFromScene(
          character.id,
          selectedPlayId,
          selectedSceneKey
        );
      } else {
        // Add to scene
        await assignCharacterToScene(
          character.id,
          selectedPlayId,
          selectedSceneKey,
          currentScene?.label || selectedSceneKey
        );
      }
      // Reload character scenes
      const response = await getCharactersForScene(
        selectedPlayId,
        selectedSceneKey
      );
      setCharacterScenes(response.data || []);
      if (onDataRefresh) {
        await onDataRefresh();
      }
    } catch (error) {
      console.error("Error toggling character scene:", error);
      alert(
        error.response?.data?.error ||
          "Failed to update character scene assignment"
      );
    }
  };

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 6,
      },
    }),
    useSensor(MouseSensor, {
      activationConstraint: {
        distance: 6,
      },
    })
  );

  useEffect(() => {
    // When production changes, select the first play if available
    if (selectedProduction?.plays && selectedProduction.plays.length > 0) {
      const firstPlay = selectedProduction.plays[0];
      if (selectedPlayId !== firstPlay.id) {
        onPlaySelect?.(firstPlay.id);
      }
    } else if (selectedProduction?.play?.id && selectedPlayId !== selectedProduction.play.id) {
      // Fallback for old structure
      onPlaySelect?.(selectedProduction.play.id);
    }
  }, [selectedProduction?.id, selectedProduction?.plays, selectedPlayId, onPlaySelect]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        showMenu &&
        !event.target.closest(".stage-menu-btn") &&
        !event.target.closest(".stage-menu-panel")
      ) {
        setShowMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showMenu]);


  useEffect(() => {
    const resetLayouts = () => {
      setLayouts([]);
      setSelectedSceneKey(null);
      setSelectedLayout(null);
      setError("");
    };

    if (!selectedProduction?.id) {
      resetLayouts();
      return;
    }

    const productionId = selectedProduction.id;
    
    // Reset layouts when production changes
    resetLayouts();

    const ensureScriptAndLoad = async () => {
      // Check if selectedPlayId belongs to the current production
      const productionPlayIds = selectedProduction?.plays?.map(p => Number(p.id)) || [];
      const playBelongsToProduction = selectedPlayId && productionPlayIds.includes(Number(selectedPlayId));

      // Auto-sync production script if missing and we have a valid play
      if (
        !selectedProduction.selectedScript &&
        selectedPlayId &&
        playBelongsToProduction &&
        !autoSyncedProductionsRef.current.has(productionId)
      ) {
        try {
          const scriptsRes = await getScriptsByPlay(selectedPlayId);
          const parsedScript =
            scriptsRes.data?.find((script) => script.isParsed) || null;

          if (parsedScript) {
            await selectScriptForProduction(productionId, parsedScript.id);
            autoSyncedProductionsRef.current.add(productionId);
          }
        } catch (syncError) {
          console.error("Error syncing production script:", syncError);
          // Don't block layout loading if script sync fails
        }
      }

      // Always try to load layouts, even if there's no script
      // The layouts might exist from previous work
      await loadLayouts(productionId);
    };

    ensureScriptAndLoad();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedProduction?.id, selectedPlayId]);

  useEffect(() => {
    // Always ensure we have a selected layout
    if (layouts.length > 0) {
      if (!selectedSceneKey) {
        // If no scene key is selected, select the first one
        const firstLayout = layouts[0];
        setSelectedSceneKey(firstLayout.sceneKey);
        setSelectedLayout(firstLayout);
      } else {
        // Find the layout matching the selected scene key
        const layout = layouts.find((item) => item.sceneKey === selectedSceneKey);
        if (layout) {
          setSelectedLayout(layout);
        } else {
          // If selected scene key doesn't exist, fall back to first layout
          const firstLayout = layouts[0];
          setSelectedSceneKey(firstLayout.sceneKey);
          setSelectedLayout(firstLayout);
        }
      }
    } else {
      // If no layouts, create a default one
      const defaultLayout = {
        id: null,
        sceneKey: "default",
        sceneLabel: "Stage",
        sceneOrder: 0,
        positions: [],
        productionId: selectedProduction?.id
      };
      setLayouts([defaultLayout]);
      setSelectedSceneKey("default");
      setSelectedLayout(defaultLayout);
    }
  }, [layouts, selectedSceneKey, selectedProduction?.id]);

  const loadLayouts = async (productionId) => {
    setLoading(true);
    setError("");
    try {
      const response = await getStageLayoutsForProduction(productionId);
      const items = response.data || [];
      
      // If no layouts exist, create a default one so the stage always shows
      if (items.length === 0) {
        const defaultLayout = {
          id: null,
          sceneKey: "default",
          sceneLabel: "Stage",
          sceneOrder: 0,
          positions: [],
          productionId: productionId
        };
        setLayouts([defaultLayout]);
        setSelectedSceneKey("default");
        setSelectedLayout(defaultLayout);
      } else {
        // Deduplicate layouts before setting (in case backend returns duplicates)
        const seen = new Set();
        const deduplicatedItems = items.filter((item) => {
          const key = item.sceneKey;
          if (!key) return false;
          if (seen.has(key)) {
            console.warn("Duplicate layout from backend:", key, "skipping");
            return false;
          }
          seen.add(key);
          return true;
        });
        setLayouts(deduplicatedItems);
      }
      
      if (items.length > 0) {
        // Check if there's a navigation scene pending
        const navigateToScene = sessionStorage.getItem("navigateToScene");
        if (navigateToScene) {
          console.log("=== Scene Navigation Debug ===");
          console.log("Looking for scene:", navigateToScene);
          console.log("Available layouts:", items.map(l => ({ key: l.sceneKey, label: l.sceneLabel })));
          
          // Try to find the scene that matches the navigation target
          const targetScene = items.find((item) => {
            // Try exact match first (case-insensitive, trimmed)
            const itemKey = (item.sceneKey || "").trim();
            const targetKey = navigateToScene.trim();
            if (itemKey.toLowerCase() === targetKey.toLowerCase()) {
              console.log("Found exact match:", item.sceneKey);
              return true;
            }
            
            // Try normalized comparison (handles Roman numerals)
            const itemNormalized = normalizeSceneKeyForComparison(item.sceneKey || item.sceneLabel || "");
            const targetNormalized = normalizeSceneKeyForComparison(navigateToScene);
            if (itemNormalized && targetNormalized && itemNormalized === targetNormalized) {
              console.log("Found normalized match:", item.sceneKey, "->", itemNormalized);
              return true;
            }
            
            // Also try matching the navigateToScene against the sceneLabel
            if (item.sceneLabel) {
              const labelNormalized = normalizeSceneKeyForComparison(item.sceneLabel);
              if (labelNormalized && targetNormalized && labelNormalized === targetNormalized) {
                console.log("Found match via sceneLabel:", item.sceneLabel, "->", item.sceneKey);
                return true;
              }
            }
            return false;
          });
          
          if (targetScene) {
            console.log("Selected scene:", targetScene.sceneKey);
            setSelectedSceneKey(targetScene.sceneKey);
          } else {
            console.warn("Could not find matching scene for:", navigateToScene);
            console.log("Available scene keys:", items.map(l => l.sceneKey));
            // If no match, try to find by current selectedSceneKey or fallback to first
            const fallbackScene =
              items.find((item) => item.sceneKey === selectedSceneKey) || items[0];
            console.warn("Falling back to:", fallbackScene?.sceneKey);
            setSelectedSceneKey(fallbackScene.sceneKey);
          }
        } else {
          // No navigation pending, use current selection or fallback
          const fallbackScene =
            items.find((item) => item.sceneKey === selectedSceneKey) || items[0];
          setSelectedSceneKey(fallbackScene.sceneKey);
        }
      }
      // Note: If items.length === 0, we already created a default layout above
    } catch (err) {
      console.error("Error loading stage layouts:", err);
      const message =
        err.response?.data?.error ||
        err.message ||
        "Failed to load stage layouts.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    if (!selectedProduction?.id) return;
    setIsRefreshing(true);
    await loadLayouts(selectedProduction.id);
    if (onDataRefresh) {
      await onDataRefresh();
    }
    setIsRefreshing(false);
  };

  const sceneList = useMemo(() => {
    // Deduplicate by sceneKey - keep only the first occurrence of each unique sceneKey
    const seen = new Set();
    const seenLabels = new Set();
    const uniqueLayouts = layouts.filter((layout) => {
      if (!layout.sceneKey) return false;
      
      // Check for duplicate sceneKey
      if (seen.has(layout.sceneKey)) {
        console.warn("Duplicate sceneKey found:", layout.sceneKey, "skipping duplicate");
        return false;
      }
      
      // Also check for duplicate sceneLabel (in case sceneKey is different but label is same)
      const label = layout.sceneLabel || layout.sceneKey;
      if (seenLabels.has(label)) {
        console.warn("Duplicate sceneLabel found:", label, "skipping duplicate");
        return false;
      }
      
      seen.add(layout.sceneKey);
      seenLabels.add(label);
      return true;
    });
    
    // Sort by sceneOrder (ascending) to match script order
    const sortedLayouts = [...uniqueLayouts].sort((a, b) => {
      const orderA = a.sceneOrder ?? 999999;
      const orderB = b.sceneOrder ?? 999999;
      return orderA - orderB;
    });
    
    return sortedLayouts.map((layout) => ({
      key: layout.sceneKey,
      label: layout.sceneLabel || layout.sceneKey,
      order: layout.sceneOrder,
    }));
  }, [layouts]);

  const currentSceneIndex = useMemo(() => {
    if (!selectedSceneKey) return 0;
    return Math.max(
      0,
      sceneList.findIndex((scene) => scene.key === selectedSceneKey)
    );
  }, [sceneList, selectedSceneKey]);

  const currentScene = useMemo(() => {
    return sceneList.find((s) => s.key === selectedSceneKey);
  }, [sceneList, selectedSceneKey]);

  const handleSceneChange = async (sceneKey) => {
    if (sceneKey === selectedSceneKey) return;
    if (mappingDirty && canEdit) {
      await handleSaveMapping();
    }
    setSelectedSceneKey(sceneKey);
  };

  const handlePrevScene = async () => {
    if (currentSceneIndex <= 0) return;
    const prevKey = sceneList[currentSceneIndex - 1].key;
    await handleSceneChange(prevKey);
  };

  const handleNextScene = async () => {
    if (currentSceneIndex >= sceneList.length - 1) return;
    const nextKey = sceneList[currentSceneIndex + 1].key;
    await handleSceneChange(nextKey);
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        showSceneSelector &&
        !event.target.closest(".stage-scene-indicator") &&
        !event.target.closest(".stage-scene-selector-dropdown")
      ) {
        setShowSceneSelector(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showSceneSelector]);


  const handleMappingDragStart = (event) => {
    const activeId = event.active?.id;
    setActiveDragId(activeId);
  };

  const cleanupDragState = () => {
    setActiveDragId(null);
    setActiveToolkitItem(null);
    setDragCoordinates({ x: 0, y: 0 });
  };

  const requestToolkitLabel = (tool) => {
    if (typeof window === "undefined") {
      return tool.label;
    }
    const response = window.prompt(`Add text for ${tool.label}`, tool.label);
    if (response === null) {
      return null;
    }
    const trimmed = response.trim();
    return trimmed || tool.label;
  };

  const addToolkitMappingItem = ({
    tool,
    zone = null,
    offsetX = null,
    offsetY = null,
  }) => {
    if (!canEdit) {
      return null;
    }
    const label = requestToolkitLabel(tool);
    if (label === null) {
      return null;
    }
    let adjustedX = offsetX;
    let adjustedY = offsetY;
    if (offsetX != null && offsetY != null) {
      const adjusted = ensureNonOverlappingPosition(
        offsetX,
        offsetY,
        mappingItems
      );
      adjustedX = adjusted.x;
      adjustedY = adjusted.y;
    }
    let createdItem = null;
    setMappingItems((prev) => {
      createdItem = {
        id: null,
        localId: `temp-${crypto.randomUUID()}`,
        type: tool.type,
        zone,
        anchorKey: tool.id,
        offsetX: adjustedX,
        offsetY: adjustedY,
        label,
        notes: "",
        colorHex: tool.colorHex || TYPE_COLORS[tool.type] || "#1f2937",
        edgePosition: tool.edge || null,
        displayOrder: prev.length,
        characterId: null,
        userId: null,
      };
      return [...prev, createdItem];
    });
    setSelectedMappingItem(createdItem);
    setMappingDirty(true);
    return createdItem;
  };

  // Track mouse position during drag for free positioning
  useEffect(() => {
    if (!activeDragId || !stageContainerRef) return;

    const handleMouseMove = (e) => {
      if (!stageContainerRef) return;
      const rect = stageContainerRef.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      setDragCoordinates({ x, y });
    };

    document.addEventListener("mousemove", handleMouseMove);
    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
    };
  }, [activeDragId, stageContainerRef]);

  const handleMappingDragEnd = (event) => {
    const { active, over } = event;
    if (!active || !over) {
      cleanupDragState();
      return;
    }

    // PRIORITY: zones
    if (over?.id?.startsWith("zone-")) {
      const zone = over.id.replace("zone-", "");

      const draggedItem = mappingItems.find(
        (item) => item.localId === active.id
      );
      if (draggedItem) {
        setMappingItems((prev) => {
          let changed = false;
          const updated = prev.map((item) => {
            if (item.localId === active.id && item.zone !== zone) {
              changed = true;
              return {
                ...item,
                zone,
                anchorKey: item.anchorKey,
                offsetX: null,
                offsetY: null,
              };
            }
            return item;
          });
          if (changed) {
            setMappingDirty(true);
          }
          return updated;
        });
        cleanupDragState();
        return;
      }

      cleanupDragState();
      return;
    }

    // stage free placement
    if (over?.id === "stage-container" && stageContainerRef) {
      let x = dragCoordinates.x;
      let y = dragCoordinates.y;

      if (x === 0 && y === 0 && event.activatorEvent) {
        const rect = stageContainerRef.getBoundingClientRect();
        x = event.activatorEvent.clientX - rect.left;
        y = event.activatorEvent.clientY - rect.top;
      }

      const existingWithoutActive = mappingItems.filter(
        (item) => item.localId !== active.id
      );

      const draggedItemForFree = mappingItems.find(
        (item) => item.localId === active.id
      );
      if (draggedItemForFree) {
        const adjusted = ensureNonOverlappingPosition(
          x,
          y,
          existingWithoutActive,
          active.id
        );
        setMappingItems((prev) => {
          let changed = false;
          const updated = prev.map((item) => {
            if (item.localId === active.id) {
              changed = true;
              return {
                ...item,
                zone: null,
                anchorKey: item.anchorKey,
                offsetX: adjusted.x,
                offsetY: adjusted.y,
              };
            }
            return item;
          });
          if (changed) {
            setMappingDirty(true);
          }
          return updated;
        });
        cleanupDragState();
        return;
      }

      cleanupDragState();
      return;
    }

    cleanupDragState();
  };

  const handleToggleCharacterDirection = (itemLocalId) => {
    setMappingItems((prev) => {
      return prev.map((item) => {
        if (item.localId === itemLocalId) {
          const newType = item.type === "ENTRANCE" ? "EXIT" : "ENTRANCE";
          return {
            ...item,
            type: newType,
            colorHex: newType === "ENTRANCE" ? "#10b981" : "#ef4444",
          };
        }
        return item;
      });
    });
    setMappingDirty(true);
  };
  const handleUpdateMappingDirection = (
    itemLocalId,
    type,
    edgePosition = null
  ) => {
    setMappingItems((prev) =>
      prev.map((item) => {
        if (item.localId === itemLocalId) {
          return {
            ...item,
            type,
            edgePosition,
            colorHex:
              type === "ENTRANCE"
                ? "#10b981"
                : type === "EXIT"
                ? "#ef4444"
                : "#1f2937",
          };
        }
        return item;
      })
    );
    setMappingDirty(true);
  };

  const handleRematchCharacters = async () => {
    if (!selectedProduction?.selectedScript?.id || !selectedPlayId) return;
    try {
      setLoading(true);
      // First, re-match characters to script lines
      await rematchScriptCharacters(selectedProduction.selectedScript.id);
      // Then, sync all character-scene assignments for the play (this normalizes scene keys)
      await syncCharacterScenesForPlay(selectedPlayId);
      // Sync character-scene assignments from script
      await syncCharacterScenesForPlay(selectedPlayId);
      // Reload script lines to get updated character links
      if (selectedSceneKey) {
        const response = await getScriptLines(
          selectedProduction.selectedScript.id,
          selectedSceneKey
        );
        setSceneScriptLines(response.data || []);
      }
      // Reload character scenes (use normalized key)
      const currentLayout = layouts.find(
        (l) => l.sceneKey === selectedSceneKey
      );
      const sceneLabel = currentLayout?.sceneLabel || currentLayout?.sceneKey;
      const normalizedKey = sceneLabel
        ? normalizeSceneKey(sceneLabel)
        : selectedSceneKey;
      if (normalizedKey) {
        const charScenesResponse = await getCharactersForScene(
          selectedPlayId,
          normalizedKey
        );
        setCharacterScenes(charScenesResponse.data || []);
      }
      // Refresh data
      if (onDataRefresh) {
        await onDataRefresh();
      }
      alert(
        "Script characters re-matched and all character-scene assignments synced!"
      );
    } catch (error) {
      console.error("Error re-matching characters:", error);
      alert(error.response?.data?.error || "Failed to re-match characters");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteMappingItem = (localId) => {
    setMappingItems((prev) => prev.filter((item) => item.localId !== localId));
    setMappingDirty(true);
  };

  const handleDeleteAllArrows = async () => {
    if (!selectedProduction?.id || !selectedSceneKey) return;
    
    const confirmMessage = `Are you sure you want to delete all arrows for this scene? This action cannot be undone.`;
    if (!window.confirm(confirmMessage)) return;

    try {
      // Filter out all arrows from mappingItems
      setMappingItems((prev) => 
        prev.filter((item) => item.anchorKey !== "drawn-arrow")
      );
      
      // Clear drawnArrows state
      setDrawnArrows([]);
      
      // Mark as dirty to trigger auto-save
      setMappingDirty(true);
      
      setShowMenu(false);
    } catch (err) {
      console.error("Error deleting all arrows:", err);
      alert("Failed to delete arrows. Please try again.");
    }
  };

  const loadMapping = useCallback(async () => {
    if (!selectedProduction?.id || !selectedSceneKey) {
      setMappingMeta(null);
      setMappingItems([]);
      setDrawnArrows([]);
      setMappingDirty(false);
      return;
    }
    setMappingLoading(true);
    try {
      const response = await getStageMapping(
        selectedProduction.id,
        selectedSceneKey
      );
      const allItems = (response.data?.items || []).map((item) => ({
        ...item,
        localId: item.id
          ? `mapping-${item.id}`
          : `mapping-${crypto.randomUUID()}`,
        colorHex: item.colorHex || TYPE_COLORS[item.type] || TYPE_COLORS.NOTE,
      }));

      // Separate arrows from regular mapping items
      const arrows = [];
      const regularItems = [];

      allItems.forEach((item) => {
        // Check if this is an arrow (anchorKey === "drawn-arrow" or notes contains arrow data)
        const isArrow =
          item.anchorKey === "drawn-arrow" ||
          (item.notes && item.notes.includes('"type":"arrow"'));

        if (isArrow) {
          // Parse arrow data from notes
          let arrowEndX = null;
          let arrowEndY = null;
          let notesData = null;
          try {
            notesData = JSON.parse(item.notes || "{}");
            arrowEndX = notesData.arrowEndX;
            arrowEndY = notesData.arrowEndY;
          } catch (e) {
            // Fallback: try to parse old format "Arrow end: (x, y)"
            const match = item.notes?.match(/Arrow end: \((\d+), (\d+)\)/);
            if (match) {
              arrowEndX = parseFloat(match[1]);
              arrowEndY = parseFloat(match[2]);
            }
          }

          if (arrowEndX !== null && arrowEndY !== null) {
            let direction = null;
            let entranceZone = null;
            let exitZone = null;
            let entryEdge = null;
            let exitEdge = null;
            if (notesData) {
              direction = notesData.direction || null;
              entranceZone = notesData.entranceZone || null;
              exitZone = notesData.exitZone || null;
              entryEdge = notesData.entryEdge || null;
              exitEdge = notesData.exitEdge || null;
            }
            arrows.push({
              id: item.localId,
              startX: item.offsetX || 0,
              startY: item.offsetY || 0,
              endX: arrowEndX,
              endY: arrowEndY,
              characterId: item.characterId,
              characterName: item.characterName || "Unknown",
              color: item.colorHex || "#000000", // Use saved color or default to black
              label: item.label || "",
              startZone: item.zone,
              endZone: item.targetZone,
              userId: item.userId,
              direction,
              entranceZone,
              exitZone,
              entryEdge,
              exitEdge,
            });
          }
        } else {
          regularItems.push(item);
        }
      });

      setMappingMeta(response.data);
      setMappingItems(regularItems);
      setDrawnArrows(arrows);
      setMappingDirty(false);
    } catch (err) {
      console.error("Error loading stage mapping:", err);
      const errorMessage = err.response?.data?.error || "Failed to load stage markers.";
      // Don't show error if scene doesn't exist yet (it will be created when needed)
      if (errorMessage.includes("Scene not found")) {
        // Scene layout doesn't exist yet, this is OK - it will be created when needed
        setMappingItems([]);
        setDrawnArrows([]);
        setMappingMeta(null);
        setMappingDirty(false);
        // Don't set error for this case
      } else {
        setError(errorMessage);
      }
    } finally {
      setMappingLoading(false);
    }
  }, [selectedProduction?.id, selectedSceneKey]);

  const handleSaveMapping = useCallback(async () => {
    if (!selectedProduction?.id || !selectedSceneKey) return;
    setMappingSaving(true);
    try {
      // Combine regular mapping items and arrows (stored as mapping items)
      const allItems = [...mappingItems];

      // Convert drawnArrows to mapping items for saving
      drawnArrows.forEach((arrow) => {
        // Check if this arrow is already in mappingItems (was just created)
        const existingItem = mappingItems.find(
          (item) => item.localId === arrow.id
        );
        if (!existingItem) {
          // This arrow was loaded from backend, add it to items to save
          allItems.push({
            id: arrow.id?.startsWith("mapping-")
              ? arrow.id.replace("mapping-", "")
              : null,
            localId: arrow.id,
            type: "MOVE",
            zone: arrow.startZone,
            targetZone: arrow.endZone,
            anchorKey: "drawn-arrow",
            offsetX: arrow.startX,
            offsetY: arrow.startY,
            label: arrow.label,
            notes: JSON.stringify({
              arrowEndX: arrow.endX,
              arrowEndY: arrow.endY,
              type: "arrow",
              direction: arrow.direction,
              entranceZone: arrow.entranceZone,
              exitZone: arrow.exitZone,
              entryEdge: arrow.entryEdge,
              exitEdge: arrow.exitEdge,
            }),
            colorHex: arrow.color || "#000000", // Use arrow's color or default to black
            edgePosition: null,
            displayOrder: allItems.length,
            characterId: arrow.characterId,
            userId: arrow.userId,
          });
        }
      });

      const payload = {
        items: allItems.map((item, index) => ({
          id: item.id,
          type: item.type,
          zone: item.zone,
          targetZone: item.targetZone,
          anchorKey: item.anchorKey,
          offsetX: item.offsetX,
          offsetY: item.offsetY,
          label: item.label,
          notes: item.notes,
          colorHex: item.colorHex,
          edgePosition: item.edgePosition,
          displayOrder: index,
          characterId: item.characterId,
          userId: item.userId,
        })),
      };
      const response = await saveStageMapping(
        selectedProduction.id,
        selectedSceneKey,
        payload
      );

      // Reload to get the saved items with proper IDs
      await loadMapping();
    } catch (err) {
      console.error("Error saving stage mapping:", err);
      alert(err.response?.data?.error || "Failed to save stage markers.");
    } finally {
      setMappingSaving(false);
    }
  }, [
    selectedProduction?.id,
    selectedSceneKey,
    mappingItems,
    drawnArrows,
    loadMapping,
  ]);

  const positionsByZone = useMemo(() => {
    if (!selectedLayout?.positions || !Array.isArray(selectedLayout.positions)) return {};
    return selectedLayout.positions.reduce((acc, position) => {
      if (!acc[position.zone]) acc[position.zone] = [];
      acc[position.zone].push(position);
      return acc;
    }, {});
  }, [selectedLayout]);

  useEffect(() => {
    if (sceneList.length === 0 && showSceneSelector) {
      setShowSceneSelector(false);
    }
  }, [sceneList.length, showSceneSelector]);

  useEffect(() => {
    if (!selectedSceneKey) return;
    if (!drawnArrows.length) return;
    console.log(
      "Stage directions snapshot",
      selectedSceneKey,
      drawnArrows.map((arrow) => ({
        character: arrow.characterName,
        direction: arrow.direction,
        entranceZone: arrow.entranceZone,
        exitZone: arrow.exitZone,
        entryEdge: arrow.entryEdge,
        exitEdge: arrow.exitEdge,
      }))
    );
  }, [drawnArrows, selectedSceneKey]);

  useEffect(() => {
    if (!mappingDirty || !canEdit) return;
    if (!selectedProduction?.id || !selectedSceneKey) return;
    const timeout = setTimeout(() => {
      handleSaveMapping();
    }, 1500);
    return () => clearTimeout(timeout);
  }, [
    mappingDirty,
    canEdit,
    selectedProduction?.id,
    selectedSceneKey,
    handleSaveMapping,
  ]);

  useEffect(() => {
    loadMapping();
  }, [loadMapping]);


  const renderStageStatus = () => {
    if (!selectedProduction) {
      return "Pick a production to load its stage layout.";
    }
    // Don't block rendering - always show the stage, even without a script
    return null;
  };

  if (!selectedProduction) {
    return (
      <div className="stage-selector-page">
        <div className="selector-container">
          <div className="selector-panel">
            <h2>Select a Production</h2>
            <p>Please select a production from the dropdown in the top right to view the stage plan.</p>
          </div>
        </div>
      </div>
    );
  }

  const statusMessage = renderStageStatus();

  return (
    <div
      className="stage-zen-page"
      onMouseEnter={() => setShowControls(true)}
      onMouseLeave={() => {
        setShowControls(false);
        setShowMenu(false);
      }}
    >
      <button
        className={`stage-menu-btn ${showControls ? "visible" : ""}`}
        onClick={() => setShowMenu((prev) => !prev)}
        title="Stage menu"
      >
        ⋯
      </button>

      {sceneList.length > 0 && (
        <>
          <div
            className={`stage-scene-indicator ${showControls ? "visible" : ""}`}
            onClick={() => setShowSceneSelector((prev) => !prev)}
          >
            <span className="stage-scene-number">
              Scene {currentSceneIndex + 1} / {sceneList.length}
            </span>
            <div className="stage-scene-nav">
              <button
                className="stage-scene-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  handlePrevScene();
                }}
                disabled={currentSceneIndex === 0}
                title="Previous scene"
              >
                ‹
              </button>
              <button
                className="stage-scene-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  handleNextScene();
                }}
                disabled={
                  sceneList.length === 0 ||
                  currentSceneIndex >= sceneList.length - 1
                }
                title="Next scene"
              >
                ›
              </button>
            </div>
          </div>

          {showSceneSelector && (
            <div className="stage-scene-selector-dropdown">
              <div className="stage-scene-selector-header">
                <span>Select Scene</span>
                <button
                  className="stage-scene-close"
                  onClick={() => setShowSceneSelector(false)}
                >
                  ×
                </button>
              </div>
              <div className="stage-scene-list">
                {sceneList.map((scene, index) => {
                  // Extract scene number from sceneKey or label
                  const getSceneNumber = (sceneKey, label) => {
                    // Try to extract from sceneKey first
                    const keyMatch = (sceneKey || "").match(/Scene\s+([IVX]+|\d+)/i);
                    if (keyMatch) {
                      const num = keyMatch[1];
                      // Convert Roman numeral to number if needed
                      if (/^[IVX]+$/i.test(num)) {
                        return romanToNumber(num.toUpperCase());
                      }
                      return parseInt(num, 10);
                    }
                    // Try to extract from label
                    const labelMatch = (label || "").match(/Scene\s+([IVX]+|\d+)/i);
                    if (labelMatch) {
                      const num = labelMatch[1];
                      if (/^[IVX]+$/i.test(num)) {
                        return romanToNumber(num.toUpperCase());
                      }
                      return parseInt(num, 10);
                    }
                    // Fallback to index + 1
                    return index + 1;
                  };
                  
                  const sceneNumber = getSceneNumber(scene.key, scene.label);
                  
                  return (
                    <button
                      key={scene.key}
                      className={`stage-scene-item ${
                        selectedSceneKey === scene.key ? "active" : ""
                      }`}
                      onClick={async () => {
                        await handleSceneChange(scene.key);
                        setShowSceneSelector(false);
                      }}
                    >
                      <span className="stage-scene-item-number">{sceneNumber}</span>
                      <span className="stage-scene-item-text">{scene.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}

      {showMenu && (
        <div className="stage-menu-panel">
          <button
            className="stage-menu-item"
            onClick={handleDeleteAllArrows}
            disabled={!selectedLayout || !canEdit}
          >
            Delete All Arrows
          </button>
        </div>
      )}

      {statusMessage && (
        <div className="stage-status-hint">
          <p>{statusMessage}</p>
        </div>
      )}

      {error && <div className="stage-alert error subtle">{error}</div>}

      {selectedLayout ? (
        <DndContext
          sensors={sensors}
          onDragStart={handleMappingDragStart}
          onDragEnd={handleMappingDragEnd}
        >
          <div className="stage-content-layout">
            {/* Character Sidebar */}
            {filteredCharacters.length > 0 && (
              <div className="characters-sidebar">
                <div className="characters-sidebar-header">
                  <h3>Characters</h3>
                </div>
                <div className="characters-list">
                  {filteredCharacters.map((character) => {
                    const characterColor =
                      characterColors[character.id] || "#000000";
                    const characterAssignments =
                      assignmentsByCharacter[character.id] || [];
                    const isInScene = characterScenes.some(
                      (cs) => cs.character?.id === character.id
                    );
                    return (
                      <CharacterTile
                        key={character.id}
                        character={character}
                        color={characterColor}
                        assignments={characterAssignments}
                        isInScene={isInScene}
                        canEdit={canEdit}
                        onColorPickerRequest={({ rect, getRect }) => {
                          handleColorPickerRequest(character.id, rect, getRect);
                        }}
                        isSelected={selectedCharacterId === character.id}
                        onSelect={() => {
                          // Toggle selection: if clicking the same character, deselect; otherwise select the new character
                          setSelectedCharacterId((prevId) => {
                            const newId =
                              prevId === character.id ? null : character.id;
                            return newId;
                          });
                          // Always clear drawing state when changing selection (allows switching characters mid-draw)
                          setIsDrawing(false);
                          setDrawStart(null);
                          setDrawCurrent(null);
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            <div className="stage-main-content">
              {sceneList.length > 0 && currentScene && (
                <div
                  className={`stage-scene-title-top ${
                    showControls ? "visible" : ""
                  }`}
                >
                  SCENE {currentSceneIndex + 1}
                </div>
              )}
              <StageDiagram
                positionsByZone={positionsByZone}
                includeThrust={false}
                includeWings={false}
                mappingItems={mappingItems}
                characters={filteredCharacters}
                characterColors={characterColors}
                selectedCharacterId={selectedCharacterId}
                isDrawing={isDrawing}
                drawStart={drawStart}
                drawCurrent={drawCurrent}
                stageContainerRef={setStageContainerRef}
                canEdit={canEdit}
                onStageMouseDown={(x, y, zone) => {
                  if (selectedCharacterId && canEdit && !isDrawing) {
                    setIsDrawing(true);
                    setDrawStart({ x, y, zone });
                    setDrawCurrent({ x, y });
                  }
                }}
                onStageMouseMove={(x, y) => {
                  if (isDrawing && drawStart) {
                    setDrawCurrent({ x, y });
                  }
                }}
                onStageMouseUp={(x, y, zone) => {
                  if (isDrawing && drawStart && selectedCharacterId) {
                    const character = filteredCharacters.find(
                      (c) => c.id === selectedCharacterId
                    );
                    if (character) {
                      // Determine arrow direction based on start and end points
                      const dx = x - drawStart.x;
                      const dy = y - drawStart.y;
                      const distance = Math.sqrt(dx * dx + dy * dy);

                      // Only create arrow if there's meaningful movement
                      if (distance > 20) {
                        const characterColor =
                          characterColors[character.id] || "#000000";
                        const defaultLabel = character.name;
                        const label = window.prompt(
                          `Add label for arrow (optional)`,
                          defaultLabel
                        );

                        if (label !== null) {
                          // Detect zones for start and end points
                          const stageContainer = document.querySelector(
                            ".stage-container-wrapper"
                          );
                          const startZone =
                            drawStart.zone ||
                            detectZoneForPoint(
                              drawStart.x,
                              drawStart.y,
                              stageContainer
                            );
                          const endZone =
                            zone || detectZoneForPoint(x, y, stageContainer);
                          const entryEdge = detectEdgeForPoint(
                            drawStart.x,
                            drawStart.y,
                            stageContainer
                          );
                          const exitEdge = detectEdgeForPoint(
                            x,
                            y,
                            stageContainer
                          );
                          const direction = endZone ? "ENTRANCE" : "EXIT";

                          // Create arrow as a mapping item (type: MOVE for stage direction arrows)
                          // The arrow is owned by the current user who is drawing it
                          const arrowMappingItem = {
                            id: null,
                            localId: `arrow-${crypto.randomUUID()}`,
                            type: "MOVE",
                            zone: startZone,
                            targetZone: endZone,
                            anchorKey: "drawn-arrow",
                            offsetX: drawStart.x,
                            offsetY: drawStart.y,
                            label: label.trim() || character.name,
                            notes: JSON.stringify({
                              arrowEndX: x,
                              arrowEndY: y,
                              type: "arrow",
                            }),
                            colorHex: characterColor,
                            edgePosition: null,
                            displayOrder:
                              mappingItems.length + drawnArrows.length,
                            characterId: character.id,
                            userId: user?.id || null,
                            // Store arrow-specific data for rendering
                            arrowEndX: x,
                            arrowEndY: y,
                            characterName: character.name,
                          };

                          // Add to mapping items (will be saved to backend)
                          setMappingItems((prev) => [
                            ...prev,
                            arrowMappingItem,
                          ]);

                          // Also keep in drawnArrows for rendering (temporary, will be replaced by loaded items)
                          const newArrow = {
                            id: arrowMappingItem.localId,
                            startX: drawStart.x,
                            startY: drawStart.y,
                            endX: x,
                            endY: y,
                            characterId: character.id,
                            characterName: character.name,
                            color: characterColor,
                            label: label.trim() || character.name,
                            startZone: startZone,
                            endZone: endZone,
                            userId: user?.id || null,
                            direction,
                            entranceZone:
                              direction === "ENTRANCE" ? endZone : null,
                            exitZone: direction === "EXIT" ? startZone : null,
                            entryEdge: entryEdge,
                            exitEdge: direction === "EXIT" ? exitEdge : null,
                          };
                          setDrawnArrows((prev) => [...prev, newArrow]);
                          setMappingDirty(true);
                        }
                      }
                    }
                    // Clear drawing state but KEEP character selected so user can draw more arrows
                    // Always clear drawing state, even if prompt was cancelled or distance was too short
                    setIsDrawing(false);
                    setDrawStart(null);
                    setDrawCurrent(null);
                    // selectedCharacterId stays set - user can draw multiple arrows for this character
                  } else if (isDrawing) {
                    // Fallback: If we were drawing but conditions weren't met, still clear the state
                    setIsDrawing(false);
                    setDrawStart(null);
                    setDrawCurrent(null);
                  }
                }}
                renderMappingChip={(item) => {
                  const characterColor = item.characterId
                    ? characterColors[item.characterId]
                    : null;
                  return (
                    <MappingChip
                      key={item.localId}
                      item={item}
                      characterColor={characterColor}
                      canEdit={canEdit}
                      isSelected={selectedMappingItem?.localId === item.localId}
                      onSelect={() => setSelectedMappingItem(item)}
                      onDelete={() => handleDeleteMappingItem(item.localId)}
                      onToggle={() =>
                        handleToggleCharacterDirection(item.localId)
                      }
                      onUpdateDirection={handleUpdateMappingDirection}
                    />
                  );
                }}
              />
            </div>
            <div className="characters-sidebar-spacer" aria-hidden="true" />
          </div>
          <DrawPreviewOverlay
            isDrawing={isDrawing}
            drawStart={drawStart}
            drawCurrent={drawCurrent}
            selectedCharacterId={selectedCharacterId}
            characters={filteredCharacters}
            characterColors={characterColors}
          />
          <DrawnArrowsOverlay
            drawnArrows={drawnArrows}
            canEdit={canEdit}
            currentUserId={user?.id}
            onDeleteArrow={(arrowId) => {
              // Check ownership before deletion
              const arrow = drawnArrows.find((a) => a.id === arrowId);
              if (!arrow) return;
              
              // Directors/admins can delete any arrow, actors can only delete their own
              if (!canEdit && arrow.userId !== user?.id) {
                alert("You can only delete your own arrows.");
                return;
              }
              
              // Remove from drawnArrows
              setDrawnArrows((prev) =>
                prev.filter((arrow) => arrow.id !== arrowId)
              );
              // Also remove from mappingItems if it exists there
              setMappingItems((prev) =>
                prev.filter((item) => item.localId !== arrowId)
              );
              setMappingDirty(true);
            }}
          />
        </DndContext>
      ) : (
        <div className="stage-loading">
          {loading ? "Loading layout…" : ""}
        </div>
      )}

      {openColorPickerId && colorPickerPosition && (
        <div
          className="color-wheel-floating"
          style={{
            top: `${colorPickerPosition.top}px`,
            left: `${colorPickerPosition.left}px`,
          }}
        >
          <div className="color-wheel-floating-header">
            <span>{activeColorPickerCharacter?.name || "Character Color"}</span>
            <button
              type="button"
              className="color-wheel-close-btn"
              onClick={closeColorPicker}
            >
              ×
            </button>
          </div>
          <HexColorPicker
            color={activeColorPickerColor}
            onChange={(newColor) =>
              handleCharacterColorChange(openColorPickerId, newColor)
            }
          />
          <div className="color-wheel-floating-footer">
            <span className="color-hex-display-inline">
              {activeColorPickerColor.toUpperCase()}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

const isDirectionalMapping = (item) => {
  if (!item) return false;
  if (item.type !== "ENTRANCE" && item.type !== "EXIT") return false;
  return !!item.edgePosition && EDGE_POSITIONS.includes(item.edgePosition);
};

const StageDiagram = ({
  positionsByZone,
  includeThrust,
  includeWings,
  mappingItems,
  characters,
  characterColors,
  selectedCharacterId,
  isDrawing,
  drawStart,
  drawCurrent,
  stageContainerRef,
  onStageMouseDown,
  onStageMouseMove,
  onStageMouseUp,
  renderMappingChip,
  canEdit,
}) => {
  const { setNodeRef: setStageDroppableRef, isOver: isStageOver } =
    useDroppable({
      id: "stage-container",
    });

  // Combine refs for stage container
  const combinedStageRef = (node) => {
    setStageDroppableRef(node);
    if (stageContainerRef) {
      stageContainerRef(node);
    }
  };

  const zonesWithCharacters = useMemo(() => {
    const map = new Set();
    mappingItems.forEach((item) => {
      if (item.characterId && item.zone) {
        map.add(item.zone);
      }
    });
    return map;
  }, [mappingItems]);

  // Separate items by positioning type
  // Exclude arrows (anchorKey === "drawn-arrow") from being rendered as chips
  const freePositionItems = useMemo(() => {
    return mappingItems
      .filter(
        (item) =>
          (item.offsetX !== null && item.offsetX !== undefined) ||
          (item.offsetY !== null && item.offsetY !== undefined)
      )
      .filter((item) => item.anchorKey !== "drawn-arrow"); // Don't render arrows as chips
  }, [mappingItems]);
  const renderZoneDroppable = (zone) => {
    const { setNodeRef, isOver } = useDroppable({ id: `zone-${zone}` });
    // Filter out items that have free positioning (offsetX/offsetY) and exclude arrows
    const zoneItems = mappingItems.filter(
      (item) =>
        item.zone === zone &&
        (item.offsetX === null || item.offsetX === undefined) &&
        (item.offsetY === null || item.offsetY === undefined) &&
        item.anchorKey !== "drawn-arrow" // Don't render arrows as chips in zones
    );
    const positionItems = positionsByZone[zone] || [];

    const edgeBuckets = EDGE_POSITIONS.reduce((acc, edge) => {
      acc[edge] = [];
      return acc;
    }, {});

    const zoneCoreItems = [];

    zoneItems.forEach((item) => {
      // Skip arrows - they should only be rendered as SVG lines, not as chips
      if (item.anchorKey === "drawn-arrow") {
        return;
      }
      if (isDirectionalMapping(item) && edgeBuckets[item.edgePosition]) {
        edgeBuckets[item.edgePosition].push(item);
      } else {
        zoneCoreItems.push(item);
      }
    });

    return (
      <div
        key={zone}
        ref={setNodeRef}
        className={`shadow-zone ${isOver ? "is-over" : ""}`}
        role="button"
        tabIndex={0}
        aria-label={ZONE_LABELS[zone]}
        data-zone={zone}
      >
        <div
          className={`shadow-zone-tooltip ${
            zonesWithCharacters.has(zone) ? "always-visible" : ""
          }`}
        >
          {ZONE_LABELS[zone]}
        </div>
        <div className="shadow-zone-directionals">
          {EDGE_POSITIONS.map(
            (edge) =>
              edgeBuckets[edge].length > 0 && (
                <div
                  key={`${zone}-${edge}`}
                  className={`zone-edge-strip-container edge-${edge.toLowerCase()}`}
                >
                  {edgeBuckets[edge].map((item) => renderMappingChip(item))}
                </div>
              )
          )}
        </div>
        <div className="shadow-zone-chips">
          {zoneCoreItems.map((item) => renderMappingChip(item))}
        </div>
        {positionItems.length > 0 && (
          <div className="shadow-zone-presets">
            {positionItems.map((position) => (
              <span
                key={position.id}
                className="shadow-chip"
                style={{ borderColor: position.colorHex || "#f7d07c" }}
              >
                {position.label || position.characterName || "Unnamed"}
              </span>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderLinearPositions = (zones) => {
    const items = zones.flatMap((zone) => positionsByZone[zone] || []);
    if (!items.length) return null;
    return (
      <div className="shadow-chip-stack">
        {items.map((position) => (
          <span
            key={position.id}
            className="shadow-chip"
            style={{ borderColor: position.colorHex || "#f7d07c" }}
          >
            {position.label || position.characterName || "Unnamed"}
          </span>
        ))}
      </div>
    );
  };

  // Use document-level mouse events to allow drawing from outside the stage
  // But only allow drawing when cursor is over the stage container
  useEffect(() => {
    if (!selectedCharacterId) {
      return;
    }

    const stageContainer = document.querySelector(".stage-container-wrapper");
    if (!stageContainer) {
      return;
    }

    let isOverStage = false;

    const handleMouseEnter = () => {
      isOverStage = true;
    };

    const handleMouseLeave = () => {
      isOverStage = false;
      // If we're drawing and leave the stage, cancel the drawing
      if (isDrawing) {
        setIsDrawing(false);
        setDrawStart(null);
        setDrawCurrent(null);
      }
    };

    // Helper to check if point is inside stage container
    const isPointInStage = (clientX, clientY) => {
      const rect = stageContainer.getBoundingClientRect();
      return (
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom
      );
    };

    const handleMouseDown = (e) => {
      // CRITICAL: Always allow character tile clicks to work, even when drawing
      // Check for character-related elements FIRST before checking stage position
      // Use more specific checks to catch all character panel elements
      const clickedElement = e.target;
      const isCharacterPanelClick =
        clickedElement.closest(".character-tile") ||
        clickedElement.closest(".characters-sidebar") ||
        clickedElement.closest(".characters-list") ||
        clickedElement.closest(".character-color-picker") ||
        clickedElement.closest(".character-color-swatch") ||
        clickedElement.closest(".character-tile-content") ||
        clickedElement.closest(".character-tile-color-section") ||
        clickedElement.closest(".characters-sidebar-header");

      if (isCharacterPanelClick) {
        // Stop propagation to prevent drawing handler from interfering
        e.stopPropagation();
        return; // Let character selection work - don't interfere
      }

      // Check if click is actually inside the stage container (more reliable than isOverStage)
      const isInStage = isPointInStage(e.clientX, e.clientY);

      if (!isInStage) {
        return; // Don't start drawing if not over the stage
      }

      // Don't start drawing if clicking on interactive elements
      if (
        clickedElement.closest(
          "button, input, select, .mapping-chip, .character-chip, .direction-strip"
        )
      ) {
        return;
      }

      // Prevent if already drawing (but allow if drawing was just cleared)
      // The isDrawing state should be false after previous arrow, but check anyway
      if (isDrawing) {
        return;
      }

      const rect = stageContainer.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      // Check if click is on a zone
      const zoneElement = clickedElement.closest(".shadow-zone");
      const zone = zoneElement ? zoneElement.getAttribute("data-zone") : null;

      // Allow drawing when over the stage
      if (onStageMouseDown) {
        onStageMouseDown(x, y, zone);
      }
    };

    const handleMouseMove = (e) => {
      if (!isDrawing || !onStageMouseMove) return;

      const rect = stageContainer.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      onStageMouseMove(x, y);
    };

    const handleMouseUp = (e) => {
      if (!isDrawing || !onStageMouseUp) return;

      const rect = stageContainer.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      // Check if release is on a zone
      const zoneElement = e.target.closest(".shadow-zone");
      const zone = zoneElement ? zoneElement.getAttribute("data-zone") : null;

      onStageMouseUp(x, y, zone);
    };

    // Attach mouse enter/leave to stage container
    stageContainer.addEventListener("mouseenter", handleMouseEnter);
    stageContainer.addEventListener("mouseleave", handleMouseLeave);

    // Attach mouse events to document for drawing
    // Use capture phase false (bubbling) so character tile handlers run first
    document.addEventListener("mousedown", handleMouseDown, false);
    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);

    return () => {
      stageContainer.removeEventListener("mouseenter", handleMouseEnter);
      stageContainer.removeEventListener("mouseleave", handleMouseLeave);
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [
    selectedCharacterId,
    isDrawing,
    onStageMouseDown,
    onStageMouseMove,
    onStageMouseUp,
    canEdit,
  ]);

  return (
    <div
      ref={combinedStageRef}
      className={`stage-container-wrapper ${isStageOver ? "is-over" : ""} ${
        isDrawing ? "drawing-mode" : ""
      } ${selectedCharacterId ? "character-selected" : ""}`}
      style={{
        position: "relative",
        cursor: selectedCharacterId ? "crosshair" : "default",
      }}
    >
      <div className="shadow-stage-grid">
        {NINE_ZONE_ORDER.map((zone) => renderZoneDroppable(zone))}
      </div>
      {/* Render free-positioned items */}
      {freePositionItems.map((item) => (
        <div
          key={item.localId}
          style={{
            position: "absolute",
            left: `${item.offsetX || 0}px`,
            top: `${item.offsetY || 0}px`,
            zIndex: 10,
            pointerEvents: "auto",
          }}
        >
          {renderMappingChip(item)}
        </div>
      ))}
      {/* Render drawn arrows - moved to document level component */}
    </div>
  );
};

// Render drawn arrows at document level so they're visible across entire viewport
const DrawnArrowsOverlay = ({ drawnArrows, canEdit, currentUserId, onDeleteArrow }) => {
  const [containerRect, setContainerRect] = useState(null);
  const [labelOffsets, setLabelOffsets] = useState({});

  useEffect(() => {
    const updateRect = () => {
      const stageContainer = document.querySelector(".stage-container-wrapper");
      if (stageContainer) {
        setContainerRect(stageContainer.getBoundingClientRect());
      }
    };

    updateRect();
    window.addEventListener("resize", updateRect);
    window.addEventListener("scroll", updateRect, true);

    // Update periodically in case of layout changes
    const interval = setInterval(updateRect, 100);

    return () => {
      window.removeEventListener("resize", updateRect);
      window.removeEventListener("scroll", updateRect, true);
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    if (!drawnArrows || drawnArrows.length === 0 || !containerRect) {
      setLabelOffsets({});
      return;
    }
    const placed = [];
    const offsets = {};
    drawnArrows.forEach((arrow) => {
      const midX = containerRect.left + (arrow.startX + arrow.endX) / 2;
      const baseY = containerRect.top + (arrow.startY + arrow.endY) / 2 - 15;
      const label = arrow.characterName || "";
      const width = Math.max(40, label.length * 7);
      const height = 16;
      let attempt = 0;
      let offset = 0;
      const step = height + 6;
      while (true) {
        const y = baseY + offset;
        const box = {
          left: midX - width / 2,
          right: midX + width / 2,
          top: y - height,
          bottom: y,
        };
        const collides = placed.some(
          (p) =>
            !(
              box.right < p.left ||
              box.left > p.right ||
              box.bottom < p.top ||
              box.top > p.bottom
            )
        );
        if (!collides) {
          placed.push({ ...box });
          offsets[arrow.id] = offset;
          break;
        }
        attempt += 1;
        const direction = attempt % 2 === 0 ? 1 : -1;
        const magnitude = Math.ceil(attempt / 2) * step;
        offset = direction * magnitude;
        if (attempt > 10) {
          offsets[arrow.id] = offset;
          break;
        }
      }
    });
    setLabelOffsets(offsets);
  }, [drawnArrows, containerRect]);

  if (!drawnArrows || drawnArrows.length === 0 || !containerRect) return null;

  return (
    <svg
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100vw",
        height: "100vh",
        pointerEvents: "none", // SVG container doesn't block clicks
        zIndex: 100,
      }}
    >
      <defs>
        {drawnArrows.map((arrow) => {
          const markerId = `arrowhead-drawn-${arrow.id}`;
          return (
            <marker
              key={markerId}
              id={markerId}
              markerWidth="10"
              markerHeight="10"
              refX="9"
              refY="3"
              orient="auto"
            >
              <polygon points="0 0, 10 3, 0 6" fill={arrow.color} />
            </marker>
          );
        })}
      </defs>
      {drawnArrows.map((arrow) => {
        const midX = containerRect.left + (arrow.startX + arrow.endX) / 2;
        const midY = containerRect.top + (arrow.startY + arrow.endY) / 2;
        const offsetY = labelOffsets[arrow.id] || 0;
        const startX = containerRect.left + arrow.startX;
        const startY = containerRect.top + arrow.startY;
        const endX = containerRect.left + arrow.endX;
        const endY = containerRect.top + arrow.endY;
        const markerId = `arrowhead-drawn-${arrow.id}`;

        return (
          <g key={arrow.id}>
            <line
              x1={startX}
              y1={startY}
              x2={endX}
              y2={endY}
              stroke={arrow.color}
              strokeWidth="3"
              strokeDasharray="5,5"
              markerEnd={`url(#${markerId})`}
            />
            {/* Character name annotation above arrow */}
            <text
              x={midX}
              y={midY + offsetY}
              fill={arrow.color}
              fontSize="13"
              fontWeight="600"
              textAnchor="middle"
              style={{
                pointerEvents: "none",
                userSelect: "none",
                paintOrder: "stroke",
                stroke: "rgba(255, 255, 255, 0.9)",
                strokeWidth: 3,
              }}
            >
              {arrow.characterName}
            </text>
            {/* Optional label below name */}
            {arrow.label && arrow.label !== arrow.characterName && (
              <text
                x={midX}
                y={midY - 2}
                fill={arrow.color}
                fontSize="11"
                fontWeight="400"
                textAnchor="middle"
                opacity="0.8"
                style={{
                  pointerEvents: "none",
                  userSelect: "none",
                  textShadow: "0 1px 2px rgba(255, 255, 255, 0.8)",
                }}
              >
                {arrow.label}
              </text>
            )}
            {/* Delete button - show for directors/admins or if arrow belongs to current user */}
            {(canEdit || arrow.userId === currentUserId) && (
              <circle
                cx={midX}
                cy={midY + 5}
                r="6"
                fill="white"
                stroke={arrow.color}
                strokeWidth="2"
                style={{ cursor: "pointer", pointerEvents: "auto" }}
                onClick={(e) => {
                  e.stopPropagation();
                  if (window.confirm("Delete this arrow?")) {
                    onDeleteArrow?.(arrow.id);
                  }
                }}
                title={canEdit ? "Delete arrow" : "Delete your arrow"}
              />
            )}
          </g>
        );
      })}
    </svg>
  );
};

// Render drawing preview at document level
const DrawPreviewOverlay = ({
  isDrawing,
  drawStart,
  drawCurrent,
  selectedCharacterId,
  characters,
  characterColors,
}) => {
  if (!isDrawing || !drawStart || !drawCurrent) return null;

  const character = characters?.find((c) => c.id === selectedCharacterId);
  const characterColor = character
    ? characterColors[character.id] || "#000000"
    : "#000000";

  const stageContainer = document.querySelector(".stage-container-wrapper");
  if (!stageContainer) return null;
  const containerRect = stageContainer.getBoundingClientRect();

  // Convert coordinates to viewport coordinates
  const startX = containerRect.left + drawStart.x;
  const startY = containerRect.top + drawStart.y;
  const endX = containerRect.left + drawCurrent.x;
  const endY = containerRect.top + drawCurrent.y;

  return (
    <svg
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100vw",
        height: "100vh",
        pointerEvents: "none",
        zIndex: 9999,
      }}
    >
      <line
        x1={startX}
        y1={startY}
        x2={endX}
        y2={endY}
        stroke={characterColor}
        strokeWidth="3"
        strokeDasharray="5,5"
        markerEnd="url(#arrowhead-draw-global)"
      />
      <defs>
        <marker
          id="arrowhead-draw-global"
          markerWidth="10"
          markerHeight="10"
          refX="9"
          refY="3"
          orient="auto"
        >
          <polygon points="0 0, 10 3, 0 6" fill={characterColor} />
        </marker>
      </defs>
    </svg>
  );
};

// Preset color palette for characters
const CHARACTER_COLOR_PRESETS = [
  "#3b82f6", // Blue
  "#ef4444", // Red
  "#10b981", // Green
  "#f59e0b", // Amber
  "#8b5cf6", // Purple
  "#ec4899", // Pink
  "#06b6d4", // Cyan
  "#84cc16", // Lime
  "#f97316", // Orange
  "#6366f1", // Indigo
  "#14b8a6", // Teal
  "#a855f7", // Violet
];

const CharacterTile = ({
  character,
  color,
  assignments = [],
  isInScene,
  canEdit,
  isSelected,
  onColorPickerRequest,
  onSelect,
}) => {
  const hasAssignments = assignments && assignments.length > 0;
  const colorSectionRef = useRef(null);
  const getSectionRect = useCallback(
    () => colorSectionRef.current?.getBoundingClientRect(),
    []
  );

  return (
    <div
      className={`character-tile ${isSelected ? "selected" : ""} ${
        isInScene ? "in-scene" : ""
      }`}
      onClick={(e) => {
        e.stopPropagation();
        e.preventDefault();
        if (canEdit && onSelect) {
          onSelect();
        }
      }}
      onMouseDown={(e) => {
        // Stop propagation at mousedown to prevent document handler interference
        e.stopPropagation();
        e.preventDefault();
      }}
      style={{
        cursor: canEdit ? "pointer" : "default",
        "--character-accent": color,
      }}
    >
      <div className="character-tile-content">
        <div className="character-tile-name">{character.name}</div>
        {isInScene && (
          <span className="character-scene-badge" title="Appears in this scene">
            ✓
          </span>
        )}
        {hasAssignments && (
          <span className="assignment-count-badge-small">
            {assignments.length}
          </span>
        )}
      </div>
      <div
        className="character-tile-color-section"
        ref={colorSectionRef}
        data-color-section={`color-section-${character.id}`}
      >
        <button
          type="button"
          className="character-color-swatch"
          style={{ backgroundColor: color }}
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
            onColorPickerRequest?.({
              characterId: character.id,
              rect: colorSectionRef.current?.getBoundingClientRect(),
              getRect: getSectionRect,
            });
          }}
          onMouseDown={(e) => {
            e.stopPropagation();
            e.preventDefault();
          }}
          title="Change color"
        />
      </div>
    </div>
  );
};

const CharacterCard = ({ character, canEdit, isInScene, assignments = [] }) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: `character-${character.id}`,
      data: { character },
      disabled: !canEdit,
    });

  const style = transform
    ? {
        transform: CSS.Translate.toString(transform),
        zIndex: isDragging ? 20 : undefined,
      }
    : undefined;

  const hasAssignments = assignments && assignments.length > 0;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`character-card ${isDragging ? "dragging" : ""} ${
        !canEdit ? "no-drag" : ""
      } ${isInScene ? "in-scene" : ""} ${
        hasAssignments ? "has-assignments" : ""
      }`}
      {...(canEdit ? listeners : {})}
      {...attributes}
    >
      <div className="character-card-content">
        <div className="character-card-header">
          <span className="character-icon">🎭</span>
          {hasAssignments && (
            <span className="assignment-count-badge">
              {assignments.length}{" "}
              {assignments.length === 1 ? "actor" : "actors"}
            </span>
          )}
        </div>
        <div className="character-name">
          {character.name}
          {isInScene && (
            <span
              className="character-scene-badge"
              title="Appears in this scene"
            >
              ✓
            </span>
          )}
        </div>
        {hasAssignments && (
          <div className="assigned-actors-chips">
            {assignments.map((assignment) => (
              <div key={assignment.id} className="actor-chip">
                <span className="chip-name">
                  {assignment.user
                    ? `${assignment.user.name} ${
                        assignment.user.last || ""
                      }`.trim()
                    : "Unknown"}
                </span>
              </div>
            ))}
          </div>
        )}
        {character.description && (
          <div className="character-description">{character.description}</div>
        )}
      </div>
    </div>
  );
};

const CharacterCardPreview = ({ character, assignments = [], isInScene }) => (
  <div className={`character-card preview ${isInScene ? "in-scene" : ""}`}>
    <div className="character-card-content">
      <div className="character-card-header">
        <span className="character-icon">🎭</span>
        {assignments.length > 0 && (
          <span className="assignment-count-badge">
            {assignments.length} {assignments.length === 1 ? "actor" : "actors"}
          </span>
        )}
      </div>
      <div className="character-name">
        {character.name}
        {isInScene && (
          <span className="character-scene-badge" title="Appears in this scene">
            ✓
          </span>
        )}
      </div>
      {assignments.length > 0 && (
        <div className="assigned-actors-chips">
          {assignments.map((assignment) => (
            <div
              key={assignment.id || assignment.user?.id}
              className="actor-chip"
            >
              <span className="chip-name">
                {assignment.user
                  ? `${assignment.user.name} ${
                      assignment.user.last || ""
                    }`.trim()
                  : "Unknown"}
              </span>
            </div>
          ))}
        </div>
      )}
      {character.description && (
        <div className="character-description">{character.description}</div>
      )}
    </div>
  </div>
);

const ToolkitCard = ({ item, disabled }) => {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: item.id,
    data: { item },
    disabled,
  });

  const dragProps = disabled ? {} : { ...listeners, ...attributes };

  return (
    <button
      ref={setNodeRef}
      className={`toolkit-card ${isDragging ? "dragging" : ""} ${
        disabled ? "disabled" : ""
      }`}
      type="button"
      disabled={disabled}
      {...dragProps}
    >
      <span className="toolkit-icon">{item.icon}</span>
    </button>
  );
};

const ToolkitCardPreview = ({ item }) => (
  <div className="toolkit-card preview">
    <span className="toolkit-icon">{item.icon}</span>
  </div>
);

const CharacterChip = React.forwardRef(
  ({ draggable, style, item, canEdit, onDelete, onUpdateDirection }, ref) => {
    const [menuOpen, setMenuOpen] = useState(false);
    const toggleMenu = (e) => {
      e.stopPropagation();
      setMenuOpen((prev) => !prev);
    };

    const handleSelect = (type, edge) => {
      onUpdateDirection(item.localId, type, edge);
      setMenuOpen(false);
    };

    const handleClear = () => {
      onUpdateDirection(item.localId, "HOLD", null);
      setMenuOpen(false);
    };

    const directionIcon =
      item.type === "ENTRANCE"
        ? getEdgeArrow("ENTRANCE", item.edgePosition)
        : item.type === "EXIT"
        ? getEdgeArrow("EXIT", item.edgePosition)
        : null;

    return (
      <div
        ref={ref}
        className={`character-chip ${draggable?.isDragging ? "dragging" : ""}`}
        style={style}
        {...(draggable
          ? { ...draggable.listeners, ...draggable.attributes }
          : {})}
      >
        <div className="character-chip-row">
          <span className="character-chip-name">{item.label}</span>
          {directionIcon && (
            <span
              className={`character-chip-direction ${
                item.type === "ENTRANCE" ? "enter" : "exit"
              }`}
            >
              {directionIcon}
            </span>
          )}
        </div>
        {canEdit && (
          <div className="character-chip-actions">
            <button
              type="button"
              className="chip-action-btn"
              onClick={toggleMenu}
              aria-label="Set direction"
            >
              ⇅
            </button>
            <button
              type="button"
              className="chip-action-btn"
              onClick={(e) => {
                e.stopPropagation();
                onDelete?.();
              }}
              aria-label="Remove character"
            >
              ×
            </button>
          </div>
        )}
        {menuOpen && (
          <div className="direction-menu">
            <div className="direction-menu-section">
              <span className="direction-menu-label">Entrance</span>
              <div className="direction-menu-buttons">
                {EDGE_POSITIONS.map((edge) => (
                  <button
                    key={`enter-${edge}`}
                    type="button"
                    onClick={() => handleSelect("ENTRANCE", edge)}
                  >
                    {getEdgeArrow("ENTRANCE", edge)}
                  </button>
                ))}
              </div>
            </div>
            <div className="direction-menu-section">
              <span className="direction-menu-label">Exit</span>
              <div className="direction-menu-buttons">
                {EDGE_POSITIONS.map((edge) => (
                  <button
                    key={`exit-${edge}`}
                    type="button"
                    onClick={() => handleSelect("EXIT", edge)}
                  >
                    {getEdgeArrow("EXIT", edge)}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              className="direction-menu-clear"
              onClick={handleClear}
            >
              Clear
            </button>
          </div>
        )}
      </div>
    );
  }
);
CharacterChip.displayName = "CharacterChip";

const MappingChip = ({
  item,
  characterColor,
  canEdit,
  onDelete,
  onToggle,
  onUpdateDirection,
}) => {
  const draggable = canEdit
    ? useDraggable({
        id: item.localId,
        data: { type: item.type },
      })
    : null;

  const style =
    draggable && draggable.transform
      ? {
          transform: CSS.Translate.toString(draggable.transform),
          zIndex: draggable.isDragging ? 20 : undefined,
        }
      : undefined;

  const isEntrance = item.type === "ENTRANCE";
  const isExit = item.type === "EXIT";
  const isCharacterChip =
    !!item.characterId && ["HOLD", "ENTRANCE", "EXIT"].includes(item.type);
  const isEdgeAttached = isDirectionalMapping(item) && !isCharacterChip;
  const arrowSymbol = getEdgeArrow(item.type, item.edgePosition);
  const toolkitMeta = item.anchorKey
    ? TOOLKIT_ITEMS.find((tool) => tool.id === item.anchorKey)
    : null;

  if (toolkitMeta) {
    const iconBeforeLabel = toolkitMeta.edge !== "RIGHT";
    const showDeleteBefore = toolkitMeta.edge === "RIGHT";
    return (
      <div
        ref={draggable?.setNodeRef}
        className={`mapping-chip toolkit ${
          draggable?.isDragging ? "dragging" : ""
        }`}
        style={style}
        {...(draggable
          ? { ...draggable.listeners, ...draggable.attributes }
          : {})}
      >
        {canEdit && showDeleteBefore && (
          <button
            className="mapping-chip-delete"
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete?.();
            }}
          >
            ×
          </button>
        )}
        {iconBeforeLabel && (
          <span className="toolkit-chip-icon">{toolkitMeta.icon}</span>
        )}
        <span className="mapping-chip-text">{item.label}</span>
        {!iconBeforeLabel && (
          <span className="toolkit-chip-icon">{toolkitMeta.icon}</span>
        )}
        {canEdit && !showDeleteBefore && (
          <button
            className="mapping-chip-delete"
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete?.();
            }}
          >
            ×
          </button>
        )}
      </div>
    );
  }

  if (isCharacterChip) {
    const chipStyle = characterColor
      ? { ...style, borderColor: characterColor, color: characterColor }
      : style;
    return (
      <CharacterChip
        ref={draggable?.setNodeRef}
        draggable={draggable}
        style={chipStyle}
        item={item}
        canEdit={canEdit}
        onDelete={onDelete}
        onUpdateDirection={onUpdateDirection}
      />
    );
  }

  if (isEdgeAttached) {
    const stripStyle = characterColor
      ? { ...style, borderColor: characterColor, color: characterColor }
      : style;
    return (
      <div
        ref={draggable?.setNodeRef}
        className={`direction-strip ${
          isEntrance ? "entrance" : "exit"
        } edge-${item.edgePosition.toLowerCase()} ${
          draggable?.isDragging ? "dragging" : ""
        }`}
        style={stripStyle}
        {...(draggable
          ? { ...draggable.listeners, ...draggable.attributes }
          : {})}
      >
        {isExit && <span className="direction-strip-arrow">{arrowSymbol}</span>}
        <span className="direction-strip-name">{item.label}</span>
        {isEntrance && (
          <span className="direction-strip-arrow">{arrowSymbol}</span>
        )}
        {canEdit && (
          <div className="direction-strip-actions">
            <button
              type="button"
              className="direction-strip-action"
              onClick={(e) => {
                e.stopPropagation();
                onToggle?.();
              }}
              title="Toggle entrance/exit"
            >
              ⇄
            </button>
            <button
              type="button"
              className="direction-strip-action"
              onClick={(e) => {
                e.stopPropagation();
                onDelete?.();
              }}
              title="Remove"
            >
              ×
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      ref={draggable?.setNodeRef}
      className={`mapping-chip type-${item.type.toLowerCase()} ${
        draggable?.isDragging ? "dragging" : ""
      }`}
      style={style}
      {...(draggable
        ? { ...draggable.listeners, ...draggable.attributes }
        : {})}
    >
      <span className="mapping-chip-icon">
        {TYPE_ICONS[item.type] || TYPE_ICONS.NOTE}
      </span>
      <span className="mapping-chip-text">{item.label}</span>
      {canEdit && (
        <button
          className="mapping-chip-delete"
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete?.();
          }}
        >
          ×
        </button>
      )}
    </div>
  );
};

export default StagePage;
