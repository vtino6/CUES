import React, { useMemo } from "react";
import "./AssignmentsPanel.css";

const AssignmentsPanel = ({ assignments, onRemoveAssignment }) => {
  // Get unique colors for plays
  const playColors = useMemo(() => {
    const colors = [
      "#6366f1", // Indigo
      "#10b981", // Green
      "#f59e0b", // Orange
      "#ef4444", // Red
      "#8b5cf6", // Purple
      "#ec4899", // Pink
      "#06b6d4", // Cyan
      "#f97316", // Orange
    ];
    const playMap = {};
    let colorIndex = 0;
    
    assignments.forEach((assignment) => {
      const playTitle = assignment.character?.play?.title || "Unassigned";
      if (!playMap[playTitle]) {
        playMap[playTitle] = colors[colorIndex % colors.length];
        colorIndex++;
      }
    });
    
    return playMap;
  }, [assignments]);

  const getPlayColor = (assignment) => {
    const playTitle = assignment.character?.play?.title || "Unassigned";
    return playColors[playTitle] || "#6b7280";
  };

  if (!assignments || assignments.length === 0) {
    return (
      <div className="assignments-panel-bottom">
        <div className="panel-header-bottom">
          <h2>Assignments</h2>
          <span className="panel-count">0</span>
        </div>
        <div className="empty-assignments-bottom">
          <span className="empty-icon">📋</span>
          <p>No assignments yet</p>
          <p className="hint">Drag actors onto characters to create assignments</p>
        </div>
      </div>
    );
  }

  return (
    <div className="assignments-panel-bottom">
      <div className="panel-header-bottom">
        <h2>Assignments</h2>
        <span className="panel-count">{assignments.length}</span>
      </div>
      <div className="assignments-grid">
        {assignments.map((assignment) => {
          const playColor = getPlayColor(assignment);
          return (
            <div
              key={assignment.id}
              className="assignment-card"
              style={{ borderLeftColor: playColor }}
            >
              <div className="assignment-card-content">
                <div className="assignment-actor">{assignment.user ? `${assignment.user.name} ${assignment.user.last || ''}`.trim() : "Unknown"}</div>
                <div className="assignment-arrow">→</div>
                <div className="assignment-character">{assignment.character?.name || "Unknown"}</div>
                {assignment.character?.play?.title && (
                  <div className="assignment-play" style={{ color: playColor }}>
                    {assignment.character.play.title}
                  </div>
                )}
              </div>
              {onRemoveAssignment && (
                <button
                  className="remove-btn-card"
                  onClick={() => onRemoveAssignment(assignment.id)}
                  title="Remove assignment"
                >
                  ✕
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default AssignmentsPanel;
