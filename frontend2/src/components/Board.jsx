import React, { useState, useEffect } from "react";
import {
  DndContext,
  DragOverlay,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import EntityColumn from "./EntityColumn";
import EntityTile from "./EntityTile";
import {
  getPlays,
  getActors,
  getCharacters,
  getRehearsals,
  getAssignments,
  addAssignment,
} from "../API/api";
import "./Board.css";

const Board = () => {
  const [plays, setPlays] = useState([]);
  const [actors, setActors] = useState([]);
  const [characters, setCharacters] = useState([]);
  const [rehearsals, setRehearsals] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeId, setActiveId] = useState(null);
  const [activeEntity, setActiveEntity] = useState(null);
  const [activeType, setActiveType] = useState(null);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    try {
      setLoading(true);
      const [playsRes, actorsRes, charactersRes, rehearsalsRes, assignmentsRes] =
        await Promise.all([
          getPlays(),
          getActors(),
          getCharacters(),
          getRehearsals(),
          getAssignments(),
        ]);

      setPlays(playsRes.data || []);
      setActors(actorsRes.data || []);
      setCharacters(charactersRes.data || []);
      setRehearsals(rehearsalsRes.data || []);
      setAssignments(assignmentsRes.data || []);
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDragStart = (event) => {
    const { active } = event;
    const [type, id] = active.id.split("-");
    const entity = getEntityById(type, parseInt(id));
    setActiveId(active.id);
    setActiveEntity(entity);
    setActiveType(type);
  };

  const handleDragEnd = async (event) => {
    const { active, over } = event;
    setActiveId(null);
    setActiveEntity(null);
    setActiveType(null);

    if (!over) return;

    const [sourceType, sourceId] = active.id.split("-");
    const targetId = over.id;
    const targetData = over.data?.current;

    // Handle assignment creation: Actor → Character (dropped on character tile)
    if (sourceType === "actor") {
      // Check if dropped on a character tile (ends with -drop)
      if (targetId && targetId.endsWith("-drop")) {
        const characterId = targetId.replace("-drop", "").replace("character-", "");
        const character = characters.find((c) => c.id === parseInt(characterId));
        const actor = getEntityById("actor", parseInt(sourceId));

        if (actor && character) {
          try {
            const assignmentData = {
              userId: actor.id,
              characterId: character.id,
              assignedDate: new Date().toISOString().split("T")[0],
            };
            await addAssignment(assignmentData);
            await loadAllData();
            alert(`Assignment created: ${actor.name} → ${character.name}`);
          } catch (error) {
            console.error("Error creating assignment:", error);
            alert("Failed to create assignment. It may already exist.");
          }
        }
      }
    }

    // Handle assignment creation: Actor → Character column
    if (sourceType === "actor" && targetId === "characters") {
      // Just visual feedback, actual drop should be on a character tile
      console.log("Drop actor on a specific character tile to create assignment");
    }

    // Handle participation creation: Actor → Rehearsal (dropped on rehearsal tile)
    if (sourceType === "actor" && targetData?.type === "rehearsal") {
      const actor = getEntityById("actor", parseInt(sourceId));
      const rehearsal = targetData.entity;

      if (actor && rehearsal) {
        // You would need to add a participation endpoint or handle this differently
        console.log("Would create participation:", actor, rehearsal);
        alert(`Participation feature coming soon: ${actor.name} → Rehearsal`);
      }
    }
  };

  const handleDragOver = (event) => {
    const { over } = event;
    // You can add visual feedback here if needed
  };

  const getEntityById = (type, id) => {
    const entityMap = {
      play: plays,
      actor: actors,
      character: characters,
      rehearsal: rehearsals,
      assignment: assignments,
    };
    return entityMap[type]?.find((e) => e.id === id);
  };

  const handleTileClick = (entity, type) => {
    console.log("Tile clicked:", entity, type);
    // You can open a modal or detail view here
  };

  if (loading) {
    return (
      <div className="board-loading">
        <div className="loading-spinner"></div>
        <p>Loading rehearsal data...</p>
      </div>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragOver={handleDragOver}
    >
      <div className="board-container">
        <div className="board-header">
          <h1>Rehearsal Manager</h1>
          <button onClick={loadAllData} className="refresh-btn">
            🔄 Refresh
          </button>
        </div>

        <div className="board-content">
          <EntityColumn
            id="plays"
            title="Plays"
            entities={plays}
            type="play"
            onTileClick={handleTileClick}
          />
          <EntityColumn
            id="actors"
            title="Actors"
            entities={actors}
            type="actor"
            onTileClick={handleTileClick}
          />
          <EntityColumn
            id="characters"
            title="Characters"
            entities={characters}
            type="character"
            onTileClick={handleTileClick}
          />
          <EntityColumn
            id="rehearsals"
            title="Rehearsals"
            entities={rehearsals}
            type="rehearsal"
            onTileClick={handleTileClick}
          />
          <EntityColumn
            id="assignments"
            title="Assignments"
            entities={assignments}
            type="assignment"
            onTileClick={handleTileClick}
          />
        </div>
      </div>

      <DragOverlay>
        {activeEntity && activeType ? (
          <EntityTile entity={activeEntity} type={activeType} />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
};

export default Board;

