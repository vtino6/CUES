import React from "react";
import EntityCard from "../components/EntityCard";
import "./Page.css";

const AssignmentsPage = ({ assignments, onCardClick }) => {
  if (!assignments || assignments.length === 0) {
    return (
      <div className="page-container">
        <div className="empty-state">
          <span className="empty-icon">📋</span>
          <h2>No Assignments Yet</h2>
          <p>Drag actors onto characters to create assignments</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Assignments</h1>
        <span className="page-count">
          {assignments.length}{" "}
          {assignments.length === 1 ? "assignment" : "assignments"}
        </span>
      </div>
      <div className="card-grid">
        {assignments.map((assignment) => (
          <EntityCard
            key={`assignment-${assignment.id}`}
            entity={assignment}
            type="assignment"
            onClick={() => onCardClick && onCardClick(assignment, "assignment")}
          />
        ))}
      </div>
    </div>
  );
};

export default AssignmentsPage;




