import React from "react";
import { useDroppable } from "@dnd-kit/core";
import EntityTile from "./EntityTile";
import "./EntityColumn.css";

const EntityColumn = ({ id, title, entities, type, onTileClick, isOver }) => {
  const { setNodeRef, isOver: isDroppableOver } = useDroppable({
    id,
    data: { type, columnId: id },
  });

  const getTypeColor = () => {
    const colors = {
      plays: "#6366f1",
      actors: "#10b981",
      characters: "#f59e0b",
      rehearsals: "#ef4444",
      assignments: "#eab308",
    };
    return colors[id] || "#6b7280";
  };

  return (
    <div
      ref={setNodeRef}
      className={`entity-column ${
        isDroppableOver || isOver ? "drop-over" : ""
      }`}
      style={{ borderTopColor: getTypeColor() }}
    >
      <div
        className="column-header"
        style={{ backgroundColor: getTypeColor() }}
      >
        <h3 className="column-title">{title}</h3>
        <span className="column-count">{entities.length}</span>
      </div>
      <div className="column-content">
        {entities.length === 0 ? (
          <div className="empty-state">Drop items here</div>
        ) : (
          entities.map((entity) => (
            <EntityTile
              key={`${type}-${entity.id}`}
              entity={entity}
              type={type}
              onClick={() => onTileClick && onTileClick(entity, type)}
              isDroppable={type === "character" || type === "rehearsal"}
            />
          ))
        )}
      </div>
    </div>
  );
};

export default EntityColumn;
