import React from "react";
import { useDraggable, useDroppable } from "@dnd-kit/core";
import "./EntityCard.css";

const EntityCard = ({ entity, type, onClick, isDroppable = false, onInfoClick, onDelete, badge }) => {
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
      play: "#6366f1",
      actor: "#10b981",
      character: "#f59e0b",
      rehearsal: "#ef4444",
      assignment: "#eab308",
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
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  const formatTime = (timeString) => {
    if (!timeString) return "";
    return timeString.substring(0, 5);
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
        return formatDate(entity.date);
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
        return entity.description || entity.play?.title || "";
      case "rehearsal":
        return `${formatTime(entity.startTime)} - ${formatTime(entity.endTime)} • ${entity.location || "TBA"}`;
      case "assignment":
        return formatDate(entity.assignedDate);
      default:
        return "";
    }
  };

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
        borderTopColor: getTypeColor(),
      }}
      {...listeners}
      {...attributes}
      className={`entity-card ${isDragging ? "dragging" : ""} ${
        isDroppable && droppable?.isOver ? "drop-over" : ""
      }`}
      onClick={onClick}
    >
      {onDelete && (
        <button
          className="card-delete-btn"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(entity);
          }}
          title="Delete"
        >
          ✕
        </button>
      )}
      <div className="card-header">
        <span className="card-icon">{getTypeIcon()}</span>
        <div className="card-header-right">
          {type === "play" && onInfoClick && (
            <button
              className="card-info-btn"
              onClick={(e) => {
                e.stopPropagation();
                onInfoClick(entity);
              }}
              title="View play information"
            >
              ℹ️
            </button>
          )}
          <span className="card-type" style={{ backgroundColor: getTypeColor() }}>
            {type}
          </span>
        </div>
      </div>
      <div className="card-content">
        <div className="card-title-row">
          <h3 className="card-title">{getDisplayText()}</h3>
          {badge && <span className="card-badge">{badge}</span>}
        </div>
        {getSubText() && <p className="card-subtitle">{getSubText()}</p>}
      </div>
      {type === "rehearsal" && entity.notes && (
        <div className="card-footer">
          <p className="card-notes">{entity.notes}</p>
        </div>
      )}
    </div>
  );
};

export default EntityCard;

