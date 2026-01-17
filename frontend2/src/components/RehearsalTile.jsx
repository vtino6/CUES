import React from "react";
import { useDraggable } from "@dnd-kit/core";
import "./RehearsalTile.css";

const RehearsalTile = ({ rehearsal }) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: `rehearsal-${rehearsal.id}`,
      data: { rehearsal },
    });

  const style = transform
    ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
      }
    : undefined;

  const formatTime = (timeString) => {
    if (!timeString) return "TBA";
    return timeString.substring(0, 5);
  };

  const formatDate = (dateString) => {
    if (!dateString) return "Unscheduled";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={`rehearsal-tile ${isDragging ? "dragging" : ""}`}
    >
      <div className="rehearsal-tile-header">
        <span className="rehearsal-icon">📅</span>
        <div className="rehearsal-tile-info">
          <div className="rehearsal-tile-time">
            {formatTime(rehearsal.startTime)} - {formatTime(rehearsal.endTime)}
          </div>
          <div className="rehearsal-tile-date">
            {formatDate(rehearsal.date)}
          </div>
        </div>
      </div>
      {rehearsal.location && (
        <div className="rehearsal-tile-location">📍 {rehearsal.location}</div>
      )}
      {rehearsal.notes && (
        <div className="rehearsal-tile-notes">{rehearsal.notes}</div>
      )}
    </div>
  );
};

export default RehearsalTile;




