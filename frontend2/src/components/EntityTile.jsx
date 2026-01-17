import React from "react";
import { useDraggable, useDroppable } from "@dnd-kit/core";
import "./EntityTile.css";

const EntityTile = ({ entity, type, onClick, isDroppable = false }) => {
  const draggable = useDraggable({
    id: `${type}-${entity.id}`,
    data: { entity, type },
  });

  const droppable = isDroppable
    ? useDroppable({
        id: `${type}-${entity.id}-drop`,
        data: { entity, type },
      })
    : null;

  const { attributes, listeners, setNodeRef, transform, isDragging } = draggable;

  const style = transform
    ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
      }
    : undefined;

  const getTypeColor = () => {
    const colors = {
      play: "#6366f1", // Indigo
      actor: "#10b981", // Green
      character: "#f59e0b", // Orange
      rehearsal: "#ef4444", // Red
      assignment: "#eab308", // Yellow
    };
    return colors[type] || "#6b7280";
  };

  const getTypeIcon = () => {
    const icons = {
      play: "🎭",
      actor: "👤",
      character: "🎪",
      rehearsal: "📅",
      assignment: "📋",
    };
    return icons[type] || "📄";
  };

  const formatDate = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const getDisplayText = () => {
    switch (type) {
      case "play":
        return entity.title || entity.name;
      case "actor":
        return `${entity.name} ${entity.last || ''}`.trim();
      case "character":
        return entity.name;
      case "rehearsal":
        return `${formatDate(entity.date)} - ${entity.location || "TBA"}`;
      case "assignment":
        const userName = entity.user ? `${entity.user.name} ${entity.user.last || ''}`.trim() : "Actor";
        return `${userName} → ${entity.character?.name || "Character"}`;
      default:
        return entity.name || entity.title || "Unknown";
    }
  };

  const getSubText = () => {
    switch (type) {
      case "play":
        return entity.author || "";
      case "actor":
        return entity.email || "";
      case "character":
        return entity.description || "";
      case "rehearsal":
        return entity.play?.title || "";
      case "assignment":
        return formatDate(entity.assignedDate);
      default:
        return "";
    }
  };

  // Combine refs if droppable
  const combinedRef = (node) => {
    setNodeRef(node);
    if (droppable) {
      droppable.setNodeRef(node);
    }
  };

  return (
    <div
      ref={combinedRef}
      style={{
        ...style,
        borderLeftColor: getTypeColor(),
      }}
      {...listeners}
      {...attributes}
      className={`entity-tile ${isDragging ? "dragging" : ""} ${
        isDroppable && droppable?.isOver ? "drop-over" : ""
      }`}
      onClick={onClick}
    >
      <div className="tile-header">
        <span className="tile-icon">{getTypeIcon()}</span>
        <span className="tile-type" style={{ backgroundColor: getTypeColor() }}>
          {type}
        </span>
      </div>
      <div className="tile-content">
        <div className="tile-title">{getDisplayText()}</div>
        {getSubText() && <div className="tile-subtitle">{getSubText()}</div>}
      </div>
    </div>
  );
};

export default EntityTile;
