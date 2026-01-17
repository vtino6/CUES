import React from "react";
import { useAuth } from "../context/AuthContext";
import "./AvailableActorCard.css";

const AvailableActorCard = ({ actor, assignmentCount = 0, isSelected = false, onClick }) => {
  const { hasPrivilege } = useAuth();
  const canSelect = hasPrivilege("MANAGE_ASSIGNMENTS");

  const hasAssignments = assignmentCount > 0;

  const handleClick = () => {
    if (canSelect && onClick) {
      onClick();
    }
  };

  return (
    <div
      onClick={handleClick}
      className={`available-actor-card ${isSelected ? "selected" : ""} ${hasAssignments ? "assigned" : ""} ${!canSelect ? "no-select" : "selectable"}`}
      title={!canSelect ? "You don't have permission to create assignments" : isSelected ? "Selected - Click characters to assign roles" : "Click to select this actor"}
    >
      <div className="actor-card-header">
        <span className="actor-icon">👤</span>
        {hasAssignments && (
          <span className="assignment-count-badge-actor">
            {assignmentCount} {assignmentCount === 1 ? "role" : "roles"}
          </span>
        )}
      </div>
      <div className="actor-card-content">
        <div className="actor-card-name">{actor.name} {actor.last}</div>
        {actor.email && <div className="actor-card-email">{actor.email}</div>}
      </div>
    </div>
  );
};

export default AvailableActorCard;
